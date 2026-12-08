import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { workspaceSources } from "./workspace-sources.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const packages = resolve(root, "packages");
const run = promisify(execFile);

export async function readApiReference() {
  // The API of each published code entry is read from its source file.
  const entrypoints = Object.entries(workspaceSources)
    .filter(([, file]) => /\.(tsx?|mjs)$/.test(file))
    .map(([path, file]) => {
      const [, pkg, subpath] = /^@chouket\/(weave(?:-ui|-server)?)(?:\/(.+))?$/.exec(path);
      return {
        id: { weave: "runtime", "weave-ui": "ui", "weave-server": "server" }[pkg] + (subpath ? "-" + subpath : ""),
        path,
        file: resolve(root, file),
      };
    });

  const output = await mkdtemp(join(tmpdir(), "weave-api-"));
  try {
    // The packages resolve each other from their sources, as in the rest of the repository.
    const config = join(output, "tsconfig.json");
    await writeFile(
      config,
      JSON.stringify({
        compilerOptions: {
          declaration: true,
          emitDeclarationOnly: true,
          allowJs: true,
          allowImportingTsExtensions: true,
          strict: true,
          skipLibCheck: true,
          jsx: "react-jsx",
          module: "ESNext",
          moduleResolution: "bundler",
          target: "ES2024",
          types: [],
          rootDir: packages,
          outDir: output,
          paths: Object.fromEntries(
            Object.entries(workspaceSources).map(([path, file]) => [path, [resolve(root, file)]]),
          ),
        },
        // Vite's ambient types (asset imports) come from the repository, not the temporary folder.
        files: [resolve(root, "node_modules/vite/client.d.ts"), ...entrypoints.map(({ file }) => file)],
      }),
    );
    await run(
      process.execPath,
      [resolve(root, "node_modules/typescript/bin/tsc"), "-p", config],
      { cwd: root },
    );

    const cache = new Map();
    async function readExports(file) {
      if (cache.has(file)) return cache.get(file);
      const source = await readFile(file, "utf8");
      const entries = new Map();
      cache.set(file, entries);
      // The compiler emits top-level declarations at column zero and indents their members.
      for (const match of source.matchAll(
        /^export (?!\{\s*\})[\s\S]*?(?=^(?:export |import |declare |type |interface |\/\*\*)|(?![\s\S]))/gm,
      )) {
        const signature = match[0].trim();
        const definition =
          /^export (?:declare )?(function|const|type|interface) (\w+)/.exec(
            signature,
          );
        if (definition) {
          const [, declaration, name] = definition;
          const kind =
            declaration === "type" || declaration === "interface"
              ? "Type"
              : /^ui[\\/]/.test(relative(output, file)) && /^[A-Z]/.test(name)
                ? "Component"
                : declaration === "function" || signature.includes("=>")
                  ? "Function"
                  : "Value";
          const preceding = source.slice(0, match.index);
          const comment = /\/\*\*((?:(?!\*\/)[\s\S])*?)\*\/\s*$/.exec(
            preceding,
          )?.[1];
          const description =
            comment
              ?.replace(/^\s*\*\s?/gm, "")
              .split(/\s+@\w+/u, 1)[0]
              .trim() ?? "";
          const previous = entries.get(name)?.signature;
          entries.set(name, {
            name,
            kind,
            signature: previous ? previous + "\n" + signature : signature,
            description,
          });
          continue;
        }
        const star = /^export \* from ["']([^"']+)["'];$/.exec(signature);
        if (star) {
          for (const [name, entry] of await readModule(file, star[1]))
            if (!entries.has(name)) entries.set(name, entry);
          continue;
        }
        const alias =
          /^export (?:type )?\{([^}]+)\} from ["']([^"']+)["'];$/.exec(
            signature,
          );
        if (!alias)
          throw Error(`Unrecognized export in ${file}: ${signature}`);
        const declarations = await readModule(file, alias[2]);
        for (const specifier of alias[1]
          .split(",")
          .map((name) => name.trim())
          .filter(Boolean)) {
          const entry = declarations.get(specifier);
          if (!entry)
            throw Error(`Missing re-export in ${file}: ${specifier}`);
          entries.set(specifier, entry);
        }
      }
      return entries;
    }

    // Reads the declarations of a module that a declaration file re-exports.
    function readModule(file, specifier) {
      if (specifier.endsWith(".mjs"))
        return readExports(resolve(dirname(file), specifier.replace(/\.mjs$/, ".d.mts")));
      const target = resolve(dirname(file), specifier.replace(/\.tsx?$/, ""));
      return readExports(target + ".d.ts").catch((error) => {
        if (error.code !== "ENOENT") throw error;
        return readExports(join(target, "index.d.ts"));
      });
    }

    const reference = [];
    for (const { id, path, file } of entrypoints) {
      const declaration = relative(packages, file).replace(
        /\.([mt])(?:js|sx?)$/,
        (_, kind) => (kind === "m" ? ".d.mts" : ".d.ts"),
      );
      const entries = await readExports(join(output, declaration));
      reference.push({
        id,
        path,
        entries: [...entries.values()]
          .sort((a, b) => a.name.localeCompare(b.name, "en"))
          .map((entry) => ({ ...entry, id: `api-${id}-${entry.name}` })),
      });
    }
    return reference;
  } finally {
    await rm(output, { recursive: true, force: true });
  }
}

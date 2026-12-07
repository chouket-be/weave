import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const packages = resolve(root, "packages");
const run = promisify(execFile);

export async function readApiReference() {
  const entrypoints = [];
  for (const pkg of ["runtime", "ui"]) {
    const directory = join(packages, pkg);
    const manifest = JSON.parse(
      await readFile(join(directory, "package.json"), "utf8"),
    );
    for (const [subpath, file] of Object.entries(manifest.exports)) {
      // Only code entry points have an API; an alias of a file already listed is skipped.
      if (!/\.(tsx?|mjs|js)$/.test(file) || entrypoints.some((e) => e.file === resolve(directory, file))) continue;
      entrypoints.push({
        id: pkg + (subpath === "." ? "" : "-" + subpath.slice(2)),
        path: manifest.name + subpath.slice(1),
        file: resolve(directory, file),
      });
    }
  }

  const output = await mkdtemp(join(tmpdir(), "weave-api-"));
  try {
    await run(
      process.execPath,
      [
        resolve(root, "node_modules/typescript/bin/tsc"),
        "--ignoreConfig",
        "--declaration",
        "--emitDeclarationOnly",
        "--allowJs",
        "--allowImportingTsExtensions",
        "--strict",
        "--skipLibCheck",
        "--jsx",
        "react-jsx",
        "--module",
        "ESNext",
        "--moduleResolution",
        "bundler",
        "--target",
        "ES2024",
        "--types",
        "vite/client",
        "--rootDir",
        packages,
        "--outDir",
        output,
        ...entrypoints.map(({ file }) => file),
      ],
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
                ? "Composant"
                : declaration === "function" || signature.includes("=>")
                  ? "Fonction"
                  : "Valeur";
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
          .sort((a, b) => a.name.localeCompare(b.name, "fr"))
          .map((entry) => ({ ...entry, id: `api-${id}-${entry.name}` })),
      });
    }
    return reference;
  } finally {
    await rm(output, { recursive: true, force: true });
  }
}

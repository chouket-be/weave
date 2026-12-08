// Compiles a workspace package for npm: ESM with Vite in library mode, self-contained CSS
// and its assets, then `.d.ts` declarations with TypeScript. A package with a browser client gets it
// built as a self-contained web app in dist/client.
import { execFile } from "node:child_process";
import { cp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { join, win32 } from "node:path";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { build } from "vite";

const root = fileURLToPath(new URL("..", import.meta.url));
const run = promisify(execFile);

// The "use client" directive of interactive.tsx is kept in its own entry (dist/interactive.js, checked by a test).
/**
 * Whether an import is a package left to the consumer. Relative, absolute (POSIX, Windows drive or UNC,
 * with either slash) and virtual module ids are bundled: on Windows, Rolldown hands resolved ids such as
 * `D:\a\x.ts` to `external`, and treating them as packages left `export * from "./x.ts"` in dist/.
 * @param {string} id
 */
export const isPackageImport = (id) => !id.startsWith(".") && !id.startsWith("\0") && !win32.isAbsolute(id);

const keepDirective = (warning, defaultHandler) => {
  if (warning.code !== "MODULE_LEVEL_DIRECTIVE") defaultHandler(warning);
};

/**
 * @param {object} options
 * @param {string} options.dir Package folder.
 * @param {Record<string, string>} options.entries Published JS entry name → source file.
 * @param {(id: string) => boolean} options.external Imports left to the consumer.
 * @param {Record<string, string>} [options.styles] Published CSS name → source stylesheet.
 * @param {string[]} [options.copy] Files copied into dist/assets/ (licenses).
 * @param {string} [options.client] Folder of a browser client (with its index.html), built into dist/client/.
 */
export async function buildPackage({ dir, entries, external, styles = {}, copy = [], client }) {
  const outDir = join(dir, "dist");
  await rm(outDir, { recursive: true, force: true });
  const shared = {
    configFile: false,
    root: dir,
    base: "./",
    logLevel: "warn",
    publicDir: false,
  };

  await build({
    ...shared,
    build: {
      outDir,
      emptyOutDir: false,
      minify: false,
      assetsInlineLimit: 0,
      lib: { entry: entries, formats: ["es"], fileName: (_, name) => `${name}.js` },
      rolldownOptions: {
        onwarn: keepDirective,
        external,
        output: { chunkFileNames: "chunks/[name]-[hash].js", assetFileNames: "assets/[name]-[hash][extname]" },
      },
    },
  });

  if (Object.keys(styles).length) {
    await build({
      ...shared,
      build: {
        outDir,
        emptyOutDir: false,
        minify: false,
        assetsInlineLimit: 0,
        cssCodeSplit: true,
        rolldownOptions: {
          input: styles,
          output: {
            entryFileNames: "css-stubs/[name].js",
            assetFileNames: ({ names }) => (names[0]?.endsWith(".css") ? "[name][extname]" : "assets/[name]-[hash][extname]"),
          },
        },
      },
    });
    // CSS-only entries leave empty JS stubs behind.
    await rm(join(outDir, "css-stubs"), { recursive: true, force: true });
  }
  if (client) {
    // Everything is bundled and served from the server's root: no inline asset, since the CSP allows only 'self'.
    await build({
      ...shared,
      root: join(dir, client),
      base: "/",
      build: {
        outDir: join(outDir, "client"),
        emptyOutDir: false,
        assetsInlineLimit: 0,
        rolldownOptions: { onwarn: keepDirective },
      },
    });
  }
  for (const file of copy) await cp(join(dir, file), join(outDir, "assets", file.split("/").pop()));

  for (const file of await readdir(outDir)) {
    if (!file.endsWith(".js")) continue;
    const code = await readFile(join(outDir, file), "utf8");
    if (/\bimport\s*["'][^"']+\.css["']|from\s*["'][^"']+\.css["']/.test(code)) {
      throw Error(`${file} still imports CSS`);
    }
  }

  await run(process.execPath, [join(root, "node_modules/typescript/bin/tsc"), "-p", join(dir, "tsconfig.build.json")], { cwd: root });
  await fixDeclarations(outDir);
  // Each published entry gets declarations under its own name.
  for (const [name, source] of Object.entries(entries)) {
    const declared = source.replace(/\.(tsx?|mjs)$/, "");
    if (declared !== name) {
      await writeFile(join(outDir, `${name}.d.ts`), `export * from "./${declared}.js";\n`);
    }
  }
}

// Declarations keep the source extensions: point them at the published `.js` files.
async function fixDeclarations(outDir) {
  for (const entry of await readdir(outDir, { recursive: true })) {
    const file = join(outDir, String(entry));
    if (!/\.d\.m?ts$/.test(file)) continue;
    const source = await readFile(file, "utf8");
    const fixed = source
      .replace(/^import\s+["'][^"']+\.css["'];\n/gm, "")
      // Node resolves only full file names: "./x.ts" and "./x" both become "./x.js".
      .replace(/(\bfrom\s*|\bimport\s*\(\s*)(["'])(\.{1,2}\/[^"']+?)\2/g, (_, before, quote, path) => {
        const last = path.split("/").pop();
        const published = /\.(?:tsx?|mjs)$/.test(last) ? path.replace(/\.(?:tsx?|mjs)$/, ".js") : last.includes(".") ? path : path + ".js";
        return before + quote + published + quote;
      });
    const target = file.replace(/\.d\.mts$/, ".d.ts");
    await writeFile(target, fixed);
    if (target !== file) await rm(file);
  }
}

const packages = {
  runtime: {
    entries: { index: "index.ts", node: "node.mjs" },
    external: isPackageImport,
  },
  ui: {
    entries: {
      index: "Page.tsx",
      components: "components.tsx",
      static: "static.tsx",
      interactive: "interactive.tsx",
      "link-context": "link-context.tsx",
      studio: "StudioWorkspace.tsx",
      documentation: "DocumentationArticle.tsx",
    },
    // React and the engine stay dependencies; brand and token files are copied into dist/.
    external: (id) => /^(react|react-dom)(\/|$)/.test(id) || /^@chouket\/weave(\/|$)/.test(id),
    styles: {
      styles: "theme.css",
      foundation: "styles/index.css",
      studio: "studio.css",
      documentation: "documentation.css",
    },
    copy: ["icons.svg", "fonts/instrument-sans.OFL", "fonts/newsreader.OFL"],
  },
  server: {
    entries: { index: "index.mjs", cli: "cli.mjs" },
    external: isPackageImport,
    client: "client",
    // The client bundles the Weave UI fonts: their licenses travel with them.
    copy: ["../ui/fonts/instrument-sans.OFL", "../ui/fonts/newsreader.OFL"],
  },
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const name of process.argv.slice(2)) {
    const dir = join(root, "packages", name);
    await buildPackage({ dir, ...packages[name] });
    console.log(`Built packages/${name}/dist`);
  }
}

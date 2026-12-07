import { realpath, stat } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";

export function componentEntries(project) {
  return Object.entries(project.components)
    .filter(([, component]) => component.field)
    .map(([id, component]) => [id, component.field.entry]);
}

export async function compileEntries(file, entries) {
  if (!entries.length) return {};
  const { build } = await import("vite");
  const root = await realpath(dirname(file));
  const compiled = [];
  for (const [id, entry] of entries) {
    try {
      const path = await realpath(resolve(root, entry));
      const fromRoot = relative(root, path);
      if (
        isAbsolute(fromRoot) ||
        fromRoot.startsWith(".." + sep) ||
        fromRoot === ".." ||
        !(await stat(path)).isFile()
      )
        throw Error("File outside the project.");
      const result = await build({
        root,
        configFile: false,
        envFile: false,
        publicDir: false,
        logLevel: "silent",
        build: {
          write: false,
          minify: false,
          target: "esnext",
          lib: { entry: path, formats: ["es"] },
        },
      });
      const [{ output }] = Array.isArray(result) ? result : [result];
      const [chunk] = output;
      if (
        output.length !== 1 ||
        chunk.type !== "chunk" ||
        chunk.imports.length ||
        chunk.dynamicImports.length ||
        !chunk.exports.includes("default")
      )
        throw Error("A self-contained default export is required.");
      compiled.push([id, chunk.code]);
    } catch (error) {
      throw Error(
        "Could not compile “" +
          id +
          "” (" +
          entry +
          "). " +
          (error.code === "ENOENT" ? "File not found." : error.message),
      );
    }
  }
  return Object.fromEntries(compiled);
}

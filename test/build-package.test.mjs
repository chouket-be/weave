// The package build leaves only package imports to the consumer, whatever the platform's path style.
import test from "node:test";
import assert from "node:assert/strict";
import { posix, win32 } from "node:path";
import { isPackageImport } from "../scripts/build-package.mjs";

test("package imports stay external", () => {
  for (const id of ["react", "react-dom/client", "@chouket/weave", "@chouket/weave-ui/styles.css", "node:sqlite", "vite"]) {
    assert.ok(isPackageImport(id), id);
  }
});

test("relative, absolute and virtual modules are bundled on every platform", () => {
  const ids = [
    "./project.ts",
    "../ui/Page.tsx",
    "\0virtual",
    posix.resolve("/home/runner/work/weave/packages/runtime", "project.ts"),
    win32.resolve("D:\\a\\weave\\weave\\packages\\runtime", "project.ts"),
    win32.resolve("D:\\a\\weave\\weave\\packages\\runtime", "project.ts").replaceAll("\\", "/"),
    "\\\\server\\share\\packages\\runtime\\project.ts",
  ];
  for (const id of ids) assert.ok(!isPackageImport(id), id);
});

import { readFile, writeFile, rename, rm } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { validate } from "./project.ts";

/** Reads and validates a project, normalizing the supported earlier versions. @param {string | URL} file */
export async function readProject(file) {
  return validate(await readJson(file));
}
/**
 * Validates a project, then saves it to a local path.
 * @param {string} file
 * @param {unknown} project
 */
export async function saveProject(file, project) {
  await saveJson(file, validate(project));
}

/** Reads a JSON file. @param {string | URL} file */
export async function readJson(file) {
  return JSON.parse(await readFile(file, "utf8"));
}

/**
 * Saves JSON through a temporary file, then replaces the destination.
 * @param {string} file
 * @param {unknown} value
 */
export async function saveJson(file, value) {
  const temp = file + "." + randomUUID() + ".tmp";
  try {
    await writeFile(temp, JSON.stringify(value, null, 2) + "\n", {
      flag: "wx",
    });
    await rename(temp, file);
  } finally {
    await rm(temp, { force: true });
  }
}

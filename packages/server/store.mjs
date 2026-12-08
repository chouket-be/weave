// The record store: one SQLite file (`node:sqlite`) with one table of records, values kept as JSON.
import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";

/**
 * A stored record of a data object.
 * @typedef {{ id: string; values: Record<string, string | number>; created: string }} StoredRecord
 */

/**
 * The records of a project.
 * @typedef {object} Store
 * @property {(object: string) => StoredRecord[]} list Records of an object, oldest first.
 * @property {(object: string, values: Record<string, string | number>) => StoredRecord} create Stores values already validated.
 * @property {() => Record<string, number>} counts Number of records of each object that has some.
 * @property {() => void} close Closes the database file.
 */

/**
 * Opens (or creates) the record store.
 * @param {string} file Path of the SQLite file.
 * @returns {Store}
 */
export function openStore(file) {
  const database = new DatabaseSync(file);
  database.exec(
    `CREATE TABLE IF NOT EXISTS records (id TEXT PRIMARY KEY, object TEXT NOT NULL, "values" TEXT NOT NULL, created TEXT NOT NULL)`,
  );
  const insert = database.prepare(`INSERT INTO records (id, object, "values", created) VALUES (?, ?, ?, ?)`);
  const select = database.prepare(`SELECT id, "values", created FROM records WHERE object = ? ORDER BY created, id`);
  const count = database.prepare(`SELECT object, COUNT(*) AS total FROM records GROUP BY object`);

  return {
    list(object) {
      return select.all(object).map((row) => ({
        id: String(row.id),
        values: JSON.parse(String(row.values)),
        created: String(row.created),
      }));
    },
    create(object, values) {
      const record = { id: randomUUID(), values, created: new Date().toISOString() };
      insert.run(record.id, object, JSON.stringify(values), record.created);
      return record;
    },
    counts() {
      return Object.fromEntries(count.all().map((row) => [String(row.object), Number(row.total)]));
    },
    close() {
      database.close();
    },
  };
}

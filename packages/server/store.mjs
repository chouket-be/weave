// The record store: one SQLite file (`node:sqlite`) with a table of records, values kept as JSON,
// and a table of the type of every field key each object has had.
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
 * @property {() => import("@chouket/weave").RememberedTypes} types The remembered type of every field key of every object.
 * @property {(data: import("@chouket/weave").Project["data"], replace: boolean) => void} rememberTypes
 *   Remembers the field types of a data model; `replace` overwrites types already remembered, otherwise they are kept.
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
    `CREATE TABLE IF NOT EXISTS records (id TEXT PRIMARY KEY, object TEXT NOT NULL, "values" TEXT NOT NULL, created TEXT NOT NULL);
     CREATE TABLE IF NOT EXISTS fields (object TEXT NOT NULL, key TEXT NOT NULL, type TEXT NOT NULL, PRIMARY KEY (object, key));`,
  );
  const insert = database.prepare(`INSERT INTO records (id, object, "values", created) VALUES (?, ?, ?, ?)`);
  const select = database.prepare(`SELECT id, "values", created FROM records WHERE object = ? ORDER BY created, id`);
  const count = database.prepare(`SELECT object, COUNT(*) AS total FROM records GROUP BY object`);
  const fieldTypes = database.prepare(`SELECT object, key, type FROM fields`);
  const keepType = database.prepare(`INSERT INTO fields (object, key, type) VALUES (?, ?, ?) ON CONFLICT DO NOTHING`);
  const replaceType = database.prepare(
    `INSERT INTO fields (object, key, type) VALUES (?, ?, ?) ON CONFLICT (object, key) DO UPDATE SET type = excluded.type`,
  );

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
    types() {
      /** @type {import("@chouket/weave").RememberedTypes} */
      const types = {};
      for (const row of fieldTypes.all()) {
        const object = String(row.object);
        if (!Object.hasOwn(types, object)) types[object] = {};
        types[object][String(row.key)] = /** @type {any} */ (String(row.type));
      }
      return types;
    },
    rememberTypes(data, replace) {
      const write = replace ? replaceType : keepType;
      database.exec("BEGIN");
      try {
        for (const [object, { fields }] of Object.entries(data))
          for (const [key, field] of Object.entries(fields)) write.run(object, key, field.type);
        database.exec("COMMIT");
      } catch (error) {
        database.exec("ROLLBACK");
        throw error;
      }
    },
    close() {
      database.close();
    },
  };
}

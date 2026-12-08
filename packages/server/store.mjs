// The record store: one SQLite file (`node:sqlite`) with a table of records, values kept as JSON,
// and a table of the type of every field key each object has had.
import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";

/**
 * A stored record of a data object.
 * @typedef {{ id: string; values: Record<string, string | number>; created: string }} StoredRecord
 */

/**
 * Which records of an object to read. Field keys must be declared fields of the object (the
 * caller checks them); every value is bound as an SQL parameter.
 * @typedef {object} Query
 * @property {Record<string, string | number>} [where] Records whose field holds exactly this value.
 * @property {string} [q] Records where one of `textFields` contains this text, ignoring ASCII case.
 * @property {string[]} [textFields] The fields `q` searches.
 * @property {{ field: string; direction: "asc" | "desc" }} [sort] Order by a field (`created`: the creation time),
 *   then by creation time and id; creation order without it.
 * @property {number} [limit] At most this many records; all without it.
 * @property {number} [offset] Records skipped before the first one returned.
 */

/**
 * The records of a project.
 * @typedef {object} Store
 * @property {(object: string) => StoredRecord[]} list Records of an object, oldest first.
 * @property {(object: string, query: Query) => { records: StoredRecord[]; total: number }} query
 *   Records of an object that match `where` and `q`, sorted and paged, with the number that match before paging.
 * @property {(object: string, field: string, query: Query) => Record<string, number>} countBy
 *   Number of records that match `where` and `q` for each value `field` holds (records without a value are left out).
 * @property {(object: string, id: string) => StoredRecord | undefined} get The record with exactly this id.
 * @property {(object: string, values: Record<string, string | number>) => StoredRecord} create Stores values already validated.
 * @property {(object: string, id: string, values: Record<string, string | number>) => StoredRecord | undefined} update
 *   Replaces the values (already validated) of a record, which keeps its id and creation time.
 * @property {(object: string, id: string) => boolean} remove Deletes a record; false when there was none.
 * @property {(sources: { object: string; field: string }[], id: string) => number} linking
 *   Number of records whose link field (one of `sources`) holds `id`.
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
  /** The JSON value of a field: the key is bound as a parameter, never written into the SQL. */
  const value = `json_extract("values", '$.' || ?)`;
  /**
   * The WHERE clause and its parameters for an object and a query.
   * @param {string} object @param {Query} query
   */
  const filter = (object, { where = {}, q, textFields = [] }) => {
    const clauses = ["object = ?"];
    /** @type {(string | number)[]} */
    const parameters = [object];
    for (const [field, wanted] of Object.entries(where)) {
      clauses.push(`${value} = ?`);
      parameters.push(fieldKey(field), wanted);
    }
    if (q) {
      const pattern = `%${q.replace(/[\\%_]/g, (character) => `\\${character}`)}%`;
      const any = textFields.map(() => `${value} LIKE ? ESCAPE '\\'`);
      clauses.push(any.length ? `(${any.join(" OR ")})` : "0");
      for (const field of textFields) parameters.push(fieldKey(field), pattern);
    }
    return { sql: clauses.join(" AND "), parameters };
  };
  /** @param {Record<string, any>} row @returns {StoredRecord} */
  const record = (row) => ({ id: String(row.id), values: JSON.parse(String(row.values)), created: String(row.created) });

  const database = new DatabaseSync(file);
  database.exec(
    `CREATE TABLE IF NOT EXISTS records (id TEXT PRIMARY KEY, object TEXT NOT NULL, "values" TEXT NOT NULL, created TEXT NOT NULL);
     CREATE TABLE IF NOT EXISTS fields (object TEXT NOT NULL, key TEXT NOT NULL, type TEXT NOT NULL, PRIMARY KEY (object, key));`,
  );
  const insert = database.prepare(`INSERT INTO records (id, object, "values", created) VALUES (?, ?, ?, ?)`);
  const selectOne = database.prepare(`SELECT id, "values", created FROM records WHERE object = ? AND id = ?`);
  const change = database.prepare(`UPDATE records SET "values" = ? WHERE object = ? AND id = ?`);
  const drop = database.prepare(`DELETE FROM records WHERE object = ? AND id = ?`);
  const linked = database.prepare(`SELECT COUNT(*) AS total FROM records WHERE object = ? AND ${value} = ?`);
  const count = database.prepare(`SELECT object, COUNT(*) AS total FROM records GROUP BY object`);
  const fieldTypes = database.prepare(`SELECT object, key, type FROM fields`);
  const keepType = database.prepare(`INSERT INTO fields (object, key, type) VALUES (?, ?, ?) ON CONFLICT DO NOTHING`);
  const replaceType = database.prepare(
    `INSERT INTO fields (object, key, type) VALUES (?, ?, ?) ON CONFLICT (object, key) DO UPDATE SET type = excluded.type`,
  );

  /** @type {Store} */
  const store = {
    list(object) {
      return store.query(object, {}).records;
    },
    query(object, query) {
      const { sql, parameters } = filter(object, query);
      const { total } = database.prepare(`SELECT COUNT(*) AS total FROM records WHERE ${sql}`).get(...parameters) ?? {};
      /** @type {(string | number)[]} */
      const order = [];
      let orderSql = "created, id";
      if (query.sort) {
        const direction = query.sort.direction === "desc" ? "DESC" : "ASC";
        if (query.sort.field === "created") orderSql = `created ${direction}, id ${direction}`;
        else {
          orderSql = `${value} COLLATE NOCASE ${direction}, created, id`;
          order.push(fieldKey(query.sort.field));
        }
      }
      // SQLite reads LIMIT -1 as no limit.
      const rows = database
        .prepare(`SELECT id, "values", created FROM records WHERE ${sql} ORDER BY ${orderSql} LIMIT ? OFFSET ?`)
        .all(...parameters, ...order, query.limit ?? -1, query.offset ?? 0);
      return { records: rows.map(record), total: Number(total) };
    },
    countBy(object, field, query) {
      const { sql, parameters } = filter(object, query);
      const rows = database
        .prepare(`SELECT ${value} AS value, COUNT(*) AS total FROM records WHERE ${sql} GROUP BY 1`)
        .all(fieldKey(field), ...parameters);
      // fromEntries keeps a value such as `__proto__` as a key of its own.
      return Object.fromEntries(
        rows.filter((row) => row.value !== null).map((row) => [String(row.value), Number(row.total)]),
      );
    },
    get(object, id) {
      const row = selectOne.get(object, id);
      return row ? record(row) : undefined;
    },
    create(object, values) {
      const created = { id: randomUUID(), values, created: new Date().toISOString() };
      insert.run(created.id, object, JSON.stringify(values), created.created);
      return created;
    },
    update(object, id, values) {
      if (!change.run(JSON.stringify(values), object, id).changes) return undefined;
      return store.get(object, id);
    },
    remove(object, id) {
      return drop.run(object, id).changes > 0;
    },
    linking(sources, id) {
      let total = 0;
      for (const { object, field } of sources) total += Number(linked.get(object, fieldKey(field), id)?.total ?? 0);
      return total;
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
  return store;
}

/**
 * A field key as the project format allows it. Keys are bound as parameters anyway; this keeps a
 * key that is not a plain identifier from reading another JSON path.
 * @param {string} field
 */
function fieldKey(field) {
  if (!/^[a-z][a-zA-Z0-9_]*$/.test(field)) throw Error(`Not a field key: ${field}.`);
  return field;
}

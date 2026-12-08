import type { DataField, DataObject, Project } from "./project.ts";

const day = /^(\d{4})-(\d{2})-(\d{2})$/;

function realDay(value: string) {
  const match = day.exec(value);
  if (!match) return false;
  const [year, month, date] = match.slice(1).map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, date));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === date
  );
}

function cleanValue(field: DataField, value: unknown): string | number {
  if (field.type === "number") {
    const number =
      typeof value === "number"
        ? value
        : typeof value === "string" && value.trim()
          ? Number(value)
          : NaN;
    if (!Number.isFinite(number))
      throw Error(`${field.label}: must be a number`);
    return number;
  }
  if (typeof value !== "string") throw Error(`${field.label}: must be text`);
  if (field.type === "date" && !realDay(value))
    throw Error(`${field.label}: must be a real date (YYYY-MM-DD)`);
  if (field.type === "choice" && !field.options?.includes(value))
    throw Error(`${field.label}: must be one of the listed options`);
  return value;
}

export function validateRecord(
  object: DataObject,
  values: unknown,
): Record<string, string | number> {
  if (!values || typeof values !== "object" || Array.isArray(values))
    throw Error(`${object.label}: values must be an object`);
  const input = values as Record<string, unknown>;
  for (const key of Object.keys(input))
    if (!Object.hasOwn(object.fields, key))
      throw Error(`${key}: unknown field`);
  const clean: Record<string, string | number> = {};
  for (const [key, field] of Object.entries(object.fields)) {
    const value = Object.hasOwn(input, key) ? input[key] : undefined;
    // Blank text (empty or only spaces) counts as missing; other text is kept as given.
    if (
      value === undefined ||
      value === null ||
      (typeof value === "string" && !value.trim())
    ) {
      if (field.required) throw Error(`${field.label}: is required`);
      continue;
    }
    clean[key] = cleanValue(field, value);
  }
  return clean;
}

/** The type of every field key each object has had, kept by the record store. */
export type RememberedTypes = Record<string, Record<string, DataField["type"]>>;

/**
 * Why `next` may not replace `previous` while records exist, or null when it may. `remembered`
 * also covers fields removed earlier: a key added back must keep the type its records were stored with.
 */
export function modelChangeIssue(
  previous: Project,
  next: Project,
  counts: Record<string, number>,
  remembered: RememberedTypes = {},
): string | null {
  for (const [type, object] of Object.entries(next.data)) {
    if (!Object.hasOwn(counts, type) || !counts[type]) continue;
    if (!Object.hasOwn(remembered, type)) continue;
    const types = remembered[type];
    for (const [key, field] of Object.entries(object.fields))
      if (Object.hasOwn(types, key) && types[key] !== field.type)
        return `${object.label} · ${field.label} has records: its type cannot change.`;
  }
  for (const [type, object] of Object.entries(previous.data)) {
    if (!Object.hasOwn(counts, type) || !counts[type]) continue;
    const kept = Object.hasOwn(next.data, type) ? next.data[type] : undefined;
    if (!kept) return `${object.label} has records: it cannot be removed.`;
    for (const [key, field] of Object.entries(object.fields)) {
      const after = Object.hasOwn(kept.fields, key)
        ? kept.fields[key]
        : undefined;
      if (after && after.type !== field.type)
        return `${object.label} · ${field.label} has records: its type cannot change.`;
    }
  }
  return null;
}

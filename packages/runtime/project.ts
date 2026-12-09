import {
  compatible,
  connectionIssue,
  destinations,
  flowCards,
  missingOutputs,
  type Flow,
  type FlowCard,
  type Output,
} from "./interaction.ts";

export type { Flow } from "./interaction.ts";
export type ComponentCode = Record<string, string>;

type Action = { id: string; label: string; entry?: string };
export type FieldType = "text" | "number" | "date" | "choice" | "link";
export type DataField = {
  label: string;
  type: FieldType;
  required?: boolean;
  options?: string[];
  /** The object a `link` field points to; its value is the id of one of that object's records. */
  object?: string;
};
export type DataObject = {
  label: string;
  /** The key of the field that names a record; without it, a record is named by its creation date. */
  title?: string;
  fields: Record<string, DataField>;
};

const fieldTypes: FieldType[] = ["text", "number", "date", "choice", "link"];
const identifier = /^[a-z][a-zA-Z0-9_]*$/;
const screenIdentifier = /^[a-z][a-zA-Z0-9_-]*$/;

const blockTypes = [
  "form",
  "text",
  "list",
  "entry",
  "browse",
  "record",
  "related",
] as const;
const detailTypes = ["record", "related", "entry", "text"];

type Component = {
  type: (typeof blockTypes)[number];
  label: string;
  editable: string[];
  field?: { name: string; entry: string };
};
type LegacyFlow = { action: string; success: string; failure: string };
/**
 * How a list shows its records. `filter` names a `choice` field; `sort.field` names a field
 * or `"created"`. Without `sort`, records come newest first (`created` descending).
 */
export type ListOptions = {
  filter?: string;
  search?: boolean;
  sort?: { field: string; direction: "asc" | "desc" };
};
export type Block = { source?: string } & (
  | { id: string; component: string; type: "text"; title: string; body: string }
  | {
      id: string;
      component: string;
      type: "form";
      title: string;
      button: string;
      flow: string;
    }
  | ({
      id: string;
      component: string;
      type: "list";
      title: string;
      object: string;
      columns: string[];
      /** A screen browsing the same object, where a row opens. */
      opens?: string;
    } & ListOptions)
  | ({
      id: string;
      component: string;
      type: "browse";
      title: string;
      object: string;
      columns: string[];
      /** What shows beside the selected record: record, related, entry and text blocks. */
      detail: Block[];
    } & ListOptions)
  | {
      id: string;
      component: string;
      type: "record";
      title: string;
      object: string;
      fields: string[];
      /** A link field of the browsed object: the record shown is the one it points to. */
      via?: string;
    }
  | {
      id: string;
      component: string;
      type: "related";
      title: string;
      object: string;
      /** The field of `object` that links its records to the browsed record. */
      link: string;
      columns: string[];
      display: "table" | "stack";
    }
  | {
      id: string;
      component: string;
      type: "entry";
      title: string;
      button: string;
      object: string;
      fields: string[];
      confirmation: string;
      /** A link field of `object` filled with the browsed record. */
      link?: string;
    }
);
export type DisplayProperty = "title" | "body" | "button";
export type DisplayOverrides = Record<
  string,
  Partial<Record<DisplayProperty, string>>
>;
export type Group = { label: string; origin?: string; blocks: Block[] };
export type GroupBlock = {
  type: "group";
  id: string;
  title: string;
  group: string;
  overrides?: DisplayOverrides;
};
export type Placement = Block | GroupBlock;
export type Screen = { label: string; blocks: Placement[] };

export type Project = {
  version: 5;
  name: string;
  presentation?: "showcase";
  actions: Action[];
  components: Record<string, Component>;
  flows: Record<string, Flow>;
  screens: Record<string, Screen>;
  groups: Record<string, Group>;
  data: Record<string, DataObject>;
};

type Version4 = Omit<Project, "version" | "screens"> & {
  version: 4;
  blocks: Placement[];
};
type Version3 = Omit<Version4, "version" | "data"> & { version: 3 };
type Version2 = Omit<Version4, "version" | "groups" | "blocks" | "data"> & {
  version: 2;
  blocks: Block[];
};
type LegacyProject = Omit<Version2, "version" | "actions" | "flows"> & {
  version: 1;
  actions: string[];
  flows: Record<string, LegacyFlow>;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isEntry(value: unknown): value is string {
  return typeof value === "string" && /^(?:[\w-]+\/)*[\w-]+\.ts$/.test(value);
}

function migrate(project: LegacyProject): Version3 {
  if (
    !Array.isArray(project.actions) ||
    !project.actions.every((id) => typeof id === "string")
  )
    throw Error("Invalid project actions.");

  const flows = Object.entries(project.flows).map(([id, flow]) => {
    if (
      !flow ||
      typeof flow.success !== "string" ||
      typeof flow.failure !== "string"
    )
      throw Error("Invalid interaction: " + id);

    const migrated: Flow = {
      action: flow.action,
      connections: {
        submitted: "action",
        success: "confirmation",
        failure: "error",
      },
      feedback: { confirmation: flow.success, error: flow.failure },
    };
    return [id, migrated] as const;
  });
  return {
    ...project,
    version: 3,
    groups: {},
    actions: [...new Set(project.actions)].map((id) => ({ id, label: id })),
    flows: Object.fromEntries(flows),
  };
}

/** Validates the project and normalizes earlier versions to the current format. */
export function validate(value: unknown): Project {
  const input = value as
    | Project
    | Version4
    | Version3
    | Version2
    | LegacyProject;
  if (
    (input?.version !== 1 &&
      input?.version !== 2 &&
      input?.version !== 3 &&
      input?.version !== 4 &&
      input?.version !== 5) ||
    typeof input.name !== "string" ||
    (input.version === 5
      ? !isRecord(input.screens)
      : !Array.isArray(input.blocks)) ||
    !isRecord(input.flows)
  )
    throw Error("Unknown project format.");

  let project: Project;
  if (input.version === 5) {
    // A stray `blocks` key left by an earlier format is not part of version 5.
    if (Object.hasOwn(input, "blocks")) {
      const { blocks, ...rest } = input as Project & { blocks?: unknown };
      project = rest;
    } else project = input;
  } else {
    const version4: Version4 =
      input.version === 4
        ? input
        : {
            ...(input.version === 1
              ? migrate(input)
              : input.version === 2
                ? { ...input, version: 3 as const, groups: {} }
                : input),
            version: 4,
            data: {},
          };
    // A version 4 project becomes one screen named after the project.
    const { blocks, ...rest } = version4;
    project = {
      ...rest,
      version: 5,
      screens: { main: { label: rest.name, blocks } },
    };
  }
  if (project.presentation !== undefined && project.presentation !== "showcase")
    throw Error("Unknown project presentation.");
  if (
    !Array.isArray(project.actions) ||
    !project.actions.every(
      (action) =>
        action &&
        typeof action.id === "string" &&
        typeof action.label === "string" &&
        (action.entry === undefined || isEntry(action.entry)),
    ) ||
    new Set(project.actions.map((action) => action.id)).size !==
      project.actions.length
  )
    throw Error("Invalid project actions.");

  for (const [id, flow] of Object.entries(project.flows)) {
    if (
      !flow ||
      !project.actions.some((action) => action.id === flow.action) ||
      !isRecord(flow.connections) ||
      !isRecord(flow.feedback) ||
      typeof flow.feedback.confirmation !== "string" ||
      typeof flow.feedback.error !== "string" ||
      (flow.layout !== undefined &&
        (!isRecord(flow.layout) ||
          Object.entries(flow.layout).some(
            ([card, point]) =>
              !flowCards.includes(card as FlowCard) ||
              !isRecord(point) ||
              !Number.isFinite(point.x) ||
              !Number.isFinite(point.y),
          ))) ||
      Object.entries(flow.connections).some(
        ([output, input]) =>
          !Object.hasOwn(destinations, output) ||
          !compatible(output as Output, input),
      )
    )
      throw Error("Invalid interaction: " + id);
  }
  if (!isRecord(project.components))
    throw Error("Missing block library.");
  for (const [name, component] of Object.entries(project.components)) {
    const allowed =
      component?.type === "form" || component?.type === "entry"
        ? ["title", "button"]
        : component?.type === "text"
          ? ["title", "body"]
          : ["title"];
    if (
      !blockTypes.includes(component?.type) ||
      typeof component.label !== "string" ||
      !Array.isArray(component.editable) ||
      !component.editable.every((k) => allowed.includes(k)) ||
      (component.field !== undefined &&
        (component.type !== "form" ||
          !isRecord(component.field) ||
          typeof component.field.name !== "string" ||
          !identifier.test(component.field.name) ||
          ["name", "email", "message", "constructor"].includes(
            component.field.name,
          ) ||
          !isEntry(component.field.entry)))
    )
      throw Error("Invalid properties: " + name);
  }
  validateData(project.data);
  if (!isRecord(project.groups)) throw Error("Missing composed blocks.");
  for (const [id, group] of Object.entries(project.groups)) {
    if (
      !group ||
      typeof group.label !== "string" ||
      !group.label.trim() ||
      !Array.isArray(group.blocks) ||
      group.blocks.length < 2 ||
      (group.origin !== undefined &&
        (typeof group.origin !== "string" ||
          group.origin === id ||
          !Object.hasOwn(project.groups, group.origin) ||
          project.groups[group.origin]?.origin !== undefined))
    )
      throw Error("Invalid composed block: " + id);

    const memberIds = new Set<string>();
    for (const member of group.blocks) {
      validateIdentity(member, memberIds);
      // A browse block's detail ids would repeat with every placement of the composition.
      if (member.type === "browse")
        throw Error(
          "Invalid composed block: " +
            id +
            " · " +
            (member.title || member.id) +
            " cannot be composed",
        );
      validateBlock(project, member, memberIds);
    }
  }

  // Block identifiers are unique across screens.
  const ids = new Set<string>();
  for (const [id, screen] of Object.entries(project.screens)) {
    if (
      !screenIdentifier.test(id) ||
      !isRecord(screen) ||
      typeof screen.label !== "string" ||
      !Array.isArray(screen.blocks)
    )
      throw Error("Invalid screen: " + id);
    // The route `{ screen, record }` cannot say which of two browses a record belongs to.
    if (
      screen.blocks.filter(
        (block: Placement) => isRecord(block) && block.type === "browse",
      ).length > 1
    )
      throw Error("Invalid screen: " + id + " · one browse per screen");
    for (const block of screen.blocks) validatePlacement(project, block, ids);
  }
  const expanded = renderedBlocks(project);
  if (new Set(expanded.map((block) => block.id)).size !== expanded.length)
    throw Error("Conflicting block identifiers.");
  return project;
}

function validatePlacement(
  project: Project,
  block: Placement,
  ids: Set<string>,
) {
  validateIdentity(block, ids);
  if (block.type !== "group") {
    validateBlock(project, block, ids);
    return;
  }
  if (
    typeof block.group !== "string" ||
    !Object.hasOwn(project.groups, block.group)
  )
    throw Error("Unknown composed block: " + block.title);
  if (block.overrides !== undefined) {
    if (!isRecord(block.overrides))
      throw Error("Invalid properties: " + block.title);
    for (const [id, values] of Object.entries(block.overrides)) {
      const member = project.groups[block.group]?.blocks.find(
        (part) => part.id === id,
      );
      if (
        !member ||
        !isRecord(values) ||
        Object.entries(values).some(
          ([key, value]) =>
            !project.components[member.component]?.editable.includes(key) ||
            typeof value !== "string",
        )
      )
        throw Error("Invalid properties: " + block.title + " · " + id);
    }
  }
}

function validateData(data: Project["data"]) {
  if (!isRecord(data)) throw Error("Invalid data model.");
  for (const [type, object] of Object.entries(data)) {
    if (
      !identifier.test(type) ||
      !isRecord(object) ||
      typeof object.label !== "string" ||
      !isRecord(object.fields)
    )
      throw Error("Invalid data object: " + type);
    for (const [key, field] of Object.entries(object.fields)) {
      const where = type + " · " + key;
      if (!identifier.test(key))
        throw Error("Invalid field key: " + where);
      if (
        !isRecord(field) ||
        typeof field.label !== "string" ||
        !fieldTypes.includes(field.type) ||
        (field.required !== undefined && typeof field.required !== "boolean")
      )
        throw Error("Invalid field: " + where);
      if (field.type !== "choice") {
        if (field.options !== undefined)
          throw Error("Invalid field options: " + where);
      } else if (
        !Array.isArray(field.options) ||
        field.options.length === 0 ||
        !field.options.every((o) => typeof o === "string") ||
        new Set(field.options).size !== field.options.length
      )
        throw Error("Invalid field options: " + where);
      if (field.type !== "link") {
        if (field.object !== undefined)
          throw Error("Invalid link: " + where);
      } else if (typeof field.object !== "string")
        throw Error("Invalid link: " + where);
      // An object that a link points to cannot be removed.
      else if (!Object.hasOwn(data, field.object))
        throw Error("Unknown link target: " + where + " → " + field.object);
    }
    if (
      object.title !== undefined &&
      (typeof object.title !== "string" ||
        !Object.hasOwn(object.fields, object.title) ||
        object.fields[object.title].type === "link")
    )
      throw Error("Invalid title: " + object.label + " · " + object.title);
  }
}

function validateIdentity(block: Placement, ids: Set<string>) {
  if (
    !block ||
    typeof block.id !== "string" ||
    !block.id ||
    typeof block.title !== "string"
  )
    throw Error("Invalid block identifier or heading.");
  if (ids.has(block.id)) throw Error("Duplicate block identifier: " + block.id);
  ids.add(block.id);
}

function dataObject(project: Project, key: unknown): DataObject | undefined {
  return typeof key === "string" && Object.hasOwn(project.data, key)
    ? project.data[key]
    : undefined;
}

/** Whether `keys` names distinct fields of `object`, at least one. */
function fieldKeys(object: DataObject, keys: unknown): keys is string[] {
  return (
    Array.isArray(keys) &&
    keys.length > 0 &&
    new Set(keys).size === keys.length &&
    keys.every(
      (key) => typeof key === "string" && Object.hasOwn(object.fields, key),
    )
  );
}

/** Whether the field `key` of `object` is a link to the object `target`. */
function linksTo(object: DataObject, key: unknown, target: string): boolean {
  return (
    typeof key === "string" &&
    Object.hasOwn(object.fields, key) &&
    object.fields[key].type === "link" &&
    object.fields[key].object === target
  );
}

function listOptions(object: DataObject, options: ListOptions): boolean {
  const { filter, search, sort } = options;
  return (
    (filter === undefined ||
      (typeof filter === "string" &&
        Object.hasOwn(object.fields, filter) &&
        object.fields[filter].type === "choice")) &&
    (search === undefined || typeof search === "boolean") &&
    (sort === undefined ||
      (isRecord(sort) &&
        typeof sort.field === "string" &&
        (sort.field === "created" ||
          (Object.hasOwn(object.fields, sort.field) &&
            object.fields[sort.field].type !== "link")) &&
        (sort.direction === "asc" || sort.direction === "desc")))
  );
}

/** Whether a screen holds a browse block over `object` (browses cannot be composed). */
function screenBrowses(project: Project, screen: string, object: string) {
  const target = Object.hasOwn(project.screens, screen)
    ? project.screens[screen]
    : undefined;
  // Called while screens are still being validated: read them defensively.
  return (
    isRecord(target) &&
    Array.isArray(target.blocks) &&
    target.blocks.some(
      (block: Placement) =>
        isRecord(block) && block.type === "browse" && block.object === object,
    )
  );
}

/** The first screen holding a `browse` block over `object`. */
export function browseScreen(
  project: Project,
  object: string,
): string | undefined {
  return Object.keys(project.screens).find((screen) =>
    screenBrowses(project, screen, object),
  );
}

/**
 * Checks one block. `ids` collects the identifiers of detail blocks; `browsed` is the object of
 * the browse block whose detail holds this block, if any.
 */
function validateBlock(
  project: Project,
  block: Block,
  ids: Set<string>,
  browsed?: string,
) {
  if (
    typeof block.component !== "string" ||
    !Object.hasOwn(project.components, block.component) ||
    project.components[block.component]?.type !== block.type ||
    (block.source !== undefined && typeof block.source !== "string")
  )
    throw Error("Unknown component: " + block.id);
  if (block.type === "text" && typeof block.body === "string") return;
  if (block.type === "form") {
    if (
      typeof block.button === "string" &&
      typeof block.flow === "string" &&
      Object.hasOwn(project.flows, block.flow)
    )
      return;
    throw Error("Invalid connection: " + block.id);
  }
  if (block.type === "text") throw Error("Invalid connection: " + block.id);

  const name = block.title || block.id;
  // Record, related and linked entry blocks show the record selected in a browse block.
  if (
    browsed === undefined &&
    (block.type === "record" ||
      block.type === "related" ||
      (block.type === "entry" && block.link !== undefined))
  )
    throw Error("Invalid detail: " + name + " · only inside a browse block");
  const object = dataObject(project, block.object);
  const keys =
    block.type === "entry" || block.type === "record"
      ? block.fields
      : block.columns;
  if (!object || !fieldKeys(object, keys))
    throw Error("Invalid data connection: " + name);

  if (block.type === "list" || block.type === "browse") {
    if (!listOptions(object, block))
      throw Error("Invalid list options: " + name);
    if (
      block.type === "list" &&
      block.opens !== undefined &&
      (typeof block.opens !== "string" ||
        !screenBrowses(project, block.opens, block.object))
    )
      throw Error("Invalid screen link: " + name + " → " + String(block.opens));
    if (block.type === "browse") {
      if (!Array.isArray(block.detail))
        throw Error("Invalid detail: " + name);
      for (const member of block.detail) {
        validateIdentity(member, ids);
        if (!detailTypes.includes(member.type))
          throw Error("Invalid detail: " + (member.title || member.id));
        validateBlock(project, member, ids, block.object);
      }
    }
    return;
  }
  if (block.type === "record") {
    if (
      block.via === undefined
        ? block.object !== browsed
        : !linksTo(project.data[browsed!], block.via, block.object)
    )
      throw Error("Invalid data connection: " + name);
    return;
  }
  if (block.type === "related") {
    if (
      !linksTo(object, block.link, browsed!) ||
      (block.display !== "table" && block.display !== "stack")
    )
      throw Error("Invalid data connection: " + name);
    return;
  }
  if (
    typeof block.button !== "string" ||
    typeof block.confirmation !== "string" ||
    (block.link !== undefined &&
      (!linksTo(object, block.link, browsed!) || keys.includes(block.link)))
  )
    throw Error("Invalid data connection: " + name);
  // An entry that leaves out a required field could never be submitted; its link is filled for it.
  for (const [key, field] of Object.entries(object.fields))
    if (field.required && key !== block.link && !keys.includes(key))
      throw Error(
        "Invalid data connection: " + name + " · " + field.label + " is required",
      );
}

/** Resolves the sections of a composition with the placement's overrides. */
export function groupMembers(project: Project, block: GroupBlock): Block[] {
  const group = project.groups[block.group];
  if (!group) throw Error("Unknown composed block: " + block.title);
  return group.blocks.map((member) => ({
    ...member,
    ...(block.overrides && Object.hasOwn(block.overrides, member.id)
      ? block.overrides[member.id]
      : {}),
  }));
}

/** Resolves the sections rendered by a simple or composed placement. */
export function placementBlocks(
  project: Project,
  placement: Placement,
): Block[] {
  if (placement.type !== "group") return [placement];
  return groupMembers(project, placement).map((member) => ({
    ...member,
    id: JSON.stringify([placement.id, member.id]),
  }));
}

/** Returns the placements of one screen, in render order. */
export function screenPlacements(project: Project, screen: string): Placement[] {
  if (!Object.hasOwn(project.screens, screen))
    throw Error("Unknown screen: " + screen);
  return project.screens[screen].blocks;
}

/**
 * Returns the rendered sections of every screen, in screen order then placement order. A browse
 * block is followed by its detail blocks.
 */
export function renderedBlocks(project: Project): Block[] {
  return Object.values(project.screens).flatMap((screen) =>
    screen.blocks.flatMap((placement) =>
      placementBlocks(project, placement).flatMap((block) =>
        block.type === "browse" ? [block, ...block.detail] : [block],
      ),
    ),
  );
}

/** Checks that the interactions of the forms in use have all their connections. */
export function validatePublication(project: Project): Project {
  for (const block of renderedBlocks(project)) {
    if (block.type !== "form") continue;
    const flow = project.flows[block.flow];
    if (!flow) throw Error("Invalid connection: " + block.id);
    const [missing] = missingOutputs(flow);
    if (missing) {
      const action = project.actions.find(
        (action) => action.id === flow.action,
      )!;
      throw Error(
        (block.title || block.id) +
          " · " +
          connectionIssue(missing, action.label),
      );
    }
  }
  return project;
}

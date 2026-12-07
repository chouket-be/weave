import { mkdir, readdir, stat } from "node:fs/promises";
import { join } from "node:path";

function validSlug(slug) {
  return (
    typeof slug === "string" &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) &&
    slug.length <= 64 &&
    !["edit", "api", "assets", "pages"].includes(slug)
  );
}

export function pageStorage(root) {
  const pages = join(root, "pages");
  function directory(slug) {
    if (!slug) return root;
    if (!validSlug(slug)) throw Error("Invalid page address.");
    return join(pages, slug);
  }
  return {
    file(slug, kind) {
      return join(directory(slug), kind + ".json");
    },
    async exists(slug) {
      if (!slug) return true;
      if (!validSlug(slug)) return false;
      try {
        return (await stat(directory(slug))).isDirectory();
      } catch (error) {
        if (error.code === "ENOENT") return false;
        throw error;
      }
    },
    async list() {
      const entries = await readdir(pages, { withFileTypes: true }).catch(
        (error) => {
          if (error.code === "ENOENT") return [];
          throw error;
        },
      );
      return [
        "",
        ...entries
          .filter((entry) => entry.isDirectory() && validSlug(entry.name))
          .map((entry) => entry.name)
          .sort(),
      ];
    },
    async create(slug) {
      if (!validSlug(slug))
        throw Error("Choose an address such as “callback-request”.");
      await mkdir(pages, { recursive: true });
      try {
        await mkdir(directory(slug));
      } catch (error) {
        if (error.code === "EEXIST")
          throw Error("This page address already exists.");
        throw error;
      }
    },
  };
}

export function sitePlacements(template, incoming) {
  const sources = [
    ...template.blocks.filter((block) => block.type !== "group"),
    ...Object.values(template.groups)
      .filter((group) => !group.origin)
      .flatMap((group) => group.blocks),
  ];
  return incoming.map((instance) => {
    if (instance.type === "group") {
      if (!Object.hasOwn(template.groups, instance.group))
        throw Error("Composed block unavailable: " + instance.title);
      const group = template.groups[instance.group];
      const overrides = Object.fromEntries(
        group.blocks.flatMap((member) => {
          const previous = instance.overrides?.[member.id];
          if (!previous || !Object.hasOwn(instance.overrides, member.id))
            return [];
          const values = Object.entries(previous).filter(([key]) =>
            template.components[member.component].editable.includes(key),
          );
          return values.length ? [[member.id, Object.fromEntries(values)]] : [];
        }),
      );
      return {
        type: "group",
        id: instance.id,
        group: instance.group,
        title: group.label,
        overrides,
      };
    }
    const base = sources.find(
      (block) =>
        block.component === instance.component &&
        (instance.source === undefined || block.id === instance.source),
    );
    if (!base) throw Error("Component unavailable: " + instance.title);
    const block = { ...base, id: instance.id, source: base.id };
    for (const key of template.components[base.component].editable)
      block[key] = instance[key];
    return block;
  });
}

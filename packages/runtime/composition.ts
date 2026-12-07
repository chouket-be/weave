import type { Block, GroupBlock, Project } from "./project.ts";

export function composeBlocks(
  project: Project,
  ids: ReadonlySet<string>,
  label: string,
) {
  const members = project.blocks.filter(
    (block): block is Block => block.type !== "group" && ids.has(block.id),
  );
  if (members.length < 2 || !label.trim())
    throw Error("Select two blocks and name the group.");

  const group = crypto.randomUUID();
  const placement: GroupBlock = {
    type: "group",
    id: crypto.randomUUID(),
    group,
    title: label.trim(),
  };
  project.groups[group] = { label: placement.title, blocks: members };
  const index = project.blocks.indexOf(members[0]);
  project.blocks = project.blocks.filter(
    (block) => block.type === "group" || !ids.has(block.id),
  );
  project.blocks.splice(index, 0, placement);
  return placement;
}

export function detachGroup(
  project: Project,
  placement: GroupBlock,
  label: string,
) {
  const id = crypto.randomUUID();
  const variant = structuredClone(project.groups[placement.group]);
  variant.origin ??= placement.group;
  variant.label = label.trim();
  const flows = new Map<string, string>();
  for (const member of variant.blocks) {
    if (member.type !== "form") continue;
    let flow = flows.get(member.flow);
    if (!flow) {
      flow = crypto.randomUUID();
      project.flows[flow] = structuredClone(project.flows[member.flow]);
      flows.set(member.flow, flow);
    }
    member.flow = flow;
  }
  project.groups[id] = variant;
  placement.group = id;
  placement.title = variant.label;
}

import type { Block, GroupBlock, Project, Screen } from "./project.ts";

function screenOf(project: Project, screen: string): Screen {
  if (!Object.hasOwn(project.screens, screen))
    throw Error("Unknown screen: " + screen);
  return project.screens[screen];
}

export function composeBlocks(
  project: Project,
  screen: string,
  ids: ReadonlySet<string>,
  label: string,
) {
  const target = screenOf(project, screen);
  const members = target.blocks.filter(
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
  const index = target.blocks.indexOf(members[0]);
  target.blocks = target.blocks.filter(
    (block) => block.type === "group" || !ids.has(block.id),
  );
  target.blocks.splice(index, 0, placement);
  return placement;
}

export function detachGroup(
  project: Project,
  screen: string,
  placement: GroupBlock,
  label: string,
) {
  // The caller may hold a copy: the placement detached is the one on the screen with this id.
  const target = screenOf(project, screen).blocks.find(
    (block): block is GroupBlock =>
      block.type === "group" && block.id === placement.id,
  );
  if (!target)
    throw Error("Unknown placement on screen " + screen + ": " + placement.title);
  const id = crypto.randomUUID();
  const variant = structuredClone(project.groups[target.group]);
  variant.origin ??= target.group;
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
  target.group = id;
  target.title = variant.label;
}

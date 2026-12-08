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
  if (!screenOf(project, screen).blocks.includes(placement))
    throw Error("Unknown placement on screen " + screen + ": " + placement.title);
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

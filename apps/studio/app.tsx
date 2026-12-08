import React, { useEffect, useState, type MouseEvent } from "react";
import { createRoot } from "react-dom/client";
import starterData from "../../templates/contact-page/weave.json";
import { BlockDrag, type PlacementDrop } from "./BlockDrag";
import { InteractionCanvas } from "./InteractionCanvas";
import { ComposeBlocks, GroupControls } from "./BlockComposition";
import { editAddress, pageLabel, SitePages, type SitePage } from "./SitePages";
import { composeBlocks, detachGroup } from "../../packages/runtime/composition";
import editorIcon from "@chouket/weave-brand/weave/weave-studio-icon.svg?no-inline";
import { Page } from "@chouket/weave-ui";
import "@chouket/weave-ui/foundation.css";
import "@chouket/weave-ui/styles.css";
import "@chouket/weave-ui/studio.css";
import {
  Button,
  Checkbox,
  Confirm,
  Field,
  Form,
  Inline,
  Input,
  ListRowButton,
  Notice,
  PageHead,
  Section,
  Select,
  Stack,
  Switch,
  Text,
  Textarea,
  ViewSwitcher,
} from "@chouket/weave-ui/components";
import { StudioWorkspace } from "@chouket/weave-ui/studio";
import {
  groupMembers,
  renderedBlocks,
  validate,
  type ComponentCode,
  type DisplayProperty,
  type GroupBlock,
  type Placement,
  type Project,
} from "../../packages/runtime/project";
import "../../packages/ui/theme.css";
import "./style.css";

const starter = validate(starterData);
const phonePreviewLabel = "Phone preview";
const desktop = window.studio;
const site = location.pathname === "/edit";
const publicPage = !site && !import.meta.env.DEV && !desktop;
if (!publicPage) {
  const icon = document.createElement("link");
  icon.rel = "icon";
  icon.type = "image/svg+xml";
  icon.href = editorIcon;
  document.head.append(icon);
}
const slug = site
  ? new URLSearchParams(location.search).get("page") || ""
  : publicPage
    ? location.pathname.slice(1)
    : "";
const pageQuery = slug ? "?page=" + encodeURIComponent(slug) : "";

async function api(path: string, project?: object) {
  const response = await fetch(
    "/api/" + path + pageQuery,
    project
      ? {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(project),
        }
      : {},
  );
  if (!response.ok) {
    const details = await response.json().catch(() => null);
    throw Error(
      details?.error ||
        "The operation failed. Your changes are still here.",
    );
  }
  return response.json();
}
function interactionLabel(project: Project, id: string) {
  const members = Object.values(project.groups)
    .filter((group) =>
      group.blocks.some((block) => block.type === "form" && block.flow === id),
    )
    .map((group) => group.label);
  const owners = project.blocks
    .filter((block) => block.type === "form" && block.flow === id)
    .map((block) => block.title);
  const label = [...members, ...owners].join(", ");
  if (/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id))
    return label || "Interaction without a section";
  return label ? label + " · " + id : id;
}

function App() {
  const [project, setProject] = useState<Project | null>(null);
  const [library, setLibrary] = useState<Project>(starter);
  const [selected, setSelected] = useState("");
  const [memberId, setMemberId] = useState("");
  const [pages, setPages] = useState<SitePage[]>([]);
  function select(id: string) {
    if (selected !== id) {
      setMemberId("");
      setSelected(id);
    }
  }
  const [view, setView] = useState("Interface");
  const [phone, setPhone] = useState(false);
  const [fail, setFail] = useState(false);
  const [status, setStatus] = useState("");
  const [errorStatus, setErrorStatus] = useState(false);
  const [flowName, setFlowName] = useState("");
  const [savedProject, setSavedProject] = useState<Project | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [openSaveError, setOpenSaveError] = useState(false);
  const [components, setComponents] = useState<ComponentCode>({});
  const [revision, setRevision] = useState<string | null>(null);
  const dirty = project !== savedProject;
  async function run(work: () => Promise<void>) {
    setErrorStatus(false);
    try {
      await work();
    } catch (e) {
      setErrorStatus(true);
      setStatus(e instanceof Error ? e.message : String(e));
    }
  }
  async function runBusy(work: () => Promise<void>) {
    setBusy(true);
    try {
      await run(work);
    } finally {
      setBusy(false);
    }
  }
  function load(value: Project) {
    const p = validate(value);
    setProject(p);
    setComponents({});
    setSavedProject(p);
    if (!site) setLibrary(p);
    setSelected(p.blocks[0]?.id || "");
    setMemberId("");
    setStatus("");
  }
  useEffect(() => {
    if (site || publicPage)
      void run(async () => {
        if (site) {
          const template = await api("template");
          setLibrary(template);
          load(await api("draft"));
          setPages(await api("pages"));
          if (
            Object.values(template.components as Project["components"]).some(
              (component) => component.field,
            )
          )
            setComponents(await api("components"));
        } else {
          const page = await api("published-page");
          load(page.project);
          setComponents(page.components);
          setRevision(page.revision);
        }
      });
    else if (!desktop) load(starter);
  }, []);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  useEffect(() => {
    if (!site && view === "Interface") {
      document
        .querySelector('.studio-stage .canvas [data-selected="true"]')
        ?.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  }, [selected, view]);

  function change(edit: (p: Project) => void) {
    const next = structuredClone(project!);
    edit(next);
    setProject(next);
    setErrorStatus(false);
    setStatus("");
  }
  async function save(publish = false) {
    const draft = validate(project);
    if (site) {
      const saved = validate(
        (await api(publish ? "publish" : "draft", draft)).project,
      );
      setProject((current) => (current === draft ? saved : current));
      setSavedProject(saved);
      if (publish) setPages(await api("pages"));
    } else {
      await desktop!.save(draft);
      setSavedProject(draft);
    }
    setStatus(publish ? "Page published." : "Draft saved.");
  }
  async function submit(
    action: string,
    data: Record<string, FormDataEntryValue>,
    blockId: string,
  ) {
    if (publicPage) {
      const result = await fetch("/api/action" + pageQuery, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action, blockId, data, revision }),
      });
      if (!result.ok) throw Error();
    } else if (fail) throw Error();
  }
  const placement = project?.blocks.find((block) => block.id === selected);
  const group = placement?.type === "group" ? placement : undefined;
  const members = group ? groupMembers(project!, group) : [];
  const block =
    placement?.type === "group"
      ? members.find((member) => member.id === memberId) || members[0]
      : placement;
  const flow = block?.type === "form" ? project!.flows[block.flow] : null;
  const groupLibrary = site ? library.groups : project?.groups || {};
  const definition = group && project!.groups[group.group];
  const family = definition?.origin || group?.group;
  const variants = Object.entries(groupLibrary)
    .filter(([id, item]) => (item.origin || id) === family)
    .map(([id, item]): [string, string] => [id, item.label]);
  if (group && definition && !variants.some(([id]) => id === group.group))
    variants.unshift([group.group, definition.label]);

  function groupPlacement(p: Project) {
    return p.blocks.find(
      (candidate) => candidate.id === selected,
    ) as GroupBlock;
  }

  function editBlock(p: Project) {
    if (group)
      return p.groups[group.group].blocks.find(
        (member) => member.id === block!.id,
      )!;
    return p.blocks.find((candidate) => candidate.id === selected)!;
  }

  function setProperty(key: DisplayProperty, value: string) {
    change((p) => {
      if (site && group) {
        const placement = groupPlacement(p);
        placement.overrides = {
          ...placement.overrides,
          [block!.id]: { ...placement.overrides?.[block!.id], [key]: value },
        };
      } else {
        Object.assign(editBlock(p), { [key]: value });
      }
    });
  }

  function importLibrary(p: Project) {
    p.flows = { ...library.flows, ...p.flows };
    if (!site) return;
    p.groups = { ...library.groups, ...p.groups };
    p.components = { ...library.components, ...p.components };
    p.actions = [
      ...library.actions.filter(
        (action) => !p.actions.some((existing) => existing.id === action.id),
      ),
      ...p.actions,
    ];
  }

  function switchVariant(id: string) {
    change((p) => {
      importLibrary(p);
      const placement = groupPlacement(p);
      placement.group = id;
      placement.title = p.groups[id].label;
    });
  }
  function insertPlacement(
    blocks: Placement[],
    placement: Placement,
    drop: PlacementDrop,
  ) {
    const target = drop
      ? blocks.findIndex((block) => block.id === drop.id)
      : -1;
    const index = target < 0 ? blocks.length : target + Number(drop?.after);
    blocks.splice(index, 0, placement);
  }

  function addPlacement(placement: Placement, drop: PlacementDrop) {
    const id = crypto.randomUUID();
    change((p) => {
      importLibrary(p);
      insertPlacement(p.blocks, { ...placement, id }, drop);
    });
    select(id);
  }

  function movePlacement(id: string, drop: PlacementDrop) {
    if (!project || drop?.id === id) return;
    const placement = project.blocks.find((block) => block.id === id);
    if (!placement) return;
    const blocks = project.blocks.filter((block) => block !== placement);
    insertPlacement(blocks, placement, drop);
    if (blocks.every((block, index) => block === project.blocks[index])) return;
    change((p) => {
      p.blocks = blocks;
    });
    select(id);
  }

  const openProject = (saveFirst = false) =>
    runBusy(async () => {
      setOpenSaveError(false);
      if (saveFirst) {
        try {
          await save();
        } catch {
          setOpenSaveError(true);
          return;
        }
      }
      try {
        const value = await desktop!.open();
        if (value) load(value);
      } finally {
        setConfirmOpen(false);
      }
    });
  function open(event: MouseEvent<HTMLButtonElement>) {
    if (dirty) {
      event.currentTarget.focus();
      setOpenSaveError(false);
      setConfirmOpen(true);
    } else {
      void openProject();
    }
  }
  const editingPage = view === "Interface" && !publicPage;
  function placementHandle(placement: Placement) {
    return (
      <BlockDrag
        label={placement.title || placement.id}
        onDrop={(drop) => movePlacement(placement.id, drop)}
      />
    );
  }
  const canvas = project && (
    <div
      className={phone ? "canvas phone" : "canvas"}
      data-placement-zone={editingPage ? "" : undefined}
    >
      <Page
        project={project}
        showcaseHeading={publicPage ? 1 : 2}
        components={components}
        submit={submit}
        selected={editingPage ? selected : undefined}
        onSelect={editingPage ? select : undefined}
        placementHandle={editingPage ? placementHandle : undefined}
      />
    </div>
  );
  if (publicPage)
    return (
      <main className="ck-ui published-page">
        <Stack>
          {project && !project.presentation && (
            <PageHead title={project.name} editorial />
          )}
          {status && (
            <Notice role="alert" tone="danger">
              {status}
            </Notice>
          )}
          {canvas}
        </Stack>
      </main>
    );
  const toolbar = (
    <>
      {desktop && project && (
        <Button disabled={busy} onClick={open}>
          Open project
        </Button>
      )}
      {desktop &&
        project &&
        Object.values(project.components).some(
          (component) => component.field,
        ) && (
          <Button
            disabled={busy}
            onClick={() =>
              runBusy(async () => {
                const approved = await desktop.approve();
                if (approved) {
                  setComponents(approved);
                  setStatus("Project code loaded.");
                }
              })
            }
          >
            Load project code
          </Button>
        )}
      {project && (site || desktop) && (
        <Button
          tone={site ? "secondary" : "primary"}
          disabled={busy}
          onClick={() => runBusy(() => save())}
        >
          Save draft
        </Button>
      )}
      {site && project && (
        <Button
          tone="primary"
          disabled={busy}
          onClick={() => runBusy(() => save(true))}
        >
          Publish this page
        </Button>
      )}
    </>
  );

  const sections = project && (
    <Section title="Sections">
      <div className="placement-list" data-placement-zone="">
        <Stack compact>
          {project.blocks.length === 0 && (
            <Text tone="muted">Add a block from the library.</Text>
          )}
          {project.blocks.map((placement) => (
            <div
              className="placement-row"
              key={placement.id}
              data-placement-drop={placement.id}
            >
              <ListRowButton
                title={placement.title || placement.id}
                pressed={selected === placement.id}
                onClick={() => select(placement.id)}
              />
              {placementHandle(placement)}
            </div>
          ))}
        </Stack>
      </div>
      {desktop && (
        <ComposeBlocks
          key={library.name + selected}
          project={project}
          compose={(ids, label) => {
            const next = structuredClone(project);
            const placement = composeBlocks(next, ids, label);
            setProject(next);
            select(placement.id);
            setStatus("");
          }}
        />
      )}
      <Section title="Add a block" level={3}>
        <Stack compact>
          {library.blocks.flatMap((base) => {
            if (base.type === "group") return [];
            const duplicates =
              site &&
              library.blocks.filter(
                (item) =>
                  item.type !== "group" && item.component === base.component,
              ).length > 1;
            const label =
              library.components[base.component].label +
              (duplicates ? " · " + base.title : "");
            const placement = site ? { ...base, source: base.id } : base;
            return (
              <div className="placement-row" key={base.id}>
                <Button onClick={() => addPlacement(placement, null)}>
                  {label}
                </Button>
                <BlockDrag
                  label={label}
                  onDrop={(drop) => addPlacement(placement, drop)}
                />
              </div>
            );
          })}
          {Object.entries(groupLibrary).map(([group, definition]) => {
            const placement = {
              id: group,
              type: "group" as const,
              group,
              title: definition.label,
            };
            return (
              <div className="placement-row" key={group}>
                <Button onClick={() => addPlacement(placement, null)}>
                  {definition.label}
                </Button>
                <BlockDrag
                  label={definition.label}
                  onDrop={(drop) => addPlacement(placement, drop)}
                />
              </div>
            );
          })}
        </Stack>
      </Section>
    </Section>
  );

  const inspector = project && (
    <>
      {group && block && view !== "Preview" && (
        <GroupControls
          key={group.id}
          project={project}
          placement={group}
          members={members}
          memberId={block.id}
          editMember={setMemberId}
          detach={
            desktop
              ? (label) =>
                  change((p) => detachGroup(p, groupPlacement(p), label))
              : undefined
          }
          variants={variants}
          switchVariant={switchVariant}
          publishedPages={pages
            .filter((page) => page.groups.includes(group.group))
            .map((page) => pageLabel(page.slug))}
        />
      )}
      {view === "Interface" && block && (
        <Section title="Properties">
          {Object.keys(block)
            .filter((k) =>
              (site
                ? project.components[block.component].editable
                : ["body", "title", "button"]
              ).includes(k),
            )
            .map((k) => (
              <Field
                key={k}
                label={{ body: "Text", title: "Heading", button: "Button" }[k]}
              >
                {k === "body" ? (
                  <Textarea
                    rows={3}
                    value={Object.getOwnPropertyDescriptor(block, k)?.value}
                    onChange={(e) => setProperty("body", e.target.value)}
                  />
                ) : (
                  <Input
                    value={Object.getOwnPropertyDescriptor(block, k)?.value}
                    onChange={(e) =>
                      setProperty(k as DisplayProperty, e.target.value)
                    }
                  />
                )}
              </Field>
            ))}
          <Inline>
            {[-1, 1].map((delta) => {
              const index = project.blocks.indexOf(placement!);
              const target = project.blocks[index + delta];
              return (
                <Button
                  key={delta}
                  disabled={!target}
                  onClick={() =>
                    movePlacement(selected, { id: target.id, after: delta > 0 })
                  }
                >
                  {delta < 0 ? "Move up" : "Move down"}
                </Button>
              );
            })}
          </Inline>
        </Section>
      )}

      {view === "Interactions" && flow && block?.type === "form" && (
        <Section title="Interaction">
          {project.actions.length > 1 && (
            <Field label="Action to run">
              <Select
                value={flow.action}
                options={project.actions.map(({ id, label }) => ({
                  value: id,
                  label,
                }))}
                onChange={(event) => {
                  const action = event.target.value;
                  change((p) => {
                    p.flows[block.flow].action = action;
                  });
                }}
              />
            </Field>
          )}
          <Field label="Shared interaction">
            <Select
              value={block.flow}
              options={Object.keys(project.flows).map((id) => ({
                value: id,
                label: interactionLabel(project, id),
              }))}
              onChange={(e) =>
                change((p) => {
                  Object.assign(editBlock(p), {
                    flow: e.target.value,
                  });
                })
              }
            />
          </Field>
          <Text tone="muted">
            Used by{" "}
            {renderedBlocks(project)
              .filter((b) => b.type === "form" && b.flow === block.flow)
              .map((b) => b.title)
              .join(", ")}
          </Text>
          <Button
            onClick={() =>
              change((p) => {
                const id = crypto.randomUUID();
                p.flows[id] = structuredClone(flow);
                Object.assign(editBlock(p), { flow: id });
              })
            }
          >
            Detach a variant
          </Button>
          <Form
            onSubmit={(event) => {
              event.preventDefault();
              const id = flowName.trim();
              if (
                !id ||
                Object.hasOwn(project.flows, id) ||
                id in Object.prototype
              ) {
                setStatus("Choose a unique name.");
                return;
              }
              change((p) => {
                p.flows[id] = structuredClone(flow);
                Object.assign(editBlock(p), { flow: id });
              });
              setFlowName("");
            }}
          >
            <Field label="Reusable block name">
              <Input
                value={flowName}
                onChange={(event) => setFlowName(event.target.value)}
                required
              />
            </Field>
            <Button type="submit">Group this sequence</Button>
          </Form>
        </Section>
      )}
    </>
  );

  const content = project && (
    <>
      {view === "Interactions" ? (
        flow && block?.type === "form" ? (
          <InteractionCanvas
            key={block.id + ":" + block.flow}
            flow={flow}
            actions={project.actions}
            edit={(update) => change((p) => update(p.flows[block.flow]))}
          />
        ) : (
          <Notice>Select a form.</Notice>
        )
      ) : (
        <>
          <Inline>
            <Field label={phonePreviewLabel} inline>
              <Switch
                label={phonePreviewLabel}
                checked={phone}
                onCheckedChange={setPhone}
              />
            </Field>
            {view === "Preview" && !site && (
              <Checkbox
                label="Simulate a failure"
                checked={fail}
                onChange={(e) => setFail(e.target.checked)}
              />
            )}
          </Inline>
          {canvas}
        </>
      )}
    </>
  );

  const views = (
    <ViewSwitcher
      label="Work views"
      items={
        site ? ["Interface", "Preview"] : ["Interface", "Interactions", "Preview"]
      }
      value={view}
      onChange={setView}
    />
  );

  if (site && !project) {
    return (
      <main className="ck-ui published-page">
        <Stack>
          <PageHead title="Site editor" editorial />
          <Notice
            role={errorStatus ? "alert" : "status"}
            tone={errorStatus ? "danger" : "neutral"}
          >
            {status || "Loading the page…"}
          </Notice>
        </Stack>
      </main>
    );
  }

  const saved =
    status === "Draft saved." || status === "Page published.";
  return (
    <StudioWorkspace
      title={site ? "Site editor" : undefined}
      name={project ? project.name || "Weave project" : undefined}
      actions={toolbar}
      emptyAction={
        <Button tone="primary" disabled={busy} onClick={open}>
          Open project
        </Button>
      }
      status={saved ? status : dirty ? "Unsaved changes" : ""}
      tone={dirty && !saved ? "warning" : "success"}
      message={
        status && !saved
          ? {
              text: status,
              tone: errorStatus ? "danger" : "neutral",
              role: site ? "status" : undefined,
            }
          : undefined
      }
      context={
        site && (
          <SitePages
            pages={pages}
            slug={slug}
            create={(name) => {
              void run(async () => {
                if (dirty && !confirm("Leave this page without saving?"))
                  return;
                const page = await api("pages", { slug: name });
                location.assign(editAddress(page.slug));
              });
            }}
          />
        )
      }
      views={views}
      sections={sections}
      content={content}
      inspector={block && view !== "Preview" ? inspector : null}
    >
      {desktop && (
        <Confirm
          open={confirmOpen}
          heading="Open another project?"
          description="This project has unsaved changes."
          cancelLabel="Cancel"
          onDismiss={() => setConfirmOpen(false)}
          pending={busy}
          alternative={{
            label: "Open without saving",
            tone: "danger",
            onSelect: () => openProject(),
          }}
          action={{
            label: "Save and open",
            onSelect: () => openProject(true),
          }}
        >
          {openSaveError && (
            <Notice role="alert" tone="danger">
              Could not save. Your changes are still here.
            </Notice>
          )}
        </Confirm>
      )}
    </StudioWorkspace>
  );
}
createRoot(document.getElementById("root")!).render(<App />);

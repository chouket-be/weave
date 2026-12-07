import http from "node:http";
import { mkdir, readFile } from "node:fs/promises";
import { resolve, extname, basename, join } from "node:path";
import { randomUUID } from "node:crypto";
import {
  readJson,
  readProject,
  saveJson,
  saveProject,
} from "../../packages/runtime/files.mjs";
import {
  compileEntries,
  componentEntries,
} from "../../packages/runtime/extensions.mjs";
import { deliverRequest } from "./contact.mjs";
import { pageStorage, sitePlacements } from "./pages.mjs";
import {
  renderedBlocks,
  validate,
  validatePublication,
} from "../../packages/runtime/project.ts";

const root = resolve("dist");
const storage = resolve(process.env.WEAVE_SITE_STORAGE || ".site");
const port = Number(process.env.PORT || 4173);
let origin;
await mkdir(storage, { recursive: true });
const templateFile = resolve(
  process.env.WEAVE_PROJECT || "templates/contact-page/weave.json",
);
const trustedProject = process.env.WEAVE_TRUST_PROJECT === "1";
const initialTemplate = await readProject(templateFile);
const empty = { ...initialTemplate, blocks: [] };
const pages = pageStorage(storage);

async function draft(slug) {
  try {
    return await readProject(pages.file(slug, "draft"));
  } catch (error) {
    if (error.code === "ENOENT") return empty;
    throw error;
  }
}

async function published(slug) {
  try {
    const saved = await readJson(pages.file(slug, "published"));
    if (saved.project) {
      const project = validate(saved.project);
      const trusted = trustedProject && saved.templateFile === templateFile;
      const components = trusted ? saved.components : {};
      const actions = trusted ? saved.actions : {};
      return { project, components, actions, revision: saved.revision };
    }
    return {
      project: validate(saved),
      components: {},
      actions: {},
      revision: null,
    };
  } catch (error) {
    if (error.code === "ENOENT")
      return { project: empty, components: {}, actions: {}, revision: null };
    throw error;
  }
}

async function compilePublication(project) {
  const blocks = renderedBlocks(project);
  const componentIds = new Set(blocks.map((block) => block.component));
  const actionIds = new Set(
    blocks
      .filter((block) => block.type === "form")
      .map((block) => project.flows[block.flow].action),
  );
  const fields = componentEntries(project).filter(([id]) =>
    componentIds.has(id),
  );
  const actions = project.actions
    .filter((action) => actionIds.has(action.id) && action.entry)
    .map((action) => [action.id, action.entry]);
  if ((fields.length || actions.length) && !trustedProject)
    throw Error(
      "Allow this project's code with WEAVE_TRUST_PROJECT=1 before publishing.",
    );
  const [componentCode, actionCode] = await Promise.all([
    compileEntries(templateFile, fields),
    compileEntries(templateFile, actions),
  ]);
  return {
    project,
    templateFile,
    revision: randomUUID(),
    components: componentCode,
    actions: actionCode,
  };
}

async function body(req) {
  let length = 0;
  const parts = [];
  for await (const part of req) {
    length += part.length;
    if (length > 65536) throw Error("Size exceeded");
    parts.push(part);
  }
  return JSON.parse(Buffer.concat(parts).toString());
}
const server = http.createServer(async (req, res) => {
  function json(status, value) {
    res.writeHead(status, {
      "content-type": "application/json",
      "cache-control": "no-store",
    });
    res.end(JSON.stringify(value));
  }
  try {
    if (req.headers.host !== new URL(origin).host) return json(403, {});
    const url = new URL(req.url, origin);
    const path = url.pathname;
    const slug = url.searchParams.get("page") || "";
    if (path.startsWith("/api/") && !(await pages.exists(slug)))
      return json(404, { error: "Unknown page." });
    if (req.method === "GET") {
      if (path === "/api/pages") {
        const slugs = await pages.list();
        return json(
          200,
          await Promise.all(
            slugs.map(async (page) => {
              const { project } = await published(page);
              return {
                slug: page,
                groups: [
                  ...new Set(
                    project.blocks
                      .filter((block) => block.type === "group")
                      .map((block) => block.group),
                  ),
                ],
              };
            }),
          ),
        );
      }
      if (path === "/api/published")
        return json(200, (await published(slug)).project);
      if (path === "/api/published-page") {
        const { project, components, revision } = await published(slug);
        return json(200, { project, components, revision });
      }
      if (path === "/api/draft") return json(200, await draft(slug));
      if (path === "/api/components") {
        if (!trustedProject) return json(200, {});
        try {
          const template = await readProject(templateFile);
          return json(
            200,
            await compileEntries(templateFile, componentEntries(template)),
          );
        } catch (error) {
          return json(422, { error: error.message });
        }
      }
      if (path === "/api/template")
        return json(200, await readProject(templateFile));
      const asset =
        path.startsWith("/assets/") && /^[-\w.]+$/.test(path.slice(8));
      if (
        !asset &&
        !["/", "/edit", "/project-field.html"].includes(path) &&
        !(await pages.exists(path.slice(1)))
      )
        return json(404, {});
      const file = asset
        ? join(root, "assets", basename(path))
        : join(
            root,
            path === "/project-field.html"
              ? "project-field.html"
              : "index.html",
          );
      res.setHeader(
        "content-type",
        {
          ".js": "text/javascript",
          ".css": "text/css",
          ".html": "text/html",
          ".svg": "image/svg+xml",
          ".woff2": "font/woff2",
        }[extname(file)] || "application/octet-stream",
      );
      return res.end(await readFile(file));
    }
    if (req.method !== "POST" || req.headers.origin !== origin)
      return json(403, {});
    if (path === "/api/pages") {
      try {
        const { slug: requested } = await body(req);
        await pages.create(requested);
        return json(201, { slug: requested });
      } catch (error) {
        return json(422, { error: error.message });
      }
    }
    if (path === "/api/draft" || path === "/api/publish") {
      let editable, publication;
      try {
        const project = validate(await body(req));
        const template = await readProject(templateFile);
        editable = validate({
          ...template,
          blocks: sitePlacements(template, project.blocks),
        });
        if (path === "/api/publish")
          publication = await compilePublication(validatePublication(editable));
      } catch (error) {
        return json(422, { error: error.message });
      }
      await saveProject(pages.file(slug, "draft"), editable);
      if (publication)
        await saveJson(pages.file(slug, "published"), publication);
      return json(200, { project: editable });
    }
    if (path === "/api/action") {
      const { action, blockId, data, revision } = await body(req);
      const page = await published(slug);
      if ((revision ?? null) !== page.revision) return json(409, {});
      const block = renderedBlocks(page.project).find(
        (block) => block.id === blockId,
      );
      if (block?.type !== "form") return json(404, {});
      const flow = page.project.flows[block.flow];
      if (flow.connections.submitted !== "action" || flow.action !== action)
        return json(404, {});
      if (
        !data ||
        typeof data !== "object" ||
        Array.isArray(data) ||
        Object.values(data).some((value) => typeof value !== "string")
      )
        return json(400, {});

      try {
        const definition = page.project.actions.find(
          (item) => item.id === action,
        );
        if (definition?.entry) {
          if (!Object.hasOwn(page.actions, action)) return json(503, {});
          const code = Buffer.from(page.actions[action]).toString("base64");
          const module = await import("data:text/javascript;base64," + code);
          await module.default(Object.freeze(data), { deliverRequest });
        } else if (action === "contact.submit") {
          await deliverRequest(data);
        } else {
          return json(404, {});
        }
        return json(201, { ok: true });
      } catch (error) {
        return json(error?.status || 422, { ok: false });
      }
    }
    json(404, {});
  } catch {
    json(400, { ok: false });
  }
});
server.listen(port, "127.0.0.1", () => {
  origin = "http://127.0.0.1:" + server.address().port;
  console.log("Local Site: " + origin + " · Editor: " + origin + "/edit");
});

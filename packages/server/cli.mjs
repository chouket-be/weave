#!/usr/bin/env node
// weave-server --project <weave.json> [--data <file>] [--host <address>] [--port <n>]
// The token comes from WEAVE_TOKEN, never from the command line (it would show in the process list).
// WEAVE_TRUST_PROXY=1 trusts the HTTPS edge's X-Forwarded-Proto to mark the session cookie Secure.
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { startServer } from "./server.mjs";

const usage = "Usage: weave-server --project <weave.json> [--data <file>] [--host <address>] [--port <n>]";

try {
  const { values } = parseArgs({
    options: {
      project: { type: "string" },
      data: { type: "string" },
      host: { type: "string" },
      port: { type: "string" },
    },
  });
  if (!values.project) throw Error(usage);
  const port = values.port === undefined ? 4310 : /^\d{1,5}$/.test(values.port) ? Number(values.port) : NaN;
  if (!(port <= 65535)) throw Error("--port must be a number from 0 to 65535.");

  const server = await startServer({
    projectFile: resolve(values.project),
    dataFile: values.data === undefined ? undefined : resolve(values.data),
    token: process.env.WEAVE_TOKEN ?? "",
    host: values.host,
    port,
    trustProxy: /^(1|true|yes)$/i.test(process.env.WEAVE_TRUST_PROXY ?? ""),
  });
  console.log(`Weave server: ${server.url}`);
  const stop = () => {
    server.close().then(
      () => process.exit(0),
      (error) => {
        console.error(`weave-server: ${error.message}`);
        process.exit(1);
      },
    );
  };
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
} catch (error) {
  console.error(`weave-server: ${error instanceof Error ? error.message : error}`);
  process.exitCode = 1;
}

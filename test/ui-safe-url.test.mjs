// HostLink renders only safe link targets: relative addresses and allowed schemes.
import test from "node:test";
import assert from "node:assert/strict";
import { safeUrl } from "../packages/ui/safe-url.ts";

test("safeUrl keeps relative addresses and allowed schemes", () => {
  const kept = [
    "/docs/",
    "page.html",
    "./other.html",
    "../up.html",
    "#section",
    "?screen=main&record=abc",
    "https://example.com/a?b=c",
    "http://127.0.0.1:4310/",
    "mailto:hello@example.com",
    "tel:+3212345678",
  ];
  for (const href of kept) assert.equal(safeUrl(href), href, href);
});

test("safeUrl refuses unsafe schemes", () => {
  const refused = [
    "javascript:alert(1)",
    "JaVaScRiPt:alert(1)",
    "data:text/html,<b>hello</b>",
    "vbscript:msgbox(1)",
    "file:///etc/passwd",
  ];
  for (const href of refused) assert.equal(safeUrl(href), undefined, href);
});

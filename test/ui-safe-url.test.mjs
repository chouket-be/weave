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
    // Browsers strip leading control characters and spaces and remove tab/LF/CR anywhere
    // in a URL before reading the scheme: these are javascript:/data: URLs in disguise.
    " javascript:alert(1)",
    "\tjavascript:alert(1)",
    "\u0001javascript:alert(1)",
    "java\tscript:alert(1)",
    "java\nscript:alert(1)",
    "java\rscript:alert(1)",
    "javascript\n:alert(1)",
    "da\tta:text/html,<b>hello</b>",
  ];
  for (const href of refused) assert.equal(safeUrl(href), undefined, href);
});

test("safeUrl keeps allowed schemes even with surrounding whitespace", () => {
  assert.equal(safeUrl("  https://example.com/a  "), "  https://example.com/a  ");
});

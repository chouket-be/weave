// A record opened through the URL: SplitView with backHref takes no function, so a server can render it.
import assert from "node:assert/strict";
import test from "node:test";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SplitView } from "@chouket/weave-ui/components";

const view = (props) =>
  renderToStaticMarkup(
    h(SplitView, {
      list: h("p", null, "List"),
      listLabel: "Requests",
      detail: h("p", null, "Record"),
      detailLabel: "Request",
      detailOpen: true,
      backLabel: "Back to requests",
      ...props,
    }),
  );

test("SplitView with backHref renders its back control as a link drawn as a ghost button", () => {
  const html = view({ backHref: "/requests" });
  assert.match(html, /<a class="ck-ui-button ck-ui-split__back" data-tone="ghost" href="\/requests">Back to requests<\/a>/);
  assert.doesNotMatch(html, /<button/);
  assert.match(html, /data-detail-open="true"/);
});

test("SplitView with onBack keeps its back button", () => {
  const html = view({ onBack: () => {} });
  assert.match(html, /<button type="button" class="ck-ui-button ck-ui-split__back" data-tone="ghost">Back to requests<\/button>/);
});

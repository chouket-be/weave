import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL(`../packages/ui/${path}`, import.meta.url), "utf8");
const tokens = (css) => [...css.matchAll(/var\((--ck-[\w-]+)\)/g)].map(([, name]) => name).sort();
const ruleOf = (css, selector) => css.match(new RegExp(`${selector.replace(/[[\]().]/g, "\\$&")}\\s*\\{([^}]*)\\}`))?.[1] ?? "";

test("every Button tone has a ck-btn modifier, drawn from the same tokens", async () => {
  const [component, primitive, styles] = await Promise.all([read("static.tsx"), read("styles/components.css"), read("components.css")]);
  const type = component.match(/export function Button[\s\S]*?tone\?: ([^;]+);/)[1];
  const buttonTones = [...type.matchAll(/"([\w-]+)"/g)].map(([, tone]) => tone);
  assert.ok(buttonTones.includes("danger-fill"));
  for (const tone of buttonTones.filter((tone) => !["secondary"].includes(tone))) {
    assert.match(primitive, new RegExp(`\\.ck-btn--${tone}\\s*\\{`), `.ck-btn--${tone} is missing`);
  }
  for (const tone of ["danger", "danger-fill"]) {
    const fromComponent = tokens(ruleOf(styles, `.ck-ui .ck-ui-button[data-tone="${tone}"]`)).filter((name) => name !== "--ck-surface-raised");
    const fromPrimitive = tokens(ruleOf(primitive, `.ck-btn--${tone}`)).filter((name) => name !== "--ck-surface-raised");
    assert.deepEqual(fromPrimitive, fromComponent, `${tone} uses other tokens in the primitive`);
  }
});

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const logos = {
  vector: ["chouket", "chouket-mark"],
  weave: ["weave", "weave-ui", "weave-studio", "weave-mark"],
};
const raster = { vector: "raster", weave: "weave" };
const resolve = (path) => new URL(import.meta.resolve(`@chouket/weave-brand/${path}`));

test("the Chouket signatures are self-contained SVGs exported by the package", async () => {
  for (const name of ["chouket", "chouket-mark", "chouket-dark", "chouket-mark-dark"]) {
    const svg = await readFile(resolve(`vector/${name}.svg`), "utf8");

    assert.match(svg, /<svg [^>]+viewBox=/);
    assert.match(svg, /<title[^>]*>Chouket<\/title>/);
    assert.doesNotMatch(svg, /<(text|image|use)\b/);
  }
});

test("each logo has a dark version with the same shape, and PNG copies", async () => {
  for (const [folder, names] of Object.entries(logos)) {
    for (const name of names) {
      const light = await readFile(resolve(`${folder}/${name}.svg`), "utf8");
      const dark = await readFile(resolve(`${folder}/${name}-dark.svg`), "utf8");
      const shape = (svg) => svg.replace(/fill="#[0-9A-Fa-f]{6}"/g, "");

      assert.equal(shape(dark), shape(light), `${name}-dark.svg only changes colors`);
      assert.notEqual(dark, light, `${name}-dark.svg changes colors`);
      for (const variant of [name, `${name}-dark`]) {
        const png = await readFile(resolve(`${raster[folder]}/${variant}.png`));
        assert.equal(png.subarray(1, 4).toString(), "PNG", `${variant}.png`);
      }
    }
  }
});

test("the Chouket app icons have their SVG sources", async () => {
  for (const name of ["app-icon-dark", "app-icon-maskable"]) {
    const svg = await readFile(resolve(`vector/${name}.svg`), "utf8");
    const png = await readFile(resolve(`raster/${name}.png`));

    assert.match(svg, /viewBox="0 0 512 512"/);
    assert.equal(png.readUInt32BE(16), 512, `${name}.png width`);
    assert.equal(png.readUInt32BE(20), 512, `${name}.png height`);
  }
});

test("the adaptive favicons carry the light fills and switch to the dark ones with the browser theme", async () => {
  for (const [folder, name] of [["vector", "chouket-mark"], ["weave", "weave-mark"]]) {
    const fills = async (file) => [...(await readFile(resolve(`${folder}/${file}.svg`), "utf8")).matchAll(/fill="(#[0-9A-Fa-f]{6})"/g)].map(([, color]) => color);
    const adaptive = await readFile(resolve(`${folder}/${name}-adaptive.svg`), "utf8");
    const [light, dark] = adaptive.match(/<style>(.*?)@media \(prefers-color-scheme:dark\)\{(.*?)\}<\/style>/s).slice(1);
    const colors = (css) => [...css.matchAll(/fill:(#[0-9A-Fa-f]{6})/g)].map(([, color]) => color);

    assert.deepEqual(colors(light), await fills(name));
    assert.deepEqual(colors(dark), await fills(`${name}-dark`));
    assert.doesNotMatch(adaptive, /<(text|image|use)\b/);
  }
});

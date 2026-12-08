---
"@chouket/weave-brand": patch
---

Add `chouket-mark-adaptive.svg` and `weave-mark-adaptive.svg`: one SVG whose colours follow the browser theme. Use it as the only `rel="icon"` of a page. Chrome ignores the `media` attribute of icon links and used the last one declared, so a browser in light mode showed the dark-mode icon, invisible on a light tab strip.

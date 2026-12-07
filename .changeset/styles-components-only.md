---
"@chouket/weave-ui": minor
---

`styles.css` now holds the component and rendered-page styles only. It no longer redeclares the tokens, the `@font-face` rules and the global base (`:root`, `body`, `box-sizing`), so an application that loads both gets each rule once. Load `foundation.css` (or `@chouket/weave-tokens/tokens.css` and the fonts) before `styles.css`; an application that loaded `styles.css` alone must add it.

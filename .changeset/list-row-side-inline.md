---
"@chouket/weave-ui": patch
---

Visible change on phones: a list row keeps its side (a time, a status pill, an amount, a button) at the end of the row, on the same line, at every width, instead of moving it under the text below 900 px. The text column gives way: its lines wrap, a `clip` row keeps its ellipsis, and a long title or e-mail no longer widens the page. The side keeps its width, with no wrapping inside a time or a pill, and stays at most 45% of the row.

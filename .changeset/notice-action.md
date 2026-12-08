---
"@chouket/weave-ui": minor
---

Add `NoticeAction`, the one action of a `Notice` (such as "Undo" after moving an item to a bin). It takes the focus when it appears, stays busy and disabled while an async `onAction` runs, and takes its label from its children. `Notice` stays a static component.

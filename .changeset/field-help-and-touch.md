---
"@chouket/weave-ui": minor
---

Fields for phones and their help:

- On a touch screen (`pointer: coarse`), `Input`, `Select`, `Textarea` and `SuggestionField` use 16 px text, so Safari on iOS no longer zooms into them.
- `Field` takes `help` and `error` with the control's `id`. It shows them under the control and sets the control's `aria-describedby`, and `aria-invalid` for an error.
- A `Suggestion` takes a `lead`, such as an `Avatar`, shown before its label.

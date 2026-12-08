---
"@chouket/weave": minor
"@chouket/weave-brand": minor
"@chouket/weave-tokens": minor
"@chouket/weave-ui": minor
---

Visible change for every application: the primary action is petrol instead of graphite, in both themes. `--ck-primary`, `--ck-primary-hover` and `--ck-primary-text` take petrol values (white text, a darker petrol on hover), so `ck-btn--primary` and the `primary` tone of `Button` follow without a new class or prop. Text and icons that used `--ck-primary` as a foreground (links, outline and ghost buttons, eyebrows) now use `--ck-petrol-ink`, which stays readable in dark mode. A new `--ck-on-accent` token carries the text on the copper accent, and a primary button inside `.ck-showcase` inverts so it never sits petrol on petrol. Applications can drop a local petrol rule for the primary action.

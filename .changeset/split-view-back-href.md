---
"@chouket/weave-ui": minor
---

`SplitView` takes `backHref` as an alternative to `onBack`: the back control becomes a link with the same look, which works without JavaScript, opens in a new tab and keeps the browser's history. With `backHref` and no function prop, a server component can render `SplitView` with `detailOpen` read from the URL. Focus still moves when `detailOpen` changes on the client.

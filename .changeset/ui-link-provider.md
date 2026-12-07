---
"@chouket/weave-ui": minor
---

Add `LinkProvider` and `HostLink`. Mounted once, `LinkProvider` gives every link of `ListRow`, `PageHead`, `ModuleViews`, `MonthNav`, `FilterBar`, `MenuLink`, `Tabs`, `Link` and `DocumentHeader` the link component of the host router; without it they stay plain `<a>` elements.

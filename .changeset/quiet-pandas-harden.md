---
"@chouket/weave-server": patch
"@chouket/weave-ui": patch
---

Security hardening from the public-repository audit. In `@chouket/weave-server`, the session cookie's `Secure` flag now requires an explicit `trustProxy` option (`WEAVE_TRUST_PROXY=1` on the CLI) instead of trusting a client-supplied `X-Forwarded-Proto`; wrong credentials are throttled per remote address (429 after 10 wrong sign-ins or 100 wrong bearer tokens in 10 minutes) and always take the same small delay, while the right token still signs in; every response also sends `X-Frame-Options: DENY`, `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Resource-Policy: same-origin`, and client pages get a `Content-Security-Policy` header with `frame-ancestors 'none'`. In `@chouket/weave-ui`, `HostLink` renders only relative targets or `http:`, `https:`, `mailto:` and `tel:` URLs — checked after browser-style normalization, so `"java\tscript:…"`-style disguises are refused too — and drops the `href` of anything else.

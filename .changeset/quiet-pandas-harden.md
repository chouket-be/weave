---
"@chouket/weave-server": patch
"@chouket/weave-ui": patch
---

Security hardening from the public-repository audit. In `@chouket/weave-server`, the session cookie's `Secure` flag now requires an explicit `trustProxy` option (`WEAVE_TRUST_PROXY=1` on the CLI) instead of trusting a client-supplied `X-Forwarded-Proto`; wrong sign-ins are throttled per remote address (429 after 10 attempts in 10 minutes) and always take the same small delay, while the right token still signs in; every response also sends `X-Frame-Options: DENY`, `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Resource-Policy: same-origin`. In `@chouket/weave-ui`, `HostLink` renders only relative targets or `http:`, `https:`, `mailto:` and `tel:` URLs, and drops the `href` of anything else.

---
"@chouket/weave-server": patch
---

Sessions now expire. A session ends after 12 hours without an authenticated request, or 7 days after sign-in even when it stays in use; an expired session answers 401 like any unknown one. The session cookie carries `Max-Age=604800`, so it now survives closing the browser until one of these limits ends it. Requests with `Authorization: Bearer <token>` are unchanged and never open or extend a session.

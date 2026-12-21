# 0001. A static site with no backend

**Status:** accepted

**Context.** The job is to explore, test and export from a fixed set of 348 combinations. Nothing needs to be stored on a server or shared between users.

**Decision.** Build a static site (Vite, React, TypeScript). The data is built into the page. Saved plates live in the visitor's own `localStorage`. Sharing uses a link.

**Consequences.** Free to host anywhere, nothing to secure or maintain on a server, nothing to track. The cost: saved plates do not follow you between devices.

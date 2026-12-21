# 0006. Validate everything that comes from the URL or from storage

**Status:** accepted

**Context.** The share link and `localStorage` are both places where someone, or an old version of the app, can put arbitrary text.

**Decision.** Parse the URL hash against a whitelist (tab, plate 1 to 348, mode, theme) and ignore the rest. Load saved plates inside `try/catch`, validate every field and limit, drop what is invalid, and never throw. Treat colour names and titles as text: render them through React, and sanitise them before they go into a CSS comment, a key or JSON.

**Consequences.** Hostile input is tested for the hash, the storage loader and the exports. Corrupted storage starts the app empty instead of breaking it.

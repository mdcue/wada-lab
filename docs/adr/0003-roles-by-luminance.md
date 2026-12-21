# 0003. Roles are assigned by luminance, and can be overridden

**Status:** accepted

**Context.** A plate is a list of colours. To preview it as an interface, and to export tokens, each colour needs a job: background, surface, text, accent. The order in the data is not a lightness order.

**Decision.** In light mode the lightest colour is the background and the darkest is the text; dark mode reverses them. Remaining colours become surface and accent. People can change any role, and swap roles. Overrides are kept per mode.

**Consequences.** Light and dark tokens are always worked out separately (an early bug copied one into the other; `roles.test.ts` and an end-to-end test now guard it). The heuristic is a starting point, and the interface says so.

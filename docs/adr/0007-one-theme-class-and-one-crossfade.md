# 0007. One theme class on the page, switched with one crossfade

**Status:** accepted

**Context.** The first theme switch let hundreds of elements animate their own colours at once, which felt delayed and laggy. The theme class also lived on a wrapper, so the page background and the dialog backdrop did not follow.

**Decision.** Put a single `dark` class on `<html>`, applied before the first paint by a tiny script. Switch with the View Transitions API, so the whole page crossfades once in about 180 ms, and mute per-element transitions during the switch. Where View Transitions are missing, or the person prefers reduced motion, switch instantly. A link that says `mode=dark` opens everything dark.

**Consequences.** One cheap animation instead of hundreds. If a very slow device ever struggles, setting the crossfade to instant is a one-line change in `src/lib/theme.ts`.

# Project rules
- Free tools only. Ask before installing any package or tool.
- Never invent colour values; all data comes from data/raw/colors.json, built by scripts/build-data.mjs.
- Join colours by name, never by the index field. Use hex only from colors.json.
- Never import scripts/build-data.mjs from the app or tests: it runs the build on import. Shared colour maths lives in src/lib/color.ts.
- A rescued colour is a variant: always label it and show the change; never present it as Wada's colour.
- No CDN fonts or scripts: system font stacks only, nothing loaded from another site.
- Keep dependencies minimal: Vite, React, TypeScript, Vitest; GSAP only if approved.
- Every motion change has a prefers-reduced-motion path.
- Run the tests and a production build before saying anything is done.

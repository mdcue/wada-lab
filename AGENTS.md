# Project rules
- Free tools only. Ask before installing any package or tool.
- Never invent colour values; all data comes from data/raw/colors.json, built by scripts/build-data.mjs.
- Join colours by name, never by the index field. Use hex only from colors.json.
- Never import scripts/build-data.mjs from the app or tests: it runs the build on import. Shared colour maths lives in src/lib/color.ts.
- A rescued colour is a variant: always label it and show the change; never present it as Wada's colour.
- Nothing loads from another site: no CDN scripts, styles or fonts. Fonts come from the @fontsource packages, icons are inline SVG, Tailwind compiles at build time.
- Keep dependencies minimal: Vite, React, TypeScript, Vitest, Tailwind CSS v4 (build time) and the four @fontsource font packages; anything else needs my approval. No GSAP.
- Every motion change has a prefers-reduced-motion path.
- Chrome colours (backgrounds, borders, text) are the app's own CSS tokens. Wada colour values still come only from colors.json and are never altered.
- design/stitch/code.html is the visual reference only (it uses CDNs and sample data): copy the look and behaviour, never its links or its data.
- Never use innerHTML, dangerouslySetInnerHTML, eval or new Function. Validate everything read from the URL hash or localStorage.
- Run the tests and a production build before saying anything is done.
- Run `npm run check` (unit tests, browser tests, production audit) before saying anything is done. Keep it green; add or update tests in `e2e/` when behaviour changes.
- All styling goes through the tokens in `src/styles/theme.css` and Tailwind classes. Never add unlayered CSS that sets font, colour or size on `button`, `input` or `select`: it silently overrides the design's type classes.
- Light and dark export tokens come from `src/lib/roles.ts`. Never derive one mode from the other.
- No native `<input type="color">`: the browser decides where its popup opens. Use the wheel, tone slider, ink tray and `HexField`.
- The plate dialog is placed and moved by `useFloatingDialog`. Do not rely on the browser's automatic dialog centring: Tailwind's reset removes it.


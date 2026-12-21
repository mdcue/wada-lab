# 0005. Tailwind at build time, fonts and icons bundled

**Status:** accepted

**Context.** The design file loads Tailwind, five font families and an icon font from CDNs. That sends every visitor's request to other companies, breaks offline use, and rules out a strict Content-Security-Policy.

**Decision.** Compile Tailwind v4 at build time from tokens generated from the design's own config. Bundle the four fonts from `@fontsource` packages (Latin subsets only) and use 23 inline SVG icons.

**Consequences.** The site makes no third-party requests, and the CSP can be `default-src 'none'` plus a few `'self'` allowances. A test fails if any request leaves the site.

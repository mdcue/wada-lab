# Wada Lab

**Explore Sanzo Wada's 348 colour combinations, test whether they can ship, and turn them into code.**

[![Test and deploy](https://github.com/mdcue/wada-lab/actions/workflows/deploy.yml/badge.svg)](https://github.com/mdcue/wada-lab/actions/workflows/deploy.yml)
[![Licence: MIT](https://img.shields.io/badge/licence-MIT-005157.svg)](LICENSE)

**[Open the live app](https://mdcue.github.io/wada-lab/)**

![Wada Lab in the Paper theme: the colour wheel, the filters and the first palettes](docs/screenshots/home-paper.jpg)

In the 1930s the Japanese designer Sanzo Wada published *A Dictionary of Color Combinations*: 159 inks and 348 combinations of two to four. They are beautiful, and a designer's first question is always the same: *this looks great, but can I ship it?*

Wada Lab answers that. Every combination gets a real WCAG contrast check, a live preview, colour-vision simulation, and paste-ready CSS variables, Tailwind config and JSON. You can also pick any colour on a wheel to find the closest Wada ink, or build your own palette.

No account, no server, no tracking. It is one static page.

## What you can do

**Explore**
- Browse all 348 palettes. Filter by number of colours, tone (warm or cool, light or dark, vivid or muted), best-pair contrast and the six swatch collections. Filters combine, and chips that would lead to nothing are dimmed.
- Search by palette number (`14`), hex (`#00978d`) or colour name (`benzol`).
- Browse the 159 inks and see every palette each one appears in.

**Test**
- A WCAG contrast badge on every palette, and a full matrix of every pair inside the palette dialog.
- A live specimen in Light and Dark, as a 60 / 30 / 10 interface or as equal bands, with roles for background, surface, text and accent that you can swap or change.
- Colour-vision preview: protanopia, deuteranopia and monochrome.

**Pick a colour on a wheel**
- No hex codes needed: tap the wheel, and Wada Lab finds the closest Wada ink and tells you honestly how close it is, including when the 1930s palette has nothing near it.

**Build and export**
- Compose your own two to four colour palette from the wheel, colour-harmony rules or Wada's inks, lock the colours you like, and check its contrast.
- Save palettes, then export them as CSS variables, a Tailwind v3 config, a Tailwind v4 `@theme` block or JSON, with separate light and dark tokens.
- Share any palette by link; the link carries the palette and the theme.

| | |
|---|---|
| ![The palette dialog with roles, preview and contrast](docs/screenshots/palette-dialog.jpg) | ![Saved palettes and export code](docs/screenshots/saved-export.jpg) |
| ![Pick a colour on the wheel and filter the palettes](docs/screenshots/colour-wheel.jpg) | ![The custom builder](docs/screenshots/custom-builder.jpg) |
| ![The Ink theme](docs/screenshots/home-ink.jpg) | ![On a phone](docs/screenshots/phone-palette.jpg) |

## How it works

- **One source of colour values.** Every colour comes from `data/raw/colors.json`. The combinations file is used only to say which colours belong together. `scripts/build-data.mjs` joins them by name (never by the unreliable `index` field), checks everything, and refuses to build if anything disagrees.
- **Contrast is hand-written** from the WCAG 2.x definition and tested against known values. A ratio of 4.49 is shown as 4.4, never rounded up into a pass.
- **Roles are assigned by luminance**: the lightest colour is the light background, the darkest is the text, and dark mode reverses them. You can override any role.
- **The wheel uses CIEDE2000**, the standard perceptual colour-difference formula, written from the paper and tested against its published reference values.
- **Screen colours are approximations** of printed ink, converted from the book's CMYK. Eleven of the 159 are more vivid in print than a standard screen can show.

The full plan, with the reasoning behind each decision, is in [`WADA-LAB.md`](WADA-LAB.md). Short decision records are in [`docs/adr`](docs/adr).

## Privacy and security

- No accounts, cookies, analytics or network requests after the page loads. Fonts, icons and styles are bundled; nothing comes from another site.
- Your theme and saved palettes stay in your browser's `localStorage`. They are validated every time they load, and corrupted data is ignored, not trusted.
- Share links are read against a whitelist. Colour names and titles are text and can never become code in an export.
- The production build ships a strict Content-Security-Policy. See [`SECURITY.md`](SECURITY.md) and section 7.1 of `WADA-LAB.md`.

## Accessibility

Keyboard use throughout, visible focus, an ARIA tab pattern, a native dialog with focus return, a colour wheel with arrow-key control and a hex field, a live region for announcements, no information carried by colour alone, and `prefers-reduced-motion` honoured everywhere. The palette dialog can be moved and resized with the pointer, which is an extra, never a requirement.

## Getting started

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
git clone https://github.com/mdcue/wada-lab.git
cd wada-lab
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Type-check and build the site into `dist/` |
| `npm run preview` | Serve the built site locally |
| `npm test` | Run the unit tests (Vitest) |
| `npm run e2e` | Build, then run the browser tests in your installed Chrome or Edge |
| `npm run check` | Unit tests, browser tests and the production dependency audit |
| `npm run build:data` | Rebuild `src/data/combos.json` from the raw data |

The browser tests use `puppeteer-core` with the Chrome or Edge you already have, so nothing is downloaded. Set `CHROME_PATH` if yours is somewhere unusual.

## Project structure

```
data/raw/            the two source files, untouched
scripts/             build-data.mjs: validates and joins the data
src/lib/             colour maths, filters, search, roles, exports, storage, hash, theme (all unit-tested)
src/components/      the interface
src/styles/theme.css design tokens and base styles
e2e/                 real-browser tests
design/              the original design file and its tokens (reference only)
docs/adr/            decision records
WADA-LAB.md          the full spec and build plan
```

## Deployment

Pushing to `main` runs `.github/workflows/deploy.yml`: install, unit tests, build, production dependency audit, then publish `dist/` to GitHub Pages. In the repository settings, set **Pages → Source** to **GitHub Actions**. The build uses relative paths, so it works under `/wada-lab/` or on any static host.

## Credits and licence

The colour data comes from *A Dictionary of Color Combinations* by Sanzo Wada (Seigensha), through the open-source work of [Dain Blodorn](https://github.com/dblodorn/sanzo-wada), [Matt DesLauriers](https://github.com/mattdesl/dictionary-of-colour-combinations) and [Benjamin Elwyn](https://github.com/bravokiloecho/color-combinations-sanzo-wada-public). The book's palettes and text are not reproduced here; please buy the book.

The app's code is [MIT](LICENSE). Fonts (Syne, Spline Sans, Space Mono, Edu VIC WA NT Hand), icons (Material Symbols) and libraries each keep their own licence; see [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).

# Wada Lab

Explore Sanzo Wada's 348 colour combinations, check whether they work on screen, and export them as code.

**[Open the live app](https://mdcue.github.io/wada-lab/)** · [MIT licence](LICENSE) · [![Test and deploy](https://github.com/mdcue/wada-lab/actions/workflows/deploy.yml/badge.svg)](https://github.com/mdcue/wada-lab/actions/workflows/deploy.yml)

![Welcome to Wada Lab: featured palette, three starting paths and a quick guide](docs/screenshots/home-paper.png)

Wada's 1933 book *A Dictionary of Color Combinations* holds 159 inks and 348 combinations of two to four colours. The hex values are screen approximations of printed ink. Wada Lab gives each combination a WCAG contrast check, a Proof Room that prints it as a sample website and poster, colour-vision simulation and paste-ready tokens. It runs as one static page with no backend or tracking.

## What it does

- Browse and filter all 348 palettes by colour count, tone, best-pair contrast, the six swatch collections and saved status. Search by plate number, hex or ink name, and browse all 159 inks with the palettes each one appears in.
- Check readability with a contrast badge on every card, a full pairwise matrix in the palette dialog, and a reading test that shows the palette's own text colour on its surface with the real ratio. Simulate protanopia, deuteranopia and monochrome.
- Use the Proof Room in the palette dialog to see every palette on a sample website and poster in Light or Dark, including two, three and four colour sets. Swap the background, surface, text and accent roles, shuffle or reset them, and edit the headline. Each scene checks every text area at 4.5:1, and when a palette colour is too faint the proof slip labels any studio black or white used for text as not a Wada colour.
- Pick on the wheel to find the closest Wada ink with CIEDE2000, including an honest label when the book has nothing near your colour.
- Build and export your own two to four colour mix with harmony rules and lockable slots. Export separate light and dark tokens as CSS variables, a Tailwind v3 config, a Tailwind v4 `@theme` block or JSON, or share a palette by link.

| | |
|---|---|
| ![Palette dialog open on the Proof Room website scene with a readable studio black text note](docs/screenshots/plate-preview.png) | ![Custom builder with colour wheel, harmony and Wada ink tray](docs/screenshots/custom-builder.png) |

## Run and test

Requires Node.js 20 or newer.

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
| `npm run build:data` | Rebuild `src/data/combos.json` from `data/raw/` |

The browser tests use `puppeteer-core` with the Chrome or Edge you already have, so nothing is downloaded. Set `CHROME_PATH` if yours is somewhere unusual.

## Tech

React 19, TypeScript, Vite, Tailwind CSS v4 (build time), Vitest and `puppeteer-core`. Fonts come from four `@fontsource` packages and icons are inline SVG; nothing loads from another site. Contrast, roles, CIEDE2000 and colour-vision maths are hand-written and unit-tested in `src/lib/`. `scripts/build-data.mjs` joins the two raw data files by colour name and checks every value. See [`WADA-LAB.md`](WADA-LAB.md) for the full spec and [`docs/adr`](docs/adr) for decision records.

## Credits

Colour data from *A Dictionary of Color Combinations* by Sanzo Wada (Seigensha), via the open-source digitisation by [Dain Blodorn](https://github.com/dblodorn/sanzo-wada), [Matt DesLauriers](https://github.com/mattdesl/dictionary-of-colour-combinations) and [Benjamin Elwyn](https://github.com/bravokiloecho/color-combinations-sanzo-wada-public). The book's palettes and text are not reproduced here; please buy the book. App code is [MIT](LICENSE); see [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) for bundled licences.

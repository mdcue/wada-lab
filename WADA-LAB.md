# Wada Lab

> Explore Sanzo Wada's 348 colour combinations, test them in a real interface, and export them as design tokens.

| | |
|---|---|
| **Type** | Static web app. No backend, no accounts, nothing to pay for |
| **Stack** | Vite, React, TypeScript, Vitest, Tailwind CSS v4 (compiled at build time, no CDN). No GSAP |
| **Cost** | Free end to end: free tools, free hosting |
| **Scope** | One focused MVP, then a short list of optional extras |
| **Built with** | OpenCode, MOAS and your skill stack |
| **Data** | `colors.json` and `color_combos.json` from [sanzo-wada.dmbk.io](https://sanzo-wada.dmbk.io/assets/colors.json): 159 colours, 348 combinations, audited in section 4.1 |
| **Portfolio value** | Data handling, colour science, accessibility, motion, testing, deployment, a promo video |

---

## 1. The idea

*A Dictionary of Color Combinations* is a classic reference: each entry is a small set of colours (two to four) that work well together. Browsing it is a pleasure, but it is passive. You cannot see how a combination behaves inside an interface, whether text on it is readable, or get it into code.

Wada Lab closes that gap in three verbs:

1. **Browse.** All 348 combinations in a fast, filterable grid.
2. **Test.** Open one and see it printed as a sample website and poster in a Proof Room, plus a reading test of its own text colour on its surface, with WCAG contrast ratings for every colour pair.
3. **Export.** Copy it as CSS variables, a Tailwind config or JSON tokens.

The point is not to repeat a swatch gallery. It is a small tool that answers the question designers and developers actually have: *"This looks beautiful, but can I ship it?"*

> **Data comes from two files you already have.** `colors.json` holds the 159 colours and `color_combos.json` holds the 348 combinations (section 4.1 explains how they fit together and what to watch for). The app never invents colour values. If a build step cannot match every colour, it stops with an error instead of guessing.

---

## 2. Use cases

| Who | Situation | What they do in Wada Lab | They walk away with |
|---|---|---|---|
| **UI designer** | Needs a distinctive palette that is not another default blue | Filters to three colours, warm, light. Opens a few, tries them on the sample website and poster, reads the reading test and contrast matrix | A palette already checked in context, not just admired as swatches |
| **Front-end developer** | Needs theme tokens in ten minutes | Picks a combination, switches light and dark, copies CSS variables or a Tailwind snippet | Paste-ready tokens, with roles (background, surface, text, accent) already assigned |
| **Illustrator, graphic or textile designer** | Wants colour inspiration for a poster or pattern | Browses by colour count and tone, saves favourites, copies hex values | A shortlist of combinations with exact values |
| **Design student or teacher** | Learning how harmony and accessibility pull against each other | Compares how two, three and four colour sets behave, reads the contrast numbers | A concrete feel for why beautiful palettes often fail as UI themes |
| **Presenter or content creator** | Slides or thumbnails need a coherent palette fast | Picks one, copies the hex values | A cohesive look in minutes |
| **You (portfolio)** | Needs a project that shows range | Builds it, writes the case study, records the promo video | A finished, deployed, documented project |

---

## 3. What it does

| Priority | Feature | Why it matters |
|---|---|---|
| **Must** | Grid of all 348 combinations with swatches and an index number | The core browsing experience |
| **Must** | Contrast badge on every grid card (AAA, AA, Large, None), based on the best pair in the set | Lets people spot usable palettes without opening each one |
| **Must** | Filters: number of colours (2, 3, 4), derived tone tags, contrast tier. Several filters combine by the rules in section 4.9 | Turns 348 items into a handful in two clicks |
| **Must** | Search by palette number, hex or colour name, with the rules in section 4.10 | Quick lookup that behaves predictably |
| **Must** | Detail dialog over the grid: swatches with names, hex and CMYK, tabs for Colours, Proof Room preview, Readability and Export, Save, Copy share link and Export tokens | Where a combination becomes useful |
| **Must** | Proof Room in the dialog: every two, three or four colour palette on a sample website and poster in Light or Dark. Edit the headline (up to 40 characters), switch Website or Poster, shuffle or reset the roles, and enlarge the scene. The proof slip checks every text area at 4.5:1 and labels any studio black or white text as not Wada colours (section 4.12) | Shows real behaviour and how the palette reads as copy, not just as flat squares |
| **Must** | Reading test and contrast matrix: the palette's own text colour on its surface with the real ratio and a fix hint, plus every colour pair with ratio and AA / AAA status | The accessibility story, and the differentiator |
| **Must** | Saved & Export desk: export a saved palette or custom mix as CSS variables, Tailwind config (v3), `@theme` block (v4) and JSON, with a live specimen (section 4.12) | The "ship it" step |
| **Should** | Wada's colour names and CMYK values shown in the detail view (for example "Burnt Sienna") | The data already has them. Print designers get a reference, and it makes the tool feel like the book |
| **Should** | Colours index: all 159 colours, and clicking one lists every combination it appears in | A second way to browse, built from the data's reverse index, at almost no cost |
| **Should** | Collections: browse the colours by the six swatch collections in the source data, and filter combinations by which collections they draw from (for example "contains a blue") | Uses the data's own `swatch` grouping instead of guessing hue families. Only 27 of the 348 combinations stay inside a single collection, so the filter separates them well |
| **Should** | Click any swatch to copy its hex; a "Surprise me" button opens a random combination | Small touches that make it feel alive |
| **Should** | Fix hint when text fails AA: shows whether pure black or white text would pass on that background | Turns "this fails" into "here is what to do about it" |
| **Should** (signature) | Rescue: when text on its background fails AA, show the smallest lightness change to one colour that reaches 4.5 : 1, side by side with the original and labelled as a variant (section 4.6). Build the fix hint first; Rescue replaces it | Turns "this fails" into "here is the fix and what it costs". This is what makes the tool more than a viewer |
| **Should** | Keyboard shortcuts: `/` focuses search, arrow keys move through the grid, `c` copies the hex, `t` toggles the theme, `?` lists them | Makes it feel like a tool and helps keyboard users. Never fire a shortcut while someone is typing in a field |
| **Should** | Gamut note in the detail view for colours whose printed value is more vivid than a standard screen can show | 11 of the 159 colours differ by more than 2 delta E between print and screen. Telling users why the hex looks duller than the book builds trust, and it uses data already shipped |
| **Should** | Insights page: what makes a Wada combination usable, drawn from the real numbers (section 4.8) | A reason to explore, and the best portfolio story in the project |
| **Should** | Saved palettes and custom mixes kept in `localStorage`, validated every time they load (section 4.12) | Makes it a tool people come back to |
| **Should** | Shareable link using the URL hash (`#tab=combinations&plate=14&mode=dark`), parsed against a whitelist (section 4.12) | Works on any static host |
| **Should** | Full keyboard navigation and visible focus | Accessibility done properly |
| **Should** | Colour wheel studio: pick any colour on a wheel, see the closest Wada ink and how close it is, and filter the grid to the palettes that contain it, with an honest "nothing close in the book" state (section 4.7) | People rarely know hex codes. "I have a colour, what goes with it?" is the most common starting point |
| **Should** | Custom Builder: compose your own 2 to 4 colour palette from the wheel, harmony rules or Wada inks, lock favourites, check contrast and save it (section 4.11) | Turns the tool from a viewer into a workshop |
| **Should** | Colour-vision preview (Normal, Protan, Deutan, Mono) in the dialog and the builder (section 4.13) | A strong accessibility signal, and cheap once the colour maths exists |
| **Could** | More Proof Room scenes beyond the sample website and poster, such as a landing hero or dashboard snippet | A palette that works on a site and poster can still fail next to a chart, so test it in more contexts |
| **Could** | Compare two combinations side by side | Useful for teaching and decisions |
| **Could** | Export a combination as a PNG swatch card | Presenters and illustrators can drop it straight into slides or mood boards |
| **Could** | Print view: a print-friendly swatch card with CMYK values, using a print stylesheet and the browser's print dialog | Print and textile designers get the ink recipe on paper, with no extra dependency |

> Build the **Must** rows first. Do not start a **Could** until the **Must** rows pass the checklist in section 11.

---

## 4. How it works

### 4.1 Data flow

```mermaid
flowchart LR
  A[colors.json: 159 colours with hex, rgb, lab, cmyk] --> C[build-data script: join by name, validate]
  B[color_combos.json: 348 combinations, member names and order] --> C
  C --> D[enrich: contrast pairs and tier]
  D --> E[combos.json]
  E --> F[Grid and filters]
  F --> G[Detail, Proof Room and export]
  E --> G
  G --> H[Export: CSS / Tailwind / JSON]
```

**Data audit.** Both files were checked before this plan was updated. Everything below was verified on the real files, and the build script enforces it.

| Check | Result |
|---|---|
| Colours | 159 unique names, all with a valid hex that matches their `rgb` field |
| Combinations | 348 with ids 1 to 348 and no gaps or duplicates: 120 with two colours, 120 with three, 108 with four |
| No repeated colour inside a combination, no duplicate palettes | Passes |
| `colors.json` `combinations` (a reverse index) against `color_combos.json` | Agree for every colour, once the one name mismatch below is fixed |

**Four things in the data that would silently cause bugs.** These are the reason the build script exists:

1. **Use `colors.json` for every colour value.** The `hex` in `color_combos.json` differs from the one in `colors.json` for 1,030 of 1,032 entries. The combinations file uses a plain CMYK to RGB formula and gives noticeably more saturated colours. `colors.json` uses a colour-managed conversion (relative colorimetric with black point compensation, per the upstream project). 43 entries in the combinations file are wrong even by the plain formula, for example Citrine is `#000000` in combinations 59, 93, 132, 133 and 262. Four hex values are also upper case.
2. **Ignore the `index` field in `color_combos.json`.** It does not point at a position in `colors.json` reliably: it matches the 0-based position for 101 of 1,032 entries and the 1-based position for 501. One index (98) is shared by two colours, and so is another (72). Join by colour **name** instead.
3. **One name mismatch.** Combination 19 says `Mars Brown / Tobacco`; `colors.json` says `Mars Brown Tobacco`. The build script has a one-line alias for it, and fails loudly on any other unmatched name.
4. **Names contain odd characters.** `Eugenia Red | A`, `Eugenia Red | B` and `Deep Violet / Plumbeous`. Show names as they are, but never use a name as a CSS class, key or file name. Use the numeric id or a slug.

**What else is in the data, and what to do with it:**

- `lab` is CIE L\*a\*b\* with a D50 illuminant. It is ready for colour-distance work (the colour wheel studio, section 4.7).
- `cmyk` is the printed value from the book. Show it next to the screen hex.
- `swatch` (0 to 5) is the swatch collection a colour belongs to. The upstream data documents it as the chapter of the book the colour is associated with (the 159 colours are split into six), and the original site's six swatch groups match. Checked on the real data, the collections are roughly: reds and pinks (38 colours), yellows and browns (49), greens (23), blues (23), violets and purples (20) and neutrals (6). Those labels are descriptions derived from the colour values, not titles from the book. Use the field for the Collections browse and filter (section 3). Combinations mix collections: 27 draw from one, 158 from two, 140 from three and 23 from four.
- `colors.json` alone can rebuild all 348 combinations through its reverse index (checked: identical membership to `color_combos.json`). The build script keeps both files so they cross-check each other. The colour order inside a combination matches the `colors.json` file order in 346 of 348 combinations and is not a lightness order, so the interface should order swatches deliberately (for example by role or lightness) and not rely on it.
- Pure white (`#FFFFFF`) and a near-black (`#111314`) both exist as colours, so some combinations have a strong text pair built in.

Target shape for `combos.json` (produced by `scripts/build-data.mjs`, never written by hand):

```json
{
  "id": 14,
  "count": 3,
  "bestContrast": 7.21,
  "tier": "AAA",
  "collections": [0, 3],
  "colors": [
    { "name": "...", "hex": "#......", "rgb": [0, 0, 0], "cmyk": [0, 0, 0, 0], "lab": [0, 0, 0], "swatch": 0 }
  ]
}
```

The output is about 150 KB, so 348 cards need no virtualised list.

### 4.2 Contrast engine

Wada Lab uses the WCAG 2.x formula, written by hand in about 40 lines with no dependency:

- Linearise each sRGB channel, then relative luminance `L = 0.2126 R + 0.7152 G + 0.0722 B`
- Contrast ratio `(L1 + 0.05) / (L2 + 0.05)`, with the lighter colour as `L1`
- Thresholds: **4.5:1** for normal text (AA), **3:1** for large text and UI components, **7:1** for AAA

Known test values, to put in unit tests first, since this is the one place a silent bug would mislead every user:

| Pair | Expected ratio |
|---|---|
| `#000000` on `#FFFFFF` | 21 : 1 |
| `#767676` on `#FFFFFF` | about 4.54 : 1 (passes AA) |
| `#777777` on `#FFFFFF` | about 4.48 : 1 (fails AA) |

**What the real data looks like.** Taking the best pair in each combination, using the `colors.json` hex values:

| Best pair in the combination | Combinations | Share |
|---|---|---|
| 7 : 1 or more (AAA) | 60 | 17% |
| 4.5 to 7 : 1 (AA) | 75 | 22% |
| 3 to 4.5 : 1 (large text and UI only) | 67 | 19% |
| Under 3 : 1 (no pair is usable for text) | 146 | 42% |

So 135 of 348 combinations (39%) have a pair that passes AA for body text, and 146 (42%) do not reach even 3 : 1. That is the story of the project, and it is worth a line in the README. These are the figures the "contrast tier" filter should show, so use them as a sanity check on the grid. Note that the tier comes from the best pair only; the full matrix in the detail view is still what decides whether a theme works.

**Displaying ratios.** The tier is decided on the unrounded ratio. Show the ratio truncated, not rounded, to one decimal, so 4.49 appears as 4.4 and never looks like a pass. Use this everywhere: cards, dialog, matrix, desk and builder.

### 4.3 Role assignment (the interesting engineering decision)

Wada's combinations were not designed as UI themes, so the app has to assign roles:

- **Light mode:** lightest colour is the background, darkest is the text, the remaining one or two become surface and accent.
- **Dark mode:** swap, so the darkest colour is the background and the lightest is the text.
- **Two-colour sets:** background and text only. Accents reuse the text colour and the UI shows a note.
- The user can swap roles by hand, and the contrast matrix updates instantly.

Some combinations will fail as UI themes. That is a feature, not a bug: the tool shows which ones work and why. Record this decision as an ADR (section 8). The dialog, the Saved & Export desk and every export use these roles. The Builder is the exception: there the user composes deliberately, so roles follow slot order (section 4.11).

### 4.4 Derived tone tags

The data is colour values, not editorial moods. So tags are **computed**, never invented:

| Tag | Computed from |
|---|---|
| warm / cool | average hue of the set |
| light / dark | average luminance |
| vivid / muted | average saturation or chroma |

### 4.5 Export formats

```css
/* CSS variables */
:root { --bg: …; --surface: …; --text: …; --accent: …; }
[data-theme="dark"] { --bg: …; --surface: …; --text: …; --accent: …; }
```

Dark mode can also be exported as a media query for people who do not toggle a `data-theme` attribute:

```css
@media (prefers-color-scheme: dark) { :root { --bg: …; --surface: …; --text: …; --accent: …; } }
```

```js
// Tailwind v3
theme: { extend: { colors: { wada: { bg: '…', surface: '…', text: '…', accent: '…' } } } }
```

```css
/* Tailwind v4 */
@theme { --color-wada-bg: …; --color-wada-surface: …; --color-wada-text: …; --color-wada-accent: …; }
```

### 4.6 Rescue (signature feature)

Many Wada combinations are beautiful and fail as UI themes: 146 of the 348 have no pair that reaches even 3 : 1. A viewer can only say "fails". Rescue says what it would take to pass.

**How it works**

1. Take the text and background colours (the roles from 4.3). If the ratio is already 4.5 : 1 or better, there is nothing to rescue.
2. Otherwise try two single moves: make the text colour darker (lighter in dark mode), or make the background lighter (darker in dark mode). Change only lightness (`L*`) in CIE Lab, keeping `a*` and `b*`, in steps of 0.1 `L*`, and stop at the first step that reaches 4.5 : 1. Keep the smaller of the two changes. Work from each colour's displayed hex converted to Lab (D50), not from the stored Lab: the stored value is the printed colour, which is more vivid than a screen can show for some colours.
3. Convert back to sRGB and clamp to the gamut. Check the contrast on the final hex, not on the Lab value.
4. Show the original and the rescued colour side by side with both ratios and the size of the change. If neither single move reaches 4.5 : 1, say so.

**Why lightness only, in Lab.** Contrast is a lightness problem. Lab lets you change lightness while keeping hue and chroma, so the colour keeps its character. The conversion is about 40 lines with no dependency, and the data supplies test vectors for it.

**The one thing that must be right: the white point.** The Lab values in the data use a D50 illuminant. Convert Lab to XYZ with the D50 white, adapt to D65 (Bradford), then convert to sRGB. The wrong white shifts every colour. The data gives you the test: converting each of the 159 stored Lab values back to sRGB must match the stored `rgb` within 1 per channel. This was checked on the real data and holds for 159 of 159. The other direction gives a second test: converting each displayed hex to Lab lands within 2 delta E of the stored Lab for 148 of the 159 colours. The other 11 are colours whose printed value is more vivid than sRGB can show (the largest gap is 18, Benzol Green). That is expected, not a bug, and it is the basis of the gamut note in section 3.

**What to expect.** A prototype on this data, working from the displayed colours and taking the lightest colour as the background and the darkest as the text, found 213 combinations without an AA pair. All 213 can be fixed by moving one colour's lightness. The median change is about 17 `L*` units on a 0 to 100 scale.

| Change allowed (`L*` units) | Combinations fixed | Share of the 213 |
|---|---|---|
| up to 5 | 26 | 12% |
| up to 10 | 56 | 26% |
| up to 15 | 93 | 44% |
| up to 20 | 120 | 56% |
| up to 30 | 167 | 78% |

These are planning figures from a prototype, not values to assert exactly in a test: the app's own role logic can shift them slightly. A change of 17 `L*` is visible, which is exactly why the tool shows it and never applies it silently.

**Guardrails**

- Never apply a rescue automatically. The user chooses.
- Always label the result a variant, with the original value and the size of the change. It is not Wada's colour.
- Exports default to the original colours. The rescued variant is an extra option.
- Rescue targets 4.5 : 1 (AA for body text). It does not claim AAA.
- Record the choice as an ADR: why Rescue moves only lightness and always shows its cost.

### 4.7 Colour wheel studio (start from any colour)

**What it does.** A card at the top of the Combinations tab lets people who do not know hex codes pick a colour on a wheel. The app finds the closest Wada colour, says how close it is, and can filter the grid to the palettes that contain it.

**Controls (from the design).**

- A wheel drawn on a canvas: hue around the circle, saturation outward. A Tone slider (lightness, 18 to 85) redraws it. Dragging or tapping picks "your pick".
- A readout: your pick (swatch and hex), an arrow, then the closest Wada ink with its name, hex, collection, the number of palettes it appears in, and a closeness label.
- Quick try dots (five starting colours), Show matching combos (a toggle: the filter is the search box holding the nearest ink's name, so the one pill in the results row, "Search: Benzol Green", owns it; pressing the button again or removing the pill clears it), Make custom from pick (opens the Builder with the pick locked in slot 1), Reset, and Collapse to a one-line bar that keeps the match and the filter button.
- The Colours tab works from the other side: choosing any of the 159 colours filters the Combinations tab to the palettes containing it.

**How the match works.** Convert the pick to Lab (D50) and measure CIEDE2000 to each of the 159 displayed colours, converting their hex the same way so that what you see is matched with what you see. The first draft of the design used a weighted RGB distance, which ranks blues and purples poorly, so the app uses CIEDE2000. Write it by hand in `src/lib/lab.ts` and `src/lib/match.ts`, with no dependency, and test it against these published reference pairs (Sharma, Wu and Dalal), each within 0.0005:

| Lab 1 | Lab 2 | Expected |
|---|---|---|
| 50.0000, 2.6772, -79.7751 | 50.0000, 0.0000, -82.7485 | 2.0425 |
| 50.0000, 3.1571, -77.2803 | 50.0000, 0.0000, -82.7485 | 2.8615 |
| 50.0000, 2.8361, -74.0200 | 50.0000, 0.0000, -82.7485 | 3.4412 |
| 50.0000, 0.0000, 0.0000 | 50.0000, -1.0000, 2.0000 | 2.3669 |
| 50.0000, 2.4900, -0.0010 | 50.0000, -2.4900, 0.0009 | 7.1792 |
| 50.0000, 2.5000, 0.0000 | 73.0000, 25.0000, -18.0000 | 27.1492 |

**Closeness labels (CIEDE2000).** Up to 3: "Very close". Up to 6: "Close match". Up to 10: "Nearest ink", said as a loose match. Above 10: "Nothing close in the book", naming the nearest ink and the distance. Measured on the real wheel, the median distance to the nearest ink is 7.1, 90% of positions are within 12.4 and the worst is 17.8, so about one position in four lands in "nothing close". That is the honest answer for a 1930s print palette, and the empty state offers to build a custom palette instead.

| Input | Nearest Wada colour | CIEDE2000 | Palettes containing it | Palettes with a colour within 6 |
|---|---|---|---|---|
| `#2a9d8f` (teal) | Benzol Green | 2.8 | 11 | 14 |
| `#f4a261` (orange) | Golden Yellow | 2.2 | 10 | 19 |
| `#e63946` (red) | Eugenia Red \| B | 5.2 | 8 | 8 |
| `#6f42c1` (violet) | Blue Violet | 6.6 | 5 | 0 |
| `#0d6efd` (vivid blue) | Blue | 8.1 | 12 | 0 |

These are planning figures. The app's own numbers decide.

**Keyboard and screen readers.** The wheel is focusable. Arrow keys move hue and saturation (Shift for bigger steps), a hex field accepts a typed colour, and a live region announces "Closest ink: Benzol Green, very close". The wheel is never the only way in: search and the Colours tab do the same job.

**Tests.** A colour from the data returns distance 0 and its own palettes; the labels change exactly at 3, 6 and 10; the closest ink for the five inputs above matches the table; the palette count in the readout equals the number of cards shown after Show matching combos.

### 4.8 Insights page

A short page that answers "what makes a Wada combination usable?" with numbers computed from the built data, so it can never drift from the grid. Share of combinations whose best pair reaches 4.5 : 1 (AA):

| Group | Share passing | Count |
|---|---|---|
| Two colours | 23% | 28 of 120 |
| Three colours | 40% | 48 of 120 |
| Four colours | 55% | 59 of 108 |
| Draws from one collection | 22% | 6 of 27 |
| Draws from two collections | 31% | 49 of 158 |
| Draws from three collections | 47% | 66 of 140 |
| Draws from four collections | 61% | 14 of 23 |
| Contains a neutral (white, black or a grey) | 71% | 40 of 56 |
| Contains no neutral | 33% | 95 of 292 |

Two more facts: Black takes part in more AA pairs than any other colour (37), and 57 of the 159 colours (36%) never form an AA pair with any partner in any combination.

> **Read the size effect carefully.** The best-pair measure favours larger sets: a four-colour set has six pairs and a two-colour set has one. Part of the size effect is arithmetic. Present it as "more colours, more chances for one good pair", not as "bigger sets make better themes". The neutral effect is the cleaner finding.

Build it as three small charts in inline SVG (no chart library), each captioned with its numbers and each bar linking to the grid with the matching filter applied.

### 4.9 Filter rules

Filters must combine, so that choosing several tags shows what they have in common. These rules are the contract, and one pure function (`src/lib/filter.ts`) implements them so the tests can check them without the interface.

| Filter group | Choices | Inside the group | Why |
|---|---|---|---|
| Colours | 2, 3, 4 | Any of the chosen sizes | A combination has exactly one size, so "2 and 4" would always be empty |
| Tone | warm or cool; light or dark; vivid or muted | Each pair is exclusive: picking the opposite swaps it, picking the active one clears it | A set cannot be both warm and cool. Different pairs combine, so warm and light means warm and light |
| Contrast tier | AAA, AA, Large, None | Any of the chosen tiers | One tier per combination. Choosing AAA and AA together gives the 135 that pass AA |
| Collections | The six swatch collections | Must contain every chosen collection | "Contains a blue and a pink" is the question designers ask |
| Saved only | On or off | Only favourites | |

**Between groups, every group that has a choice must match (AND).**

- Label the tier chips by their exact range: AAA (7 : 1 or more), AA (4.5 to 7), Large (3 to 4.5), None (under 3). A "+" on the label suggests the tiers overlap, and they do not.
- Show the active filters as removable pills above the grid, with a Clear all button and a count ("Showing 23 of 348").
- Dim and disable any chip that would leave zero results, unless it is already active, so users cannot walk into a dead end.
- If nothing matches, say so plainly and offer Clear filters.

**Tests (written first):** with no filters the result is all 348; warm plus light equals the intersection computed independently in the test; the opposite tone tag swaps and the active one clears; sizes 2 and 4 give the union; two collections give only combinations containing both; Saved only combines with the rest.

### 4.10 Search rules

One search box, three kinds of query, decided by its shape. Trim spaces and ignore case.

| The query looks like | Meaning | Result |
|---|---|---|
| 1 to 3 digits, with or without `#` (`14`, `014`, `#014`) | A palette number | Exactly that palette (1 to 348) |
| 2 to 6 hex characters, with or without `#`, that are not the case above (`#009b8a`, `9b8a`, `00ff`) | Part of a hex value | Every palette containing a colour whose hex contains it |
| Anything else with at least 2 characters (`benzol`, `pale lem`) | Part of a colour name | Every palette containing a colour whose name contains it |

- A hex made only of digits needs 4 or more characters to count as hex, because 1 to 3 digits mean a palette. Say so in the placeholder help.
- Search combines with every filter by AND and never changes the tab.
- When nothing matches, say which kind of query it was read as and suggest the others.

**Tests (first):** `14`, `014` and `#014` all return palette 14 only; `#009b8a` returns the palettes containing Benzol Green's colour; `benzol` returns the same palettes; a query combined with a filter returns the intersection; `a` (one letter) is ignored.

### 4.11 Custom Builder

A full-page workshop for composing a palette of 2 to 4 colours.

- **Slots.** Each slot has a colour, a name (plain text, up to 40 characters) and a lock. Choosing a slot makes it active. Choosing a swatch makes that slot active and brings the wheel into view. There is no native colour input: the browser decides where its popup opens (often the top-left of the window), and the wheel, Tone slider, ink tray and hex field already do the job in place. The hex field selects its contents when you click into it, applies a colour as soon as six digits make one, expands three-digit shorthand, and puts the last good colour back if you leave it half-typed. Each row's field edits its own slot. Roles follow slot order: 1 background, 2 text, 3 accent, 4 highlight.
- **Wheel and Tone slider** edit the active slot. Below them, "Closest 1933 Wada ink" shows the nearest ink (section 4.7) and a Snap button replaces the slot with that ink exactly (its real name and hex).
- **Wada ink tray.** All 159 colours (the design shows 12), filterable by the six collections. Choosing one fills the active slot.
- **Harmony modes:** Free mix, Complementary, Triadic and Analogous. They apply to unlocked slots only, from the wheel hue, using hue offsets [0, 180, 30, 210], [0, 120, 240, 60] and [0, 30, 330, 60]. Slot 2 gets the opposite lightness to slot 1 (84 if Tone is under 50, otherwise 20) so the pair has contrast.
- **Naming honesty.** A generated colour is the user's colour, not Wada's. Name it "Custom" or "Near" plus the nearest ink (for example "Near Benzol Green"), never as if it were the ink.
- **Swap unlocked** replaces unlocked slots with random real Wada colours. If every slot is locked, say so.
- **Add ink and Remove** keep the count between 2 and 4.
- **Pairwise contrast** lists every pair with its tier and ratio (section 4.2), and a best-pair summary. **Vision check** (Normal, Protan, Deutan, Mono) and a **live poster specimen** use the slots as background, text and accent. If the text fails AA, show the ratio plainly.
- **Save custom palette** stores it (section 4.12). **Lock & tweak in Builder** in the dialog copies a palette into the slots, titled "Palette #014 remix".
- Custom palettes never appear in the 348-palette grid and never change its counts. They live in the Saved & Export desk.
- Limits: title 60 characters, 50 custom palettes.

**Tests (first):** harmony offsets; locked slots untouched; add and remove limits; Swap unlocked uses only real Wada colours; a saved custom palette passes the storage validation in 4.12.

### 4.12 Saved & Export desk, storage and links

**The desk.** Lists saved items with a filter: All, 1933 palettes, Custom mixes. Selecting one opens the inspector with tabs for Colours, Readability and Export. Colours shows kind, tier and ratio, title and colour names. Readability has the four role selects with a Copy button for each colour and a Swap roles button (swaps background with text and surface with accent in the active Light or Dark mode), a live specimen and the contrast matrix. Export has the export code in CSS, Tailwind v3, Tailwind v4 and JSON formats and a Copy code button that announces "Copied" in a live region.

**The specimen shows the truth.** The desk's live specimen and the dialog's Reading test use the palette's own text colour on its surface and show the real ratio. When it fails AA they say so and name whether white or dark label text would pass, without swapping the palette text colour. For example, palette #241 has a best pair of 4.6:1 but its Reading test shows `Text on surface: 1.2:1`. Its primary action uses a dark label so the button passes, and the reading test notes that the palette's own text colour was not swapped.

**The Proof Room.** The detail dialog's Preview tab holds the Proof Room, loaded on demand as its own chunk. It prints the palette on two sample scenes: a website (top bar, hero headline, primary button and visit line) and a poster (dates and venue, headline, information block and Free entry stamp). Both scenes work for two, three and four colour palettes. The headline field takes up to 40 characters, uses `dir="auto"`, and falls back to the scene's sample headline when empty; each scene keeps its own draft. The poster art arch changes with the number of colours in the palette.

The Proof Room never changes a Wada colour. Shuffle colours moves the palette to the next distinct role arrangement, and Reset colours clears the role overrides in both modes and returns the proof to Readable. In the Adjust colours panel, role changes are stored explicitly for the active Light or Dark mode, so toggling the preview mode keeps each mode's own arrangement and changing palette clears it. Exports show the chosen roles for each mode. Share links carry only the palette, preview mode and theme, so role overrides, the scene, headline drafts and the Readable or Palette only choice stay with the open dialog.

The proof slip checks every visible text area in the scene at 4.5:1, including headings, and reports the lowest on-screen contrast from truncated ratios. In Readable mode, when a palette colour is too faint, the proof uses studio black `#000000` or studio white `#FFFFFF`, whichever contrasts more with the fill. The status message, inks line and proof slip call these studio inks and say they are not Wada colours. Palette only turns the substitution off so the failures show with the palette's own colours. For example, palette #241 in Light rescues one of four website text areas with studio black because the palette's own colours only reach 2.2:1 there, giving a lowest contrast of 4.6:1.

**Export content.** Variable names come from the roles in section 4.5 (`--bg`, `--surface`, `--text`, `--accent`), with a dark block as in 4.5, and a comment line naming the palette and its colours. Colour names are text, never code:

- In CSS comments, remove `/*`, `*/`, line breaks and control characters.
- JSON is always built with `JSON.stringify`.
- Any name used in a key is reduced to `[a-z0-9-]`.
- Test with hostile names such as `*/ body{display:none} /*` and `"}; alert(1); //`.

**Storage.** One key, `wada-lab:v1:saved`:

```json
{ "version": 1, "items": [
  { "kind": "plate", "id": 14 },
  { "kind": "custom", "id": "c-k3j9x2a", "title": "My mix", "colors": [{ "name": "Custom", "hex": "#009b8a" }, { "name": "Near Naples Yellow", "hex": "#fbe6a0" }] }
] }
```

On load, parse inside `try/catch` and validate every item: palette ids are whole numbers 1 to 348; custom ids match `^c-[a-z0-9]{6,12}$`; title is a string up to 60 characters; 2 to 4 colours, each with a hex matching `^#[0-9a-f]{6}$` and a name up to 40 characters; at most 200 items. Drop anything invalid and keep the rest. Anything that does not parse starts empty and never throws. The theme lives under `wada-lab:v1:theme` and accepts only `paper` or `ink`.

**URL hash.** `#tab=<combinations|colours|saved|custom>&plate=<1 to 348>&mode=<light|dark>&theme=<paper|ink>`. `mode` is the Light or Dark preview inside the palette; `theme` is the whole app. A link that only says `mode=dark` opens everything dark, because that is what people expect. Share links carry both. Parse against that whitelist and ignore everything else. Never put free text or custom palettes in the hash. A link with `plate` opens the dialog on that palette. Handle `hashchange`.

**Tests (first):** the loader on valid, corrupted, oversized and hostile data; the hash parser on the same; the export sanitiser on hostile names.

### 4.13 Colour-vision simulation

Modes: Normal, Protan, Deutan, Mono. Simulated colours are for preview only. Copied hex values, the contrast matrix, exports and the Proof Room always stay on the original colours. In the dialog's Readability tab, the swatches and reading test show the simulated colours, and the note says the simulation is approximate.

- **Protan and Deutan:** convert sRGB to linear light, multiply by the Machado, Oliveira and Fernandes (2009) matrices at full severity, clamp to 0 to 1, convert back.
  - Protan: `[[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]]`
  - Deutan: `[[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]]`
- **Mono:** Rec. 709 luminance in linear light, then encode back to sRGB.
- The first draft of the design used simple blends of the gamma-encoded values, which is a rougher approximation.
- Label it "Simulation, approximate" in the interface.

**Tests (first):** Normal returns the input; white and greys stay unchanged (within 1 per channel) in every mode; Mono gives equal channels; each matrix row sums to 1 within 0.0001.

---

## 5. Screens

The visual source of truth is **`design/stitch/code.html`**. Open it in a browser to see every screen. It is a reference only: it loads Tailwind and fonts from the internet and uses 16 sample palettes with invented values, none of which the real app may do (section 12). Behaviour and data come from this document.

**Header (sticky).** The logo (three small tilted swatch chips and the "wada Lab" wordmark) with a "1933 · 348 palettes" tag; four tabs (Combinations, Colours, Saved & Export, Custom Builder); a search box; Create palette; Surprise me; and the theme button, which shows the current theme (Paper or Ink). On the first-visit welcome page only the logo, credit and theme button appear.

**Welcome (first-visit landing).** Beside the welcome text sits a large proof card showing a real Wada palette: its number, tier and best-pair ratio, ink names, and copyable colour bands. "Pull another" advances one real palette at a time (never on a timer); "Open palette" opens that palette's detail dialog over the welcome page without changing the route. Below it, the three paths (Browse palettes, Match a colour, Make my own) are cards with real Wada colour bands, one-line descriptions and the same `.wada-card-flair` hover as the palette grid. Three steps — Pick, Preview, Copy or save — each have a small CSS-only visual; every claim matches the app (filters and wheel, colour roles and light/dark preview with contrast, copy hex and export tokens or save). The footer's inner row uses the same max-width and gutters as `<main>`.

**Combinations tab.**

- **Filter rail (left):** Colours in palette (2, 3, 4), Best-pair contrast (AAA, AA, Large, None, labelled with exact ranges), Tone (warm or cool, light or dark, vivid or muted), Collections (the six), Saved only, and Clear all. Rules in section 4.9.
- **Wheel studio card** (section 4.7), collapsible to a one-line bar.
- **Results line and active pills:** "Showing 23 of 348 combinations" and a removable pill for every active filter, including "Near Benzol Green".
- **Palette cards:** swatch tiles (click to copy, the hovered tile grows), the palette number (`#014`), a bookmark when saved, the tier and ratio (`AAA · 8.4:1`), and the colour names. Opening a card opens the dialog.
- **Empty state:** says the book does not have every hue, and offers Create custom palette and Clear all filters.

**Colours tab.** All 159 colours grouped by the six collections, with the hex. Choosing one filters the Combinations tab to the palettes containing it.

**Saved & Export tab.** A list of saved palettes and custom mixes with a source filter, and the inspector with specimen and export code (section 4.12).

**Custom Builder tab.** Wheel, Tone slider and Wada inks on the left; slots, harmony modes, pairwise contrast, vision check and live specimen on the right (section 4.11).

**Detail dialog.** Opens over the grid and is shareable by link (`plate=14`):

- It opens centred. The header can be dragged to move it, the bottom-right corner resizes it, it stays on screen, and only a click on the dimmed backdrop (not its padding or resize corner) closes it. Moving and resizing are pointer extras; everything works without them.
- Title `Palette #014` with the tier and best-pair ratio.
- Tabs: Colours, Preview, Readability and Export. The section buttons sit in a labelled group and use `aria-pressed`.
- Colours: swatches with name, hex and CMYK, each copyable and labelled with its role. A note says copy buttons use the original hex, not a simulation, and two-colour sets reuse the text colour for accents.
- Preview: the Proof Room. It shows a sample website or poster with a headline field (up to 40 characters), Light or Dark, Enlarge, Shuffle colours and Reset colours. The Adjust colours panel holds Light/Dark, Swap roles and four role selects; its hint says the Proof Room and export code update to match. The proof slip shows the inks line and the result for the scene, and offers Readable or Palette only when a palette colour is below 4.5:1. Enlarge opens the scene in a nested top-layer dialog with the scene title and Close. Escape closes the enlarged view first, then the palette dialog; a backdrop click does not close the enlarged view.
- Readability: Colour vision with Normal, Protan, Deutan and Mono; the Reading test with the palette's own text colour on its surface, the `Text on surface` ratio and a fix hint when it fails AA; and the Contrast matrix with every pair. The note says the reading test and swatches use simulated colours while original ratios, exports and the Proof Room stay unchanged.
- Export: CSS, Tailwind v3, Tailwind v4 and JSON with role changes included. A note says Wada colours only, showing the roles currently chosen, and the CSS export has a "Dark theme as prefers-color-scheme media query" checkbox.
- Actions: Save or Saved, Copy share link, Export tokens (switches to the Export tab in the same dialog without saving or opening the desk), and Lock & tweak in Builder.

**Rescue panel** (planned signature feature; example values, not built yet)

```
+--------------------------------------------------------------+
| RESCUE   text on background fails AA (3.1 : 1)               |
|  original  [####] #......      rescued  [####] #......       |
|  contrast  3.1 : 1                      4.5 : 1   AA         |
|  change    lightness -17 L*, hue and chroma kept             |
|  [ use rescued ]   [ keep original ]   [ copy both ]         |
+--------------------------------------------------------------+
```

### 5.1 Look and feel direction

**Printshop studio.** A warm paper desk and an ink-dark counterpart, with a teal and amber interface, the language of a print shop ("palette", "ink", "specimen"), and a handwritten wordmark. This is the user's own design, and it replaces the earlier neubrutalist and specimen-book directions.

**Where the values live.** `design/stitch/code.html` is the visual truth. `design/theme.css` is the original token and component CSS source; the app uses its live copy at `src/styles/theme.css`, converted to Tailwind v4 and compiled at build time. Where the two differ, the design file wins for looks and this document wins for behaviour and data.

**Colour tokens (starting points; the full list is in `src/styles/theme.css`).**

| Role | Paper (light) | Ink (dark) |
|---|---|---|
| Page background | `#FAF7F2` | `#101416` |
| Card surfaces | `#FFFDF9`, `#F4EFE7` | `#181C1E`, `#1C2022` |
| Text | `#181C1E` | `#E0E3E5` |
| Muted text | `#3F494A` | `#BEC8C9` |
| Primary (teal) | `#005157` | `#87D3DA` |
| Accent (amber) | `#FE932C` on `#663500` text | `#D97707` on `#3C1C00` text |
| Tertiary | `#6F3B16` | `#FFB68A` |

A contrast audit of the design found every text pairing it uses passes AA in both themes. The lowest are muted text on cards (6.9 : 1 light, 8.4 : 1 dark) and the amber container text (4.5 : 1 in Paper, which is borderline, and 4.9 : 1 in Ink). Re-run the check after any token change. The faint card borders (about 1.6 : 1) are decoration; state is never shown by a border alone.

**Type.** All bundled from npm with `@fontsource` packages, all licensed OFL 1.1, Latin subsets only. Nothing comes from Google.

| Use | Font | Package |
|---|---|---|
| Wordmark only | Edu VIC WA NT Hand, 600 to 700 | `@fontsource-variable/edu-vic-wa-nt-hand` |
| Headlines | Syne, 700 to 800 | `@fontsource-variable/syne` |
| Body and labels | Spline Sans, 400 to 700 (body 15 px, labels 13 to 14 px) | `@fontsource-variable/spline-sans` |
| Hex values and ratios | Space Mono, 400 and 700 | `@fontsource/space-mono` |

The design file sets its smallest text at 12 px. Once the legacy stylesheet that overrode it was removed (section 13), that text finally rendered at its true size and was too small to read comfortably, so the smallest tokens were raised by 1 px (`body-md` 15, `body-sm` 13, `label-lg` 14, `label-sm` 13, `mono-sm` 13, `title-md` 16). To go back to the design's exact sizes, change those six tokens in `src/styles/theme.css`; nothing else needs to change.

**Icons.** Inline SVG from `design/Icon.tsx` (Material Symbols, Apache 2.0). No icon font and no network request.

**Shape.** 1 px outlines; corner radii 6, 8, 12 and 16 px; the selected card or slot gets a 2 px ink border and a hard 3 px offset shadow; a faint dot grid on the page background.

**Logo.** Three small swatch chips, each tilted a different way (teal, amber and brown, from the theme tokens), beside the "wada Lab" wordmark. The favicon (`public/favicon.svg`) is the three chips alone, because handwriting is not legible at 16 px.

**Themes.** Paper is the default whatever the system preference says. The button shows the current theme. The choice is remembered (section 4.12).

**Tier badges** never rely on colour: AAA and AA are solid primary, Large is a plain outline, None is a dashed outline, and the tier and ratio are always written out.

**Colour in the interface.** The teal and amber chrome can change how a palette reads. Use it on controls only, put swatches on cream, white or dark cards, and never put chrome colour directly behind a palette. The dot grid and the Tone slider track are the only gradients.

**Proof Room.** In the dialog's Preview tab, the palette leaves the chrome and becomes printed matter. The selected Website or Poster scene sits as a sheet on a dot-grid proofing desk using the `wada-desk-bg` token, with four crop marks at its corners and a hard offset shadow. The website sheet has a top bar, an eyebrow, a headline, body copy, a primary button, a text link, a visit line and an ink strip with each palette name and hex. The poster has dates, venue, an art arch that varies with the number of palette colours, headline, information block, a rotated Free entry stamp and its own ink strip. Registration marks and artwork are decorative. The proof slip below reads as a printed docket, with inks, ratios, the readable-text result and, when needed, the Readable and Palette only choice. Paper and Ink themes change the desk surface and chrome around the sheet. The scene carries only Wada palette colours, except for studio black `#000000` or studio white `#FFFFFF` text when Readable mode rescues contrast, and the slip always labels those as not Wada colours. Enlarged view shows the same sheet in a top-layer dialog.

**Avoid:** emoji as icons, glows and blurred shadows, and any movement that changes how a colour is seen.

---

## 6. Motion plan

Calm, print-studio motion: short, deliberate transitions that never block input, built from CSS and the Web Animations API. No animation library; GSAP is not used. The curves live in `src/styles/theme.css` and are read by components and WAAPI helpers (`src/lib/motion.ts`):

- `--ease-out` `cubic-bezier(0.23, 1, 0.32, 1)` for entering, settling and the theme reveal
- `--ease-in-out` `cubic-bezier(0.77, 0, 0.175, 1)` for movement on screen (the tab pill and the wheel accordion)
- `--ease-spring` `cubic-bezier(0.34, 1.4, 0.64, 1)` for the card hover lift and swatch band stretch
- `--ease-drawer` `cubic-bezier(0.32, 0.72, 0, 1)` for the palette dialog open, close and backdrop
- `--ease-hover` `ease` for colour and hover changes

Durations are `--motion-duration-*` tokens: 140 ms press, 150 ms hover/state and Proof Room mount, 180 ms Proof Room scene switch and reduced fade, 140 ms light-motion scene switch, 200 ms wheel content and Welcome palette band reveal, 220 ms card settle and enlarged proof dialog open, 150 ms enlarged proof dialog close, 240 ms bookmark stamp, 260 ms panel, 280 ms card hover, 300 ms tab, wheel and dialog close, 320 ms swatch hover, 420 ms dialog open, and 480 ms theme reveal. Animate `transform`, `scale`, `opacity`, `clip-path`, colours and the measured height of the wheel accordion; avoid `transition: all` and springs softer or bouncier than `--ease-spring`.

| Where | Motion | Reduced motion |
|---|---|---|
| Palette card hover | Lifts 4 px with an alternating ±1° tilt, a hard 4 px shadow and border change, 280 ms `--ease-spring`. Hover effects are gated to `(hover: hover) and (pointer: fine)` | No lift, tilt, shadow or growth; border changes |
| Swatch tile hover | The tile grows from `flex-grow` 1 to 1.45 in 320 ms `--ease-spring` | No growth |
| Chips, buttons, tabs, fields | Colour and border change, 150 ms. Every enabled button scales to 0.98 on press over 140 ms ease-out, composed with hover/focus translates and shadow changes; the press response never waits for the transition to finish | Instant (global 0.01 ms rule); no press scale |
| Tab indicator and panels | One pill glides between tabs in 300 ms ease-in-out. Only the incoming panel animates: a 6 px directional slide and fade in 260 ms ease-out; the old panel is hidden immediately, so two panels never stack. Arrow keys, Home/End and keyboard activation switch tabs instantly without panel or pill motion | Instant switch |
| Filter changes | After a filter chip, Clear all or wheel filter changes (not search typing or first load), cards within 80 px of the viewport fade and rise 6 px over 220 ms ease-out with a non-uniform stagger capped at 125 ms. Pointer events stay live throughout | Cards near the viewport fade over 180 ms with no stagger or movement |
| Dialog open and close | Grows from the clicked card (clamped scale, 420 ms `--ease-drawer`). Escape, the backdrop and the close button share the reverse close into the card, 300 ms `--ease-drawer`; a deep link opens and closes from the centre with a 0.96 scale and fade. The backdrop fades its opacity from 0 to 1 on open and back to 0 on close with the same duration and curve as the palette, resuming from its current opacity when a close is interrupted. Clicking another card mid-close opens that palette, cancels the close and moves focus into the new palette; closing then returns focus to that palette's card. Dragging and resizing during the open animation carry on without snapping and leave no transform or clip-path behind | Plain 180 ms opacity fade for palette and backdrop; no scale or travel |
| Proof Room open | The Proof Room fades in over 150 ms `--ease-out` when its chunk loads in the Preview tab | Appears instantly |
| Proof Room scene switch | Website and Poster cross the desk with a 6 px rise and fade over 180 ms ease-out. On touch or narrow screens under 768 px, only the opacity fades, over 140 ms | Instant switch, no travel or fade |
| Enlarged proof dialog | The top-layer dialog opens with a fade and scale from 0.97 over 220 ms ease-out and closes with a 150 ms fade out. Closing starts from the current opacity if interrupted | Opens with a 150 ms opacity fade, closes in 150 ms with no scale |
| Proof roles and text controls | Shuffle colours, Reset colours, Readable, Palette only, role selects and headline typing update the scene immediately, with no scene tween. Buttons keep the shared 150 ms state change for their own colours | Same, instant content change |
| Welcome "Pull another" | Pointer activation wipes the new featured palette's bands in from the left over 200 ms `--motion-duration-band` with `--ease-drawer`. Keyboard activation snaps without WAAPI; there is no auto-rotation | Instant swap, no WAAPI |
| Colour wheel accordion | Height accordion 300 ms ease-in-out with a 200 ms opacity fade on the content. Only one state is rendered at a time, so there are no duplicate controls; focus moves from Collapse to Expand and back, and the canvas repaints on expand | Instant, with the canvas still repainting |
| Paper and Ink toggle | The theme applies at once, then a circular `clip-path` View Transition reveal grows on `::view-transition-new(root)` from the theme button over 480 ms ease-out. Per-element transitions are muted with `.theme-switching` while the reveal runs, and any running transition is skipped before starting another. Clicks work again as soon as the reveal finishes. Falls back to an instant swap where View Transitions, WAAPI or motion are unavailable | Instant, no reveal |
| Copy confirmation | Label changes; a toast fades in for about 1.4 s | Same, no movement |
| Bookmark save | When Save flips to Saved, the bookmark icon plays a restrained stamp: scale 1.14 → 0.95 → 1 with a small -6° → 2° → 0° tilt and opacity 0.7 → 1 over 240 ms ease-out. Only on saving, not on unsaving or opening an already saved palette; the label and state change at once | Icon and label swap instantly, no stamp |
| Wheel cursor | None while dragging | None |
| Rescue before and after (when built) | Colour crossfade using the state token, 150 ms | Instant swap |

The global reduced-motion rule in `src/styles/theme.css` (all CSS durations set to 0.01 ms, hover lift, swatch growth and button press scale removed) stays. Reduced motion is gentler, not always zero: short opacity fades remain where they help comprehension (the palette and backdrop 180 ms fade, and the enlarged proof dialog 150 ms fade on open and close), while travel, scaling, lift, stagger, band clip reveal and the theme reveal are removed. WAAPI animations check `prefers-reduced-motion` themselves because CSS media rules do not affect them; the button press scale is disabled in CSS as well. In the Proof Room, mount and scene switch become instant under reduced motion.

Do **not** add: scroll hijacking, auto-playing loops, parallax, or anything that runs without a user action.

---

## 7. Accessibility checklist

- Every control works from the keyboard, with a visible `:focus-visible` outline (sliders included)
- Tabs follow the ARIA tab pattern: arrow keys move between tabs, Home and End jump, only the active tab is in the tab order
- The detail dialog is a native `<dialog>`: focus moves in, Escape closes it when no enlarged Proof Room view is open, focus returns to the card that opened it, and the page behind does not scroll
- The Proof Room scene switch, text colour switch, palette sections and vision modes are button groups with `aria-pressed` and visible `:focus-visible` outlines. Primary Proof Room buttons have at least 40 px height targets
- The Proof Room headline has a visible label, a 40 character limit, `dir="auto"`, helper text and a live character count linked with `aria-describedby`; the scene headline is a real heading. The helper text is screen-reader-only below 640 px and visible from 640 px
- Decorative crop marks, registration marks and scene artwork are `aria-hidden`. The scene ink strip lists every palette colour name and hex in text
- The proof slip result is a polite live region (`role="status"`, `aria-atomic="true"`) that reads the scene name first. Typing in the headline field does not trigger an announcement. Enlarged view shows the same result without the live region
- The enlarged proof view is a nested native `<dialog>` opened with `showModal()`: focus moves to Close, Tab stays inside, a backdrop click does not close it, Escape closes only the enlarged view first, and focus returns to Enlarge. A second Escape closes the palette dialog
- Ratios and status messages use the truncated ratio format, never rounded up. When studio black or white is used for rescued text, the status message, inks line and proof slip label it as a studio ink and not a Wada colour
- A palette card is an article with one "Open palette" button and separate copy buttons for its swatches. Never a button inside a button
- The colour wheel works by keyboard (section 4.7) and has a hex field; the live region announces the closest ink
- Colour is never the only signal: hex values, tiers and ratios are always text, and the saved bookmark has a text label
- Filter chips use `aria-pressed`; disabled chips say why in their label or description
- A live region announces "Copied" for screen readers
- `prefers-reduced-motion` is honoured everywhere (section 6)
- Contrast of the app's own interface passes AA in both themes
- Touch targets are at least 40 by 40 px where there is room
- Vision modes change the swatch and reading-test preview only, never copied values, original ratios, exports or the Proof Room
- Hex fields select their contents on focus and click, so typing replaces the code instead of being blocked by it

### 7.1 Security checklist

This is a static site with no accounts, so the risk is low, but it now has text inputs, saved data in `localStorage` and a URL hash. Run it in step 3h, and again before shipping.

- **No injection routes.** Render all text through React. No `innerHTML`, `dangerouslySetInnerHTML`, `eval`, `new Function` or `document.write` anywhere in `src/`. A test searches the source for these and fails the build if it finds one.
- **Validate everything read back.** The URL hash and `localStorage` follow section 4.12: whitelist, limits, safe fallback, never throw.
- **Safe exports.** Colour names and titles cannot break out of a CSS comment, a key or a JSON string (section 4.12).
- **Content Security Policy** as a `<meta>` tag, applied to the production build only (the dev server needs a looser one): `default-src 'none'; script-src 'self'; style-src 'self'; style-src-attr 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; object-src 'none'`. The `style-src-attr` part is needed because swatch colours are set as style attributes. Add `<meta name="referrer" content="no-referrer">`. The pre-paint theme script is its own file (`public/theme-init.js`) because the policy allows scripts only from this site, never inline. Confirm the console shows no violations. GitHub Pages cannot set response headers, so `frame-ancestors` is not available; nothing sensitive can be clicked in this app.
- **Links.** External links use `rel="noopener noreferrer"`.
- **Dependencies.** The production dependencies are `react` and `react-dom` only. `npm audit --omit=dev` must report nothing. Review `npm audit` for the development tools, apply only non-breaking fixes after the tests pass, never run `npm audit fix --force` blindly, commit the lockfile, and use `npm ci` in the deploy workflow.
- **Dev server.** Run `npm run dev` on localhost only; never with `--host`.
- **GitHub.** The Pages workflow requests only `contents: read`, `pages: write` and `id-token: write`, uses actions pinned to full commit SHAs, and has no secrets. Turn on Dependabot alerts and security updates. Secret scanning is on by default for public repositories. Use two-factor sign-in.
- **Privacy.** No analytics, no cookies, no requests after the page loads. The only data kept is the theme and the saved items, on the user's own device. Say so in the README.
- **Clipboard.** Wrap clipboard calls in `try/catch` and show a plain message if copying is blocked.

---

## 8. Build guide (with MOAS)

MOAS stops for approval after the spec and after the plan. After that it runs to the end, and only installs ask you.

| Phase | What gets built | Skills MOAS loads | What you check |
|---|---|---|---|
| **0. Data build** | Put the two raw files in `data/raw/`, run `node scripts/build-data.mjs` from the project root (a tested reference version is provided with this plan) | `ponytail` (lite) | The script prints `OK: 348 combinations, 159 colours`, and `src/data/combos.json` exists |
| **1. Spec and plan** | Short spec, ordered task list | `spec-driven-development`, `planning-and-task-breakdown` | Both match what you want; approve each |
| **2. Foundation** | Vite scaffold, data tests (348 combinations, 159 colours, the two files agree), colour maths and tests | `test-driven-development`, `incremental-implementation` | Tests pass; count equals 348 |
| **3. Interface** | Grid, filters, detail view, live preview | `frontend-design`, `ui-ux-pro-max` (fonts, accessibility), `wada-palettes` | Looks intentional, not templated |
| **3b. Filter rules** | Filter rules (section 4.9) | `test-driven-development` | Combining tags works as section 4.9 says (done) |
| **3c. Studio foundation** | Tailwind v4 at build time, bundled fonts, inline icons, tokens, header, tabs, theme toggle, logo, favicon | `frontend-design`, `ui-ux-pro-max`, `incremental-implementation` | Looks like the design; the Network tab shows only the app's own files |
| **3d. Combinations tab and search** | Filter rail, palette cards, pills, empty state, search rules (sections 4.2, 4.10, 5) | `test-driven-development`, `frontend-design` | Cards match the design; search behaves as section 4.10 says |
| **3e. Detail dialog and Saved & Export desk** | Native dialog, roles, preview, vision modes, saved storage, hash links, exports (sections 4.12, 4.13) | `test-driven-development`, `ui-ux-pro-max` | Hostile storage, hash and names are handled (tested); exports paste into a test project |
| **3f. Colour wheel and Colours tab** | `lab.ts`, `match.ts` (CIEDE2000), wheel card, Colours tab (section 4.7) | `test-driven-development`, `incremental-implementation` | The six reference pairs pass; a data colour gives distance 0; a far colour says "nothing close" |
| **3g. Custom Builder** | Slots, harmony, ink tray, contrast, vision check, save (section 4.11) | `test-driven-development`, `frontend-design` | A saved custom palette appears in Saved & Export and not in the 348 grid |
| **3h. Polish, accessibility and security** | The checks in sections 7 and 7.1 | `security-and-hardening`, `verification-before-completion`, `webapp-testing`, `unslop` | Report first, then fixes; the console is clean at two widths |
| **4. Export and share** | Export formats, URL hash and saved palettes (built inside 3e; this row is the check) | `incremental-implementation` | Pasted exports actually work in a test project |
| **4b. Rescue** | Lab to sRGB conversion tested on the 159 real colours, the lightness search, the before and after panel (section 4.6) | `test-driven-development`, `incremental-implementation` | The round-trip test passes; every rescued result really reaches 4.5 : 1 |
| **4c. Start from my colour** | Built as the colour wheel studio in 3f (section 4.7) | `test-driven-development` | See 3f |
| **4d. Insights** | The Insights page and its inline SVG charts (section 4.8) | `frontend-design`, `ui-ux-pro-max` (chart guidance), `incremental-implementation` | Every number on the page equals the number in section 4.8 |
| **4e. Finishing touches** | Keyboard shortcuts, gamut note, print view (section 3) | `frontend-design`, `incremental-implementation` | Each works by keyboard and the gamut note appears for exactly 11 colours |
| **5. Polish and motion** | Cleanup, then the motion plan | `unslop`, `animate`, `gsap-*` only if GSAP is approved | Feel it by eye, with and without reduced motion |
| **6. Prove** | Browser tests at two widths, console errors | `verification-before-completion`, `webapp-testing`, `code-review-and-quality` | The MOAS done block lists what actually ran |
| **7. Ship** | README, short ADRs, deploy config, promo video | `documentation-and-adrs`, `git-workflow-and-versioning`, `hyperframes*` | Live link works; video renders locally |

**What the MOAS plan block should look like for this project.** If yours is very different, stop and ask why before approving:

```
MOAS plan | size: large | type: UI
Order: T0 → spec (stop) → plan (stop) → design → build → polish → verify → review → docs → ship
Skills: ponytail (lite), spec-driven-development, planning-and-task-breakdown, frontend-design, wada-palettes, ui-ux-pro-max, test-driven-development, incremental-implementation, unslop, animate, verification-before-completion, webapp-testing, code-review-and-quality, documentation-and-adrs, git-workflow-and-versioning, security-and-hardening
Skipping: grilling (not asked), context-engineering (AGENTS.md exists)
```

`security-and-hardening` runs in step 3h (section 7.1), because the app now has text inputs, saved data and a URL hash. Run `git init` in the project folder first, so the git skill can commit and MOAS can tell your changes from the scaffold.

Skills load one phase at a time, but a loaded skill stays in context, so a single long session slows down. Split the work and use `/handoff` between the parts:

| Session | Phases | End with |
|---|---|---|
| 1 | Data build, spec, plan | Both approved |
| 2 | Foundation, interface, filter rules (2 to 3b) | Done and committed |
| 3 | Studio port, first half (3c, 3d, 3e) | Tests and build pass after each, then `/handoff` |
| 4 | Studio port, second half (3f, 3g, 3h) | Tests and build pass after each, then `/handoff` |
| 5 | Rescue, Insights, finishing touches (4b, 4d, 4e) | Tests pass, then `/handoff` |
| 6 | Polish, prove, ship (5 to 7) | The MOAS done block and a deployed link |

**Suggested ADRs** (one short page each; add "why Rescue moves only lightness and always shows its cost" once Rescue exists): static-only architecture; why Tailwind v4 at build time and bundled fonts instead of the design's CDN setup; why the colour wheel matches with CIEDE2000 and not RGB distance; why roles are assigned by luminance; why contrast maths is hand-written and tested; why `colors.json` is the single source of colour values and `color_combos.json` is used for membership only.

**`AGENTS.md`** at the project root (create it before you start; MOAS reads it during preflight):

```
# Project rules
- Free tools only. Ask before installing any package or tool.
- Never invent colour values; all data comes from data/raw/colors.json, built by scripts/build-data.mjs.
- Join colours by name, never by the index field. Use hex only from colors.json.
- Never import scripts/build-data.mjs from the app or tests: it runs the build on import. Shared colour maths lives in src/lib/color.ts.
- A rescued colour is a variant: always label it and show the change; never present it as Wada's colour.
- Nothing loads from another site: no CDN scripts, styles or fonts. Fonts come from the @fontsource packages, icons are inline SVG, Tailwind compiles at build time.
- Keep dependencies minimal: Vite, React, TypeScript, Vitest, Tailwind CSS v4 (build time) and the four @fontsource font packages; anything else needs my approval. No GSAP.
- Every motion change has a prefers-reduced-motion path.
- design/stitch/code.html is the visual reference only (it uses CDNs and sample data): copy the look and behaviour, never its links or its data.
- Never use innerHTML, dangerouslySetInnerHTML, eval or new Function. Validate everything read from the URL hash or localStorage.
- Run the tests and a production build before saying anything is done.
```

**Suggested folder layout**

```
wada-lab/
  src/
    data/combos.json        # built by scripts/build-data.mjs from data/raw/
    lib/color.ts            # hex/rgb, luminance, contrast, tiers, role assignment, tone tags
    lib/roles.ts            # per-mode role resolution and export tokens
    lib/copy.ts             # shared copy-failure message
    lib/data.ts             # loaded combinations and collection/tier labels
    lib/color.test.ts
    lib/data.test.ts        # 348 combinations, 159 colours, two files agree
    lib/export.ts           # css, tailwind, json formatters (names sanitised)
    lib/filter.ts           # filter rules, section 4.9
    lib/search.ts           # search rules, section 4.10
    lib/saved.ts            # validated localStorage for saved palettes and custom mixes
    lib/hash.ts             # whitelist parser for the URL hash
    lib/vision.ts           # colour-vision simulation, section 4.13
    lib/harmony.ts          # builder harmony offsets, section 4.11
    lib/lab.ts              # Lab (D50) both ways, tested on the 159 real colours
    lib/rescue.ts           # planned, not built: smallest lightness change that reaches 4.5 : 1
    lib/match.ts            # nearest Wada colours to an input colour (CIEDE2000)
    lib/builder.ts          # custom palette slots, names and validation
    lib/floating.ts         # dialog placement, drag and resize helpers
    lib/motion.ts           # motion helpers and reduced-motion checks
    lib/proof.ts            # Proof Room scenes, results and whole-character headline rules
    lib/security.ts         # content-security and source checks
    lib/theme.ts            # Paper/Ink theme persistence
    components/             # app UI; includes Icon.tsx (inline SVG icons)
    components/proof/       # Proof Room, website/poster scenes, proof slip and ink strip
    styles/theme.css        # tokens and component CSS, copied from design/theme.css
    App.tsx
    main.tsx
  e2e/
    app.e2e.mjs             # real-browser checks, run by npm run e2e
    helpers.mjs
  scripts/build-data.mjs    # join, validate and enrich (tier, best contrast)
  data/raw/colors.json      # untouched copies of the two source files
  data/raw/color_combos.json
  design/
    stitch/code.html        # the design, reference only, never imported
    theme.css               # source tokens, copied to src/styles/theme.css
    Icon.tsx                # inline SVG icons, copied to src/components/Icon.tsx
  public/
    favicon.svg
    theme-init.js           # applies the saved Paper/Ink theme before paint
  docs/
    adr/                    # seven decision records
    proof-room-plan.md
    screenshots/
  .github/workflows/deploy.yml
  AGENTS.md
  LICENSE
  README.md
  SECURITY.md
  THIRD_PARTY_NOTICES.md
  WADA-LAB.md
```

---

## 9. Prompts

### 9.1 Plan first (read-only, recommended)

Run in Plan mode. It confirms the data before any spec exists.

```
MOAS plan: build "Wada Lab", a static web app for exploring Sanzo Wada's 348 colour combinations (Vite, no backend, free tools only; palette grid with search and filters, a detail view with a live UI preview in light and dark with contrast ratings, and export as CSS variables, Tailwind config and JSON). Before the plan block, read data/raw/colors.json and data/raw/color_combos.json and report: how many colours and combinations each holds, whether every colour name in the combinations file matches a name in colors.json, and whether the two files agree. Write nothing.
```

- **159 colours, 348 combinations, and one name mismatch** (`Mars Brown / Tobacco`): this is the expected answer. Continue to 9.3.
- **Anything else:** stop and tell me before planning. Re-download `colors.json` from the source and compare.

### 9.2 Pseudo prompt (template)

Reuse this shape for any future project:

```
MOAS: build "<NAME>", <one line: what it is and who it is for>.

DATA:      use <SOURCE> only; never invent values; if it is missing or
           incomplete, stop and tell me; add a test that checks <COUNT>.
MUST:      <feature list, user-visible>
LATER:     <nice-to-haves; do NOT build these now>
STACK:     <framework>, free tools only, no backend; ask before installing.
DESIGN:    <direction>; restrained motion; prefers-reduced-motion path.
ACCESS:    <keyboard, contrast, screen-reader rules>
DONE WHEN: <checkable list: tests pass, build passes, N things verified>
PROCESS:   keep the spec and plan short; stop for approval after each;
           then build to the end.
```

### 9.3 Ready-to-paste kickoff (Build mode, after 9.1 confirms the data)

```
MOAS: build "Wada Lab", a static web app for exploring Sanzo Wada's 348 colour combinations.

DATA: use data/raw/colors.json and data/raw/color_combos.json only; never invent colour values. Build src/data/combos.json with scripts/build-data.mjs (join by colour name; take every colour value from colors.json; ignore the index field and the hex in color_combos.json; alias "Mars Brown / Tobacco" to "Mars Brown Tobacco"). Add tests that check exactly 348 combinations, 159 colours, each combination with 2 to 4 valid hex colours, and that the colors.json reverse index agrees with the combinations.
MUST: palette grid with a contrast badge on each card; filters for number of colours, derived tone tags (warm or cool, light or dark, vivid or muted, computed from the colour values) and contrast tier; search by hex or number; a detail view with swappable roles (background, surface, text, accent), a live UI preview in light and dark, and a WCAG contrast matrix for every pair; export as CSS variables, Tailwind (v3 config and v4 @theme) and JSON.
SHOULD (after the Must list passes): colour names and CMYK in the detail view, a colours index grouped by the six swatch collections with a collections filter, click to copy a hex, a Surprise me button, a fix hint when text fails AA, favourites, share link. The Studio port (3c to 3h), Rescue, Insights and the finishing touches come after these, each with its own prompt in 9.4.
LATER (separate prompts, do not build now): the colour wheel, Custom Builder, Saved & Export desk, Rescue, Insights, compare mode, PNG swatch export, print view.
STACK: Vite, React, TypeScript, Vitest for unit tests, no backend. (Tailwind CSS v4, compiled at build time, was added later in step 3c.) Write the contrast maths by hand and unit-test it with known values (#000 on #FFF is 21:1; #767676 on #FFF is about 4.54:1; #777777 is about 4.48:1). Free tools only; ask before installing anything.
DESIGN: first pass only. The final look is the studio design in WADA-LAB.md section 5.1, applied in steps 3c to 3h. Use ui-ux-pro-max for UX and accessibility rules; restrained motion; CSS first; a prefers-reduced-motion path for every animation.
ACCESS: full keyboard use, visible focus, no information carried by colour alone.
DONE WHEN: tests and the production build pass; the grid shows 348 items; exports are valid; a browser check at two widths shows no console errors; the MOAS done block lists what actually ran.
PROCESS: keep the spec and plan short; stop for my approval after each; then build to the end.
```

### 9.4 Follow-up prompts

**Filter rules** (right after the kickoff)

```
MOAS: fix the filters to follow WADA-LAB.md section 4.9. Today, choosing more than one tag does not return the combinations that match all of them, and only one tag works at a time. First move the filtering into one pure function in src/lib/filter.ts and write the tests first, watching them fail: no filters returns all 348; warm plus light returns exactly the combinations that are both (compare with an independent computation inside the test); the opposite tone tag swaps and the active one clears; sizes 2 and 4 return the union; tier choices return the union; two collections return only combinations containing both; Saved only combines with the rest. Then make the interface use it: removable pills for active filters, a Clear all button, a count, dimmed and disabled chips that would give zero results unless active, and a friendly empty state with Clear filters. Label tiers by their exact ranges. No new dependencies. Tests and the production build must pass, and list what actually ran.
```

**Studio port.** Run these six in order, each in a fresh session (`/new`), and commit after each one passes its check. The design is in `design/stitch/code.html`; put it, `theme.css` and `Icon.tsx` in the repo's `design/` folder first.

**3c. Studio foundation**

```
MOAS: start the Studio port. The new look is the design in design/stitch/code.html (open it for reference; do NOT copy its CDN links). Read WADA-LAB.md sections 5, 5.1, 6 and 7 first. This step is the foundation only: no new features and no logic changes.
Ask me before installing, then install: tailwindcss and @tailwindcss/vite (Tailwind v4, compiled at build time), and the font packages @fontsource-variable/spline-sans, @fontsource-variable/edu-vic-wa-nt-hand, @fontsource-variable/syne and @fontsource/space-mono (import the Latin subsets only).
Then: (1) copy design/theme.css to src/styles/theme.css, import it from main.tsx and add the Vite plugin. (2) Copy design/Icon.tsx to src/components/Icon.tsx. (3) Replace the current styles with the studio look: a sticky header with the logo (three tilted swatch chips plus the "wada Lab" wordmark in Edu VIC WA NT Hand, and the "1933 · 348 palettes" tag), the four tabs (Combinations, Colours, Saved & Export, Custom Builder) following the ARIA tab pattern with arrow keys, the search box, Create palette, Surprise me, and a theme button that shows the CURRENT theme (Paper or Ink). Paper is the default whatever the system says; remember the choice under wada-lab:v1:theme and accept only "paper" or "ink". (4) Add public/favicon.svg made of the three chips. (5) Existing features keep working inside the Combinations tab; the other three tabs show a short placeholder.
Nothing may load from another site. Tests and the production build must pass. Confirm the Network tab shows only localhost files. List what actually ran.
```

**3d. Combinations tab and search**

```
MOAS: port the Combinations tab from design/stitch/code.html using WADA-LAB.md sections 3, 4.2, 4.9, 4.10 and 5. Keep src/lib/filter.ts and its tests. First write src/lib/search.ts with tests for section 4.10 (palette number, hex and name rules, combined with the filters by AND) and watch them fail. Then build: the left filter rail (Colours in palette, Best-pair contrast with exact ranges, Tone, Collections, Saved only, Clear all; keep the dimmed zero-result chips), the results line with removable pills, the palette card grid (swatch tiles that copy on click and grow on hover, palette number, saved bookmark, tier and ratio, colour names), and the empty state with its two actions. A card is an article with one "Open palette" button plus separate copy buttons, never a button inside a button. Ratios are truncated to one decimal (section 4.2). Real data only: all 348 palettes. Clicking a card opens the existing detail view for now. Tests and build pass; list what actually ran.
```

**3e. Detail dialog and Saved & Export desk**

```
MOAS: build the detail dialog and the Saved & Export desk from design/stitch/code.html using WADA-LAB.md sections 4.3, 4.5, 4.12, 4.13 and 7. Write tests first and watch them fail for: src/lib/vision.ts (section 4.13), src/lib/saved.ts (validated localStorage load and save; corrupted and hostile data is dropped without throwing), src/lib/hash.ts (whitelist parsing of #tab, #plate and #mode), and the export formatters (CSS with the dark block, Tailwind v3, Tailwind v4 @theme, JSON; hostile colour names such as "*/ body{display:none} /*" cannot break out of a comment, key or string). Then build: a native <dialog> for the palette (swatches with names, hex, CMYK and copy; roles from section 4.3 with a Swap roles button; a Light and Dark switch; 60/30/10 and Equal bands previews; Normal, Protan, Deutan and Mono buttons; the full contrast matrix; the fix hint when text fails AA; Copy share link; Export tokens, which saves the palette and opens the desk with it selected; Lock & tweak in Builder as a stub until the builder exists), and the Saved & Export tab (All, 1933 palettes, Custom mixes; the inspector with Swap roles; a specimen that uses the palette's own text colour and says so when it fails AA, never silently replacing it; export tabs CSS, Tailwind v3, Tailwind v4 and JSON; Copy code with a live-region confirmation). No innerHTML anywhere. Tests and build pass; list what actually ran.
```

**3f. Colour wheel and Colours tab**

```
MOAS: build the colour wheel studio and the Colours tab from design/stitch/code.html using WADA-LAB.md section 4.7. Write tests first and watch them fail: src/lib/lab.ts (sRGB to Lab and back with D50 and Bradford adaptation; every stored lab converts to its stored rgb within 1 per channel; every displayed hex is within 2 delta E of its stored lab except the 11 out-of-gamut colours) and src/lib/match.ts (CIEDE2000 matching the six reference pairs in section 4.7 within 0.0005; a colour from the data gives distance 0 and its own palettes; the labels change exactly at 3, 6 and 10). Then build the wheel card: canvas wheel, Tone slider 18 to 85, the readout with your pick beside the closest ink (name, hex, collection, palette count, closeness label), Quick try dots, Show matching combos with its removable pill, Make custom from pick (opens the Builder tab with the pick locked in slot 1), Reset, and Collapse to a compact bar. Add keyboard operation (arrow keys on the wheel, a hex field, a live region). Build the Colours tab: 159 colours grouped by the six collections; choosing one filters the Combinations tab and switches to it. Use the honest labels in section 4.7, including "nothing close in the book". No new dependencies. Tests and build pass; list what actually ran.
```

**3g. Custom Builder**

```
MOAS: build the Custom Builder tab from design/stitch/code.html using WADA-LAB.md section 4.11, with saving as in section 4.12. Write tests first and watch them fail: src/lib/harmony.ts (offsets for complementary, triadic and analogous; locked slots untouched; the lightness rule for slot 2), the slot rules (2 to 4 slots; Swap unlocked uses only real Wada colours and reports when all are locked), and that a saved custom palette passes the storage validation. Then build: the wheel and Tone slider editing the active slot, the Closest 1933 Wada ink with Snap, the ink tray with all 159 colours filterable by collection, slots with colour input, name (plain text, 40 characters), lock, Active marker, harmony buttons, Swap unlocked, Add ink and Remove, the title field (60 characters), pairwise contrast with best-pair summary, the vision check, the live specimen (palette's own text colour, real ratio), Save custom palette and Open Saved. Wire up Lock & tweak in Builder from the dialog and Create palette in the header. Generated colours are named "Custom" or "Near <ink>", never as if they were the ink. Custom palettes never appear in the 348 grid. Tests and build pass; list what actually ran.
```

**3h. Polish, accessibility and security pass**

```
MOAS: run the final checks for the Studio port, using the security-and-hardening, verification-before-completion and webapp-testing skills. Report first and change nothing; then fix what you found. (1) Security per WADA-LAB.md section 7.1: search src for innerHTML, dangerouslySetInnerHTML, eval, new Function, document.write and any http(s):// outside comments; add a test that does this search; add the Content-Security-Policy and referrer meta tags to the production build only and confirm no violations in the console; run npm audit and npm audit --omit=dev and report both; test the hash and storage handling with hostile input. (2) Accessibility per section 7: a keyboard-only pass through all four tabs, the dialog focus behaviour, the wheel, and contrast of the app's own text in both themes. (3) A browser check at 1440 and 390 wide with reduced motion on and off, a clean console, and a Network tab showing only the app's own files. List what actually ran and anything you could not check.
```

**Motion pass**

```
MOAS: check the motion plan in WADA-LAB.md section 6 against the app and add whatever is missing. CSS only; do not install GSAP. Keep prefers-reduced-motion paths. Only needed if step 3h found gaps.
```

**Rescue** (after the Should list is done)

```
MOAS: add the Rescue feature from WADA-LAB.md section 4.6 to the detail dialog. First add src/lib/lab.ts (Lab D50 to sRGB and sRGB to Lab, with Bradford adaptation) and tests: every stored lab converts to its stored rgb within 1 per channel, and every displayed hex converts to within 2 delta E of its stored lab except for the out-of-gamut colours (expect 11). Then src/lib/rescue.ts: for a text and background pair below 4.5:1, work from the displayed hex converted to Lab and find the smallest change in lightness (L*) of one colour, keeping a* and b*, that reaches 4.5:1, checked on the final hex. Show the original and rescued colours side by side with both ratios and the size of the change; label it a variant; never apply it automatically; exports default to the original. If one move cannot reach 4.5:1, say so. CSS only for motion, with a reduced-motion path.
```

**Insights** (after Rescue; optional, as a fifth tab styled like the others)

```
MOAS: add the Insights page from WADA-LAB.md section 4.8. Compute every number from src/data/combos.json at build time or on load; do not hard-code them. Draw three small charts as inline SVG (no chart library), caption each with its numbers, link each bar to the grid with the matching filter, and include the note that the best-pair measure favours larger sets. Add a test that the computed numbers equal the ones in section 4.8. Use ui-ux-pro-max chart guidance. Reduced-motion path for any animation.
```

**Finishing touches** (after the Studio port)

```
MOAS: add three small things from WADA-LAB.md. (1) Keyboard shortcuts: / focuses search, arrow keys move through the grid, c copies the hex of the focused swatch, t toggles the theme, ? lists them; never fire while typing in a field. (2) A gamut note in the dialog for colours whose displayed hex differs from the stored Lab by more than 2 delta E (computed, not hard-coded; expect 11 of 159). (3) A print stylesheet for a swatch card with CMYK values. Tests where logic is involved; no new dependencies.
```

**Promo video** (after the app is deployed)

```
MOAS: make a 20-second HyperFrames promo video for Wada Lab, dark background, text and a screen recording or stills of the app, local render only. Save as promo.mp4.
```

**Docs and case study**

```
MOAS: write the README (what it is, a screenshot, how to run it, the ADRs) and a case-study section: problem, approach, three key decisions, what I would do next. Plain, specific wording; no filler.
```

---

## 10. Why this is worth building

**For people who use it**

- It turns inspiration into something shippable: colours arrive with roles, ratings and code.
- The contrast matrix teaches accessibility without lecturing.
- It is fast, private and free: no accounts, no tracking, nothing stored off the device.

**For your portfolio**

| Skill it shows | Evidence |
|---|---|
| Data handling | Two raw files reconciled by a build script, with a count test and a cross-check, and four documented data quirks |
| Colour science and maths | WCAG engine with unit tests and known values |
| Accessibility | Keyboard, contrast, reduced motion, screen-reader announcements |
| Product thinking | Browse, test, export instead of a gallery |
| Motion design | Restrained, purposeful, with a reduced-motion path |
| Engineering discipline | Tests, ADRs, a MOAS verification trail |
| Shipping | Deployed link, README, promo video |

**What users can expect**

- A straight answer to "can I ship this palette?" in seconds: a contrast badge on every card and a full matrix in the detail view.
- A concrete fix when a palette fails, with its cost shown, instead of a dead end.
- Roles pre-assigned and paste-ready exports for CSS, Tailwind and JSON.
- A second way to browse through the six swatch collections, which follow the source data's own grouping.
- No accounts and nothing sent anywhere: it is a static page.
- A starting point from the colour they already have, picked on a wheel, with an honest answer when the book has nothing close.
- A workshop: build their own palette from the wheel or from Wada's inks, check its contrast and colour-vision view, and export it.
- A data story: why most palettes fail as UI themes and what helps (neutrals above all).

**Honest limits**

- 146 of the 348 combinations have no pair reaching even 3 : 1. Many are better as illustration or accent palettes than as UI text colours, and the tool says so.
- Screen hex values are approximations of printed colour.
- Roles and rescues are heuristics. The user decides, and a rescued colour is a variant, not Wada's.
- Vivid screen blues and purples have no close match in a 1930s print palette. The colour wheel says so (section 4.7).

**Case-study outline:** the problem (beautiful but unusable palettes) → the approach (browse, test, export) → three decisions (role heuristic, hand-written contrast maths, static-only) → results (348 combinations tested, formats exported, accessibility checks) → what next (compare mode, colour-blindness preview).

---

## 11. Definition of done

- [ ] Exactly 348 combinations and 159 colours load, each combination with 2 to 4 valid hex colours (tested)
- [ ] The build script fails on a mismatched name, a bad hex or a reverse-index disagreement (tested with a deliberately broken copy)
- [ ] Grid tier counts match section 4.2: 60 AAA, 75 AA, 67 Large, 146 None
- [ ] Contrast maths matches the known values in section 4.2 (tested)
- [ ] Filters and search combine by the rules in section 4.9: warm plus light shows exactly the combinations that are both (tested), and opposite tone tags cannot both be active
- [ ] Paper is the default theme (whatever the system says), and the app's own text and controls pass AA in both themes
- [ ] The detail dialog has tabs for Colours, Preview, Readability and Export. Preview holds the Proof Room with a sample website and poster, a headline up to 40 characters, Light and Dark roles, Shuffle colours, Reset colours and an enlarged view, and labels studio black or white text as not Wada colours. Readability has vision modes, the reading test and the full contrast matrix. Escape closes an enlarged proof first, then the dialog, and focus returns to the card
- [ ] The Saved & Export desk produces valid CSS, Tailwind v3, Tailwind v4 and JSON, and hostile colour names cannot break them (tested)
- [ ] Share link restores the same palette and theme, and a malformed hash is ignored (tested)
- [ ] Keyboard-only use works end to end; focus is always visible
- [ ] Every animation has a reduced-motion path
- [ ] Production build passes; browser check at a phone width and a desktop width shows no console errors
- [ ] README credits the data source and licence, `THIRD_PARTY_NOTICES.md` reproduces the MIT notices; ADRs and a deployed link exist

**After the port (section 13):**

- [ ] `npm run check` passes: unit tests, browser tests and the production dependency audit
- [ ] README, `LICENSE`, `THIRD_PARTY_NOTICES.md`, `SECURITY.md` and the decision records exist and are accurate
- [ ] The site is live on GitHub Pages, and the repository has a description, website, topics and a social preview image

**Studio port (section 5.1):**

- [ ] The four tabs work by keyboard with arrow keys, and the theme button shows the current theme
- [ ] The Proof Room renders two, three and four colour palettes in both themes at desktop and phone widths without sideways scroll
- [ ] The Custom Builder saves a palette that appears in Saved & Export and not in the 348 grid
- [ ] Saved data survives a reload, and corrupted `localStorage` does not break the app (tested)
- [ ] The checks in section 7.1 pass: no `innerHTML`, a valid CSP in the production build, and `npm audit --omit=dev` reports nothing

**Signature feature (only after every box above is ticked):**

- [ ] Converting all 159 stored Lab values to sRGB matches the stored `rgb` within 1 per channel (tested)
- [ ] For every combination with no AA pair, Rescue returns either a variant whose final hex reaches 4.5 : 1 or a clear "one move is not enough" message (the prototype expects a variant for all 213; treat that as a sanity check)
- [ ] The shown change equals the real change, and exports still default to the original colours

**Extras (only after the signature feature):**

- [ ] Colour wheel: CIEDE2000 passes the six reference pairs in section 4.7, a data colour gives distance 0, and a far colour shows "nothing close in the book"
- [ ] Insights: every number on the page equals section 4.8, computed from the built data
- [ ] The gamut note appears for exactly the colours whose displayed hex differs from the stored Lab by more than 2 delta E (11 of 159)
- [ ] Nothing loads from another site (the Network tab shows only the app's own files): fonts and icons are bundled and Tailwind is compiled at build time

---

## 12. Risks and honest notes

- **Data provenance and licence (checked).** The data traces to Dain M. Blodorn Kim's [sanzo-wada](https://github.com/dblodorn/sanzo-wada) (MIT, copyright 2024 Dain Blodorn), cleaned up and re-converted in Matt DesLauriers' [dictionary-of-colour-combinations](https://github.com/mattdesl/dictionary-of-colour-combinations) (MIT, copyright 2020 Matt DesLauriers). The `colors.json` file is byte-for-byte identical (checked by checksum) to the root `colors.json` of the dictionary-of-colour-combinations repository and to the copy in the [color-combinations-sanzo-wada-public](https://github.com/bravokiloecho/color-combinations-sanzo-wada-public) repository (MIT, copyright 2024 Benjamin Elwyn). MIT asks you to keep the copyright line and licence text with copies of the data, so add a `THIRD_PARTY_NOTICES.md` that reproduces those notices, and credit the projects and the book (*A Dictionary of Color Combinations*, Seigensha) in the README. Link to the book; do not copy its palettes or text. This is a practical checklist, not legal advice.
- **Bundled assets and licences.** Tailwind CSS (MIT, build time only); the fonts Edu VIC WA NT Hand, Syne, Spline Sans and Space Mono (SIL Open Font License 1.1, through the `@fontsource` packages); the icons from Material Symbols (Apache 2.0). Add each to `THIRD_PARTY_NOTICES.md` with its licence text.
- **Screen colours are approximations.** Hex values stand in for printed colours; they will not match the book exactly.
- **Roles are a heuristic.** Luminance-based roles are a sensible default, not a truth. That is why the user can swap them.
- **Weaker models invent data.** That is why the data rule, the count test and the "stop and tell me" instruction exist. Do not remove them. The most likely mistakes are joining by `index` and reading hex from the combinations file; section 4.1 explains why both are wrong.
- **Rescue is a prototype-backed estimate.** The percentages in section 4.6 come from a quick prototype. Build it, then trust the app's own numbers.
- **The wheel will often say "nothing close".** About one wheel position in four is more than 10 away from every Wada colour. That is the book's palette, not a bug (section 4.7).
- **Coloured chrome can change how palettes read.** The studio design uses teal and amber in the interface. Keep that colour on controls, put swatches on cream, white or dark cards, and never put chrome colour directly behind a palette (section 5.1).
- **The design file is a mock.** `design/stitch/code.html` has 16 sample palettes with invented hex values and ratios, loads Tailwind and fonts from CDNs, and keeps its state in memory. Take the look and the behaviour from it, never its data or its links.
- **Scope creep.** The **Could** list is tempting. Ship the **Must** list first.
- **Time.** Expect several focused sessions for the MVP, plus one more for the video and deployment. This is a rough estimate; free models are slower on larger tasks.
- **Hosting.** Any free static host works (GitHub Pages or Cloudflare Pages). The build uses a relative `base` (`./`), so it works under `/wada-lab/` without any path setting.

---

## 13. After the port: what was found and fixed

After the six-step Studio port, the app was checked in a real browser (Chromium driven by puppeteer-core), which found problems that unit tests and screenshots had not. Each one is now guarded by a test in `e2e/app.e2e.mjs` or `src/lib/`, and each guard was checked by putting the bug back and watching the test fail.

| Problem | Cause | Fix |
|---|---|---|
| Palettes opened in the top-left corner | Tailwind's reset removes the `margin: auto` that centres a modal `<dialog>` | `useFloatingDialog` centres it, lets the header drag it, keeps it on screen, and the corner resizes it |
| The colour picker opened at the top-left | The builder used a native `<input type="color">`, and a web page cannot control where the browser places it | Removed. The wheel (now with a marker, pointer events and a sticky panel), Tone slider, ink tray and hex field do the job in place |
| The dark block of every export was a copy of the light block | Role overrides were filled from the current preview mode and then used for both modes | `src/lib/roles.ts` works out each mode separately; overrides are per mode |
| `#plate=14&mode=dark` did not look dark | `mode` only changed the preview inside the palette; the app theme was a separate switch | Links carry `theme` too; `mode=dark` alone opens everything dark; the preview follows the app theme |
| Theme switch was delayed and laggy | Hundreds of elements animated their own colours, and the theme class sat on a wrapper | One class on `<html>`, a pre-paint script, and one crossfade with per-element transitions muted |
| Fonts and text were inconsistent | An old unlayered `button, input, select { font: inherit }` rule beat the design's type classes, so 769 elements rendered at 16px instead of their token | Deleted the legacy stylesheet; base rules moved into `src/styles/theme.css`; a test checks every element renders the size its class asks for |
| Each builder row's hex and colour inputs edited the active slot, and the hex field could not be typed into | The handlers edited `active`, and the field only accepted a full valid code | `editSlot(index)` and a `HexField` with a draft value |
| Two pills for one wheel filter | The wheel card and the results row both showed one | One pill, owned by the search; the button toggles |
| Duplicate title and duplicate `id` in the dialog | The dialog and the studio both rendered the palette title with the same id | One title, one id |

Added at the same time: real-browser tests (`npm run e2e`), a one-command check (`npm run check`), a deployment workflow with pinned action versions, Dependabot, `LICENSE`, `THIRD_PARTY_NOTICES.md`, `SECURITY.md`, a README with screenshots, and seven decision records in `docs/adr`.

**Not verified here.** Smoothness of the theme crossfade on real graphics hardware (it was measured with software rendering only), and the first run of the GitHub Actions workflow, which needs your repository settings.


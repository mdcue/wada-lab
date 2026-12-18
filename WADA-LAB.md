# Wada Lab

> Explore Sanzo Wada's 348 colour combinations, test them in a real interface, and export them as design tokens.

| | |
|---|---|
| **Type** | Static web app. No backend, no accounts, nothing to pay for |
| **Stack** | Vite, React, TypeScript, Vitest, plain CSS variables. GSAP optional, for one motion effect |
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
2. **Test.** Open one and see it applied to a real UI (card, button, form field) in light and dark, with WCAG contrast ratings for every colour pair.
3. **Export.** Copy it as CSS variables, a Tailwind config or JSON tokens.

The point is not to repeat a swatch gallery. It is a small tool that answers the question designers and developers actually have: *"This looks beautiful, but can I ship it?"*

> **Data comes from two files you already have.** `colors.json` holds the 159 colours and `color_combos.json` holds the 348 combinations (section 4.1 explains how they fit together and what to watch for). The app never invents colour values. If a build step cannot match every colour, it stops with an error instead of guessing.

---

## 2. Use cases

| Who | Situation | What they do in Wada Lab | They walk away with |
|---|---|---|---|
| **UI designer** | Needs a distinctive palette that is not another default blue | Filters to three colours, warm, light. Opens a few, previews them in the card and form, reads the contrast matrix | A palette already checked in context, not just admired as swatches |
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
| **Must** | Search by hex value or combination number | Quick lookup |
| **Must** | Detail view with swatches, hex and RGB, role assignment (swappable) | Where a combination becomes useful |
| **Must** | Live preview in light and dark (heading, body text, button, input, alert) | Shows real behaviour instead of flat squares |
| **Must** | Contrast matrix: every colour pair with ratio and AA / AAA status | The accessibility story, and the differentiator |
| **Must** | Export as CSS variables, Tailwind config (v3) and `@theme` block (v4), and JSON | The "ship it" step |
| **Should** | Wada's colour names and CMYK values shown in the detail view (for example "Burnt Sienna") | The data already has them. Print designers get a reference, and it makes the tool feel like the book |
| **Should** | Colours index: all 159 colours, and clicking one lists every combination it appears in | A second way to browse, built from the data's reverse index, at almost no cost |
| **Should** | Collections: browse the colours by the six swatch collections in the source data, and filter combinations by which collections they draw from (for example "contains a blue") | Uses the data's own `swatch` grouping instead of guessing hue families. Only 27 of the 348 combinations stay inside a single collection, so the filter separates them well |
| **Should** | Click any swatch to copy its hex; a "Surprise me" button opens a random combination | Small touches that make it feel alive |
| **Should** | Fix hint when text fails AA: shows whether pure black or white text would pass on that background | Turns "this fails" into "here is what to do about it" |
| **Should** (signature) | Rescue: when text on its background fails AA, show the smallest lightness change to one colour that reaches 4.5 : 1, side by side with the original and labelled as a variant (section 4.6). Build the fix hint first; Rescue replaces it | Turns "this fails" into "here is the fix and what it costs". This is what makes the tool more than a viewer |
| **Should** | Preview templates: switch the live preview between Card and form (default), Landing hero and Dashboard snippet | A palette that works on a card can fail in a hero or next to a chart, so test it in context |
| **Should** | Keyboard shortcuts: `/` focuses search, arrow keys move through the grid, `c` copies the hex, `t` toggles the theme, `?` lists them | Makes it feel like a tool and helps keyboard users. Never fire a shortcut while someone is typing in a field |
| **Should** | Gamut note in the detail view for colours whose printed value is more vivid than a standard screen can show | 11 of the 159 colours differ by more than 2 delta E between print and screen. Telling users why the hex looks duller than the book builds trust, and it uses data already shipped |
| **Should** | Insights page: what makes a Wada combination usable, drawn from the real numbers (section 4.8) | A reason to explore, and the best portfolio story in the project |
| **Should** | Favourites saved in `localStorage` | Makes it a tool people come back to |
| **Should** | Shareable link using the URL hash (`#combo=14&mode=dark`) | Works on any static host |
| **Should** | Full keyboard navigation and visible focus | Accessibility done properly |
| **Should** | Start from my colour: enter or pick a colour and get the combinations containing the closest Wada colours, ranked, with the match highlighted and an honest "nothing close" state (section 4.7) | "I have a brand colour, what goes with it?" is the most common starting point for palette work |
| **Could** | Compare two combinations side by side | Useful for teaching and decisions |
| **Could** | Export a combination as a PNG swatch card | Presenters and illustrators can drop it straight into slides or mood boards |
| **Could** | Print view: a print-friendly swatch card with CMYK values, using a print stylesheet and the browser's print dialog | Print and textile designers get the ink recipe on paper, with no extra dependency |
| **Could** | Colour-blindness preview for the live UI | Strong accessibility signal, extra maths |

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
  F --> G[Detail and live preview]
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

- `lab` is CIE L\*a\*b\* with a D50 illuminant. It is ready for colour-distance work (the Start from my colour feature, section 4.7).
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

### 4.3 Role assignment (the interesting engineering decision)

Wada's combinations were not designed as UI themes, so the app has to assign roles:

- **Light mode:** lightest colour is the background, darkest is the text, the remaining one or two become surface and accent.
- **Dark mode:** swap, so the darkest colour is the background and the lightest is the text.
- **Two-colour sets:** background and text only. Accents reuse the text colour and the UI shows a note.
- The user can swap roles by hand, and the contrast matrix updates instantly.

Some combinations will fail as UI themes. That is a feature, not a bug: the tool shows which ones work and why. Record this decision as an ADR (section 8).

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

### 4.7 Start from my colour

**What it does.** The user enters a hex or picks a colour (a native colour input, no dependency). The app ranks the 348 combinations by how close their nearest member is to that colour, highlights the matching member, and shows the distance as a number and a plain label (very close, close, far, nothing close).

**How.** Convert the input hex to Lab (D50), do the same for each of the 159 displayed colours, and measure CIEDE2000. Compare displayed colour with displayed colour, so "what you see" is matched with "what you see". The stored Lab is the printed colour and differs for the few out-of-gamut ones.

**What to expect, and why the "nothing close" state matters.** A 1930s print palette does not cover every screen colour. Using the simpler delta E 76 distance as a rough guide, a random screen colour is a median of about 11 away from its nearest Wada colour, and 90% are within about 17. Mid-tone colours match well. Vivid screen blues and purples do not:

| Input | Nearest Wada colour | Distance (delta E 76) | Combinations with a member within 15 |
|---|---|---|---|
| `#2a9d8f` (teal) | Benzol Green | 3.9 | 36 |
| `#f4a261` (orange) | Golden Yellow | 4.7 | 27 |
| `#e63946` (red) | Carmine | 8.7 | 11 |
| `#6f42c1` (violet) | Blue Violet | 26.0 | 0 |
| `#0d6efd` (vivid blue) | Blue Violet | 39.2 | 0 |

Delta E 76 overstates distances for saturated colours, so the app's CIEDE2000 numbers will be smaller. The pattern still holds: say "nothing close" and name the closest option and how far it is. Never present a weak match as a good one.

**Test.** A colour that exists in the data returns distance 0 and ranks its own combinations first; a far input shows the "nothing close" state.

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

---

## 5. Screens

**Grid** (example values are placeholders)

```
+----------------------------------------------------------------+
| WADA LAB                       [ search hex or number ]  (o) dark |
+--------------+-------------------------------------------------+
| COLOURS      |  +-------+  +-------+  +-------+  +-------+     |
| [2] [3] [4]  |  |#######|  |#######|  |#######|  |#######|     |
|              |  |#######|  |#######|  |#######|  |#######|     |
| TONE         |  |  #014 |  |  #027 |  |  #031 |  |  #045 |     |
| warm   cool  |  +-------+  +-------+  +-------+  +-------+     |
| light  dark  |                                                 |
| vivid  muted |  +-------+  +-------+  +-------+  +-------+     |
|              |  |  ...  |  |  ...  |  |  ...  |  |  ...  |     |
| CONTRAST     |  +-------+  +-------+  +-------+  +-------+     |
| best pair    |                                                 |
| >= 4.5 : 1   |  showing 118 of 348                             |
+--------------+-------------------------------------------------+
```

**Detail**

```
+----------------------------------------------------------------+
| < Back          Combination #014             [save]  [share]   |
+--------------------------------+-------------------------------+
| SWATCHES                       | LIVE PREVIEW     [light | dark]|
| [####] #...... role: background|  +-------------------------+  |
| [####] #...... role: surface   |  | Heading                 |  |
| [####] #...... role: accent    |  | Body text sample here.  |  |
| [####] #...... role: text      |  | [ Button ]   [ input  ] |  |
|                                |  +-------------------------+  |
| CONTRAST MATRIX (example)      |                               |
| text / bg      8.2 : 1  AA AAA | EXPORT [CSS] [Tailwind] [JSON]|
| accent / bg    3.4 : 1  large  |        [ copy ]  [ download ] |
+--------------------------------+-------------------------------+
```

The app's own chrome stays neutral (near-white and near-black, one quiet accent) so the palettes are the loudest thing on screen.

**Rescue panel** (inside the detail view; example values)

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

**Neubrutalist structure, neutral colour.** Thick black outlines, hard offset shadows, flat fills and chunky type, so it feels playful and confident. The one change from the usual style: the app's own chrome uses no hues. The only colours on screen are Wada's.

**Why this fits.** Flat fills and shadows with no blur show colour truthfully, which matches the rule of no gradients or glows behind palettes. A thick outline separates each palette from its surroundings. Loud yellow, teal or coral in the interface would compete with the palettes and change how they read, so the fun comes from shape, shadow and motion, not from colour.

**Themes.** Two, switched with a clear two-state control labelled with the current theme (Paper or Ink).

- **Paper** (default, whatever the system preference says): cream background, near-black ink and outlines, white surfaces. Starting values: background `#FBF6EA`, ink `#111314`, surface `#FFFFFF`.
- **Ink**: near-black background, cream text and outlines, cream hard shadows. Starting values: background `#111314`, text `#F5EFDF`, surface `#1C1F21`.
- The chosen theme is remembered. The app's own text and controls must pass AA in both.

These chrome values are the app's own design tokens, defined once as CSS variables. The rule that colour values come only from `colors.json` is about palette data, which is never altered.

**Shape.**
- 3 px outlines on cards and buttons, 2 px on chips, corners of 6 px or less.
- Shadows are solid and offset (about 4 px right and down on cards and buttons, 2 px on chips), never blurred.
- The active state is a filled ink chip with cream text. No accent colour.

**Type.** System font stacks only. Headings in a heavy face, for example `"Arial Black", "Segoe UI Black", "Helvetica Neue", Arial, sans-serif`. Body in `system-ui, "Segoe UI", sans-serif`. Hex values and ratios in `ui-monospace, "Cascadia Mono", Consolas, monospace`. A self-hosted font (for example Space Grotesk, open licence) can be added later with approval; nothing loads from another site.

**Layout, calmer by default.**
- Filter groups are collapsible sections. Colours and Contrast start open; Tone and Collections start closed. On phones the whole panel sits behind a Filters button.
- Cards show only the swatch strip, the plate number and the contrast badge. Colour names stay in the detail view.
- Four columns on desktop, two on phones, generous gaps.

**Badges carry the tier without colour.** AAA and AA are solid ink with cream text, Large is an outline, None is a dashed outline. The tier name is always written out as well.

**Personality.** Short plain microcopy, a Surprise me button that stands out as the one primary action, and an empty state that sounds friendly.

**Avoid:** gradients, blurred shadows, hues in the chrome, emoji as icons, bounce or overshoot easing, tilting anything more than 1 degree, and any movement that changes how a colour is seen.

---

## 6. Motion plan

Quick, physical and restrained. CSS only for now; GSAP is optional later and only for reordering cards. Animate `transform`, `opacity` and `box-shadow` only, never width, height, top or left. Durations 80 to 240 ms with `cubic-bezier(0.2, 0.8, 0.2, 1)`.

| Where | Motion | Tool | Reduced motion |
|---|---|---|---|
| Card, button and chip hover | Lifts 2 px up and left while its shadow grows, about 120 ms | CSS | No movement; outline thickens |
| Card, button and chip press | Moves into its shadow, about 80 ms, like a pressed key | CSS | No movement; fill changes |
| Filter changes | Cards fade up about 8 px over 180 ms, with a 20 ms stagger on the first 12 only | CSS | Instant swap |
| Grid to detail | Short fade and rise, about 240 ms | CSS | Plain fade |
| Light and dark toggle | Short colour crossfade | CSS | Instant |
| Copy button | Label changes to "Copied" with a brief tick | CSS | Same, with no movement |
| Rescue before and after | Colour crossfade between the original and the rescued variant, about 200 ms | CSS | Instant swap |

Do **not** add: scroll hijacking, auto-playing loops, parallax, or anything that runs without a user action.

---

## 7. Accessibility checklist

- Every control works from the keyboard, with a visible `:focus-visible` outline
- Colour is never the only signal: hex values and ratings are always shown as text
- A live region announces "Copied" for screen readers
- `prefers-reduced-motion` is honoured everywhere (section 6)
- Contrast of the app's own interface passes AA
- Touch targets are comfortably large on mobile

---

## 8. Build guide (with MOAS)

MOAS stops for approval after the spec and after the plan. After that it runs to the end, and only installs ask you.

| Phase | What gets built | Skills MOAS loads | What you check |
|---|---|---|---|
| **0. Data build** | Put the two raw files in `data/raw/`, run `node scripts/build-data.mjs` from the project root (a tested reference version is provided with this plan) | `ponytail` (lite) | The script prints `OK: 348 combinations, 159 colours`, and `src/data/combos.json` exists |
| **1. Spec and plan** | Short spec, ordered task list | `spec-driven-development`, `planning-and-task-breakdown` | Both match what you want; approve each |
| **2. Foundation** | Vite scaffold, data tests (348 combinations, 159 colours, the two files agree), colour maths and tests | `test-driven-development`, `incremental-implementation` | Tests pass; count equals 348 |
| **3. Interface** | Grid, filters, detail view, live preview | `frontend-design`, `ui-ux-pro-max` (fonts, accessibility), `wada-palettes` | Looks intentional, not templated |
| **3b. Filters and look** | Filter rules first (section 4.9), then the look and feel pass (sections 5.1 and 6) | `test-driven-development`, `frontend-design`, `ui-ux-pro-max`, `unslop`, `animate` | Combining tags works as section 4.9 says, and the guard checks and browser checklist still pass |
| **4. Export and share** | Three export formats, URL hash, favourites | `incremental-implementation` | Pasted exports actually work in a test project |
| **4b. Rescue** | Lab to sRGB conversion tested on the 159 real colours, the lightness search, the before and after panel (section 4.6) | `test-driven-development`, `incremental-implementation` | The round-trip test passes; every rescued result really reaches 4.5 : 1 |
| **4c. Start from my colour** | Colour input, CIEDE2000 ranking, the honest "nothing close" state (section 4.7) | `test-driven-development`, `incremental-implementation` | A colour from the data ranks its own combinations first; a far input says so |
| **4d. Insights** | The Insights page and its inline SVG charts (section 4.8) | `frontend-design`, `ui-ux-pro-max` (chart guidance), `incremental-implementation` | Every number on the page equals the number in section 4.8 |
| **4e. Finishing touches** | Preview templates, keyboard shortcuts, gamut note, print view (section 3) | `frontend-design`, `incremental-implementation` | Each works by keyboard and the gamut note appears for exactly 11 colours |
| **5. Polish and motion** | Cleanup, then the motion plan | `unslop`, `animate`, `gsap-*` only if GSAP is approved | Feel it by eye, with and without reduced motion |
| **6. Prove** | Browser tests at two widths, console errors | `verification-before-completion`, `webapp-testing`, `code-review-and-quality` | The MOAS done block lists what actually ran |
| **7. Ship** | README, short ADRs, deploy config, promo video | `documentation-and-adrs`, `git-workflow-and-versioning`, `hyperframes*` | Live link works; video renders locally |

**What the MOAS plan block should look like for this project.** If yours is very different, stop and ask why before approving:

```
MOAS plan | size: large | type: UI
Order: T0 → spec (stop) → plan (stop) → design → build → polish → verify → review → docs → ship
Skills: ponytail (lite), spec-driven-development, planning-and-task-breakdown, frontend-design, wada-palettes, ui-ux-pro-max, test-driven-development, incremental-implementation, unslop, animate, verification-before-completion, webapp-testing, code-review-and-quality, documentation-and-adrs, git-workflow-and-versioning
Skipping: grilling (not asked), context-engineering (AGENTS.md exists)
```

`security-and-hardening` is optional here (the only inputs are a search box, a colour input and the URL hash). Run `git init` in the project folder first, so the git skill can commit and MOAS can tell your changes from the scaffold.

Skills load one phase at a time, but a loaded skill stays in context, so a single long session slows down. Split the work and use `/handoff` between the parts:

| Session | Phases | End with |
|---|---|---|
| 1 | Data build, spec, plan | Both approved |
| 2 | Foundation, interface, export (2 to 4, with 3b) | Tests and build pass, then `/handoff` |
| 3 | Rescue, Start from my colour, Insights, finishing touches (4b to 4e) | Tests pass, then `/handoff` |
| 4 | Polish, prove, ship (5 to 7) | The MOAS done block and a deployed link |

**Suggested ADRs** (one short page each; add "why Rescue moves only lightness and always shows its cost" once Rescue exists): static-only architecture; why roles are assigned by luminance; why contrast maths is hand-written and tested; why `colors.json` is the single source of colour values and `color_combos.json` is used for membership only.

**`AGENTS.md`** at the project root (create it before you start; MOAS reads it during preflight):

```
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
```

**Suggested folder layout**

```
wada-lab/
  src/
    data/combos.json        # built by scripts/build-data.mjs from data/raw/
    lib/color.ts            # hex to rgb, luminance, contrast, roles, tags
    lib/color.test.ts
    lib/data.test.ts        # 348 combinations, 159 colours, two files agree
    lib/export.ts           # css, tailwind, json formatters
    lib/lab.ts              # Lab (D50) both ways, tested on the 159 real colours
    lib/rescue.ts           # smallest lightness change that reaches 4.5 : 1
    lib/match.ts            # nearest Wada colours to an input colour (CIEDE2000)
    components/
    App.tsx
    main.tsx
    styles.css
  scripts/build-data.mjs    # join, validate and enrich (tier, best contrast)
  data/raw/colors.json      # untouched copies of the two source files
  data/raw/color_combos.json
  docs/adr/
  AGENTS.md
  README.md
  THIRD_PARTY_NOTICES.md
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
SHOULD (after the Must list passes): colour names and CMYK in the detail view, a colours index grouped by the six swatch collections with a collections filter, click to copy a hex, a Surprise me button, a fix hint when text fails AA, favourites, share link. Rescue, Start from my colour, Insights and the finishing touches come after these, each with its own prompt in 9.4.
LATER (separate prompts, do not build now): compare mode, Rescue, Start from my colour, Insights, PNG swatch export, print view, colour-blindness preview.
STACK: Vite, React, TypeScript, Vitest for unit tests, plain CSS variables, no backend. Write the contrast maths by hand and unit-test it with known values (#000 on #FFF is 21:1; #767676 on #FFF is about 4.54:1; #777777 is about 4.48:1). Free tools only; ask before installing anything.
DESIGN: the specimen-book direction from WADA-LAB.md section 5.1 (paper and ink themes, neutral chrome, system font stacks only, no CDN fonts); use ui-ux-pro-max for UX and accessibility rules; restrained motion; CSS first; a prefers-reduced-motion path for every animation.
ACCESS: full keyboard use, visible focus, no information carried by colour alone.
DONE WHEN: tests and the production build pass; the grid shows 348 items; exports are valid; a browser check at two widths shows no console errors; the MOAS done block lists what actually ran.
PROCESS: keep the spec and plan short; stop for my approval after each; then build to the end.
```

### 9.4 Follow-up prompts

**Filter rules** (right after the kickoff)

```
MOAS: fix the filters to follow WADA-LAB.md section 4.9. Today, choosing more than one tag does not return the combinations that match all of them, and only one tag works at a time. First move the filtering into one pure function in src/lib/filter.ts and write the tests first, watching them fail: no filters returns all 348; warm plus light returns exactly the combinations that are both (compare with an independent computation inside the test); the opposite tone tag swaps and the active one clears; sizes 2 and 4 return the union; tier choices return the union; two collections return only combinations containing both; Saved only combines with the rest. Then make the interface use it: removable pills for active filters, a Clear all button, a count, dimmed and disabled chips that would give zero results unless active, and a friendly empty state with Clear filters. Label tiers by their exact ranges. No new dependencies. Tests and the production build must pass, and list what actually ran.
```

**Look and feel pass** (after the filter rules pass)

```
MOAS: restyle the app following WADA-LAB.md section 5.1 (neubrutalist structure, neutral colour) and the motion rows in section 6. Do not change any logic or tests. Paper theme is the default whatever the system says; Ink is the second theme, switched by a two-state control labelled with the current theme, and the choice is remembered. Thick outlines, hard unblurred offset shadows, flat fills, system font stacks only, no hues in the chrome: the only colours on screen are Wada's. Make it calmer: filter groups as collapsible sections (Colours and Contrast open, Tone and Collections closed), a Filters button on phones, cards showing only swatches, plate number and badge (names stay in the detail view), badges that show the tier by fill and outline style as well as text. Motion is CSS only: lift on hover, press into the shadow, fade-up on filter change with a short stagger on the first 12 cards, with a prefers-reduced-motion path for everything. Check the app's own text passes AA in both themes. No new dependencies and nothing loaded from another site. Run the tests, the build, and a browser check at 1440 and 390 widths with reduced motion on and off, and list what actually ran.
```

**Motion pass**

```
MOAS: add the motion plan from WADA-LAB.md section 6. CSS first. Ask before installing GSAP; if I decline, use CSS only and a simple fade for the filter change. Keep prefers-reduced-motion paths.
```

**Rescue** (after the Should list is done)

```
MOAS: add the Rescue feature from WADA-LAB.md section 4.6 to the detail view. First add src/lib/lab.ts (Lab D50 to sRGB and sRGB to Lab, with Bradford adaptation) and tests: every stored lab converts to its stored rgb within 1 per channel, and every displayed hex converts to within 2 delta E of its stored lab except for the out-of-gamut colours (expect 11). Then src/lib/rescue.ts: for a text and background pair below 4.5:1, work from the displayed hex converted to Lab and find the smallest change in lightness (L*) of one colour, keeping a* and b*, that reaches 4.5:1, checked on the final hex. Show the original and rescued colours side by side with both ratios and the size of the change; label it a variant; never apply it automatically; exports default to the original. If one move cannot reach 4.5:1, say so. CSS only for motion, with a reduced-motion path.
```

**Start from my colour** (after Rescue)

```
MOAS: add "Start from my colour" from WADA-LAB.md section 4.7. Add src/lib/match.ts: convert the input hex and each displayed Wada colour to Lab (D50) with src/lib/lab.ts and rank combinations by the CIEDE2000 distance to their closest member. Test that a colour already in the data returns distance 0 and ranks its own combinations first. In the interface use a native colour input plus a hex field, highlight the matched member, show the distance as a number and a label, and show a clear "nothing close" state for far inputs. No new dependencies.
```

**Insights** (after Start from my colour)

```
MOAS: add the Insights page from WADA-LAB.md section 4.8. Compute every number from src/data/combos.json at build time or on load; do not hard-code them. Draw three small charts as inline SVG (no chart library), caption each with its numbers, link each bar to the grid with the matching filter, and include the note that the best-pair measure favours larger sets. Add a test that the computed numbers equal the ones in section 4.8. Use ui-ux-pro-max chart guidance. Reduced-motion path for any animation.
```

**Finishing touches** (any time after the Should list)

```
MOAS: add four small things from WADA-LAB.md. (1) Preview templates in the detail view: Card and form (default), Landing hero, Dashboard snippet. (2) Keyboard shortcuts: / focuses search, arrows move through the grid, c copies the hex, t toggles the theme, ? lists them; never fire while typing in a field. (3) A gamut note in the detail view for colours whose displayed hex differs from the stored Lab by more than 2 delta E (computed, not hard-coded; expect 11 of 159). (4) A print stylesheet for a swatch card with CMYK values. Tests where logic is involved; no new dependencies.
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
- A starting point from the colour they already have, with an honest answer when the book has nothing close.
- A data story: why most palettes fail as UI themes and what helps (neutrals above all).

**Honest limits**

- 146 of the 348 combinations have no pair reaching even 3 : 1. Many are better as illustration or accent palettes than as UI text colours, and the tool says so.
- Screen hex values are approximations of printed colour.
- Roles and rescues are heuristics. The user decides, and a rescued colour is a variant, not Wada's.
- Vivid screen blues and purples have no close match in a 1930s print palette. Start from my colour says so (section 4.7).

**Case-study outline:** the problem (beautiful but unusable palettes) → the approach (browse, test, export) → three decisions (role heuristic, hand-written contrast maths, static-only) → results (348 combinations tested, formats exported, accessibility checks) → what next (compare mode, colour-blindness preview).

---

## 11. Definition of done

- [ ] Exactly 348 combinations and 159 colours load, each combination with 2 to 4 valid hex colours (tested)
- [ ] The build script fails on a mismatched name, a bad hex or a reverse-index disagreement (tested with a deliberately broken copy)
- [ ] Grid tier counts match section 4.2: 60 AAA, 75 AA, 67 Large, 146 None
- [ ] Contrast maths matches the known values in section 4.2 (tested)
- [ ] Filters and search combine by the rules in section 4.9: warm plus light shows exactly the combinations that are both (tested), and opposite tone tags cannot both be active
- [ ] Paper is the default theme, and the app's own text and controls pass AA in both themes
- [ ] Detail view shows roles, a live preview in light and dark, and the full contrast matrix
- [ ] CSS, Tailwind (v3 and v4) and JSON exports are valid and copy correctly
- [ ] Share link restores the same combination and theme
- [ ] Keyboard-only use works end to end; focus is always visible
- [ ] Every animation has a reduced-motion path
- [ ] Production build passes; browser check at a phone width and a desktop width shows no console errors
- [ ] README credits the data source and licence, `THIRD_PARTY_NOTICES.md` reproduces the MIT notices; ADRs and a deployed link exist

**Signature feature (only after every box above is ticked):**

- [ ] Converting all 159 stored Lab values to sRGB matches the stored `rgb` within 1 per channel (tested)
- [ ] For every combination with no AA pair, Rescue returns either a variant whose final hex reaches 4.5 : 1 or a clear "one move is not enough" message (the prototype expects a variant for all 213; treat that as a sanity check)
- [ ] The shown change equals the real change, and exports still default to the original colours

**Extras (only after the signature feature):**

- [ ] Start from my colour: a colour from the data ranks its own combinations first, and a far input shows the "nothing close" state
- [ ] Insights: every number on the page equals section 4.8, computed from the built data
- [ ] The gamut note appears for exactly the colours whose displayed hex differs from the stored Lab by more than 2 delta E (11 of 159)
- [ ] Fonts are system stacks and nothing loads from another site (checked in the browser's network panel)

---

## 12. Risks and honest notes

- **Data provenance and licence (checked).** The data traces to Dain M. Blodorn Kim's [sanzo-wada](https://github.com/dblodorn/sanzo-wada) (MIT, copyright 2024 Dain Blodorn), cleaned up and re-converted in Matt DesLauriers' [dictionary-of-colour-combinations](https://github.com/mattdesl/dictionary-of-colour-combinations) (MIT, copyright 2020 Matt DesLauriers). The `colors.json` file is byte-for-byte identical (checked by checksum) to the root `colors.json` of the dictionary-of-colour-combinations repository and to the copy in the [color-combinations-sanzo-wada-public](https://github.com/bravokiloecho/color-combinations-sanzo-wada-public) repository (MIT, copyright 2024 Benjamin Elwyn). MIT asks you to keep the copyright line and licence text with copies of the data, so add a `THIRD_PARTY_NOTICES.md` that reproduces those notices, and credit the projects and the book (*A Dictionary of Color Combinations*, Seigensha) in the README. Link to the book; do not copy its plates or text. This is a practical checklist, not legal advice.
- **Screen colours are approximations.** Hex values stand in for printed colours; they will not match the book exactly.
- **Roles are a heuristic.** Luminance-based roles are a sensible default, not a truth. That is why the user can swap them.
- **Weaker models invent data.** That is why the data rule, the count test and the "stop and tell me" instruction exist. Do not remove them. The most likely mistakes are joining by `index` and reading hex from the combinations file; section 4.1 explains why both are wrong.
- **Rescue is a prototype-backed estimate.** The percentages in section 4.6 come from a quick prototype. Build it, then trust the app's own numbers.
- **Distances are rough.** The delta E 76 figures in section 4.7 are guides. The app should use CIEDE2000 and its numbers will differ.
- **The look can fight the palettes.** Neubrutalism is usually loud. Keep the chrome to cream, near-black and surfaces, so the palettes stay the loudest thing on screen (section 5.1).
- **Scope creep.** The **Could** list is tempting. Ship the **Must** list first.
- **Time.** Expect several focused sessions for the MVP, plus one more for the video and deployment. This is a rough estimate; free models are slower on larger tasks.
- **Hosting.** Any free static host works (GitHub Pages or Cloudflare Pages). On GitHub Pages under a repo path, set Vite's `base` to `/wada-lab/`.

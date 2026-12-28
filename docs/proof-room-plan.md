# Proof Room plan

Status: approved. Build one stage at a time and stop for review after each stage.

Scope: the Preview tab inside the palette dialog only. SavedDesk and Custom Builder keep their current views.

## Intent

A palette should be something people can try on real work, not just look at. Within ten seconds a first-time visitor should see how these colours would look on their own words, and whether the text would be readable.

The feel is a 1933 colour book on a print studio's proofing table: paper stock, registration marks, crop marks, a hard offset shadow and a proofreader's slip. It should never feel like a generic UI mockup generator.

## What the current Preview does badly

1. **The answer is below the settings.** Roles, four dropdowns, layout bands and the specimen push the useful result about 1,000px down on desktop and 1,657px down at 320px.
2. **The copy is placeholder copy.** "Heading in a real interface", "Body text..." and "Primary action" say nothing about the user's work.
3. **The reported ratio checks the wrong pair for the specimen.** It reports text on the page background while most specimen text sits on the surface. Palette #241 claims 4.6:1, but its teal body copy on red-orange is about 1.2:1.
4. **The bands are not a composition.** Three rectangles labelled with hex codes do not show layout, hierarchy or type. Their hex labels use the palette text colour over arbitrary bands, so they disappear on low-contrast palettes.
5. **Duplicate roles are hidden.** Two-colour palettes repeat background/surface and text/accent, and #139 repeats accent as text. The bands and specimen then repeat the same colour without saying so.
6. **The button quietly picks black or white.** The main action replaces the palette's text colour and only mentions it in a small note.
7. **Low-contrast palettes look broken.** The first thing shown is intentionally unreadable copy; the explanation and ratios are further down.
8. **There is no scene choice, no editable headline and no poster.** The vision simulation is also disconnected from the preview.
9. **The layout does not feel like a print studio.** It is a settings form above a card, with nothing specific to Wada or printing.

## Directions considered

### A. Proofing desk (recommended and chosen)

One framed proof sheet sits on the print-studio dot-grid table, surrounded by crop and registration marks, with a hard offset shadow. The sheet is the website hero or the editorial poster. A compact control rail sits above it, and a proof slip below reports inks, readability and what was changed. Readability reads like a proofreader's note attached to the sheet.

- One focal element: the proof.
- Fits the existing paper, ink, teal, amber and hard-shadow language.
- Low-contrast palettes stay attractive because the artwork remains in Wada colours while text can be rescued and labelled.
- Works at 320px without turning into a tiny mockup.
- Moderate build risk, using existing components and tokens.

### B. Full-bleed mockup studio

The scene fills the Preview area edge to edge, with floating scene buttons and a colour rail over the artwork.

- More immersive at desktop size.
- Competing controls over the artwork weaken the ten-second answer and can reduce text readability.
- Hides the print-studio frame, and floating controls are awkward at 320px.
- Higher risk of generic "mockup generator" feel.

Recommendation: **A**, borrowing B's full-bleed treatment only for the enlarged view.

## What stays, moves and is replaced

### Stays

- Colours swatches, colour names, original hex copy and the two-colour note.
- Hero, Brand and custom-mix source data.
- Contrast matrix.
- Vision simulation buttons on the Readability tab.
- Export panel and export syntax.
- Dialog header, close button, Save / Saved, Copy share link, Export tokens and Lock & tweak in Builder.
- Shared links, URL hash validation, theme switching and existing role helpers.
- Builder, SavedDesk, search, filters and grid.
- All design tokens, type families, colours and dependencies.

### Moves

- The current **Live specimen** moves to **Readability** as a diagnostic **Reading test**. Its reported ratio is fixed to check the actual text-on-surface pair, so #241 reports about 1.2:1 rather than 4.6:1. Vision modes continue to affect this test and the swatch list, and the note explains that ratios, exports and the Proof Room use the original colours.
- **Roles**, Light/Dark, the four role selects and **Swap roles** stay in **Preview**, collapsed below the proof under **Adjust colours**. They are not moved to Colours.
- The Roles help text mentions the Proof Room and export.
- The Export note becomes: `Wada colours only. Showing the roles currently chosen above.` Exports follow the roles shown in the Proof Room.

### Replaced

- **Preview becomes the Proof Room.** The 60/30/10 and Equal bands layout previews are removed; `bands` state and the `showBands` prop are retired in favour of Proof Room support.
- The old `swapped` flag is replaced by explicit role overrides for the active mode. Swap, Shuffle and Reset all write the same overrides so the proof and export always agree. Light and dark roles remain separate; Reset clears both modes.
- **Swap roles** lives inside the collapsed **Adjust colours** section. Outside the proof, the only colour actions are **Shuffle colours** and **Reset colours**.
- **Shuffle colours** rotates the four current role paints one step, using only palette colours:
  - `background ← accent`
  - `surface ← background`
  - `text ← surface`
  - `accent ← text`
  It writes explicit overrides for the active mode, clears the old swap flag and skips to the next distinct arrangement. A one-colour palette disables Shuffle. Your own palette colours are never changed.
- **Reset colours** clears overrides in both modes and restores the automatic roles.
- Not in v1: a third scene, uploading a logo or image, dragging/repositioning elements, Proof Room in SavedDesk or Custom Builder, Proof Room state in the URL or localStorage, or saved drafts after the palette dialog closes.

## Colour mapping and contrast rules

Roles remain **background**, **surface**, **text** and **accent**. Each scene paints them the same way:

- **Field** = background.
- **Panel** = surface: the website art sheet and the poster information block.
- **Display** = accent: the halftone circle/arch, bars, primary button fill and Free entry stamp.
- **Ink** = text: copy and decorative rules or dots, so the text colour is visible as artwork even when text is rescued.
- Every text area sits on a solid Wada fill. Patterns and artwork never sit behind copy.

### Two, three and four colours

- **2 colours A/B:** background = surface = A; text = accent = B. Field and panel are A; display and button are B. No invented third tone.
- **3 colours A/B/C:** background A, surface B, text C, accent C. The accent plate falls back when its fill equals its ink.
- **4 colours A/B/C/D:** all four roles are used; the accent plate starts with C on D.

### Foreground choice per zone

Pick the first role whose hex is **different from the plate fill**, in this order:

| Plate fill | Foreground order |
|---|---|
| background | text → accent → surface |
| surface | text → accent → background |
| accent | text → background → surface |

If every role has the same hex, use text as the palette foreground. The fill always stays a Wada colour.

### Zones

Every scene has exactly four text areas:

| Scene | Zone | Plate fill | Palette foreground order starts at |
|---|---|---|---|
| Website | Top bar and navigation | background | text |
| Website | Headline, body and text link | background | text |
| Website | Primary button label | accent | text |
| Website | Visit line | background | text |
| Poster | Date and venue | background | text |
| Poster | Headline | background | text |
| Poster | Information block | surface | text |
| Poster | Free entry stamp | accent | text |

The website surface panel is artwork only and carries no text. That is why #139's website stays at 9.8:1 and its poster drops to 7.9:1 at the surface information block.

### Studio black and white

- The AA threshold is **4.5:1 for every text area**, including the headline. Do not use the large-text exception.
- Ratios use the existing `contrast()` and are displayed with `formatRatio()`: truncated, never rounded, such as `4.4:1`.
- **Readable** is the default. If the palette's foreground fails 4.5:1, that zone's ink becomes **studio black `#000000`** or **studio white `#FFFFFF`**, whichever has the higher contrast with the fill. Ties choose studio black. The guaranteed floor is about 4.58:1.
- Studio inks are always labelled **studio black** or **studio white** and are described as **not Wada colours**. Never present them as Wada's colours.
- If **Palette only** is chosen, the palette's own foreground stays, the ratio is reported plainly and the zone is shown as failing. Rescue is per zone, not per scene. The choice disappears when no zone fails and lasts for the current palette only. Reset or a palette change turns Readable back on.
- The palette is never altered to rescue text. Wada colours remain exactly as they appear in `colors.json`.

### Readability result

The result is about the text actually on screen:

- Report the lowest ratio across the four rendered text areas in this scene, not an average, and not only the background pair.
- Also record the lowest palette-only ratio so rescue can be explained.
- No failure means no rescue toggle and no studio ink.

| Palette | Light roles (background / surface / text / accent) | Website | Poster |
|---|---|---|---|
| #139 | `#b6bfc1` / `#97acc8` / `#051230` / `#051230` | All 4 pass; lowest 9.8:1; no rescue | All 4 pass; lowest 7.9:1 (info block); no rescue |
| #241 | `#ffefae` / `#dd4027` / `#547076` / `#c5a56e` | 1 of 4 rescued (button 2.2 → 8.9); lowest readable 4.6:1; palette-only lowest 2.2:1 | 2 of 4 rescued (info 1.2 → 4.8; stamp 2.2 → 8.9); lowest readable 4.6:1; palette-only lowest 1.2:1 |
| #131 | `#d96629` / `#00939b` / `#bb7125` / `#bb7125` | All 4 rescued with studio black; lowest 5.5:1; palette-only lowest 1.0:1 | All 4 rescued with studio black; lowest 5.5:1; palette-only lowest 1.0:1 |
| #001 (2 colours) | `#d96629` / `#d96629` / `#0093a5` / `#0093a5` | All 4 rescued with studio black; lowest 5.7:1; palette-only lowest 1.0:1 | All 4 rescued with studio black; lowest 5.7:1; palette-only lowest 1.0:1 |

## Wireframes

### Desktop website preview

```
┌───────────────────────────── palette dialog header ─────────────────────────────┐
│ Palette #241   Good for text · 4.6:1                              [x]            │
│ [Save] [Copy share link] [Export tokens] [Lock & tweak in Builder]              │
│ [Colours] [Preview] [Readability] [Export]                                       │
│                                                                                  │
│ Proof Room                                                                       │
│ See this palette on a sample website and poster. Edit the headline...             │
│ Proof scene  [Website] [Poster]                          [Enlarge] [Shuffle] [Reset]│
│                                                                                  │
│ ·  ·  ·  dot-grid proofing table  ·  ·  ·                                       │
│   ┌─ crop mark ────────────────────────────────────────────── crop mark ─┐       │
│   │ [Halftone Press]          Work   Services   Visit                     │       │
│   │                                                                       │       │
│   │          Letterpress and risograph                                    │       │
│   │          Print worth keeping.          ╭───────────────╮             │       │
│   │          Books, posters and invitations │  halftone art │             │       │
│   │          printed by hand in small runs. ╰───────────────╯             │       │
│   │          [Book a press run]   See recent work                         │       │
│   │                                                                       │       │
│   │ Open Tuesday to Saturday, 12 Mill Lane                                │       │
│   └───────────────────────────────────────────────────────────────────────┘       │
│                                                                                  │
│ Proof slip                                                                       │
│ Inks: Wada colours plus studio black #000000 for text (not a Wada colour)         │
│ In this scene                                                                    │
│ Readable. 1 of 4 text areas use studio black (not Wada colours) because...        │
│ Text colour  (Readable) (Palette only)                                           │
│                                                                                  │
│ ▸ Adjust colours                                                                 │
└──────────────────────────────────────────────────────────────────────────────────┘
```

The sheet is the focal element and dominates the width. The Preview tab is opened at the top; the proof appears before the result slip and before the collapsed controls.

### Desktop poster preview

```
┌───────────────────────────── palette dialog header ─────────────────────────────┐
│ ... tabs ...                                                                     │
│ Proof Room                                                                       │
│ scene buttons + Enlarge / Shuffle / Reset                                        │
│ ·  ·  ·  dot-grid proofing table  ·  ·  ·                                       │
│                         ┌─ crop mark ───────────── crop mark ─┐                  │
│                         │ 14 to 16 Nov 2026                  │                  │
│                         │ Old Market Hall, 20 River Street   │                  │
│                         │                                    │                  │
│                         │      ╭──────────────╮              │                  │
│                         │      │ halftone arch│              │                  │
│                         │      ╰──────────────╯              │                  │
│                         │                                    │                  │
│                         │ The Paper Fair                     │                  │
│                         │ ┌────────────────────────────────┐ │                  │
│                         │ │ Three days of presses, paper   │ │                  │
│                         │ │ and type.                      │ │                  │
│                         │ │ Talks, demonstrations and a    │ │                  │
│                         │ │ Saturday print swap.           │ │                  │
│                         │ └────────────────────────────────┘ │                  │
│                         │                   (Free entry)      │                  │
│                         └─────────────────────────────────────┘                  │
│ Proof slip + result                                                              │
│ ▸ Adjust colours                                                                 │
└──────────────────────────────────────────────────────────────────────────────────┘
```

The poster is a portrait sheet centred on the proofing table with real margin around it. It is composed differently from the website: stacked date block, artwork arch, oversized headline, surface info panel and a rotated accent stamp.

### 320px website and poster

```
┌──────────────────────┐   ┌──────────────────────┐
│ Proof Room           │   │ Proof Room           │
│ [Website] [Poster]   │   │ [Enlarge]            │
│ [Shuffle] [Reset]    │   │                      │
│ ┌─ crop mark ──────┐ │   │ ┌─ crop mark ──────┐ │
│ │ Halftone Press   │ │   │ │ 14 to 16 Nov     │ │
│ │ Work Services    │ │   │ │ Old Market Hall  │ │
│ │                  │ │   │ │                  │ │
│ │ Letterpress and  │ │   │ │   [halftone]     │ │
│ │ risograph        │ │   │ │                  │ │
│ │ Print worth      │ │   │ │ The Paper Fair   │ │
│ │ keeping.         │ │   │ │ ┌──────────────┐ │ │
│ │ Books, posters   │ │   │ │ │ Three days...│ │ │
│ │ and invitations  │ │   │ │ │ Talks...     │ │ │
│ │ [Book a press    │ │   │ │ └──────────────┘ │ │
│ │  run]            │ │   │ │      (Free entry)│ │
│ │ See recent work  │ │   │ └──────────────────┘ │
│ │ Open Tuesday...  │ │   │ Proof slip           │
│ └──────────────────┘ │   │ Result               │
│ Proof slip           │   │ ▸ Adjust colours     │
│ Result               │   │                      │
│ ▸ Adjust colours     │   │                      │
└──────────────────────┘   └──────────────────────┘
```

One column, 16px page gutter or less where the dialog narrows, no sideways scroll. Scene and action buttons wrap inside the dialog rather than widening it. The poster sheet stays portrait; both sheets may grow taller to fit the copy. `Adjust colours` sits below the result and is collapsed by default.

### Desktop enlarged view

```
┌──────────────────────── modal dialog, top layer, centred ───────────────────────┐
│ Website hero                                      [Close]  (sticky header)       │
│ ┌─────────────────────────────────────────────────────────────────────────────┐ │
│ │                                                                             │ │
│ │   the live scene, full width of the modal, up to 78dvh, scroll inside       │ │
│ │   no editing controls, no text-colour toggle                                │ │
│ │                                                                             │ │
│ └─────────────────────────────────────────────────────────────────────────────┘ │
│ Inks: ...   In this scene   Readable. ...                                       │
└──────────────────────────────────────────────────────────────────────────────────┘
```

### 320px enlarged view

```
┌──────────────────────┐
│ Website hero [Close] │  sticky header
│ ┌──────────────────┐ │
│ │                  │ │
│ │  scene at full   │ │
│ │  available width │ │
│ │                  │ │
│ └──────────────────┘ │
│ Proof slip           │
│ Result               │
│ (dialog itself       │
│  scrolls)            │
└──────────────────────┘
```

The enlarged view is an explicitly centred native modal `<dialog>` in the top layer above the palette dialog. It does not use `useFloatingDialog`, is not draggable, and closes only by its Close button or Escape. It shows the same proof slip and current result, without the text-colour buttons.

## On-screen wording

- Title: **Proof Room**
- Subline: `See this palette on a sample website and poster. Edit the headline to try your words.`
- Proof Room hint: explains that Shuffle and Reset only rearrange the palette's roles, and that studio black/white used to rescue text are not Wada colours.
- Scene group: `Proof scene` with buttons `Website`, `Poster`. Enlarged titles: `Website hero`, `Editorial poster`.
- Actions: `Enlarge`, `Shuffle colours`, `Reset colours`. Inside **Adjust colours**: `Swap roles`, `Light`, `Dark` and the four role selects.
- Headline field: label `Headline`; placeholder `Print worth keeping.` for the website and `The Paper Fair` for the poster; helper `Up to 40 characters. Leave empty for the sample headline.`; count such as `19/40`.
- Loading while the Proof Room code loads: `Setting out the proof...`

### Website copy

- `Halftone Press`
- Navigation: `Work`, `Services`, `Visit`
- Eyebrow: `Letterpress and risograph`
- Default headline: `Print worth keeping.`
- Body: `Books, posters and invitations printed by hand in small runs.`
- Primary button: `Book a press run`
- Text link: `See recent work`
- Visit line: `Open Tuesday to Saturday, 12 Mill Lane`

### Poster copy

- Date: `14 to 16 Nov 2026`
- Venue: `Old Market Hall, 20 River Street`
- Default headline: `The Paper Fair`
- Information block: `Three days of presses, paper and type.` and `Talks, demonstrations and a Saturday print swap.`
- Stamp: `Free entry`

### Proof slip and result

- Proof slip when no studio ink is used: `Inks: Wada colours only`
- One studio ink: `Inks: Wada colours plus studio black #000000 for text (not a Wada colour)`
- Both studio inks: `Inks: Wada colours plus studio black #000000 and studio white #FFFFFF for text (not Wada colours)`
- Result heading: `In this scene`
- Text choice group label (shown only when at least one palette zone fails): `Text colour` with options `Readable` and `Palette only`.
- All pass: `Readable. All {n} text areas pass AA. Lowest contrast {ratio}.`
- Some rescued: `Readable. {k} of {n} text areas use {studio inks} (not Wada colours) because the palette's own colours only reach {worst}. Lowest contrast {low}.` Use `All {n}` when every zone is rescued.
- Palette only failure: `Hard to read. {k} of {n} text areas are too faint for AA. Lowest contrast {worst}. Choose Readable to add studio black or white where needed.`
- Result hint: explains that every visible text area is checked and that `#000000` and `#FFFFFF` are studio inks, not Wada colours.
- Readability tab: specimen heading becomes `Reading test`. Vision note: the reading test and swatches use the simulated colours; original ratios, exports and the Proof Room are unchanged.
- Export note: `Wada colours only. Showing the roles currently chosen above.`

## Motion, keyboard and edge cases

### Motion

- Lazy loading the Proof Room reserves its space and fades in over 150ms.
- Scene switch: 180ms opacity and a 6px translate. Light motion (coarse pointer or width below 768px): 140ms opacity only. Reduced motion: instant.
- Enlarged view: open opacity with scale 0.97→1 over 220ms; close opacity 150ms. Reduced motion: 150ms opacity only, no transform.
- Shuffle, Swap, Reset, Readable/Palette only and typing are instant. No colour tweens or layout animation.
- Animate only transform and opacity. No autoplay, parallax or scroll hijacking.
- Every motion change has a `prefers-reduced-motion` path.

### Keyboard and screen readers

- All controls are real buttons and inputs. Groups use `role="group"` and `aria-pressed`.
- Headline input is labelled, has `maxLength={40}`, `aria-describedby` for the helper and count, and `dir="auto"`. The scene headline is a heading in the scene's heading order.
- Decorative SVG artwork is `aria-hidden`. Icons are inline SVG.
- Result changes for scene, role, mode or text choice are announced in a polite live region. Typing a headline is not announced.
- Enlarged view uses a native modal `<dialog>`: focus moves to Close on open, Tab stays inside, Escape closes only the enlarged view through an outer cancel guard, and focus returns to Enlarge on close. A second Escape closes the palette dialog. There is no backdrop close.
- 44px or 40px touch targets at minimum, visible focus rings, no keyboard traps.

### Edge cases

- Empty or whitespace-only headline shows the sample headline. Pasted text is capped at 40 characters.
- A 40-character unbroken headline wraps anywhere (`overflow-wrap: anywhere`). Scenes may grow taller; nothing causes sideways scroll at 320px.
- Headlines are React text nodes, never HTML. Special characters, quotes, `<`, RTL text and emoji stay literal. Do not use `innerHTML`, `dangerouslySetInnerHTML`, `eval` or `new Function`.
- Drafts are kept per scene while the palette dialog is open and survive role, mode, scene and section changes. They reset when the palette changes or the dialog closes.
- Duplicate role colours use the fallback chain. A palette where every colour is identical still rescues every zone and reports 1.0:1 palette-only.
- Shuffle rotates the current roles including overrides, writes explicit overrides, and is disabled for a one-colour palette or when no distinct arrangement exists.
- Readable is on by default. Palette only lasts only while the same palette stays open; Reset or a palette change turns Readable back on. The choice is hidden when there is nothing to rescue.
- Vision simulation on Readability never changes the Proof Room. Exports and shared links keep their existing shapes and use the role overrides currently chosen.
- The Proof Room code loads only when Preview is opened, so the entry bundle does not carry it.

## Build stages

Stop after each stage for review.

### Stage 1: Rules and tests

Add `src/lib/proof.ts` and `src/lib/proof.test.ts`:

- Scene zone definitions and labels.
- Foreground fallback chains and studio ink selection.
- Role rotation for Shuffle.
- Headline limit/default helper.
- Readable and Palette-only results for a scene.
- Tests over all 348 palettes in both modes, all four shuffle states, the worked palettes #139, #241, #131 and #001, boundary headlines and single-colour palettes.

No UI change in this stage.

### Stage 2: Website proof in Preview

- Add the lazily loaded `src/components/proof/ProofRoom.tsx` and `WebsiteScene.tsx`.
- Replace Preview's bands and specimen with the Proof Room in the palette dialog only.
- Keep role controls in Preview under the collapsed **Adjust colours** section.
- Put only Enlarge, Shuffle colours and Reset colours outside the proof.
- Move the old specimen to Readability as the Reading test with its corrected pair.
- Add headline editing, proof slip, result, live announcements and session drafts.
- Replace the `swapped` flag with explicit active-mode overrides shared by proof and export.
- Remove bands state and `showBands`.
- Update e2e coverage: lazy chunk, #139 and #131, headline and roles, 320px no overflow, exports follow role edits.

### Stage 3: Poster and scene switch

- Add `PosterScene.tsx`, poster zones and per-scene drafts.
- Add Website/Poster switch.
- Verify #241 rescues 1 website zone vs 2 poster zones, drafts survive switching, and 320px has no overflow.

### Stage 4: Enlarged view

- Add `ProofRoomDialog.tsx`, the Enlarge action and the outer Escape guard.
- Test focus move and return, Tab containment, Escape order and 320px layout.

### Stage 5: Motion, responsiveness and hardening

- Implement motion with light and reduced branches.
- Test long, blank, RTL and special-character headlines.
- Check 4x CPU-throttled 320px interactions: 10 rapid Shuffle/Swap operations, no sideways scroll, no interaction over 500ms.
- Recheck vision, shared links, exports and bundle sizes.

### Stage 6: Docs and final proof

- Update WADA-LAB.md sections 4.12, 5.1, 6 and 7 and the feature list if needed.
- Refresh `docs/screenshots/plate-preview.png`.
- Run `npm run check` and inspect widths, modes and palettes.

## Risks

- **Scene art quality:** the artwork and composition carry the print-studio feel. They need inspection in the browser, not only unit tests.
- **Studio inks must stay honest:** every rescued text area must be labelled as using a non-Wada ink.
- **Nested dialog focus:** the enlarged view sits above the palette dialog. Test opening, Escape, focus return and backdrop clicks carefully.
- **E2E churn:** Preview tests will change as bands and the old specimen are replaced.
- **CSS growth:** new styles belong in tokens and Tailwind classes; do not add unlayered CSS that overrides button/input/select type.
- **Session-only state:** drafts, Shuffle order and Palette only are not saved or shared. This is intentional for v1.

## Cut from v1

- No third scene, image or logo upload, drag to reposition or custom art.
- No Proof Room state in the URL, localStorage or saved palettes.
- No Proof Room in SavedDesk or Custom Builder.
- No animated colour tweens, carousels, autoplay or parallax.
- No new dependencies, fonts, remote assets or colour data.
- No change to export or share-link syntax.
- No palette edits: Wada colours and the original data are never altered, and every rescue is labelled as a variant.

## Decided for v1

- Sample names, studio black and white, 40-character headlines and session-only drafts stay as described.
- Text rescue uses pure `#000000` and `#FFFFFF`, labelled studio black and studio white.
- Shuffle changes the roles shown, and exports follow the roles shown.
- Scope is the palette dialog only.
- Stop after each stage for review.

## Working agreement

- Follow the repository rules in `AGENTS.md`.
- Free tools and existing packages only; ask before installing anything.
- Never invent colour values; every Wada colour comes from `colors.json`.
- Join colours by name, never by index.
- No CDN scripts, styles, fonts or remote assets.
- Keep dependencies minimal; no GSAP.
- Run unit tests, browser tests and production audit (`npm run check`) before calling a stage done.

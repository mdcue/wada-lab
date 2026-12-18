// scripts/build-data.mjs
// Builds src/data/combos.json from the two raw files in data/raw/.
//
// Rules (learned from auditing the real files):
//  1. colors.json is the ONLY source of colour values (hex, rgb, lab, cmyk).
//  2. color_combos.json is used ONLY for which colours belong to a combination, and their order.
//  3. Join by colour NAME. The `index` field in color_combos.json is unreliable; ignore it.
//  4. Ignore `hex` in color_combos.json (naive CMYK conversion, 43 entries are wrong, e.g. Citrine = #000000).
//  5. One known name mismatch is fixed through ALIASES below. Any other mismatch stops the build.
//  6. `swatch` (0 to 5) is the swatch collection a colour belongs to. It is carried through on every colour,
//     and each combination lists the collections it draws from, so the app can browse and filter by collection.
//
// Do not import this file from the app or from tests: it runs the build when imported.
// Shared colour maths for the app belongs in src/lib/color.ts.
//
// Run: node scripts/build-data.mjs [rawDir] [outFile]

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const rawDir = process.argv[2] ?? 'data/raw';
const outFile = process.argv[3] ?? 'src/data/combos.json';

const ALIASES = { 'Mars Brown / Tobacco': 'Mars Brown Tobacco' };
const HEX = /^#[0-9a-f]{6}$/;

const colors = JSON.parse(readFileSync(`${rawDir}/colors.json`, 'utf8'));
const combos = JSON.parse(readFileSync(`${rawDir}/color_combos.json`, 'utf8'));

const fail = (msg) => { console.error('BUILD FAILED:', msg); process.exit(1); };

// ---- colour maths (WCAG 2.x), hand-written, no dependency ----
const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const tier = (ratio) => (ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : ratio >= 3 ? 'large' : 'none');

// ---- validate colours ----
if (colors.length !== 159) fail(`expected 159 colours, got ${colors.length}`);
const byName = new Map();
for (const c of colors) {
  if (!HEX.test(c.hex)) fail(`bad hex for ${c.name}: ${c.hex}`);
  if (byName.has(c.name)) fail(`duplicate colour name: ${c.name}`);
  byName.set(c.name, c);
}

// ---- validate and join combinations ----
if (combos.length !== 348) fail(`expected 348 combinations, got ${combos.length}`);
const out = [];
combos.forEach((combo, i) => {
  if (combo.id !== i + 1) fail(`combination ids must run 1..348 in order, got ${combo.id} at position ${i + 1}`);
  if (combo.colors.length < 2 || combo.colors.length > 4) fail(`combination ${combo.id} has ${combo.colors.length} colours`);
  const members = combo.colors.map((m) => {
    const name = ALIASES[m.name] ?? m.name;
    const c = byName.get(name);
    if (!c) fail(`combination ${combo.id}: unknown colour "${m.name}"`);
    return c;
  });
  const hexes = members.map((c) => c.hex);
  if (new Set(hexes).size !== hexes.length) fail(`combination ${combo.id} repeats a colour`);

  let best = 0;
  for (let a = 0; a < hexes.length; a++)
    for (let b = a + 1; b < hexes.length; b++) best = Math.max(best, contrast(hexes[a], hexes[b]));

  out.push({
    id: combo.id,
    count: members.length,
    bestContrast: Math.round(best * 100) / 100,
    tier: tier(best),
    collections: [...new Set(members.map((c) => c.swatch))].sort((x, y) => x - y),
    colors: members.map((c) => ({ name: c.name, hex: c.hex, rgb: c.rgb, cmyk: c.cmyk, lab: c.lab.map((n) => Math.round(n * 100) / 100), swatch: c.swatch })),
  });
});

// ---- cross-check: colors.json "combinations" is a reverse index and must agree ----
const fromCombos = new Map();
out.forEach((c) => c.colors.forEach((m) => {
  if (!fromCombos.has(m.name)) fromCombos.set(m.name, new Set());
  fromCombos.get(m.name).add(c.id);
}));
for (const c of colors) {
  const a = [...(fromCombos.get(c.name) ?? [])].sort((x, y) => x - y).join(',');
  const b = [...c.combinations].sort((x, y) => x - y).join(',');
  if (a !== b) fail(`reverse index disagrees for ${c.name}: combos file says [${a}], colors file says [${b}]`);
}
const unused = colors.filter((c) => !fromCombos.has(c.name));
if (unused.length) fail(`colours used by no combination: ${unused.map((c) => c.name).join(', ')}`);

mkdirSync(dirname(outFile), { recursive: true });
writeFileSync(outFile, JSON.stringify(out));
const tiers = out.reduce((t, c) => ((t[c.tier] = (t[c.tier] ?? 0) + 1), t), {});
console.log(`OK: ${out.length} combinations, ${colors.length} colours -> ${outFile}`);
console.log('by size:', [2, 3, 4].map((n) => `${n}: ${out.filter((c) => c.count === n).length}`).join(', '));
console.log('by best-pair tier:', tiers);

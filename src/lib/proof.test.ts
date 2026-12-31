import { describe, expect, it } from 'vitest';
import {
  assignRoles,
  contrast,
  formatRatio,
  type Mode,
  type RoleName,
  type Roles,
} from './color';
import { comboById, combos } from './data';
import {
  artColours,
  clipHeadline,
  evaluateProof,
  foregroundChain,
  HEADLINE_MAX,
  headlineLength,
  paletteForeground,
  PROOF_AA_RATIO,
  PROOF_HEADLINES,
  PROOF_SCENE_IDS,
  PROOF_SCENES,
  proofHeadline,
  proofInksLine,
  proofResultMessage,
  rotateRoles,
  shuffleRoles,
  STUDIO_INKS,
  studioInkFor,
  type ProofScene,
  type ProofZoneId,
} from './proof';

const rolesOf = (id: number, mode: Mode = 'light') => assignRoles(comboById.get(id)!.colors, mode);

const byId = (scene: ProofScene, roles: Roles, textMode: 'readable' | 'palette' = 'readable') =>
  Object.fromEntries(evaluateProof(scene, roles, textMode).zones.map((zone) => [zone.id, zone])) as Record<
    ProofZoneId,
    ReturnType<typeof evaluateProof>['zones'][number]
  >;

const roleHexes = (roles: Roles) => Object.values(roles).map((color) => color.hex);

describe('proof scene definitions', () => {
  it('gives the website and poster four solid-plate text areas each', () => {
    expect(PROOF_SCENES.website.zones.map((zone) => [zone.id, zone.plate])).toEqual([
      ['header', 'background'],
      ['hero', 'background'],
      ['button', 'accent'],
      ['visit', 'background'],
    ]);
    expect(PROOF_SCENES.poster.zones.map((zone) => [zone.id, zone.plate])).toEqual([
      ['dates', 'background'],
      ['headline', 'background'],
      ['info', 'surface'],
      ['stamp', 'accent'],
    ]);
    for (const scene of PROOF_SCENE_IDS) {
      expect(PROOF_SCENES[scene].zones).toHaveLength(4);
      for (const zone of PROOF_SCENES[scene].zones) {
        expect(zone.label.trim()).not.toBe('');
        expect(['background', 'surface', 'text', 'accent']).toContain(zone.plate);
      }
    }
    const ids = PROOF_SCENE_IDS.flatMap((scene) => PROOF_SCENES[scene].zones.map((zone) => zone.id));
    expect(new Set(ids).size).toBe(8);
  });

  it('carries the scene names, enlarged titles and sample headlines', () => {
    expect(PROOF_SCENES.website).toMatchObject({ name: 'Website', title: 'Website hero' });
    expect(PROOF_SCENES.poster).toMatchObject({ name: 'Poster', title: 'Editorial poster' });
    expect(PROOF_HEADLINES).toEqual({ website: 'Print worth keeping.', poster: 'The Paper Fair' });
    expect(PROOF_AA_RATIO).toBe(4.5);
  });
});

describe('foreground fallback chains', () => {
  it('looks for text first, then accent, then the remaining plate', () => {
    expect(foregroundChain('background')).toEqual(['text', 'accent', 'surface']);
    expect(foregroundChain('surface')).toEqual(['text', 'accent', 'background']);
    expect(foregroundChain('accent')).toEqual(['text', 'background', 'surface']);
  });

  it('skips a role whose hex matches the plate fill', () => {
    const roles = rolesOf(139);
    expect(paletteForeground('background', roles)).toBe('text');
    expect(paletteForeground('surface', roles)).toBe('text');
    expect(paletteForeground('accent', roles)).toBe('background');
  });

  it('falls back to text when every role has the same hex', () => {
    const only = combos[0].colors[0];
    const same: Roles = { background: only, surface: only, text: only, accent: only };
    for (const plate of ['background', 'surface', 'accent'] as const) {
      expect(paletteForeground(plate, same)).toBe('text');
    }
  });
});

describe('studio inks', () => {
  it('names pure black and white as studio inks, never Wada colours', () => {
    expect(STUDIO_INKS.black).toEqual({ name: 'studio black', hex: '#000000' });
    expect(STUDIO_INKS.white).toEqual({ name: 'studio white', hex: '#FFFFFF' });
  });

  it('picks whichever of black and white contrasts more with the fill', () => {
    expect(studioInkFor('#ffefae')).toBe(STUDIO_INKS.black);
    expect(studioInkFor('#051230')).toBe(STUDIO_INKS.white);
    for (const combo of combos) {
      for (const color of combo.colors) {
        const studio = studioInkFor(color.hex);
        const best = Math.max(contrast('#000000', color.hex), contrast('#FFFFFF', color.hex));
        expect(contrast(studio.hex, color.hex)).toBeCloseTo(best, 10);
        expect(contrast(studio.hex, color.hex)).toBeGreaterThanOrEqual(PROOF_AA_RATIO);
      }
    }
  });
});

describe('role shuffle', () => {
  it('rotates one step: background←accent, surface←background, text←surface, accent←text', () => {
    const roles = rolesOf(241);
    const next = rotateRoles(roles);
    expect(next.background).toBe(roles.accent);
    expect(next.surface).toBe(roles.background);
    expect(next.text).toBe(roles.surface);
    expect(next.accent).toBe(roles.text);
    expect(shuffleRoles(roles)).toEqual(next);
  });

  it('cycles through four distinct arrangements and returns to the start', () => {
    for (const combo of combos) {
      for (const mode of ['light', 'dark'] as const) {
        const start = assignRoles(combo.colors, mode);
        const allowed = new Set(combo.colors.map((color) => color.hex));
        const states: Roles[] = [start];
        let current = start;
        for (let step = 0; step < 4; step += 1) {
          current = shuffleRoles(current);
          expect(roleHexes(current).every((hex) => allowed.has(hex))).toBe(true);
          if (step < 3) states.push(current);
        }
        expect(current).toEqual(start);
        expect(new Set(states.map((state) => roleHexes(state).join('|'))).size).toBe(4);
      }
    }
  });

  it('keeps the arrangement when every rotation would look identical', () => {
    const only = combos[0].colors[0];
    const same: Roles = { background: only, surface: only, text: only, accent: only };
    expect(shuffleRoles(same)).toEqual(same);
  });
});

describe('headline rules', () => {
  it('uses the scene sample when the draft is empty or whitespace', () => {
    expect(proofHeadline('', 'website')).toBe('Print worth keeping.');
    expect(proofHeadline('   \t  ', 'poster')).toBe('The Paper Fair');
  });

  it('trims and caps at 40 whole characters', () => {
    expect(HEADLINE_MAX).toBe(40);
    expect(proofHeadline('  Autumn press fair  ', 'website')).toBe('Autumn press fair');
    const exactly = 'A'.repeat(40);
    expect(proofHeadline(exactly, 'website')).toBe(exactly);
    expect(proofHeadline('B'.repeat(60), 'poster')).toBe('B'.repeat(40));
    expect(proofHeadline(`${'C'.repeat(40)}tail`, 'website')).toBe('C'.repeat(40));
    expect(proofHeadline('x'.repeat(500), 'poster')).toBe('x'.repeat(40));
    expect(headlineLength('x'.repeat(500))).toBe(500);
  });

  it('keeps literal special characters, RTL text and whole emoji', () => {
    const tricky = `<b>Tom & Jerry's "press"</b>`;
    expect(proofHeadline(tricky, 'website')).toBe(tricky);
    const rtl = 'مطبعة الورق';
    expect(proofHeadline(rtl, 'poster')).toBe(rtl);
    const whole = `${'A'.repeat(38)}😀`;
    expect(whole.length).toBe(40);
    expect(proofHeadline(whole, 'website')).toBe(whole);
    const forty = `${'A'.repeat(39)}😀`;
    expect(proofHeadline(forty, 'website')).toBe(forty);
  });

  it('counts and clips emoji clusters as one character without splitting them', () => {
    const clusters = [`👨‍👩‍👧‍👦`, '🇬🇧', '👍🏽', 'e\u0301', '😀'];
    for (const cluster of clusters) {
      expect(headlineLength(cluster)).toBe(1);
      expect(clipHeadline(cluster)).toBe(cluster);
      expect(proofHeadline(`${'A'.repeat(39)}${cluster}`, 'poster')).toBe(`${'A'.repeat(39)}${cluster}`);
      expect(proofHeadline(`${'A'.repeat(40)}${cluster}`, 'poster')).toBe('A'.repeat(40));
      expect(clipHeadline(`${'A'.repeat(50)}${cluster}`)).toBe('A'.repeat(40));
    }
    const family = '👨‍👩‍👧‍👦';
    expect(family.length).toBeGreaterThan(1);
    const clipped = clipHeadline('A'.repeat(38) + family.repeat(3));
    expect(headlineLength(clipped)).toBe(40);
    expect(clipped.endsWith(family)).toBe(true);
    expect(clipped).toBe('A'.repeat(38) + family.repeat(2));
    expect(proofHeadline(' ', 'website')).toBe('Print worth keeping.');
  });

  it('handles a full 40-character headline made only of emoji clusters', () => {
    const forty = '👨‍👩‍👧‍👦'.repeat(40);
    expect(headlineLength(forty)).toBe(40);
    expect(clipHeadline(forty + '🇬🇧')).toBe(forty);
    expect(proofHeadline(forty + '🇬🇧', 'poster')).toBe(forty);
  });
});

describe('worked palettes in light mode', () => {
  it('#139 passes everywhere without rescue; the poster surface block is the lowest pair', () => {
    const roles = rolesOf(139);
    expect(roleHexes(roles)).toEqual(expect.arrayContaining(['#b6bfc1', '#97acc8', '#051230']));

    const website = evaluateProof('website', roles);
    expect(website.rescued).toBe(0);
    expect(website.failed).toBe(0);
    expect(website.allPass).toBe(true);
    expect(website.studioInks).toEqual([]);
    expect(formatRatio(website.lowest)).toBe('9.8:1');
    expect(formatRatio(website.paletteLowest)).toBe('9.8:1');

    const poster = evaluateProof('poster', roles);
    expect(poster.rescued).toBe(0);
    expect(poster.failed).toBe(0);
    expect(poster.allPass).toBe(true);
    expect(poster.studioInks).toEqual([]);
    expect(formatRatio(poster.lowest)).toBe('7.9:1');
    expect(formatRatio(byId('poster', roles).info.paletteRatio)).toBe('7.9:1');
    expect(formatRatio(byId('poster', roles).stamp.paletteRatio)).toBe('9.8:1');

    const paletteOnly = evaluateProof('poster', roles, 'palette');
    expect(paletteOnly.failed).toBe(0);
    expect(paletteOnly.rescued).toBe(0);
    expect(formatRatio(paletteOnly.lowest)).toBe('7.9:1');
  });

  it('#241 rescues the website button once and the poster info block and stamp twice', () => {
    const roles = rolesOf(241);
    expect(roles.background.hex).toBe('#ffefae');
    expect(roles.surface.hex).toBe('#dd4027');
    expect(roles.text.hex).toBe('#547076');
    expect(roles.accent.hex).toBe('#c5a56e');

    const website = evaluateProof('website', roles);
    const websiteZones = byId('website', roles);
    expect(website.rescued).toBe(1);
    expect(website.failed).toBe(0);
    expect(website.studioInks).toEqual([STUDIO_INKS.black]);
    expect(formatRatio(website.lowest)).toBe('4.6:1');
    expect(formatRatio(website.paletteLowest)).toBe('2.2:1');
    expect(websiteZones.button.paletteInk).toBe('#547076');
    expect(formatRatio(websiteZones.button.paletteRatio)).toBe('2.2:1');
    expect(websiteZones.button.studio).toEqual(STUDIO_INKS.black);
    expect(websiteZones.button.ink).toBe('#000000');
    expect(websiteZones.button.inkRole).toBeNull();
    expect(formatRatio(websiteZones.button.ratio)).toBe('8.9:1');
    expect(websiteZones.header.studio).toBeNull();
    expect(websiteZones.hero.studio).toBeNull();
    expect(websiteZones.visit.studio).toBeNull();

    const websiteOnly = evaluateProof('website', roles, 'palette');
    expect(websiteOnly.rescued).toBe(0);
    expect(websiteOnly.failed).toBe(1);
    expect(websiteOnly.allPass).toBe(false);
    expect(formatRatio(websiteOnly.lowest)).toBe('2.2:1');
    expect(formatRatio(websiteOnly.paletteLowest)).toBe('2.2:1');
    expect(byId('website', roles, 'palette').button).toMatchObject({
      ink: '#547076',
      inkRole: 'text',
      studio: null,
      passes: false,
    });

    const poster = evaluateProof('poster', roles);
    const posterZones = byId('poster', roles);
    expect(poster.rescued).toBe(2);
    expect(poster.failed).toBe(0);
    expect(poster.studioInks).toEqual([STUDIO_INKS.black]);
    expect(formatRatio(poster.lowest)).toBe('4.6:1');
    expect(formatRatio(poster.paletteLowest)).toBe('1.2:1');
    expect(formatRatio(posterZones.info.paletteRatio)).toBe('1.2:1');
    expect(formatRatio(posterZones.info.ratio)).toBe('4.8:1');
    expect(posterZones.info.studio).toEqual(STUDIO_INKS.black);
    expect(formatRatio(posterZones.stamp.paletteRatio)).toBe('2.2:1');
    expect(formatRatio(posterZones.stamp.ratio)).toBe('8.9:1');
    expect(posterZones.stamp.studio).toEqual(STUDIO_INKS.black);

    const posterOnly = evaluateProof('poster', roles, 'palette');
    expect(posterOnly.rescued).toBe(0);
    expect(posterOnly.failed).toBe(2);
    expect(posterOnly.allPass).toBe(false);
    expect(formatRatio(posterOnly.lowest)).toBe('1.2:1');
    expect(byId('poster', roles, 'palette').info.passes).toBe(false);
    expect(byId('poster', roles, 'palette').stamp.passes).toBe(false);
    expect(byId('poster', roles, 'palette').dates.passes).toBe(true);
  });

  it('#131 keeps its orange, teal and ochre as artwork and rescues all four text areas in both scenes', () => {
    const roles = rolesOf(131);
    const allowed = new Set(['#d96629', '#00939b', '#bb7125']);
    for (const scene of PROOF_SCENE_IDS) {
      const readable = evaluateProof(scene, roles);
      expect(readable.rescued).toBe(4);
      expect(readable.failed).toBe(0);
      expect(readable.allPass).toBe(true);
      expect(readable.studioInks).toEqual([STUDIO_INKS.black]);
      expect(formatRatio(readable.lowest)).toBe('5.5:1');
      expect(formatRatio(readable.paletteLowest)).toBe('1.0:1');
      for (const zone of readable.zones) {
        expect(allowed.has(zone.fill)).toBe(true);
        expect(allowed.has(zone.paletteInk)).toBe(true);
        if (zone.plate === 'accent') {
          expect(zone.fill).toBe('#bb7125');
          expect(zone.paletteInk).toBe('#d96629');
        } else {
          expect(zone.paletteInk).toBe('#bb7125');
        }
        expect(formatRatio(zone.paletteRatio)).toBe('1.0:1');
        expect(zone.studio).toEqual(STUDIO_INKS.black);
        expect(zone.ink).toBe('#000000');
        expect(zone.inkRole).toBeNull();
        expect(zone.passes).toBe(true);
      }

      const paletteOnly = evaluateProof(scene, roles, 'palette');
      expect(paletteOnly.rescued).toBe(0);
      expect(paletteOnly.failed).toBe(4);
      expect(paletteOnly.allPass).toBe(false);
      expect(formatRatio(paletteOnly.lowest)).toBe('1.0:1');
      expect(paletteOnly.zones.every((zone) => zone.studio === null)).toBe(true);
    }
    expect(byId('website', roles, 'palette').button.inkRole).toBe('background');
    expect(byId('website', roles, 'palette').hero.inkRole).toBe('text');
    expect(byId('website', roles).button.fill).toBe('#bb7125');
    expect(byId('poster', roles).info.fill).toBe('#00939b');
    expect(byId('poster', roles).stamp.fill).toBe('#bb7125');
  });

  it('#001 repeats its two colours across roles and still rescues every text area', () => {
    const roles = rolesOf(1);
    expect(roles.background.hex).toBe('#d96629');
    expect(roles.surface.hex).toBe('#d96629');
    expect(roles.text.hex).toBe('#0093a5');
    expect(roles.accent.hex).toBe('#0093a5');
    for (const scene of PROOF_SCENE_IDS) {
      const readable = evaluateProof(scene, roles);
      expect(readable.rescued).toBe(4);
      expect(readable.failed).toBe(0);
      expect(readable.studioInks).toEqual([STUDIO_INKS.black]);
      expect(formatRatio(readable.lowest)).toBe('5.7:1');
      expect(formatRatio(readable.paletteLowest)).toBe('1.0:1');
      for (const zone of readable.zones) {
        expect(['#d96629', '#0093a5']).toContain(zone.fill);
        expect(['#d96629', '#0093a5']).toContain(zone.paletteInk);
        expect(formatRatio(zone.paletteRatio)).toBe('1.0:1');
        expect(zone.studio).toEqual(STUDIO_INKS.black);
      }
      expect(evaluateProof(scene, roles, 'palette').failed).toBe(4);
    }
    expect(byId('website', roles).button.paletteRole).toBe('background');
    expect(byId('website', roles).hero.paletteRole).toBe('text');
  });
});

describe('all 348 palettes in both modes', () => {
  it('reports the text actually shown and makes every readable zone pass AA', () => {
    expect(combos).toHaveLength(348);
    for (const combo of combos) {
      for (const mode of ['light', 'dark'] as const) {
        const roles = assignRoles(combo.colors, mode);
        const allowed = new Set(combo.colors.map((color) => color.hex));
        for (const scene of PROOF_SCENE_IDS) {
          const readable = evaluateProof(scene, roles, 'readable');
          const palette = evaluateProof(scene, roles, 'palette');
          expect(readable.scene).toBe(scene);
          expect(readable.textMode).toBe('readable');
          expect(palette.textMode).toBe('palette');
          expect(readable.zones).toHaveLength(4);
          expect(palette.zones).toHaveLength(4);
          expect(readable.failed).toBe(0);
          expect(readable.allPass).toBe(true);
          expect(palette.rescued).toBe(0);
          expect(palette.failed).toBe(palette.zones.filter((zone) => !zone.passes).length);
          expect(palette.allPass).toBe(palette.failed === 0);
          expect(readable.rescued).toBe(palette.failed);
          expect(readable.lowest).toBeCloseTo(Math.min(...readable.zones.map((zone) => zone.ratio)), 10);
          expect(readable.paletteLowest).toBeCloseTo(Math.min(...palette.zones.map((zone) => zone.paletteRatio)), 10);
          expect(readable.paletteLowest).toBe(palette.paletteLowest);
          expect(palette.lowest).toBe(palette.paletteLowest);
          expect(new Set(readable.studioInks.map((ink) => ink.hex)).size).toBe(readable.studioInks.length);

          for (let index = 0; index < 4; index += 1) {
            const shown = readable.zones[index];
            const only = palette.zones[index];
            expect(shown.id).toBe(only.id);
            expect(shown.label).toBe(only.label);
            expect(shown.fill).toBe(roles[shown.plate].hex);
            expect(only.fill).toBe(shown.fill);
            expect(allowed.has(shown.fill)).toBe(true);
            expect(shown.paletteRatio).toBeCloseTo(contrast(shown.paletteInk, shown.fill), 10);
            expect(only.paletteRatio).toBe(shown.paletteRatio);
            expect(only.ratio).toBe(only.paletteRatio);
            expect(only.ink).toBe(only.paletteInk);
            expect(only.studio).toBeNull();
            expect(only.inkRole).toBe(only.paletteRole);
            expect(only.passes).toBe(only.paletteRatio >= PROOF_AA_RATIO);
            expect(shown.ratio).toBeCloseTo(contrast(shown.ink, shown.fill), 10);

            if (shown.studio) {
              expect(shown.paletteRatio).toBeLessThan(PROOF_AA_RATIO);
              expect(shown.studio).toBe(studioInkFor(shown.fill));
              expect(shown.ink).toBe(shown.studio.hex);
              expect(shown.inkRole).toBeNull();
              expect(shown.passes).toBe(true);
              expect(shown.ratio).toBeGreaterThanOrEqual(PROOF_AA_RATIO);
            } else {
              expect(shown.paletteRatio).toBeGreaterThanOrEqual(PROOF_AA_RATIO);
              expect(shown.studio).toBeNull();
              expect(shown.ink).toBe(shown.paletteInk);
              expect(shown.inkRole).toBe(shown.paletteRole);
              expect(shown.ratio).toBe(shown.paletteRatio);
              expect(shown.passes).toBe(true);
            }
          }
          if (readable.rescued === 0) expect(readable.studioInks).toEqual([]);
          else expect(readable.studioInks.map((ink) => ink.hex).sort()).toEqual(
            [...new Set(readable.zones.flatMap((zone) => (zone.studio ? [zone.studio.hex] : [])))].sort(),
          );
        }
      }
    }
  });

  it('shuffles only the palette’s own colours and keeps exports in step with the four role states', () => {
    for (const combo of combos) {
      const allowed = new Set(combo.colors.map((color) => color.hex));
      for (const mode of ['light', 'dark'] as const) {
        let roles = assignRoles(combo.colors, mode);
        for (let step = 0; step < 4; step += 1) {
          expect(roleHexes(roles).every((hex) => allowed.has(hex))).toBe(true);
          const result = evaluateProof('website', roles, 'readable');
          for (const zone of result.zones) {
            expect(zone.studio || allowed.has(zone.fill)).toBeTruthy();
            expect(zone.fill).toBe(roles[zone.plate].hex);
          }
          roles = shuffleRoles(roles);
        }
      }
    }
  });
});

describe('single-colour palettes', () => {
  it('rescues every text area, reports 1.0:1 palette-only and cannot shuffle to a new arrangement', () => {
    const only = combos[0].colors[0];
    const roles: Roles = { background: only, surface: only, text: only, accent: only };
    const readable = evaluateProof('poster', roles);
    expect(readable.rescued).toBe(4);
    expect(readable.failed).toBe(0);
    expect(readable.allPass).toBe(true);
    expect(formatRatio(readable.paletteLowest)).toBe('1.0:1');
    expect(readable.studioInks).toEqual([studioInkFor(only.hex)]);
    for (const zone of readable.zones) {
      expect(zone.fill).toBe(only.hex);
      expect(zone.paletteInk).toBe(only.hex);
      expect(zone.paletteRatio).toBeCloseTo(1, 10);
      expect(zone.paletteRole).toBe('text');
      expect(zone.studio).toEqual(studioInkFor(only.hex));
      expect(zone.passes).toBe(true);
    }

    const paletteOnly = evaluateProof('poster', roles, 'palette');
    expect(paletteOnly.rescued).toBe(0);
    expect(paletteOnly.failed).toBe(4);
    expect(paletteOnly.allPass).toBe(false);
    expect(formatRatio(paletteOnly.lowest)).toBe('1.0:1');
    expect(paletteOnly.zones.every((zone) => zone.ink === only.hex && !zone.passes)).toBe(true);
    expect(shuffleRoles(roles)).toEqual(roles);
  });
});

describe('proof slip wording', () => {
  it('reports a palette where every text area passes, with no studio inks', () => {
    const result = evaluateProof('website', rolesOf(139));
    expect(proofInksLine(result)).toBe('Inks: Wada colours only');
    expect(proofResultMessage(result)).toBe('Readable. All 4 text areas pass AA. Lowest contrast 9.8:1.');
  });

  it('names one studio ink, the palette’s worst ratio and the rescued ratio', () => {
    const result = evaluateProof('website', rolesOf(241));
    expect(result.rescued).toBe(1);
    expect(proofInksLine(result)).toBe('Inks: Wada colours plus studio black #000000 for text (not a Wada colour)');
    expect(proofResultMessage(result)).toBe(
      `Readable. 1 of 4 text areas uses studio black (not Wada colours) because the palette's own colours only reach ${formatRatio(result.paletteLowest)}. Lowest contrast ${formatRatio(result.lowest)}.`,
    );
    expect(proofResultMessage(result)).toBe(
      "Readable. 1 of 4 text areas uses studio black (not Wada colours) because the palette's own colours only reach 2.2:1. Lowest contrast 4.6:1.",
    );
  });

  it('uses the plural verb when some but not all text areas are rescued', () => {
    const result = evaluateProof('poster', rolesOf(241));
    expect(result.rescued).toBe(2);
    expect(proofResultMessage(result)).toBe(
      "Readable. 2 of 4 text areas use studio black (not Wada colours) because the palette's own colours only reach 1.2:1. Lowest contrast 4.6:1.",
    );
  });

  it('says All when every text area is rescued and explains palette-only failures', () => {
    const roles = rolesOf(131);
    const result = evaluateProof('website', roles);
    expect(result.rescued).toBe(4);
    expect(proofResultMessage(result)).toContain('Readable. All 4 text areas use studio black (not Wada colours)');
    expect(proofResultMessage(result)).toContain(`Lowest contrast ${formatRatio(result.lowest)}.`);

    const paletteOnly = evaluateProof('website', roles, 'palette');
    expect(proofInksLine(paletteOnly)).toBe('Inks: Wada colours only');
    expect(proofResultMessage(paletteOnly)).toBe(
      `Hard to read. 4 of 4 text areas are too faint for AA. Lowest contrast ${formatRatio(paletteOnly.lowest)}. Choose Readable to add studio black or white where needed.`,
    );
  });

  it('lists black and white together when both studio inks are used', () => {
    const fake = (hex: string) => ({ name: 'Fake', hex, rgb: [0, 0, 0] as [number, number, number], cmyk: [], lab: [0, 0, 0] as [number, number, number], swatch: 0 });
    const roles: Roles = {
      background: fake('#404040'),
      surface: fake('#c0c0c0'),
      text: fake('#808080'),
      accent: fake('#c0c0c0'),
    };
    const paletteOnly = evaluateProof('website', roles, 'palette');
    const readable = evaluateProof('website', roles);
    expect(readable.studioInks).toHaveLength(2);
    expect(proofInksLine(paletteOnly)).toBe('Inks: Wada colours only');
    expect(proofInksLine(readable)).toBe(
      'Inks: Wada colours plus studio black #000000 and studio white #FFFFFF for text (not Wada colours)',
    );
    expect(proofResultMessage(readable)).toContain('use studio black and studio white (not Wada colours)');
  });
});

describe('artwork colours', () => {
  it('keeps the accent dots when they read against the surface', () => {
    expect(artColours(rolesOf(139))).toEqual({ accent: '#051230', ink: '#051230' });
    expect(artColours(rolesOf(241)).accent).toBe('#c5a56e');
  });

  it('falls back to an on-palette role when dark-mode roles collapse onto the surface', () => {
    const dark = rolesOf(139, 'dark');
    expect(dark.accent.hex).toBe(dark.surface.hex);
    expect(artColours(dark)).toEqual({ accent: '#051230', ink: '#051230' });
  });
});

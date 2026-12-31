import { contrast, formatRatio, type RoleName, type Roles } from './color';

export const PROOF_SCENE_IDS = ['website', 'poster'] as const;
export type ProofScene = (typeof PROOF_SCENE_IDS)[number];

export type ProofPlate = 'background' | 'surface' | 'accent';

export type ProofZoneId =
  | 'header'
  | 'hero'
  | 'button'
  | 'visit'
  | 'dates'
  | 'headline'
  | 'info'
  | 'stamp';

export type ProofZone = {
  id: ProofZoneId;
  label: string;
  plate: ProofPlate;
};

export type ProofSceneDefinition = {
  id: ProofScene;
  name: string;
  title: string;
  zones: readonly ProofZone[];
};

const WEBSITE_ZONES: readonly ProofZone[] = [
  { id: 'header', label: 'Top bar and navigation', plate: 'background' },
  { id: 'hero', label: 'Headline, body and text link', plate: 'background' },
  { id: 'button', label: 'Primary button label', plate: 'accent' },
  { id: 'visit', label: 'Visit line', plate: 'background' },
];

const POSTER_ZONES: readonly ProofZone[] = [
  { id: 'dates', label: 'Date and venue', plate: 'background' },
  { id: 'headline', label: 'Headline', plate: 'background' },
  { id: 'info', label: 'Information block', plate: 'surface' },
  { id: 'stamp', label: 'Free entry stamp', plate: 'accent' },
];

export const PROOF_SCENES: Record<ProofScene, ProofSceneDefinition> = {
  website: { id: 'website', name: 'Website', title: 'Website hero', zones: WEBSITE_ZONES },
  poster: { id: 'poster', name: 'Poster', title: 'Editorial poster', zones: POSTER_ZONES },
};

export const PROOF_HEADLINES: Record<ProofScene, string> = {
  website: 'Print worth keeping.',
  poster: 'The Paper Fair',
};

export const HEADLINE_MAX = 40;

/** Every text area passes at 4.5:1, including display type (no large-text exception). */
export const PROOF_AA_RATIO = 4.5;

const FALLBACKS: Record<ProofPlate, readonly RoleName[]> = {
  background: ['text', 'accent', 'surface'],
  surface: ['text', 'accent', 'background'],
  accent: ['text', 'background', 'surface'],
};

/** Order in which a plate looks for a foreground colour that differs from its own fill. */
export function foregroundChain(plate: ProofPlate): readonly RoleName[] {
  return FALLBACKS[plate];
}

/** First role whose hex differs from the plate fill. If all are equal, the text colour is used. */
export function paletteForeground(plate: ProofPlate, roles: Roles): RoleName {
  const fill = roles[plate].hex;
  return FALLBACKS[plate].find((name) => roles[name].hex !== fill) ?? 'text';
}

export const STUDIO_INKS = {
  black: { name: 'studio black', hex: '#000000' },
  white: { name: 'studio white', hex: '#FFFFFF' },
} as const;

export type StudioInk = (typeof STUDIO_INKS)[keyof typeof STUDIO_INKS];

/** Studio black or white, whichever is more readable on the fill. Ties use black. */
export function studioInkFor(fill: string): StudioInk {
  return contrast(STUDIO_INKS.white.hex, fill) > contrast(STUDIO_INKS.black.hex, fill)
    ? STUDIO_INKS.white
    : STUDIO_INKS.black;
}

/** Shuffle moves each current role paint one place: bg←accent, surface←bg, text←surface, accent←text. */
export function rotateRoles(roles: Roles): Roles {
  return {
    background: roles.accent,
    surface: roles.background,
    text: roles.surface,
    accent: roles.text,
  };
}

function sameRoles(a: Roles, b: Roles): boolean {
  return (Object.keys(a) as RoleName[]).every((name) => a[name].hex === b[name].hex);
}

/** Next distinct arrangement, or the same arrangement when every rotation looks identical. */
export function shuffleRoles(roles: Roles): Roles {
  let next = rotateRoles(roles);
  for (let step = 1; step < 4 && sameRoles(next, roles); step += 1) next = rotateRoles(next);
  return next;
}

const headlineSegmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

/** Number of whole characters (grapheme clusters) in a headline. */
export function headlineLength(text: string): number {
  let count = 0;
  for (const _ of headlineSegmenter.segment(text)) count += 1;
  return count;
}

/** Keep at most 40 whole characters; emoji sequences and combining marks are never split. */
export function clipHeadline(text: string): string {
  let clipped = '';
  let count = 0;
  for (const { segment } of headlineSegmenter.segment(text)) {
    if (count === HEADLINE_MAX) break;
    clipped += segment;
    count += 1;
  }
  return clipped;
}

/** Typed headline, trimmed and capped at 40 whole characters; empty or whitespace falls back to the scene sample. */
export function proofHeadline(draft: string, scene: ProofScene): string {
  const text = clipHeadline(draft.trim());
  return text || PROOF_HEADLINES[scene];
}

export type ProofTextMode = 'readable' | 'palette';

export type ProofZoneResult = {
  id: ProofZoneId;
  label: string;
  plate: ProofPlate;
  fill: string;
  paletteRole: RoleName;
  paletteInk: string;
  paletteRatio: number;
  /** The role shown, or null when a studio ink replaces it. */
  inkRole: RoleName | null;
  ink: string;
  ratio: number;
  passes: boolean;
  studio: StudioInk | null;
};

export type ProofResult = {
  scene: ProofScene;
  textMode: ProofTextMode;
  zones: ProofZoneResult[];
  rescued: number;
  failed: number;
  allPass: boolean;
  /** Lowest contrast ratio actually shown in this scene. */
  lowest: number;
  /** Lowest ratio using only the palette's own foregrounds. */
  paletteLowest: number;
  studioInks: StudioInk[];
};

/** The proof slip's inks line, naming studio inks whenever they appear in this scene. */
export function proofInksLine(result: ProofResult): string {
  const inks = [STUDIO_INKS.black, STUDIO_INKS.white].filter((ink) =>
    result.studioInks.some((used) => used.hex === ink.hex),
  );
  if (inks.length === 0) return 'Inks: Wada colours only';
  if (inks.length === 1) {
    return `Inks: Wada colours plus ${inks[0].name} ${inks[0].hex} for text (not a Wada colour)`;
  }
  return `Inks: Wada colours plus ${inks.map((ink) => `${ink.name} ${ink.hex}`).join(' and ')} for text (not Wada colours)`;
}

/** The result sentence for a proof, covering all-pass, studio rescues and palette-only failures. */
export function proofResultMessage(result: ProofResult): string {
  const n = result.zones.length;
  if (result.textMode === 'palette' && result.failed > 0) {
    return `Hard to read. ${result.failed} of ${n} text areas are too faint for AA. Lowest contrast ${formatRatio(result.lowest)}. Choose Readable to add studio black or white where needed.`;
  }
  if (result.rescued > 0) {
    const inks = [STUDIO_INKS.black, STUDIO_INKS.white].filter((ink) =>
      result.studioInks.some((used) => used.hex === ink.hex),
    );
    const subject = result.rescued === n ? `All ${n}` : `${result.rescued} of ${n}`;
    const verb = result.rescued === 1 ? 'uses' : 'use';
    return `Readable. ${subject} text areas ${verb} ${inks.map((ink) => ink.name).join(' and ')} (not Wada colours) because the palette's own colours only reach ${formatRatio(result.paletteLowest)}. Lowest contrast ${formatRatio(result.lowest)}.`;
  }
  return `Readable. All ${n} text areas pass AA. Lowest contrast ${formatRatio(result.lowest)}.`;
}

/** Artwork colours: accent dots and ink rules, with a fallback when either vanishes into the surface. */
export function artColours(roles: Roles): { accent: string; ink: string } {
  const surface = roles.surface.hex;
  const fallback = [roles.background, roles.text, roles.accent]
    .filter((color) => color.hex !== surface)
    .sort((a, b) => contrast(b.hex, surface) - contrast(a.hex, surface))[0]?.hex ?? roles.text.hex;
  return {
    accent: contrast(roles.accent.hex, surface) >= 1.35 ? roles.accent.hex : fallback,
    ink: contrast(roles.text.hex, surface) >= 1.5 ? roles.text.hex : fallback,
  };
}

export function evaluateProof(scene: ProofScene, roles: Roles, textMode: ProofTextMode = 'readable'): ProofResult {
  const zones = PROOF_SCENES[scene].zones.map((zone): ProofZoneResult => {
    const fill = roles[zone.plate].hex;
    const paletteRole = paletteForeground(zone.plate, roles);
    const paletteInk = roles[paletteRole].hex;
    const paletteRatio = contrast(paletteInk, fill);
    const studio = textMode === 'readable' && paletteRatio < PROOF_AA_RATIO ? studioInkFor(fill) : null;
    const ink = studio ? studio.hex : paletteInk;
    const ratio = studio ? contrast(ink, fill) : paletteRatio;
    return {
      id: zone.id,
      label: zone.label,
      plate: zone.plate,
      fill,
      paletteRole,
      paletteInk,
      paletteRatio,
      inkRole: studio ? null : paletteRole,
      ink,
      ratio,
      passes: ratio >= PROOF_AA_RATIO,
      studio,
    };
  });
  const inks = new Map<string, StudioInk>();
  for (const zone of zones) {
    if (zone.studio) inks.set(zone.studio.hex, zone.studio);
  }
  const failed = zones.filter((zone) => !zone.passes).length;
  return {
    scene,
    textMode,
    zones,
    rescued: zones.filter((zone) => zone.studio !== null).length,
    failed,
    allPass: failed === 0,
    lowest: Math.min(...zones.map((zone) => zone.ratio)),
    paletteLowest: Math.min(...zones.map((zone) => zone.paletteRatio)),
    studioInks: [...inks.values()],
  };
}

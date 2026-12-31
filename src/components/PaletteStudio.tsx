import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import {
  contrast,
  formatRatio,
  hexToRgb,
  type Combo,
  type Mode,
  type RoleName,
  type Roles,
  type WadaColor,
} from '../lib/color';
import { COPY_FAILED_MESSAGE } from '../lib/copy';
import type { ExportMeta } from '../lib/export';
import { motionDuration, motionEasing, prefersReducedMotion } from '../lib/motion';
import { noOverrides, resolveRoles, roleOverridesFor, ROLE_NAMES, swapRoles, tokensFor, type RoleOverrides } from '../lib/roles';
import { simulateHex, type VisionMode } from '../lib/vision';
import ContrastMatrix from './ContrastMatrix';
import ExportPanel from './ExportPanel';
import { Hint } from './Hint';
import { Icon } from './Icon';
import { tierLabel } from './tier';

const ProofRoom = lazy(() => import('./proof/ProofRoom'));

export type PaletteSection = 'colours' | 'preview' | 'readability' | 'export';

const roleNames = ROLE_NAMES;
const roleLabel = (name: RoleName) => name.charAt(0).toUpperCase() + name.slice(1);

export const asWadaColors = (colors: { name: string; hex: string }[]): WadaColor[] =>
  // Custom mixes carry no CMYK data from colors.json; an empty list means "unknown", not zeroes.
  colors.map(({ name, hex }) => ({ name, hex, rgb: hexToRgb(hex), cmyk: [], lab: [0, 0, 0], swatch: 0 }));

const segmentClass = (active: boolean) =>
  `min-h-10 px-gutter-sm py-gutter-xs rounded font-label text-label-sm border transition-colors duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary ${
    active
      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary dark:border-dark-primary'
      : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
  }`;

function RolesControls({
  colors,
  roles,
  mode,
  onModeChange,
  onRoleChange,
  onSwap,
  onCopy,
  visible,
  headingLevel,
}: {
  colors: WadaColor[];
  roles: Roles;
  mode: Mode;
  onModeChange: (mode: Mode) => void;
  onRoleChange: (name: RoleName, hex: string) => void;
  onSwap: () => void;
  onCopy: (hex: string, name: string) => void;
  visible: (hex: string) => string;
  headingLevel: 3 | 4;
}) {
  const Heading = headingLevel === 4 ? 'h4' : 'h3';
  return (
    <div className="flex min-w-0 flex-col gap-gutter-sm">
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-xs">
          <Heading className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">Roles</Heading>
          <Hint
            text="Choose which colour is the background, surface, text or accent. The Proof Room and export code update to match."
            label="About colour roles"
          />
        </div>
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <div role="group" aria-label="Preview theme" className="inline-flex gap-gutter-xs">
            {(['light', 'dark'] as Mode[]).map((value) => (
              <button key={value} type="button" aria-pressed={mode === value} onClick={() => onModeChange(value)} className={segmentClass(mode === value)}>
                {value === 'light' ? 'Light' : 'Dark'}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onSwap}
            className="inline-flex items-center gap-gutter-xs min-h-10 px-gutter-sm rounded font-label text-label-sm border border-light-on-surface dark:border-dark-outline bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary"
          >
            <Icon name="swapHoriz" size={18} />
            <span>Swap roles</span>
          </button>
        </div>
      </div>
      <div className="grid min-w-0 grid-cols-1 gap-gutter-sm sm:grid-cols-2">
        {roleNames.map((name) => (
          <div key={name} className="flex min-w-0 flex-col gap-gutter-xs rounded border border-light-outline-variant dark:border-dark-outline-variant p-gutter-sm">
            <div className="flex min-w-0 items-center gap-gutter-sm">
              <span className="w-8 h-8 rounded-sm border border-light-outline dark:border-dark-outline shrink-0" style={{ backgroundColor: visible(roles[name].hex) }} aria-hidden="true" />
              <label className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">{roleLabel(name)}</span>
                <select
                  value={roles[name].hex}
                  onChange={(event) => onRoleChange(name, event.target.value)}
                  className="min-h-10 w-full min-w-0 rounded-sm border border-light-outline-variant bg-transparent px-gutter-xs font-body text-body-sm text-light-on-surface dark:border-dark-outline-variant dark:text-dark-on-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary"
                >
                  {colors.map((color, index) => <option key={`${color.name}-${index}`} value={color.hex}>{color.name}</option>)}
                </select>
              </label>
            </div>
            <div className="flex min-w-0 flex-wrap items-center justify-between gap-gutter-xs">
              <code className="min-w-0 font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface">{roles[name].hex}</code>
              <button
                type="button"
                onClick={() => onCopy(roles[name].hex, roleLabel(name))}
                aria-label={`Copy ${roleLabel(name)} ${roles[name].hex}`}
                className="min-h-10 px-gutter-sm rounded font-label text-label-sm border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-light-on-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary"
              >
                Copy
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function PaletteStudio({
  combo,
  colors,
  title,
  subtitle,
  mode,
  onModeChange,
  header,
  actions,
  showProof = false,
  showTitle = true,
  titleId,
  section,
  onSectionChange,
}: {
  combo?: Combo;
  colors: WadaColor[];
  title: string;
  subtitle?: string;
  mode: Mode;
  onModeChange: (mode: Mode) => void;
  header?: ReactNode;
  actions?: ReactNode;
  showProof?: boolean;
  showTitle?: boolean;
  titleId?: string;
  section: PaletteSection;
  onSectionChange: (section: PaletteSection) => void;
}) {
  const [overrides, setOverrides] = useState<RoleOverrides>(noOverrides);
  const [vision, setVision] = useState<VisionMode>('normal');
  const [copied, setCopied] = useState('');
  const [proofMounted, setProofMounted] = useState(false);
  const [resetSeq, setResetSeq] = useState(0);
  const contentRef = useRef<HTMLDivElement>(null);
  const fade = useRef<Animation | null>(null);
  const showPreview = showProof;

  useLayoutEffect(() => {
    const node = contentRef.current;
    if (!node || prefersReducedMotion()) return;
    fade.current?.cancel();
    const animation = node.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: motionDuration('--motion-duration-hover', 150),
      easing: motionEasing('--ease-out', 'cubic-bezier(0.23, 1, 0.32, 1)'),
      fill: 'none',
    });
    fade.current = animation;
    const clear = () => { if (fade.current === animation) fade.current = null; };
    animation.addEventListener('finish', clear);
    animation.addEventListener('cancel', clear);
    return () => { if (fade.current === animation) { fade.current = null; animation.cancel(); } };
  }, [section]);

  // A different plate starts from the automatic roles again. Toggling Light and Dark keeps what you picked.
  const identity = colors.map((color) => color.hex).join(',');
  useEffect(() => {
    setOverrides(noOverrides());
  }, [identity]);

  useEffect(() => {
    if (showProof && section === 'preview') setProofMounted(true);
  }, [showProof, section]);

  const roles = resolveRoles(colors, mode, overrides);
  const lightTokens = tokensFor(colors, 'light', overrides);
  const darkTokens = tokensFor(colors, 'dark', overrides);
  const applyRoles = (nextRoles: Roles) => setOverrides((prev) => roleOverridesFor(prev, mode, nextRoles));
  const resetColours = () => {
    setOverrides(noOverrides());
    setResetSeq((seq) => seq + 1);
  };

  const visible = (hex: string) => (showProof ? simulateHex(hex, vision) : hex);
  const textRatio = contrast(roles.text.hex, roles.surface.hex);
  const whiteRatio = contrast('#ffffff', roles.surface.hex);
  const blackRatio = contrast('#111314', roles.surface.hex);
  const failsAA = textRatio < 4.5;
  const accentHex = visible(roles.accent.hex);
  const paletteTextHex = visible(roles.text.hex);
  const buttonText = contrast(paletteTextHex, accentHex) >= 4.5
    ? paletteTextHex
    : contrast('#ffffff', accentHex) >= contrast('#000000', accentHex) ? '#ffffff' : '#000000';
  const specimenStyle = {
    '--sp-bg': visible(roles.background.hex),
    '--sp-surface': visible(roles.surface.hex),
    '--sp-text': visible(roles.text.hex),
  } as CSSProperties;
  const meta: ExportMeta = {
    title: title,
    colors: colors.map((color) => `${color.name} ${color.hex}`),
  };

  const sectionFor = {
    swatches: 'colours',
    roles: showProof ? 'preview' : 'readability',
    proof: 'preview',
    vision: 'readability',
    specimen: 'readability',
    matrix: 'readability',
    export: 'export',
  };
  const sections: { id: PaletteSection; label: string }[] = [
    { id: 'colours', label: 'Colours' },
    ...(showPreview ? [{ id: 'preview' as PaletteSection, label: 'Preview' }] : []),
    { id: 'readability', label: 'Readability' },
    { id: 'export', label: 'Export' },
  ];

  const copy = async (hex: string, name: string) => {
    try {
      await navigator.clipboard.writeText(hex);
      setCopied(`Copied ${hex} · ${name}`);
    } catch {
      setCopied(COPY_FAILED_MESSAGE);
    }
  };

  const roleControls = (
    <RolesControls
      colors={colors}
      roles={roles}
      mode={mode}
      onModeChange={onModeChange}
      onRoleChange={(name, hex) => setOverrides((prev) => ({ ...prev, [mode]: { ...prev[mode], [name]: hex } }))}
      onSwap={() => applyRoles(swapRoles(roles))}
      onCopy={(hex, name) => void copy(hex, name)}
      visible={visible}
      headingLevel={showProof ? 4 : 3}
    />
  );

  return (
    <div className={`flex flex-col ${showProof ? 'gap-gutter-sm' : 'gap-gutter-lg'}`}>
      <div className="flex flex-wrap items-start justify-between gap-gutter-md">
        <div>
          {header}
          {showTitle && (
            <h2 id={titleId} className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              {title}
            </h2>
          )}
          {subtitle && (
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-gutter-xs">
              {subtitle}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-gutter-sm">{actions}</div>
      </div>

      <p
        role="status"
        aria-live="polite"
        className={
          copied === COPY_FAILED_MESSAGE
            ? 'font-body text-body-sm text-light-error dark:text-dark-error'
            : 'sr-only'
        }
      >
        {copied}
      </p>

      <div role="group" aria-label="Palette sections" className="flex flex-wrap gap-gutter-xs">
        {sections.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={section === item.id}
            onClick={() => onSectionChange(item.id)}
            className={segmentClass(section === item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div ref={contentRef} className="flex flex-col gap-gutter-lg">
      <section aria-label="Swatches" hidden={section !== sectionFor.swatches} className="flex flex-col gap-gutter-sm">
        <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">Swatches</h3>
        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Values come from colors.json. Copy buttons use the original hex, not a simulation.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
          {colors.map((color, index) => (
            <div key={`${color.name}-${index}`} className="flex items-center gap-gutter-sm rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-sm">
              <span className="w-10 h-10 rounded-sm border border-light-outline dark:border-dark-outline shrink-0" style={{ backgroundColor: visible(color.hex) }} aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface truncate">{color.name}</p>
                <p className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {color.hex}{color.cmyk.length > 0 ? ` · cmyk ${color.cmyk.join(' / ')}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void copy(color.hex, color.name)}
                aria-label={`Copy ${color.name} ${color.hex}`}
                className="min-h-10 px-gutter-sm rounded font-label text-label-sm border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:border-light-on-surface dark:hover:border-dark-on-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary"
              >
                Copy
              </button>
            </div>
          ))}
        </div>
        {colors.length === 2 && (
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Two-colour set: accents reuse the text colour.
          </p>
        )}
      </section>

      {!showProof && (
        <section aria-label="Roles" hidden={section !== sectionFor.roles} className="flex flex-col gap-gutter-sm">
          {roleControls}
        </section>
      )}

      {showProof && proofMounted && (
        <div hidden={section !== sectionFor.proof} className="min-w-0">
          <Suspense
            fallback={(
              <div role="status" className="flex min-h-[24rem] items-center justify-center rounded border border-dashed border-light-outline-variant p-gutter-md font-body text-body-md text-light-on-surface-variant dark:border-dark-outline-variant dark:text-dark-on-surface-variant">
                Setting out the proof...
              </div>
            )}
          >
            <ProofRoom key={identity} roles={roles} colors={colors} onApplyRoles={applyRoles} onReset={resetColours} resetSeq={resetSeq}>
              {roleControls}
            </ProofRoom>
          </Suspense>
        </div>
      )}

      {showProof && (
        <section aria-label="Colour vision simulation" hidden={section !== sectionFor.vision} className="flex flex-col gap-gutter-sm">
          <div className="flex items-center gap-gutter-xs">
            <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">Colour vision</h3>
            <Hint text="Preview how the palette looks with protanopia, deuteranopia or monochrome vision. The simulation is approximate; copied hex values and exports keep the original colours." label="About colour-vision simulation" />
          </div>
          <div role="group" aria-label="Colour vision simulation" className="flex flex-wrap gap-gutter-xs">
            {(['normal', 'protan', 'deutan', 'mono'] as VisionMode[]).map((value) => (
              <button key={value} type="button" aria-pressed={vision === value} onClick={() => setVision(value)} className={segmentClass(vision === value)}>
                {value === 'normal' ? 'Normal' : value === 'protan' ? 'Protan' : value === 'deutan' ? 'Deutan' : 'Mono'}
              </button>
            ))}
          </div>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Simulation, approximate. The reading test and swatches use the simulated colours; original ratios, exports and the Proof Room stay unchanged.
          </p>
        </section>
      )}

      <section aria-label={showProof ? 'Reading test' : 'Specimen'} hidden={section !== sectionFor.specimen} className="flex flex-col gap-gutter-sm">
        <div className="flex items-center gap-gutter-xs">
          <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">{showProof ? 'Reading test' : 'Live specimen'}</h3>
          {showProof ? (
            <Hint text="A diagnostic check of the palette's own text colour on the surface colour, so you can see whether it is comfortable to read. The button label may use black or white to stay readable." label="About the reading test" />
          ) : (
            <Hint text="A sample screen using this palette, so you can see whether it is comfortable to read. The button label may use black or white to stay readable." label="About the live specimen" />
          )}
        </div>
        <div className="rounded border border-light-outline dark:border-dark-outline p-gutter-md flex flex-col gap-gutter-sm" style={specimenStyle}>
          <div style={{ backgroundColor: 'var(--sp-surface)', color: 'var(--sp-text)' }} className="p-gutter-md rounded">
            <span className="font-label text-label-sm">Badge · {tierLabel(combo?.tier ?? 'none')}</span>
            <h4 className="font-headline text-headline-md mt-gutter-xs">Heading in a real interface</h4>
            <p className="font-body text-body-md mt-gutter-xs">Body text shows how the palette behaves when it carries more than a few words.</p>
            <span data-specimen-action="" className="mt-gutter-sm inline-flex min-h-10 items-center rounded border px-gutter-md font-label text-label-sm" style={{ backgroundColor: accentHex, color: buttonText }}>Primary action</span>
          </div>
        </div>
        <p className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface">Text on surface: {formatRatio(textRatio)}</p>
        {buttonText !== paletteTextHex && (
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Primary action uses {buttonText === '#ffffff' ? 'white' : 'dark'} label text (not the palette's own text colour) so the label passes AA.
          </p>
        )}
        {failsAA ? (
          <div className="rounded bg-light-surface-container-high dark:bg-dark-surface-container-high border-2 border-light-error dark:border-dark-error p-gutter-md">
            <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Text fails AA ({formatRatio(textRatio)})
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-gutter-xs">
              {showProof ? 'This reading test' : 'This specimen'} uses the palette's own text colour; it has not been swapped. On this surface white text is {formatRatio(whiteRatio)} and dark text is {formatRatio(blackRatio)}.{' '}
              {whiteRatio >= 4.5 ? 'White text would pass AA.' : blackRatio >= 4.5 ? 'Dark text would pass AA.' : 'Neither white nor dark text reaches 4.5:1.'}
            </p>
          </div>
        ) : (
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {showProof ? 'The reading test uses' : 'Text uses'} the palette's own text colour and passes AA.
          </p>
        )}
      </section>

      <section aria-label="Contrast matrix" hidden={section !== sectionFor.matrix}>
        <div className="flex items-center gap-gutter-xs mb-gutter-sm">
          <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">Contrast matrix</h3>
          <Hint text="The WCAG contrast ratio for every pair of colours in this palette. Use it to spot combinations that are easy or hard to read." label="About the contrast matrix" />
        </div>
        <ContrastMatrix colors={colors} />
      </section>

      <div hidden={section !== sectionFor.export}>
        <ExportPanel light={lightTokens} dark={darkTokens} meta={meta} />
      </div>
      </div>
    </div>
  );
}

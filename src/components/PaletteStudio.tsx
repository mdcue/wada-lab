import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import {
  contrast,
  hexToRgb,
  ratioText,
  type Combo,
  type Mode,
  type RoleName,
  type WadaColor,
} from '../lib/color';
import type { ExportMeta } from '../lib/export';
import { motionDuration, motionEasing, prefersReducedMotion } from '../lib/motion';
import { noOverrides, resolveRoles, ROLE_NAMES, tokensFor, type RoleOverrides } from '../lib/roles';
import { simulateHex, type VisionMode } from '../lib/vision';
import ContrastMatrix from './ContrastMatrix';
import ExportPanel from './ExportPanel';
import { Hint } from './Hint';
import { Icon } from './Icon';
import { tierLabel } from './tier';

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

export default function PaletteStudio({
  combo,
  colors,
  title,
  subtitle,
  mode,
  onModeChange,
  header,
  actions,
  showBands = false,
  showVision = false,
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
  showBands?: boolean;
  showVision?: boolean;
  showTitle?: boolean;
  titleId?: string;
  section: PaletteSection;
  onSectionChange: (section: PaletteSection) => void;
}) {
  const [overrides, setOverrides] = useState<RoleOverrides>(noOverrides);
  const [swapped, setSwapped] = useState(false);
  const [vision, setVision] = useState<VisionMode>('normal');
  const [bands, setBands] = useState<'60' | 'equal'>('60');
  const [copied, setCopied] = useState('');
  const contentRef = useRef<HTMLDivElement>(null);
  const fade = useRef<Animation | null>(null);
  const showPreview = showBands || showVision;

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
    setSwapped(false);
  }, [identity]);

  const roles = resolveRoles(colors, mode, overrides, swapped);
  const lightTokens = tokensFor(colors, 'light', overrides, swapped);
  const darkTokens = tokensFor(colors, 'dark', overrides, swapped);

  const visible = (hex: string) => (showVision ? simulateHex(hex, vision) : hex);
  const textRatio = contrast(roles.text.hex, roles.background.hex);
  const whiteRatio = contrast('#ffffff', roles.background.hex);
  const blackRatio = contrast('#111314', roles.background.hex);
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
    roles: showPreview ? 'preview' : 'readability',
    specimen: showPreview ? 'preview' : 'readability',
    bands: 'preview',
    vision: 'readability',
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
      setCopied('');
    }
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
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

      <p role="status" aria-live="polite" className="sr-only">{copied}</p>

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

      <section aria-label="Roles" hidden={section !== sectionFor.roles} className="flex flex-col gap-gutter-sm">
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-xs">
            <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">Roles</h3>
            <Hint text="Choose which colour is the background, surface, text or accent. The previews and export code update to match." label="About colour roles" />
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
              onClick={() => { setSwapped((current) => !current); setOverrides(noOverrides()); }}
              className="inline-flex items-center gap-gutter-xs min-h-10 px-gutter-sm rounded font-label text-label-sm border border-light-on-surface dark:border-dark-outline bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary"
            >
              <Icon name="swapHoriz" size={18} />
              <span>Swap roles</span>
            </button>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
          {roleNames.map((name) => (
            <div key={name} className="flex items-center gap-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant p-gutter-sm">
              <span className="w-8 h-8 rounded-sm border border-light-outline dark:border-dark-outline shrink-0" style={{ backgroundColor: visible(roles[name].hex) }} aria-hidden="true" />
              <label className="flex flex-col gap-0.5 min-w-0 flex-1">
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">{roleLabel(name)}</span>
                <select
                  value={roles[name].hex}
                  onChange={(event) => setOverrides((prev) => ({ ...prev, [mode]: { ...prev[mode], [name]: event.target.value } }))}
                  className="bg-transparent font-body text-body-sm text-light-on-surface dark:text-dark-on-surface border-b border-light-outline-variant dark:border-dark-outline-variant focus:outline-light-primary"
                >
                  {colors.map((color, index) => <option key={`${color.name}-${index}`} value={color.hex}>{color.name}</option>)}
                </select>
              </label>
              <code className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface">{roles[name].hex}</code>
              <button
                type="button"
                onClick={() => void copy(roles[name].hex, roleLabel(name))}
                aria-label={`Copy ${roleLabel(name)} ${roles[name].hex}`}
                className="min-h-10 px-gutter-sm rounded font-label text-label-sm border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-light-on-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary"
              >
                Copy
              </button>
            </div>
          ))}
        </div>
      </section>

      {showBands && (
        <section aria-label="Layout previews" hidden={section !== sectionFor.bands} className="flex flex-col gap-gutter-sm">
          <div className="flex items-center gap-gutter-xs">
            <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">Layout previews</h3>
            <Hint text="Compare a 60 / 30 / 10 split with three equal bands to see how the roles balance on screen. The line below shows the text contrast on the background." label="About layout previews" />
          </div>
          <div className="flex flex-wrap gap-gutter-sm">
            <button type="button" aria-pressed={bands === '60'} onClick={() => setBands('60')} className={segmentClass(bands === '60')}>60 / 30 / 10 UI</button>
            <button type="button" aria-pressed={bands === 'equal'} onClick={() => setBands('equal')} className={segmentClass(bands === 'equal')}>Equal bands</button>
          </div>
          <div className="flex h-28 rounded overflow-hidden border border-light-outline dark:border-dark-outline" aria-label={`${bands === '60' ? '60 / 30 / 10' : 'Equal bands'} preview`}>
            {(bands === '60' ? ['flex-[60]', 'flex-[30]', 'flex-[10]'] : ['flex-1', 'flex-1', 'flex-1']).map((grow, index) => {
              const hex = [roles.background.hex, roles.surface.hex, roles.accent.hex][index];
              return <div key={index} data-plate-band={index} className={`${grow} flex items-end p-gutter-sm font-mono text-mono-sm`} style={{ backgroundColor: visible(hex), color: visible(roles.text.hex) }}>{hex}</div>;
            })}
          </div>
          <p className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Text on background: {ratioText(textRatio)} : 1</p>
        </section>
      )}

      {showVision && (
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
            Simulation, approximate. Copied hex values and exports stay original.
          </p>
        </section>
      )}

      <section aria-label="Specimen" hidden={section !== sectionFor.specimen} className="flex flex-col gap-gutter-sm">
        <div className="flex items-center gap-gutter-xs">
          <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">Live specimen</h3>
          <Hint text="A sample screen using this palette, so you can see whether it is comfortable to read. The button label may use black or white to stay readable." label="About the live specimen" />
        </div>
        <div className="rounded border border-light-outline dark:border-dark-outline p-gutter-md flex flex-col gap-gutter-sm" style={specimenStyle}>
          <div style={{ backgroundColor: 'var(--sp-surface)', color: 'var(--sp-text)' }} className="p-gutter-md rounded">
            <span className="font-label text-label-sm">Badge · {tierLabel(combo?.tier ?? 'none')}</span>
            <h4 className="font-headline text-headline-md mt-gutter-xs">Heading in a real interface</h4>
            <p className="font-body text-body-md mt-gutter-xs">Body text shows how the palette behaves when it carries more than a few words.</p>
            <button type="button" className="min-h-10 mt-gutter-sm px-gutter-md rounded font-label text-label-sm border" style={{ backgroundColor: accentHex, color: buttonText }}>Primary action</button>
          </div>
        </div>
        <p className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface">Text on background: {ratioText(textRatio)} : 1</p>
        {buttonText !== paletteTextHex && (
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Primary action uses {buttonText === '#ffffff' ? 'white' : 'dark'} label text (not the palette's own text colour) so the label passes AA.
          </p>
        )}
        {failsAA ? (
          <div className="rounded bg-light-surface-container-high dark:bg-dark-surface-container-high border-2 border-light-error dark:border-dark-error p-gutter-md">
            <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Text fails AA ({ratioText(textRatio)} : 1)
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-gutter-xs">
              This specimen uses the palette's own text colour; it has not been swapped. On this background white text is {ratioText(whiteRatio)} : 1 and dark text is {ratioText(blackRatio)} : 1.{' '}
              {whiteRatio >= 4.5 ? 'White text would pass AA.' : blackRatio >= 4.5 ? 'Dark text would pass AA.' : 'Neither white nor dark text reaches 4.5 : 1.'}
            </p>
          </div>
        ) : (
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Text uses the palette's own text colour and passes AA.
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


import { useEffect, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import {
  assignRoles,
  contrast,
  hexToRgb,
  ratioText,
  type Combo,
  type Mode,
  type RoleName,
  type Roles,
  type WadaColor,
} from '../lib/color';
import type { ExportMeta, RoleTokens } from '../lib/export';
import { simulateHex, type VisionMode } from '../lib/vision';
import ContrastMatrix from './ContrastMatrix';
import ExportPanel from './ExportPanel';
import { Icon } from './Icon';

const roleNames: RoleName[] = ['background', 'surface', 'text', 'accent'];
const roleLabel = (name: RoleName) => name.charAt(0).toUpperCase() + name.slice(1);
const tierLabel = (value: string) => (value === 'large' ? 'Large' : value === 'none' ? 'None' : value);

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
}) {
  const [overrides, setOverrides] = useState<Record<RoleName, string>>(() => initial(colors, mode));
  const [swapped, setSwapped] = useState(false);
  const [vision, setVision] = useState<VisionMode>('normal');
  const [bands, setBands] = useState<'60' | 'equal'>('60');
  const [copied, setCopied] = useState('');

  function initial(list: WadaColor[], target: Mode): Record<RoleName, string> {
    const assigned = assignRoles(list, target);
    return Object.fromEntries(roleNames.map((name) => [name, assigned[name].name])) as Record<RoleName, string>;
  }

  useEffect(() => {
    setOverrides(initial(colors, mode));
    setSwapped(false);
  }, [colors, mode]);

  const assigned = assignRoles(colors, mode);
  const colorFor = (name: string) => colors.find((color) => color.name === name);
  const resolve = (name: RoleName) => colorFor(overrides[name]) ?? assigned[name];
  const roles = Object.fromEntries(
    roleNames.map((name) => {
      const target = swapped ? { background: 'text', text: 'background', surface: 'accent', accent: 'surface' }[name] as RoleName : name;
      return [name, resolve(target)];
    }),
  ) as Roles;

  const tokensFor = (target: Mode): RoleTokens => {
    const base = assignRoles(colors, target);
    return Object.fromEntries(
      roleNames.map((name) => {
        const source = swapped ? { background: 'text', text: 'background', surface: 'accent', accent: 'surface' }[name] as RoleName : name;
        return [name, (colorFor(overrides[source]) ?? base[source]).hex];
      }),
    ) as RoleTokens;
  };

  const visible = (hex: string) => (showVision ? simulateHex(hex, vision) : hex);
  const textRatio = contrast(roles.text.hex, roles.background.hex);
  const whiteRatio = contrast('#ffffff', roles.background.hex);
  const blackRatio = contrast('#111314', roles.background.hex);
  const failsAA = textRatio < 4.5;
  const specimenStyle = {
    '--sp-bg': visible(roles.background.hex),
    '--sp-surface': visible(roles.surface.hex),
    '--sp-text': visible(roles.text.hex),
    '--sp-accent': visible(roles.accent.hex),
  } as CSSProperties;
  const meta: ExportMeta = {
    title: title,
    colors: colors.map((color) => `${color.name} ${color.hex}`),
  };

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

      <section aria-label="Swatches" className="flex flex-col gap-gutter-sm">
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

      <section aria-label="Roles" className="flex flex-col gap-gutter-sm">
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">Roles</h3>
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
              onClick={() => setSwapped((current) => !current)}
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
                  value={roles[name].name}
                  onChange={(event) => setOverrides((prev) => ({ ...prev, [name]: event.target.value }))}
                  className="bg-transparent font-body text-body-sm text-light-on-surface dark:text-dark-on-surface border-b border-light-outline-variant dark:border-dark-outline-variant focus:outline-light-primary"
                >
                  {colors.map((color, index) => <option key={`${color.name}-${index}`} value={color.name}>{color.name}</option>)}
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
        <section aria-label="Layout previews" className="flex flex-col gap-gutter-sm">
          <div className="flex flex-wrap gap-gutter-sm">
            <button type="button" aria-pressed={bands === '60'} onClick={() => setBands('60')} className={segmentClass(bands === '60')}>60 / 30 / 10 UI</button>
            <button type="button" aria-pressed={bands === 'equal'} onClick={() => setBands('equal')} className={segmentClass(bands === 'equal')}>Equal bands</button>
          </div>
          <div className="flex h-28 rounded overflow-hidden border border-light-outline dark:border-dark-outline" aria-label={`${bands === '60' ? '60 / 30 / 10' : 'Equal bands'} preview`}>
            {(bands === '60' ? ['flex-[60]', 'flex-[30]', 'flex-[10]'] : ['flex-1', 'flex-1', 'flex-1']).map((grow, index) => {
              const hex = [roles.background.hex, roles.surface.hex, roles.accent.hex][index];
              return <div key={index} className={`${grow} flex items-end p-gutter-sm font-mono text-mono-sm`} style={{ backgroundColor: visible(hex), color: visible(roles.text.hex) }}>{hex}</div>;
            })}
          </div>
          <p className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Text on background: {ratioText(textRatio)} : 1</p>
        </section>
      )}

      {showVision && (
        <section aria-label="Colour vision simulation" className="flex flex-col gap-gutter-sm">
          <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">Colour vision</h3>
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

      <section aria-label="Specimen" className="flex flex-col gap-gutter-sm">
        <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">Live specimen</h3>
        <div className="rounded border border-light-outline dark:border-dark-outline p-gutter-md flex flex-col gap-gutter-sm" style={specimenStyle}>
          <div style={{ backgroundColor: 'var(--sp-surface)', color: 'var(--sp-text)' }} className="p-gutter-md rounded">
            <span className="font-label text-label-sm">Badge · {tierLabel(combo?.tier ?? 'none')}</span>
            <h4 className="font-headline text-headline-md mt-gutter-xs">Heading in a real interface</h4>
            <p className="font-body text-body-md mt-gutter-xs">Body text shows how the palette behaves when it carries more than a few words.</p>
            <button type="button" className="min-h-10 mt-gutter-sm px-gutter-md rounded font-label text-label-sm border" style={{ backgroundColor: 'var(--sp-accent)', color: 'var(--sp-text)' }}>Primary Action</button>
          </div>
        </div>
        <p className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface">Text on background: {ratioText(textRatio)} : 1</p>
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

      <section aria-label="Contrast matrix">
        <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface mb-gutter-sm">Contrast matrix</h3>
        <ContrastMatrix colors={colors} />
      </section>

      <ExportPanel light={tokensFor('light')} dark={tokensFor('dark')} meta={meta} />
    </div>
  );
}


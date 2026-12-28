import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import { hexToRgb, type WadaColor } from '../lib/color';
import { toneSliderGradient } from '../lib/harmony';
import { closenessLabel, findClosestInk } from '../lib/match';
import { allColors, collectionNames } from '../lib/data';
import { motionDuration, motionEasing, prefersLightMotion, prefersReducedMotion } from '../lib/motion';
import { Hint } from './Hint';
import { Icon } from './Icon';

const SIZE = 320;

type Pick = { hue: number; sat: number; tone: number };

const hslToRgb = (hue: number, sat: number, light: number): [number, number, number] => {
  const s = sat / 100;
  const l = light / 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = l - c / 2;
  const channel = (v: number) => Math.round((v + m) * 255);
  if (hue < 60) return [channel(c), channel(x), channel(0)];
  if (hue < 120) return [channel(x), channel(c), channel(0)];
  if (hue < 180) return [channel(0), channel(c), channel(x)];
  if (hue < 240) return [channel(0), channel(x), channel(c)];
  if (hue < 300) return [channel(x), channel(0), channel(c)];
  return [channel(c), channel(0), channel(x)];
};

type WheelGeometry = { hue: Float32Array; sat: Float32Array; inside: Uint8Array };
let wheelGeometry: WheelGeometry | null = null;

/** Hue and saturation never change with tone, so compute them once for all 102,400 pixels. */
const getWheelGeometry = (): WheelGeometry => {
  if (wheelGeometry) return wheelGeometry;
  const hue = new Float32Array(SIZE * SIZE);
  const sat = new Float32Array(SIZE * SIZE);
  const inside = new Uint8Array(SIZE * SIZE);
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      const dx = ((x + 0.5) / SIZE) * 2 - 1;
      const dy = ((y + 0.5) / SIZE) * 2 - 1;
      const radius = Math.hypot(dx, dy);
      if (radius > 1) continue;
      const index = y * SIZE + x;
      inside[index] = 1;
      hue[index] = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
      sat[index] = radius * 100;
    }
  }
  wheelGeometry = { hue, sat, inside };
  return wheelGeometry;
};

const hexToHsl = (hex: string): Pick => {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const l = (max + min) / 2;
  let h = 0;
  if (d) {
    h = max === r ? 60 * (((g - b) / d) % 6) : max === g ? 60 * ((b - r) / d + 2) : 60 * ((r - g) / d + 4);
  }
  return {
    hue: Math.round((h + 360) % 360),
    sat: Math.round(d ? d / (1 - Math.abs(2 * l - 1)) * 100 : 0),
    tone: Math.round(l * 100),
  };
};

const rgbToHex = (rgb: number[]) => '#' + rgb.map((v) => v.toString(16).padStart(2, '0')).join('');

const quickDots = ['English Red', 'Cerulian Blue', 'Yellow Orange', 'Grenadine Pink', 'Red Violet']
  .map((name) => allColors.find((color) => color.name === name))
  .filter((color): color is WadaColor => Boolean(color))
  .map((color) => ({ hex: color.hex, label: color.name }));

const segmentClass = (active: boolean) =>
  `inline-flex items-center justify-center gap-gutter-xs min-h-10 px-gutter-sm py-gutter-xs rounded font-label text-label-sm border transition-colors duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary ${
    active
      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-on-surface dark:border-dark-outline'
      : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:border-light-on-surface hover:text-light-on-surface dark:hover:text-dark-on-surface'
  }`;

/** The wheel's filter is a toggle: raised and filled while it is on, quiet while it is off. */
const filterButtonClass = (active: boolean) =>
  `font-label text-label-lg inline-flex items-center justify-center gap-gutter-sm min-h-10 px-gutter-md py-gutter-sm rounded border transition duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary ${
    active
      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-on-surface dark:border-dark-outline shadow-[2px_2px_0px_0px_#181C1E] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[3px_3px_0px_0px_#181C1E] active:translate-x-0 active:translate-y-0 active:shadow-none'
      : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:border-light-on-surface hover:text-light-on-surface dark:hover:text-dark-on-surface'
  }`;

export default function WheelStudio({
  onShowCombos,
  onMakeCustom,
  builderPick,
  activeQuery,
  initiallyExpanded = false,
}: {
  onShowCombos: (name: string) => void;
  activeQuery: string;
  onMakeCustom: (hex: string) => void;
  builderPick: string | null;
  initiallyExpanded?: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const wheelCache = useRef<{ tone: number; image: ImageData } | null>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const heightAnimation = useRef<Animation | null>(null);
  const contentAnimation = useRef<Animation | null>(null);
  const pendingHeight = useRef<number | null>(null);
  const restoreFocus = useRef<'expand' | 'collapse' | null>(null);
  const [pick, setPick] = useState<Pick>({ hue: 188, sat: 78, tone: 48 });
  const [typedHex, setTypedHex] = useState<string | null>(null);
  const [hexInput, setHexInput] = useState('#0093a5');
  const [collapsed, setCollapsed] = useState(!initiallyExpanded);
  const [announcement, setAnnouncement] = useState('');

  const wheelHex = useMemo(() => rgbToHex(hslToRgb(pick.hue, pick.sat, pick.tone)), [pick]);
  // A typed hex is shown and matched exactly; the wheel and the tone slider hand control back to HSL.
  const hex = typedHex ?? wheelHex;
  const match = useMemo(() => findClosestInk(hex, allColors), [hex]);
  const label = closenessLabel(match.distance);

  useEffect(() => {
    setHexInput(hex);
  }, [hex]);

  useEffect(() => {
    const node = canvas.current;
    const context = node?.getContext('2d');
    if (!context) return;
    if (wheelCache.current?.tone !== pick.tone) {
      const image = context.createImageData(SIZE, SIZE);
      const { hue, sat, inside } = getWheelGeometry();
      const data = image.data;
      for (let index = 0; index < inside.length; index += 1) {
        const offset = index * 4;
        if (!inside[index]) {
          data[offset + 3] = 0;
          continue;
        }
        const [r, g, b] = hslToRgb(hue[index], sat[index], pick.tone);
        data[offset] = r;
        data[offset + 1] = g;
        data[offset + 2] = b;
        data[offset + 3] = 255;
      }
      wheelCache.current = { tone: pick.tone, image };
    }
    context.putImageData(wheelCache.current.image, 0, 0);
  }, [pick.tone, collapsed]);

  // A landing path can switch the wheel open or closed after it has already mounted.
  useEffect(() => {
    if (collapsed === !initiallyExpanded) return;
    const node = sectionRef.current;
    if (node) {
      pendingHeight.current = !prefersReducedMotion() ? node.getBoundingClientRect().height : null;
    }
    setCollapsed(!initiallyExpanded);
  }, [initiallyExpanded]);

  const changeCollapsed = (next: boolean) => {
    const node = sectionRef.current;
    const animate = node && !prefersReducedMotion();
    pendingHeight.current = animate ? (prefersLightMotion() ? 0 : node.getBoundingClientRect().height) : null;
    restoreFocus.current = next ? 'expand' : 'collapse';
    setCollapsed(next);
  };

  useLayoutEffect(() => {
    const focusTarget = restoreFocus.current;
    restoreFocus.current = null;
    if (focusTarget) {
      contentRef.current
        ?.querySelector<HTMLButtonElement>(focusTarget === 'expand' ? '[data-wheel-expand]' : '[data-wheel-collapse]')
        ?.focus({ preventScroll: true });
    }
    const from = pendingHeight.current;
    pendingHeight.current = null;
    if (from === null) return;
    const node = sectionRef.current;
    if (!node) return;
    const content = contentRef.current;

    let contentStart = 0;
    if (content && contentAnimation.current) {
      const current = Number.parseFloat(getComputedStyle(content).opacity);
      if (Number.isFinite(current)) contentStart = Math.max(0, Math.min(1, current));
    }
    const oldHeight = heightAnimation.current;
    heightAnimation.current = null;
    oldHeight?.cancel();
    const oldContent = contentAnimation.current;
    contentAnimation.current = null;
    oldContent?.cancel();
    node.style.height = '';
    node.style.overflow = '';
    if (prefersReducedMotion()) return;

    if (prefersLightMotion()) {
      if (content) {
        const contentAnim = content.animate(
          [
            { opacity: 0, transform: 'translate3d(0, 6px, 0)' },
            { opacity: 1, transform: 'translate3d(0, 0, 0)' },
          ],
          {
            duration: motionDuration('--motion-duration-wheel-content', 200),
            easing: motionEasing('--ease-out', 'cubic-bezier(0.23, 1, 0.32, 1)'),
            fill: 'none',
          },
        );
        contentAnimation.current = contentAnim;
        const finishContent = () => {
          if (contentAnimation.current === contentAnim) contentAnimation.current = null;
        };
        contentAnim.addEventListener('finish', finishContent);
        contentAnim.addEventListener('cancel', finishContent);
      }
      return;
    }

    const target = node.getBoundingClientRect().height;
    const start = Math.max(0, from);
    node.style.overflow = 'hidden';
    const heightAnim = node.animate(
      [{ height: `${start}px` }, { height: `${target}px` }],
      {
        duration: motionDuration('--motion-duration-wheel', 300),
        easing: motionEasing('--ease-in-out', 'cubic-bezier(0.77, 0, 0.175, 1)'),
        fill: 'none',
      },
    );
    heightAnimation.current = heightAnim;
    const finishHeight = () => {
      if (heightAnimation.current !== heightAnim) return;
      heightAnimation.current = null;
      node.style.overflow = '';
    };
    heightAnim.addEventListener('finish', finishHeight);
    heightAnim.addEventListener('cancel', finishHeight);

    if (content) {
      const contentAnim = content.animate(
        [{ opacity: contentStart }, { opacity: 1 }],
        {
          duration: motionDuration('--motion-duration-wheel-content', 200),
          easing: motionEasing('--ease-out', 'cubic-bezier(0.23, 1, 0.32, 1)'),
          fill: 'none',
        },
      );
      contentAnimation.current = contentAnim;
      const finishContent = () => {
        if (contentAnimation.current === contentAnim) contentAnimation.current = null;
      };
      contentAnim.addEventListener('finish', finishContent);
      contentAnim.addEventListener('cancel', finishContent);
    }
  }, [collapsed]);

  useEffect(
    () => () => {
      const runningHeight = heightAnimation.current;
      heightAnimation.current = null;
      runningHeight?.cancel();
      const runningContent = contentAnimation.current;
      contentAnimation.current = null;
      runningContent?.cancel();
      if (sectionRef.current) sectionRef.current.style.overflow = '';
    },
    [],
  );

  useEffect(() => {
    setAnnouncement(`Closest ink: ${match.color.name}, ${label.toLowerCase()} at ${match.distance.toFixed(1)}`);
  }, [match.color.name, match.distance, label]);

  const changeFromPoint = (event: PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const dx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const dy = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    const hue = Math.round(((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360);
    const sat = Math.max(0, Math.min(100, Math.round(Math.hypot(dx, dy) * 100)));
    setTypedHex(null);
    setPick((current) => ({ ...current, hue, sat }));
  };

  const onWheelKeyDown = (event: KeyboardEvent<HTMLCanvasElement>) => {
    const step = event.shiftKey ? 15 : 5;
    const deltas: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step],
    };
    const delta = deltas[event.key];
    if (!delta) return;
    event.preventDefault();
    setTypedHex(null);
    setPick((current) => ({
      ...current,
      hue: (current.hue + delta[0] + 360) % 360,
      sat: Math.max(0, Math.min(100, current.sat + delta[1])),
    }));
  };

  const applyHex = (value: string) => {
    setHexInput(value);
    if (/^#[0-9a-f]{6}$/i.test(value)) {
      setTypedHex(value.toLowerCase());
      setPick(hexToHsl(value.toLowerCase()));
    } else setAnnouncement('Enter a six-digit hex code, like #0093a5.');
  };

  /** The filter is just the search box holding the nearest ink's name, so the one pill in the results row owns it. */
  const applied = activeQuery !== '' && activeQuery === match.color.name;

  const showCombos = () => {
    if (applied) {
      onShowCombos('');
      setAnnouncement('Colour filter cleared.');
      return;
    }
    // Filter by the nearest ink's name: the picked hex itself is usually not in the book.
    onShowCombos(match.color.name);
    setAnnouncement(`Showing palettes with ${match.color.name}. Press the button again, or remove the search pill, to clear.`);
  };

  const reset = () => {
    setTypedHex(null);
    setPick({ hue: 188, sat: 78, tone: 48 });
    onShowCombos('');
    setAnnouncement('Wheel reset.');
  };

  const cursorLeft = 80 + Math.cos((pick.hue * Math.PI) / 180) * (pick.sat / 100) * 80;
  const cursorTop = 80 + Math.sin((pick.hue * Math.PI) / 180) * (pick.sat / 100) * 80;
  return (
    <section ref={sectionRef} aria-label="Colour wheel studio" className="mb-gutter-lg rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md sm:p-gutter-lg shadow-[3px_3px_0px_0px_rgba(24,28,30,0.08)] flex flex-col gap-gutter-md">
      <p role="status" aria-live="polite" className="sr-only">{announcement}</p>
      <div ref={contentRef}>
      {collapsed ? (
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm min-w-0">
            <span className="w-7 h-7 rounded-full border border-light-on-surface shrink-0" style={{ backgroundColor: hex }} aria-hidden="true" />
            <div className="min-w-0">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mr-1">Wheel pick:</span>
              <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">{match.color.name}</span>
              <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant ml-1">{hex}</span>
            </div>
          </div>
          <div className="flex items-center gap-gutter-xs flex-wrap">
            <button type="button" aria-pressed={applied} className={segmentClass(applied)} onClick={showCombos}>
              <Icon name="filterAlt" size={16} /> Filter palettes
            </button>
            <button type="button" data-wheel-expand aria-expanded={false} className={segmentClass(false)} onClick={() => changeCollapsed(false)}>
              <Icon name="expandMore" size={16} /> Expand wheel
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-[auto_1fr_auto] gap-gutter-lg items-center">
          <div className="flex flex-col items-center gap-gutter-sm">
            <div className="relative w-40 h-40 select-none">
              <div className="w-40 h-40 rounded-full overflow-hidden border-2 border-light-on-surface dark:border-dark-outline">
                <canvas
                  ref={canvas}
                  width={SIZE}
                  height={SIZE}
                  tabIndex={0}
                  aria-label="Interactive colour wheel. Arrow keys move hue and saturation; hold Shift for bigger steps."
                  onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); changeFromPoint(event); }}
                  onPointerMove={(event) => { if (event.currentTarget.hasPointerCapture(event.pointerId)) changeFromPoint(event); }}
                  onKeyDown={onWheelKeyDown}
                  className="w-40 h-40 block cursor-crosshair touch-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
                />
              </div>
              <span className="pointer-events-none absolute w-5 h-5 -ml-2.5 -mt-2.5 rounded-full border-2 border-light-on-surface bg-light-surface-container-lowest shadow-[1px_1px_0px_0px_#181C1E]" style={{ left: cursorLeft, top: cursorTop }} aria-hidden="true" />
            </div>
            <div className="w-40 flex items-center gap-gutter-sm">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Tone</span>
              <input
                type="range"
                min={18}
                max={85}
                value={pick.tone}
                onChange={(event) => {
                  setTypedHex(null);
                  setPick((current) => ({ ...current, tone: Number(event.target.value) }));
                }}
                aria-label="Adjust colour lightness"
                style={{ background: toneSliderGradient(pick.hue, pick.sat) }}
                className="wada-slider w-full border border-light-outline-variant"
              />
            </div>
            <label className="flex items-center gap-gutter-xs w-40">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Hex</span>
              <input
                type="text"
                value={hexInput}
                onChange={(event) => applyHex(event.target.value)}
                aria-label="Enter a hex colour"
                spellCheck={false}
                className="w-full min-h-10 px-gutter-sm rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface focus:outline focus:outline-2 focus:outline-light-primary"
              />
            </label>
          </div>

          <div className="flex flex-col gap-gutter-md min-w-0">
            <div>
              <div className="flex flex-wrap items-center gap-gutter-xs">
                <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">Pick any colour on the wheel</h2>
                <Hint text="Tap or drag the wheel to pick a hue and saturation, then adjust the tone slider. It finds the closest Wada ink and shows every palette that uses it." label="About the colour wheel" />
              </div>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
                No hex codes needed · tap the wheel to find the closest Sanzo Wada ink and every palette it appears in.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-gutter-md p-gutter-md rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
              <div className="flex items-center gap-gutter-sm">
                <span className="w-10 h-10 rounded-sm border border-light-on-surface shrink-0" style={{ backgroundColor: hex }} aria-hidden="true" />
                <div>
                  <span className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Your pick</span>
                  <span className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface">{hex}</span>
                </div>
              </div>
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant inline-flex" aria-hidden="true"><Icon name="arrowForward" size={20} /></span>
              <div className="flex items-center gap-gutter-sm">
                <span className="w-10 h-10 rounded-sm border border-light-on-surface shrink-0" style={{ backgroundColor: match.color.hex }} aria-hidden="true" />
                <div>
                  <div className="flex items-center gap-gutter-xs flex-wrap">
                    <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">{match.color.name}</span>
                    <span className="font-label text-label-sm px-gutter-sm py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container">{label}</span>
                  </div>
                  <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {match.color.hex} · {collectionNames[match.color.swatch]} · {match.plates.length} {match.plates.length === 1 ? 'palette' : 'palettes'} · <span className="inline-flex items-center gap-gutter-xs">ΔE {match.distance.toFixed(1)}<Hint text="How different your pick is from the closest Wada ink (ΔE). Smaller means a closer match." label="About ΔE" /></span>
                  </span>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Quick try:</span>
              {quickDots.map((dot) => (
                <button
                  key={dot.label}
                  type="button"
                  onClick={() => {
                    setTypedHex(null);
                    setPick(hexToHsl(dot.hex));
                  }}
                  aria-label={`Try ${dot.label}`}
                  title={dot.label}
                  className="w-6 h-6 rounded-full border border-light-on-surface hover:scale-110 transition-transform duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary"
                  style={{ backgroundColor: dot.hex }}
                />
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-gutter-sm shrink-0">
            <button type="button" aria-pressed={applied} onClick={showCombos} className={filterButtonClass(applied)}>
              <Icon name="filterAlt" size={18} /> Filter palettes
            </button>
            <button type="button" onClick={() => onMakeCustom(hex)} className={segmentClass(builderPick === hex)}>
              <Icon name="autoAwesome" size={18} /> Make custom from pick
            </button>
            <div className="flex items-center gap-gutter-xs">
              <button type="button" onClick={reset} className="font-label text-label-lg flex-1 min-h-10 px-gutter-sm py-gutter-xs rounded bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-on-surface hover:text-light-on-surface transition-colors duration-state-change ease-state-change">
                Reset
              </button>
              <button type="button" data-wheel-collapse aria-expanded onClick={() => changeCollapsed(true)} aria-label="Collapse colour wheel" className="font-label text-label-lg inline-flex items-center gap-gutter-xs min-h-10 px-gutter-sm py-gutter-xs rounded bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-on-surface hover:text-light-on-surface transition-colors duration-state-change ease-state-change">
                <Icon name="expandLess" size={16} /> Collapse
              </button>
            </div>
          </div>
        </div>
      )}
      </div>
    </section>
  );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import {
  addSlot,
  autoSlotName,
  MAX_CUSTOM,
  MAX_NAME,
  MAX_TITLE,
  removeSlot,
  swapUnlocked,
  toSavedCustom,
} from '../lib/builder';
import { contrast, formatRatio, type WadaColor } from '../lib/color';
import { allColors, collectionNames, colorsByCollection } from '../lib/data';
import { applyHarmony, hexToHsl, hslToHex, toneSliderGradient, type BuilderSlot, type HarmonyMode } from '../lib/harmony';
import { closenessLabel, findClosestInk } from '../lib/match';
import type { SavedItem } from '../lib/saved';
import { simulateHex, type VisionMode } from '../lib/vision';
import HexField from './HexField';
import { Hint } from './Hint';
import { Icon } from './Icon';

const SIZE = 240;
const HARMONIES: Array<{ id: HarmonyMode; label: string }> = [
  { id: 'free', label: 'Free' },
  { id: 'complementary', label: 'Complementary' },
  { id: 'triadic', label: 'Triadic' },
  { id: 'analogous', label: 'Analogous' },
];
const VISION: Array<{ id: VisionMode; label: string }> = [
  { id: 'normal', label: 'Normal' },
  { id: 'protan', label: 'Protan' },
  { id: 'deutan', label: 'Deutan' },
  { id: 'mono', label: 'Mono' },
];

export type BuilderSeed = { title: string; slots: BuilderSlot[]; nonce: number };

const segmentClass = (active: boolean) =>
  `min-h-10 shrink-0 px-gutter-md py-gutter-xs rounded-full font-label text-label-sm whitespace-nowrap border transition-colors duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary ${
    active
      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary dark:border-dark-primary'
      : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
  }`;

export default function Builder({
  seed,
  pick,
  onSave,
  onOpenSaved,
  savedCount,
}: {
  seed: BuilderSeed | null;
  pick: string | null;
  onSave: (item: SavedItem) => void;
  onOpenSaved: () => void;
  savedCount: number;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const wheelPanel = useRef<HTMLElement>(null);
  const [slots, setSlots] = useState<BuilderSlot[]>(() => [
    { hex: '#d96629', name: 'English Red', locked: false },
    { hex: '#0093a5', name: 'Cerulian Blue', locked: false },
  ]);
  const [title, setTitle] = useState('My mix');
  const [active, setActive] = useState(0);
  const [harmony, setHarmony] = useState<HarmonyMode>('free');
  const [hue, setHue] = useState(188);
  const [sat, setSat] = useState(78);
  const [tone, setTone] = useState(48);
  const [vision, setVision] = useState<VisionMode>('normal');
  const [collection, setCollection] = useState(-1);
  const [announcement, setAnnouncement] = useState('');

  useEffect(() => {
    if (seed) {
      setSlots(seed.slots.map((slot) => ({ ...slot })));
      setTitle(seed.title);
      setActive(0);
      const [h, s, l] = hexToHsl(seed.slots[0].hex);
      setHue(h);
      setSat(s);
      setTone(l);
      setHarmony('free');
      setAnnouncement(`Editing ${seed.title}. Slot 1 is locked.`);
    } else if (pick) {
      setSlots((current) => [
        autoSlotName({ hex: pick, name: 'Custom', locked: true }, pick),
        ...current.slice(1),
      ]);
      setActive(0);
      const [h, s, l] = hexToHsl(pick);
      setHue(h);
      setSat(s);
      setTone(l);
      setAnnouncement(`Wheel pick ${pick} locked in slot 1.`);
    }
  }, [seed, pick]);

  useEffect(() => {
    const node = canvas.current;
    const context = node?.getContext('2d');
    if (!context) return;
    const image = context.createImageData(SIZE, SIZE);
    for (let y = 0; y < SIZE; y += 1) {
      for (let x = 0; x < SIZE; x += 1) {
        const dx = ((x + 0.5) / SIZE) * 2 - 1;
        const dy = ((y + 0.5) / SIZE) * 2 - 1;
        const radius = Math.hypot(dx, dy);
        const offset = (y * SIZE + x) * 4;
        if (radius > 1) {
          image.data[offset + 3] = 0;
          continue;
        }
        const angle = (Math.atan2(-dy, dx) * 180) / Math.PI;
        const [r, g, b] = hexToRgbFromHsl((angle + 360) % 360, radius * 100, tone);
        image.data[offset] = r;
        image.data[offset + 1] = g;
        image.data[offset + 2] = b;
        image.data[offset + 3] = 255;
      }
    }
    context.putImageData(image, 0, 0);
  }, [tone]);

  const closest = useMemo(() => findClosestInk(slots[active]?.hex ?? '#ffffff', allColors), [slots, active]);
  const pairs = useMemo(() => {
    const list: Array<{ a: number; b: number; ratio: number }> = [];
    for (let i = 0; i < slots.length; i += 1) {
      for (let j = i + 1; j < slots.length; j += 1) {
        list.push({ a: i, b: j, ratio: contrast(slots[i].hex, slots[j].hex) });
      }
    }
    return list;
  }, [slots]);
  const best = pairs.reduce<(typeof pairs)[number] | null>((top, pair) => (!top || pair.ratio > top.ratio ? pair : top), null);
  const background = slots[0]?.hex ?? '#ffffff';
  const text = slots[1]?.hex ?? '#111314';
  const textRatio = contrast(text, background);
  const visible = (hex: string) => simulateHex(hex, vision);

  /** Change one slot's colour. Used by the wheel, the Tone slider and each row's own hex field. */
  function editSlot(index: number, hex: string) {
    const slot = slots[index];
    if (!slot) return;
    if (slot.locked) {
      setAnnouncement(`Slot ${index + 1} is locked.`);
      return;
    }
    setSlots((current) => current.map((item, i) => (i === index ? autoSlotName(item, hex) : item)));
    if (index === active) {
      const [h, s, l] = hexToHsl(hex);
      setHue(h);
      setSat(s);
      setTone(l);
    }
  }

  const editActive = (hex: string) => editSlot(active, hex);

  function setWheel(nextHue: number, nextSat: number) {
    setHue(nextHue);
    setSat(nextSat);
    editActive(hslToHex(nextHue, nextSat, tone));
  }

  function onWheelKey(event: KeyboardEvent<HTMLCanvasElement>) {
    const step = event.shiftKey ? 15 : 5;
    const moves: Record<string, () => void> = {
      ArrowLeft: () => setWheel((hue - step + 360) % 360, sat),
      ArrowRight: () => setWheel((hue + step) % 360, sat),
      ArrowUp: () => setWheel(hue, Math.min(100, sat + step)),
      ArrowDown: () => setWheel(hue, Math.max(0, sat - step)),
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    move();
  }

  function onWheelPointer(event: PointerEvent<HTMLCanvasElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const dx = ((event.clientX - box.left) / box.width) * 2 - 1;
    const dy = ((event.clientY - box.top) / box.height) * 2 - 1;
    const radius = Math.min(1, Math.hypot(dx, dy));
    setWheel((Math.atan2(-dy, dx) * 180 / Math.PI + 360) % 360, Math.round(radius * 100));
  }

  function chooseHarmony(mode: HarmonyMode) {
    setHarmony(mode);
    setSlots((current) => applyHarmony(current, mode, tone, hue).map((slot) => (slot.locked ? slot : autoSlotName(slot, slot.hex))));
    setAnnouncement(mode === 'free' ? 'Free mix: harmony cleared.' : `${mode} harmony applied to unlocked slots.`);
  }

  function snap() {
    const slot = slots[active];
    if (!slot || slot.locked) {
      setAnnouncement(`Slot ${active + 1} is locked.`);
      return;
    }
    const ink: WadaColor = closest.color;
    setSlots((current) => current.map((item, index) => (index === active ? autoSlotName({ ...item, locked: false }, ink.hex) : item)));
    setAnnouncement(`Snapped to ${ink.name}, ${ink.hex}.`);
  }

  function swap() {
    const result = swapUnlocked(slots);
    setSlots(result.slots);
    setAnnouncement(result.allLocked ? 'All slots are locked; nothing to swap.' : 'Unlocked slots swapped to Wada inks.');
  }

  function save() {
    const item = toSavedCustom(title || 'My mix', slots);
    onSave(item);
    setAnnouncement(`Saved ${item.title}.`);
  }

  const tray = collection < 0 ? allColors : colorsByCollection.get(collection) ?? [];

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-end justify-between gap-gutter-md">
        <div>
          <div className="flex items-center gap-gutter-xs">
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">Custom Builder</h2>
            <Hint text="Mix your own palette from Wada's inks or the wheel. Slot 1 is the background and slot 2 is the text." label="About Custom Builder" />
          </div>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-gutter-xs">
            Mix your own palette from Wada's inks or from the wheel. Slot 1 is the background, slot 2 the text.
          </p>
        </div>
        <div className="flex flex-wrap gap-gutter-sm">
          <button type="button" className={segmentClass(false)} onClick={onOpenSaved}>Open Saved & Export</button>
          <button
            type="button"
            disabled={savedCount >= MAX_CUSTOM}
            onClick={save}
            className={`${segmentClass(true)} inline-flex items-center justify-center gap-gutter-xs disabled:opacity-40 disabled:cursor-not-allowed`}
          >
            <Icon name="bookmarkAdd" size={18} />
            <span>Save custom palette</span>
          </button>
        </div>
      </div>

      <p role="status" aria-live="polite" className="sr-only">{announcement}</p>

      <section aria-label="Palette title" className="flex flex-col gap-gutter-xs">
        <label htmlFor="builder-title" className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">Title</label>
        <input
          id="builder-title"
          type="text"
          maxLength={MAX_TITLE}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          className="max-w-md rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-gutter-sm py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
        />
        <p className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">{title.length}/{MAX_TITLE}</p>
      </section>

      <section aria-label="Harmony" className="flex flex-col gap-gutter-sm">
        <div className="flex items-center gap-gutter-xs">
          <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">Harmony</h3>
          <Hint text="Complementary, triadic and analogous patterns build new colours from the wheel's hue. Harmony only changes unlocked slots, so you can keep a colour you like." label="About harmony" />
        </div>
        <div role="group" aria-label="Harmony pattern" className="flex flex-wrap gap-gutter-xs">
          {HARMONIES.map((item) => (
            <button key={item.id} type="button" aria-pressed={harmony === item.id} onClick={() => chooseHarmony(item.id)} className={segmentClass(harmony === item.id)}>
              {item.label}
            </button>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)] gap-gutter-lg items-start">
        <section
          ref={wheelPanel}
          aria-label="Wheel picker"
          className="flex flex-col gap-gutter-sm lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto lg:pr-gutter-xs"
        >
          <div className="relative w-full max-w-60 aspect-square">
          <canvas
            ref={canvas}
            width={SIZE}
            height={SIZE}
            tabIndex={0}
            role="slider"
            aria-label={`Colour wheel for slot ${active + 1}. Arrow keys move hue and saturation; hold Shift for larger steps.`}
            aria-valuemin={0}
            aria-valuemax={360}
            aria-valuenow={hue}
            onKeyDown={onWheelKey}
            onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); onWheelPointer(event); }}
            onPointerMove={(event) => { if (event.currentTarget.hasPointerCapture(event.pointerId)) onWheelPointer(event); }}
            className="w-full h-full aspect-square rounded-full cursor-crosshair touch-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute w-5 h-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-light-on-surface shadow-[1px_1px_0px_0px_#181C1E]"
            style={{ left: `${50 + Math.cos((hue * Math.PI) / 180) * (sat / 100) * 50}%`, top: `${50 - Math.sin((hue * Math.PI) / 180) * (sat / 100) * 50}%`, backgroundColor: slots[active]?.hex }}
          />
        </div>
          <span className="inline-block w-8 h-8 rounded-sm border-2 border-light-on-surface dark:border-dark-on-surface" style={{ backgroundColor: slots[active]?.hex }} aria-hidden="true" />
          <label htmlFor="builder-tone" className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">Tone</label>
          <input
            id="builder-tone"
            type="range"
            min={18}
            max={85}
            value={tone}
            onChange={(event) => {
              const next = Number(event.target.value);
              setTone(next);
              editActive(hslToHex(hue, sat, next));
            }}
            style={{ background: toneSliderGradient(hue, sat) }}
            className="wada-slider w-full"
          />
          <p className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">{tone}% lightness</p>

          <div className="rounded border border-light-outline-variant dark:border-dark-outline-variant p-gutter-sm flex flex-col gap-gutter-xs">
            <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Closest 1933 Wada ink</p>
            <div className="flex items-center gap-gutter-sm">
              <span className="w-8 h-8 rounded-sm border border-light-outline dark:border-dark-outline" style={{ backgroundColor: closest.color.hex }} aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="font-label text-label-lg truncate text-light-on-surface dark:text-dark-on-surface">{closest.color.name}</p>
                <p className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">{closest.color.hex} · <span className="inline-flex items-center gap-gutter-xs">ΔE {closest.distance.toFixed(1)}<Hint text="How different the slot colour is from the closest Wada ink (ΔE). Smaller means a closer match." label="About ΔE" /></span> · {closenessLabel(closest.distance)}</p>
              </div>
            </div>
            <button type="button" onClick={snap} className={segmentClass(false)}>Snap to ink</button>
          </div>
        </section>

        <div className="flex flex-col gap-gutter-lg min-w-0">
          <section aria-label="Ink tray" className="flex flex-col gap-gutter-sm">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">Wada ink tray</h3>
              <label className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Collection
                <select
                  value={collection}
                  onChange={(event) => setCollection(Number(event.target.value))}
                  className="ml-gutter-xs bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded px-gutter-xs py-1 font-body text-body-sm text-light-on-surface dark:text-dark-on-surface"
                >
                  <option value={-1}>All 159 colours</option>
                  {collectionNames.map((name, index) => <option key={name} value={index}>{name}</option>)}
                </select>
              </label>
            </div>
            <div role="list" aria-label="Wada inks" className="flex flex-wrap gap-gutter-xs">
              {tray.map((ink) => (
                <button
                  key={ink.name}
                  type="button"
                  role="listitem"
                  title={`${ink.name} ${ink.hex}`}
                  aria-label={`Use ${ink.name} ${ink.hex}`}
                  onClick={() => {
                    const slot = slots[active];
                    if (!slot || slot.locked) {
                      setAnnouncement(`Slot ${active + 1} is locked.`);
                      return;
                    }
                    const [h, s, l] = hexToHsl(ink.hex);
                    setHue(h); setSat(s); setTone(l);
                    setSlots((current) => current.map((item, index) => (index === active ? autoSlotName({ ...item, locked: false }, ink.hex) : item)));
                    setAnnouncement(`Slot ${active + 1} now uses ${ink.name}.`);
                  }}
                  className="w-9 h-9 rounded-sm border border-light-outline dark:border-dark-outline hover:-translate-y-0.5 hover:shadow-[2px_2px_0px_0px_#181C1E] transition-transform duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary"
                  style={{ backgroundColor: ink.hex }}
                />
              ))}
            </div>
          </section>

          <section aria-label="Mixing bench" className="flex flex-col gap-gutter-sm">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-xs">
                <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">Mixing bench</h3>
                <Hint text="Lock a slot to keep its colour while you use the wheel, tone slider, ink tray or harmony buttons. Unlock it when you want those controls to change it again." label="About locking slots" />
              </div>
              <div className="flex flex-wrap gap-gutter-xs">
                <button type="button" onClick={swap} className={segmentClass(false)}>Swap unlocked</button>
                <button type="button" onClick={() => setSlots(addSlot)} disabled={slots.length >= 4} className={`${segmentClass(false)} disabled:opacity-40 disabled:cursor-not-allowed`}>Add ink</button>
                <button type="button" onClick={() => { setSlots(removeSlot); setActive((value) => Math.max(0, Math.min(value, slots.length - 2))); }} disabled={slots.length <= 2} className={`${segmentClass(false)} disabled:opacity-40 disabled:cursor-not-allowed`}>Remove</button>
              </div>
            </div>
            <div className="flex flex-col gap-gutter-sm">
              {slots.map((slot, index) => (
                <div key={index} className={`rounded border p-gutter-sm flex flex-wrap items-center gap-gutter-sm ${active === index ? 'border-2 border-light-on-surface dark:border-dark-outline bg-light-surface-container-low dark:bg-dark-surface-container' : 'border-light-outline-variant dark:border-dark-outline-variant'}`}>
                  <button
                    type="button"
                    aria-pressed={active === index}
                    onClick={() => {
                      setActive(index);
                      const [h, s, l] = hexToHsl(slot.hex);
                      setHue(h); setSat(s); setTone(l);
                      if (!window.matchMedia('(min-width: 1024px)').matches) {
                        const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                        wheelPanel.current?.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
                      }
                    }}
                    className="inline-flex items-center gap-gutter-xs min-h-10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary"
                  >
                    <span className="w-8 h-8 rounded-sm border border-light-outline dark:border-dark-outline" style={{ backgroundColor: slot.hex }} aria-hidden="true" />
                    <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">Slot {index + 1}</span>
                    {active === index && <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">Active</span>}
                  </button>
                  <HexField
                    label={`Slot ${index + 1} hex`}
                    value={slot.hex}
                    onCommit={(hex) => editSlot(index, hex)}
                    className="w-24 min-h-10 font-mono text-mono-sm bg-transparent border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface"
                  />
                  <input
                    type="text"
                    aria-label={`Slot ${index + 1} name`}
                    value={slot.name}
                    maxLength={MAX_NAME}
                    onChange={(event) => setSlots((current) => current.map((item, i) => (i === index ? { ...item, name: event.target.value, autoName: false } : item)))}
                    className="min-w-24 flex-1 font-body text-body-sm bg-transparent border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface"
                  />
                  <button
                    type="button"
                    aria-pressed={slot.locked}
                    aria-label={`${slot.locked ? 'Unlock' : 'Lock'} slot ${index + 1}`}
                    onClick={() => setSlots((current) => current.map((item, i) => (i === index ? { ...item, locked: !item.locked } : item)))}
                    className={segmentClass(slot.locked)}
                  >
                    <Icon name={slot.locked ? 'lock' : 'lockOpen'} size={16} />
                    <span>{slot.locked ? 'Locked' : 'Lock'}</span>
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section aria-label="Overall contrast" className="flex flex-col gap-gutter-sm">
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">Pairwise contrast</h3>
              <span className="font-mono text-mono-sm px-gutter-sm py-0.5 rounded-full border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface">
                Best pair {best ? `${best.a + 1} · ${best.b + 1}: ${formatRatio(best.ratio)}` : '—'}
              </span>
            </div>
            <table className="w-full text-left font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface">
              <thead><tr><th className="py-gutter-xs">Pair</th><th>Ratio</th></tr></thead>
              <tbody>
                {pairs.map((pair) => (
                  <tr key={`${pair.a}-${pair.b}`} className="border-t border-light-outline-variant dark:border-dark-outline-variant">
                    <td className="py-gutter-xs">{pair.a + 1} · {pair.b + 1}</td>
                    <td>{formatRatio(pair.ratio)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section aria-label="Vision check" className="flex flex-col gap-gutter-sm">
            <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">Vision check</h3>
            <div role="group" aria-label="Vision check" className="flex flex-wrap gap-gutter-xs">
              {VISION.map((item) => (
                <button key={item.id} type="button" aria-pressed={vision === item.id} onClick={() => setVision(item.id)} className={segmentClass(vision === item.id)}>{item.label}</button>
              ))}
            </div>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Simulation, approximate. Saved values and exports stay original.</p>
            <div className="flex h-16 rounded overflow-hidden border border-light-outline dark:border-dark-outline">
              {slots.map((slot, index) => <span key={index} className="flex-1" style={{ backgroundColor: visible(slot.hex) }} aria-hidden="true" />)}
            </div>
          </section>

          <section aria-label="Live specimen" className="flex flex-col gap-gutter-sm">
            <div className="flex items-center gap-gutter-xs">
              <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">Live specimen</h3>
              <Hint text="A sample screen using this palette, so you can see whether it is comfortable to read." label="About the live specimen" />
            </div>
            <div className="rounded border border-light-outline dark:border-dark-outline p-gutter-md" style={{ backgroundColor: visible(background), color: visible(text) }}>
              <p className="font-label text-label-sm">{title || 'My mix'}</p>
              <h4 className="font-headline text-headline-md mt-gutter-xs">Heading in a real interface</h4>
              <p className="font-body text-body-md mt-gutter-xs">Body text shows how the palette behaves when it carries more than a few words.</p>
            </div>
            <p className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface">Text on background: {formatRatio(textRatio)}</p>
            {textRatio < 4.5 && (
              <p className="font-body text-body-sm border-2 border-light-error dark:border-dark-error p-gutter-sm rounded text-light-on-surface dark:text-dark-on-surface">
                Text fails AA ({formatRatio(textRatio)}). This specimen uses slot 2 as its own text colour; it has not been swapped.
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

function hexToRgbFromHsl(hue: number, sat: number, light: number): [number, number, number] {
  const hex = hslToHex(hue, sat, light);
  return [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)) as [number, number, number];
}

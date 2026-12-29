import { useMemo, useState } from 'react';
import {
  toCssVariables,
  toJson,
  toTailwindV3,
  toTailwindV4,
  type ExportMeta,
  type RoleTokens,
} from '../lib/export';
import CopyButton from './CopyButton';
import { Hint } from './Hint';

type Format = 'css' | 'v3' | 'v4' | 'json';

const formats: { value: Format; label: string }[] = [
  { value: 'css', label: 'CSS' },
  { value: 'v3', label: 'Tailwind v3' },
  { value: 'v4', label: 'Tailwind v4' },
  { value: 'json', label: 'JSON' },
];

const segmentClass = (active: boolean) =>
  `min-h-10 px-gutter-sm py-gutter-xs rounded font-label text-label-sm border transition-colors duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary ${
    active
      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary dark:border-dark-primary'
      : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
  }`;

export default function ExportPanel({
  light,
  dark,
  meta,
}: {
  light: RoleTokens;
  dark: RoleTokens;
  meta: ExportMeta;
}) {
  const [format, setFormat] = useState<Format>('css');
  const [darkMode, setDarkMode] = useState<'attribute' | 'media'>('attribute');

  const text = useMemo(() => {
    if (format === 'css') return toCssVariables(light, dark, darkMode, meta);
    if (format === 'v3') return toTailwindV3(light, dark, meta);
    if (format === 'v4') return toTailwindV4(light, dark, meta);
    return toJson(light, dark, meta);
  }, [format, light, dark, darkMode, meta]);

  return (
    <section className="flex flex-col gap-gutter-sm" aria-label="Export tokens">
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-xs">
          <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">Export</h2>
          <Hint text="Copy these colours as CSS, Tailwind or JSON to use in your own project. Your role changes are included." label="About export" />
        </div>
        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Wada colours only. Showing the roles currently chosen above.
        </p>
      </div>
      <div role="group" aria-label="Export format" className="flex flex-wrap gap-gutter-xs">
        {formats.map((item) => (
          <button
            key={item.value}
            type="button"
            aria-pressed={format === item.value}
            onClick={() => setFormat(item.value)}
            className={segmentClass(format === item.value)}
          >
            {item.label}
          </button>
        ))}
      </div>
      {format === 'css' && (
        <label className="inline-flex items-center gap-gutter-xs font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
          <input
            type="checkbox"
            checked={darkMode === 'media'}
            onChange={(event) => setDarkMode(event.target.checked ? 'media' : 'attribute')}
            className="w-4 h-4 accent-light-primary dark:accent-dark-primary"
          />
          Dark theme as prefers-color-scheme media query
        </label>
      )}
      <pre
        className="font-mono text-mono-sm rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md overflow-x-auto"
        tabIndex={0}
        aria-label={`${format} export`}
      >
        <code>{text}</code>
      </pre>
      <div className="flex flex-wrap gap-gutter-sm">
        <CopyButton text={text} label="Copy code" />
      </div>
    </section>
  );
}

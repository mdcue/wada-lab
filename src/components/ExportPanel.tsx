import { useMemo, useState } from 'react';
import { toCssVariables, toJson, toTailwindV3, toTailwindV4, type RoleTokens } from '../lib/export';
import CopyButton from './CopyButton';

type Format = 'css' | 'v3' | 'v4' | 'json';

const formats: { value: Format; label: string }[] = [
  { value: 'css', label: 'CSS variables' },
  { value: 'v3', label: 'Tailwind v3' },
  { value: 'v4', label: 'Tailwind v4' },
  { value: 'json', label: 'JSON' },
];

export default function ExportPanel({ light, dark }: { light: RoleTokens; dark: RoleTokens }) {
  const [format, setFormat] = useState<Format>('css');
  const [darkMode, setDarkMode] = useState<'attribute' | 'media'>('attribute');

  const text = useMemo(() => {
    if (format === 'css') return toCssVariables(light, dark, darkMode);
    if (format === 'v3') return toTailwindV3(light, dark);
    if (format === 'v4') return toTailwindV4(light, dark);
    return toJson(light, dark);
  }, [format, light, dark, darkMode]);

  const download = () => {
    const name = format === 'css' ? 'wada.css' : format === 'json' ? 'wada.json' : 'tailwind.config.js';
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="exports">
      <div className="section-head">
        <h2>Export</h2>
        <p>Original colours only. Roles are assigned by lightness and you can change them above.</p>
      </div>
      <div className="tabs" role="tablist" aria-label="Export format">
        {formats.map((item) => (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={format === item.value}
            className={`tab${format === item.value ? ' is-on' : ''}`}
            onClick={() => setFormat(item.value)}
          >
            {item.label}
          </button>
        ))}
      </div>
      {format === 'css' && (
        <div className="export-option">
          <label>
            <input
              type="checkbox"
              checked={darkMode === 'media'}
              onChange={(e) => setDarkMode(e.target.checked ? 'media' : 'attribute')}
            />
            Dark theme as prefers-color-scheme media query
          </label>
        </div>
      )}
      <pre className="code" tabIndex={0} aria-label={`${format} export`}>
        <code>{text}</code>
      </pre>
      <div className="export-actions">
        <CopyButton text={text} label="Copy" />
        <button type="button" className="copy" onClick={download}>Download</button>
      </div>
    </section>
  );
}

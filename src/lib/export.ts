export type RoleTokens = Record<'background' | 'surface' | 'text' | 'accent', string>;
export type ExportMeta = { title?: string; colors?: string[] };

// Names come from the data but may still be hostile; never let them close a comment or string.
const safeText = (value: string) =>
  value
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\/\*|\*\/|-->/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const safeKey = (value: string) =>
  value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

const jsString = (value: string) => `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/[\r\n]/g, '\\n')}'`;

const metaText = (meta?: ExportMeta) =>
  safeText([meta?.title, ...(meta?.colors ?? [])].filter(Boolean).join(' · '));

const comment = (meta?: ExportMeta) => `/* Palette: ${metaText(meta)} */`;

const roles = (t: RoleTokens, prefix = '') =>
  [
    `--bg: ${t.background};`,
    `--surface: ${t.surface};`,
    `--text: ${t.text};`,
    `--accent: ${t.accent};`,
  ]
    .map((line) => `  ${prefix}${line}`)
    .join('\n');

const jsonRoles = (t: RoleTokens) => ({ bg: t.background, surface: t.surface, text: t.text, accent: t.accent });

export function toCssVariables(
  light: RoleTokens,
  dark: RoleTokens,
  mode: 'attribute' | 'media' = 'attribute',
  meta?: ExportMeta,
): string {
  const media = mode === 'media';
  const darkRule = media ? '@media (prefers-color-scheme: dark) {\n  :root {' : '[data-theme="dark"] {';
  const end = media ? '  }\n}' : '}';
  const header = meta ? `${comment(meta)}\n` : '';
  return `${header}:root {\n${roles(light)}\n}\n\n${darkRule}\n${roles(dark)}\n${end}\n`;
}

export function toTailwindV3(light: RoleTokens, dark: RoleTokens, meta?: ExportMeta): string {
  const block = (name: string, t: RoleTokens) =>
    `        ${name}: {\n          bg: ${jsString(t.background)},\n          surface: ${jsString(t.surface)},\n          text: ${jsString(t.text)},\n          accent: ${jsString(t.accent)},\n        },`;
  const header = meta ? `// Palette: ${metaText(meta)}\n` : '// tailwind.config.js\n';
  return `${header}module.exports = {\n  theme: {\n    extend: {\n      colors: {\n${block('wada', light)}\n${block('wadaDark', dark)}\n      },\n    },\n  },\n};\n`;
}

export function toTailwindV4(light: RoleTokens, dark: RoleTokens, meta?: ExportMeta): string {
  const block = (t: RoleTokens) =>
    [
      `--color-wada-bg: ${t.background};`,
      `--color-wada-surface: ${t.surface};`,
      `--color-wada-text: ${t.text};`,
      `--color-wada-accent: ${t.accent};`,
    ]
      .map((line) => `  ${line}`)
      .join('\n');
  const header = meta ? `${comment(meta)}\n` : '';
  return `${header}@theme {\n${block(light)}\n}\n\n:root[data-theme="dark"] {\n${block(dark)}\n}\n`;
}

export function toJson(light: RoleTokens, dark: RoleTokens, meta?: ExportMeta): string {
  const body: Record<string, unknown> = { light: jsonRoles(light), dark: jsonRoles(dark) };
  if (meta) {
    body.meta = {
      key: safeKey(meta.title ?? ''),
      title: meta.title ?? '',
      colors: meta.colors ?? [],
    };
  }
  return JSON.stringify(body, null, 2) + '\n';
}

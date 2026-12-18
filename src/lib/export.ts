export type RoleTokens = Record<'background' | 'surface' | 'text' | 'accent', string>;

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

export function toCssVariables(light: RoleTokens, dark: RoleTokens, mode: 'attribute' | 'media' = 'attribute'): string {
  const media = mode === 'media';
  const darkRule = media ? '@media (prefers-color-scheme: dark) {\n  :root {' : '[data-theme="dark"] {';
  const end = media ? '  }\n}' : '}';
  return `:root {\n${roles(light)}\n}\n\n${darkRule}\n${roles(dark)}\n${end}\n`;
}

export function toTailwindV3(light: RoleTokens, dark: RoleTokens): string {
  const block = (name: string, t: RoleTokens) =>
    `        ${name}: {\n          bg: '${t.background}',\n          surface: '${t.surface}',\n          text: '${t.text}',\n          accent: '${t.accent}',\n        },`;
  return `// tailwind.config.js\nmodule.exports = {\n  theme: {\n    extend: {\n      colors: {\n${block('wada', light)}\n${block('wadaDark', dark)}\n      },\n    },\n  },\n};\n`;
}

export function toTailwindV4(light: RoleTokens, dark: RoleTokens): string {
  const block = (t: RoleTokens) =>
    [
      `--color-wada-bg: ${t.background};`,
      `--color-wada-surface: ${t.surface};`,
      `--color-wada-text: ${t.text};`,
      `--color-wada-accent: ${t.accent};`,
    ]
      .map((line) => `  ${line}`)
      .join('\n');
  return `@theme {\n${block(light)}\n}\n\n:root[data-theme="dark"] {\n${block(dark)}\n}\n`;
}

export function toJson(light: RoleTokens, dark: RoleTokens): string {
  return JSON.stringify({ light: jsonRoles(light), dark: jsonRoles(dark) }, null, 2) + '\n';
}

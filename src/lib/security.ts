/// <reference types="vite/client" />

export type Finding = { file: string; pattern: string; line: number };

const forbidden: Array<[string, RegExp]> = [
  ['innerHTML', /\binnerHTML\b/],
  ['dangerouslySetInnerHTML', /\bdangerouslySetInnerHTML\b/],
  ['eval', /\beval\s*\(/],
  ['new Function', /\bnew\s+Function\s*\(/],
  ['document.write', /\bdocument\s*\.\s*write\s*\(/],
];
const externalUrl = /https?:\/\/[^\s'"`)]+/g;
const svgNamespace = 'http://www.w3.org/2000/svg';
const creditUrl = 'https://github.com/mdcue';

/** Blank out comments while keeping newlines so findings still report the right line. */
function stripComments(source: string): string {
  let out = '';
  let index = 0;
  let quote = '';
  while (index < source.length) {
    const char = source[index];
    const next = source[index + 1];
    if (!quote && char === '/' && next === '/') {
      while (index < source.length && source[index] !== '\n') {
        out += ' ';
        index += 1;
      }
      continue;
    }
    if (!quote && char === '/' && next === '*') {
      out += '  ';
      index += 2;
      while (index < source.length && !(source[index] === '*' && source[index + 1] === '/')) {
        out += source[index] === '\n' ? '\n' : ' ';
        index += 1;
      }
      if (index < source.length) {
        out += '  ';
        index += 2;
      }
      continue;
    }
    if (char === quote) quote = '';
    else if (!quote && (char === '"' || char === "'" || char === '`')) quote = char;
    out += char;
    index += 1;
  }
  return out;
}

export function scanSources(files: Record<string, string>): Finding[] {
  const findings: Finding[] = [];
  for (const [file, source] of Object.entries(files)) {
    const code = stripComments(source).split(svgNamespace).join(' '.repeat(svgNamespace.length));
    code.split('\n').forEach((line, index) => {
      for (const [pattern, regex] of forbidden) {
        if (regex.test(line)) findings.push({ file, pattern, line: index + 1 });
      }
      for (const match of line.matchAll(externalUrl)) {
        if (match[0] && match[0] !== creditUrl) findings.push({ file, pattern: 'external URL', line: index + 1 });
      }
    });
  }
  return findings;
}

export function defaultSources(): Record<string, string> {
  const all = import.meta.glob<string>('/src/**/*.{ts,tsx,css}', { query: '?raw', import: 'default', eager: true });
  // Test fixtures intentionally contain hostile strings; scan the shipped sources only.
  return Object.fromEntries(Object.entries(all).filter(([path]) => !path.includes('.test.')));
}

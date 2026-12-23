import { describe, expect, it } from 'vitest';
import { toCssVariables, toJson, toTailwindV3, toTailwindV4, type ExportMeta, type RoleTokens } from './export';

const light: RoleTokens = {
  background: '#ffffff',
  surface: '#f0f0f0',
  text: '#111314',
  accent: '#d96629',
};
const dark: RoleTokens = {
  background: '#111314',
  surface: '#222426',
  text: '#ffffff',
  accent: '#f99d1b',
};

describe('export formatters', () => {
  it('writes CSS variables with a dark theme override', () => {
    const css = toCssVariables(light, dark);
    expect(css).toContain(':root {');
    expect(css).toContain('--bg: #ffffff;');
    expect(css).toContain('--text: #111314;');
    expect(css).toContain('[data-theme="dark"] {');
    expect(css).toContain('--bg: #111314;');
  });

  it('can write the dark theme as a media query instead', () => {
    const css = toCssVariables(light, dark, 'media');
    expect(css).toContain('@media (prefers-color-scheme: dark)');
    expect(css).not.toContain('[data-theme="dark"]');
  });

  it('writes a Tailwind v3 config with both themes', () => {
    const config = toTailwindV3(light, dark);
    expect(config).toContain('module.exports = {');
    expect(config).toContain('wada: {');
    expect(config).toContain("bg: '#ffffff'");
    expect(config).toContain('wadaDark: {');
    expect(config).toContain("text: '#ffffff'");
  });

  it('writes a Tailwind v4 @theme block', () => {
    const config = toTailwindV4(light, dark);
    expect(config).toContain('@theme {');
    expect(config).toContain('--color-wada-bg: #ffffff;');
    expect(config).toContain('--color-wada-accent: #f99d1b;');
  });

  it('writes valid JSON tokens for both themes', () => {
    const parsed = JSON.parse(toJson(light, dark));
    expect(parsed.light.bg).toBe('#ffffff');
    expect(parsed.dark.text).toBe('#ffffff');
  });
});

const hostile: ExportMeta = {
  title: 'Palette #014 - */ body{display:none} /*',
  colors: ['"}; alert(1); //', '*/ body{display:none} /*'],
};

const balanced = (text: string) => (text.match(/\/\*/g) ?? []).length === (text.match(/\*\//g) ?? []).length;

describe('export metadata safety (§4.5, §7)', () => {
  it('puts a sanitised palette comment in CSS without letting a name close it', () => {
    const css = toCssVariables(light, dark, 'attribute', hostile);
    expect(css.startsWith('/* Palette: Palette #014')).toBe(true);
    expect(balanced(css)).toBe(true);
    expect(css).not.toContain('*/ body{display:none} /*');
    expect(css.split('\n')[0].endsWith('*/')).toBe(true);
  });

  it('escapes hostile values in the Tailwind v3 config', () => {
    const evil = { ...light, background: "'); alert(1); //" };
    const config = toTailwindV3(evil, dark, hostile);
    expect(config.startsWith('// Palette: Palette #014')).toBe(true);
    expect(config).toContain("bg: '\\'); alert(1); //'");
    expect(config.split('\n').every((line) => !line.includes('*/'))).toBe(true);
  });

  it('keeps Tailwind v4 comments balanced', () => {
    const config = toTailwindV4(light, dark, hostile);
    expect(config.startsWith('/* Palette: Palette #014')).toBe(true);
    expect(balanced(config)).toBe(true);
  });

  it('escapes hostile names as JSON strings and keeps the document parseable', () => {
    const json = toJson(light, dark, hostile);
    const parsed = JSON.parse(json);
    expect(parsed.meta.title).toBe(hostile.title);
    expect(parsed.meta.colors).toEqual(hostile.colors);
    expect(parsed.meta.key).toMatch(/^[a-z0-9-]*$/);
    expect(json).toContain('\\"}; alert(1); //');
  });
});

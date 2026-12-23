import { describe, expect, it } from 'vitest';
import { defaultSources, scanSources } from './security';

describe('source scan', () => {
  it('finds no forbidden APIs or external URLs in the app sources', () => {
    expect(scanSources(defaultSources())).toEqual([]);
  });

  it('flags hostile source text but ignores comments and the SVG namespace', () => {
    const files = {
      'safe.tsx':
        '// https://example.com/docs\n/* dangerouslySetInnerHTML */\nconst svg = <svg xmlns="http://www.w3.org/2000/svg" />;',
      'hostile.ts':
        'const a = element.innerHTML;\neval("1");\nnew Function("return 2")();\ndocument.write("x");\nfetch("https://evil.example/a");',
    };
    const findings = scanSources(files);
    const filesFlag = new Set(findings.map((finding) => finding.file));
    expect(filesFlag.has('hostile.ts')).toBe(true);
    expect(filesFlag.has('safe.tsx')).toBe(false);
    expect(findings.map((finding) => finding.pattern)).toEqual(
      expect.arrayContaining(['innerHTML', 'eval', 'new Function', 'document.write', 'external URL']),
    );
  });

  it('allows only the by mdcue credit link and still flags other external URLs', () => {
    const files = {
      'credit.tsx': 'const link = <a href="https://github.com/mdcue">by mdcue</a>;',
      'other.tsx': 'const link = <a href="https://github.com/mdcue/other">other</a>;',
    };
    expect(scanSources(files)).toEqual([{ file: 'other.tsx', pattern: 'external URL', line: 1 }]);
  });
});

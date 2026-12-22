import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { themes } from '~/components/theme-provider/theme';

/** WCAG 2 contrast ratio between two 6-digit hex colors. */
function contrast(a, b) {
  const luminance = hex => {
    const match = /^#([0-9a-f]{6})$/i.exec(hex);
    if (!match) throw new Error(`not a 6-digit hex color: ${hex}`);
    const [r, g, bl] = [0, 2, 4].map(i => {
      const c = parseInt(match[1].slice(i, i + 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe.each(['dark', 'light'])('%s theme contrast (WCAG AA)', name => {
  const t = themes[name];
  it('body text on both surfaces', () => {
    expect(contrast(t.text, t.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t.text, t.backgroundLight)).toBeGreaterThanOrEqual(4.5);
  });
  it('accent text on both surfaces', () => {
    expect(contrast(t.accentText, t.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t.accentText, t.backgroundLight)).toBeGreaterThanOrEqual(4.5);
  });
  it('text on an accent button', () => {
    expect(contrast(t.onAccent, t.accent)).toBeGreaterThanOrEqual(4.5);
  });
});

describe('brand palette', () => {
  it('uses the black & white values: ink is the only brand colour', () => {
    expect(themes.dark).toMatchObject({
      background: '#0A0A0A',
      backgroundLight: '#141414',
      text: '#FFFFFF',
      accent: '#FFFFFF',
      accentText: '#FFFFFF',
      onAccent: '#0A0A0A',
    });
    expect(themes.light).toMatchObject({
      background: '#FFFFFF',
      backgroundLight: '#F5F5F5',
      text: '#0A0A0A',
      accent: '#0A0A0A',
      accentText: '#0A0A0A',
      onAccent: '#FFFFFF',
    });
  });

  it('shadows are soft and cycle through the rainbow', () => {
    for (const name of ['dark', 'light']) {
      const t = themes[name];
      expect(t.shadowGlow, `${name}.shadowGlow`).toMatch(/var\(--glowHue\)/);
      for (const [, blur, alpha] of t.shadowGlow.matchAll(/ (\d+)px -\d+px oklch\([^/]+\/ ([\d.]+)\)/g)) {
        expect(Number(blur)).toBeLessThanOrEqual(40);
        expect(Number(alpha)).toBeLessThanOrEqual(0.4);
      }
      expect(t.glowAlt).toBeUndefined();
      expect(t.glowCool).toBeUndefined();
    }
    const css = readFileSync('app/global.css', 'utf8');
    expect(css).toMatch(/@property --glowHue\s*{[^}]*syntax: '<angle>'/);
    expect(css).toMatch(/@keyframes glowCycle/);
    expect(css).toMatch(/prefers-reduced-motion: no-preference[\s\S]*glowCycle/);
  });

  it('no grey drop shadows: box-shadows use the glow tokens', () => {
    const grey = /box-shadow:[^;]*(rgb\(0 0 0|oklch\(0% 0 0|var\(--black\))/;
    const offenders = [];
    const walk = dir => {
      for (const entry of readdirSync(dir)) {
        const path = join(dir, entry);
        if (statSync(path).isDirectory()) walk(path);
        else if (entry.endsWith('.css')) {
          const text = readFileSync(path, 'utf8').replace(/\n\s+/g, ' ');
          if (grey.test(text) || /--glow(Alt|Cool)/.test(text)) offenders.push(path);
        }
      }
    };
    walk('app');
    expect(offenders).toEqual([]);
  });

  // brand-icons.js holds third-party brand colors.
  const SKIP = ['brand-icons.js'];

  it('no legacy rainbow colors remain in app/', () => {
    const legacy = ['#4fd1ee', '#7c6cff', '#d16ee8', '124 108 255', '79 209 238'];
    const files = [];
    const walk = dir => {
      for (const entry of readdirSync(dir)) {
        const path = join(dir, entry);
        if (statSync(path).isDirectory()) walk(path);
        else if (/\.(css|jsx?|glsl)$/.test(entry) && !SKIP.includes(entry)) files.push(path);
      }
    };
    walk('app');
    const offenders = files.filter(file => {
      const text = readFileSync(file, 'utf8').toLowerCase();
      return legacy.some(color => text.includes(color));
    });
    expect(offenders).toEqual([]);
  });

  it('text uses --accentText, never --accent (which is below 4.5:1 on ivory)', () => {
    const offenders = [];
    const walk = dir => {
      for (const entry of readdirSync(dir)) {
        const path = join(dir, entry);
        if (statSync(path).isDirectory()) walk(path);
        else if (entry.endsWith('.css') && /(^|[\s;{])color:\s*var\(--accent\)/m.test(readFileSync(path, 'utf8')))
          offenders.push(path);
      }
    };
    walk('app');
    expect(offenders).toEqual([]);
  });
});

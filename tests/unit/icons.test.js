import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** Width, height and colour type straight from a PNG's IHDR chunk (0 = grey, 4 = grey + alpha). */
const pngInfo = path => {
  const b = readFileSync(path);
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20), colorType: b[25] };
};

const hexes = text => text.match(/#[0-9a-f]{6}\b/gi) || [];
const isGrey = hex => hex.slice(1, 3) === hex.slice(3, 5) && hex.slice(3, 5) === hex.slice(5, 7);

describe('icons and share image are black & white', () => {
  it.each([
    ['public/apple-touch-icon.png', 180, 180],
    ['public/icon-192.png', 192, 192],
    ['public/icon-512.png', 512, 512],
    ['public/og.png', 1200, 630],
  ])('%s is a %ix%i greyscale PNG', (path, width, height) => {
    expect(pngInfo(path)).toEqual({ width, height, colorType: expect.toSatisfy(t => t === 0 || t === 4) });
  });

  it('the SVG favicon is the pa seal in greys only, and flips for dark browser tabs', () => {
    const svg = readFileSync('public/favicon.svg', 'utf8');
    expect(hexes(svg).length).toBeGreaterThan(0);
    expect(hexes(svg).filter(h => !isGrey(h))).toEqual([]);
    expect(svg).toMatch(/prefers-color-scheme: dark/);
    expect(svg).toMatch(/<path/);
  });

  it('the install manifest uses the same black', () => {
    const src = readFileSync('app/routes/manifest[.]webmanifest.js', 'utf8');
    expect(hexes(src).filter(h => !isGrey(h))).toEqual([]);
  });
});

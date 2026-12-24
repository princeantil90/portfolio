import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Half-transparent text fails contrast while it animates (axe caught the hero stats at 1.65:1).
// Hero entrance animations on text may move, but must not fade.
const keyframes = (file, name) => {
  const css = readFileSync(file, 'utf8');
  const start = css.indexOf(`@keyframes ${name}`);
  expect(start, `${name} in ${file}`).toBeGreaterThan(-1);
  return css.slice(start, css.indexOf('\n}', start));
};

describe('hero text animations keep full contrast', () => {
  it.each([
    ['app/routes/home/hero-usps.module.css', 'uspIn'],
    ['app/routes/home/hero.module.css', 'float'],
    ['app/routes/home/hero.module.css', 'letter'],
    ['app/routes/home/hero.module.css', 'rise'],
  ])('%s %s does not animate opacity', (file, name) => {
    expect(keyframes(file, name)).not.toMatch(/opacity/);
  });
});

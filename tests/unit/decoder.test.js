import { expect, it } from 'vitest';
import { shuffle } from '~/components/decoder-text/decoder-text';

it('DecoderText shuffle never crashes when the previous frame is shorter than the text', () => {
  const content = 'BigCommerce'.split('');
  expect(() => shuffle(content, [{ type: 'glyph', value: '' }], 0.7)).not.toThrow();
  const frame = shuffle(content, [], 3.6);
  expect(frame).toHaveLength(content.length);
  expect(frame.slice(0, 4).map(c => c.value).join('')).toBe('BigC');
});

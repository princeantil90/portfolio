import { VisuallyHidden } from '~/components/visually-hidden';
import { memo, useEffect, useRef } from 'react';
import { classes } from '~/utils/style';
import styles from './decoder-text.module.css';

// Code-flavoured glyphs for the scramble effect (no extra font needed).
const glyphs = '01ABCDEFGHJKLMNPQRSTUVWXYZ<>/{}[]#$%&*+=?'.split('');

const CharType = {
  Glyph: 'glyph',
  Value: 'value',
};

export function shuffle(content, output, position) {
  return content.map((value, index) => {
    if (index < position) {
      return { type: CharType.Value, value };
    }

    const randomGlyph = () => glyphs[Math.floor(Math.random() * glyphs.length)];
    if (position % 1 < 0.5) {
      return { type: CharType.Glyph, value: randomGlyph() };
    }

    // The previous frame can be shorter than the text (first frame, or text changed), so fall back to a glyph.
    return { type: CharType.Glyph, value: output[index]?.value ?? randomGlyph() };
  });
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Scrambles from code glyphs into `text`. Runs a short, fixed-length rAF loop and then goes idle,
 * updating only textContent (no innerHTML), so it's cheap and safe with CMS-provided text.
 */
export const DecoderText = memo(
  ({ text, start = true, delay: startDelay = 0, duration, className, ...rest }) => {
    const container = useRef();

    useEffect(() => {
      const root = container.current;
      if (!root) return;
      const content = String(text).split('');
      root.replaceChildren(
        ...content.map(() => {
          const span = document.createElement('span');
          span.className = styles[CharType.Glyph];
          return span;
        })
      );
      const spans = [...root.children];
      let output = [];

      const paint = items => {
        items.forEach((item, index) => {
          const span = spans[index];
          if (span.textContent !== item.value) span.textContent = item.value;
          const cls = styles[item.type];
          if (span.className !== cls) span.className = cls;
        });
      };

      if (prefersReducedMotion() || !start) {
        if (prefersReducedMotion()) paint(content.map(value => ({ type: CharType.Value, value })));
        return;
      }

      const total = duration ?? 600 + content.length * 30;
      let raf = 0;
      let begin = 0;
      let lastPaint = 0;

      const step = now => {
        begin ||= now;
        const progress = Math.min((now - begin) / total, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        // ~30fps is plenty for a scramble and halves the work.
        if (now - lastPaint > 32 || progress === 1) {
          output = shuffle(content, output, progress === 1 ? content.length : eased * content.length);
          paint(output);
          lastPaint = now;
        }
        if (progress < 1) raf = requestAnimationFrame(step);
      };

      const timer = setTimeout(() => {
        raf = requestAnimationFrame(step);
      }, startDelay);

      return () => {
        clearTimeout(timer);
        cancelAnimationFrame(raf);
      };
    }, [duration, start, startDelay, text]);

    return (
      <span className={classes(styles.text, className)} {...rest}>
        <VisuallyHidden className={styles.label}>{text}</VisuallyHidden>
        <span aria-hidden className={styles.content} ref={container} />
      </span>
    );
  }
);

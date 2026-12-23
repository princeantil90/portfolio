import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Icon } from '~/components/icon';
import styles from './recommendations.module.css';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** Quotes longer than this start folded, with a "Read more" button. */
const LONG = 320;

/** "2026-12-09" → "Dec 2026"; anything else → "". */
export function monthOf(date = '') {
  const match = /^(\d{4})-(\d{2})/.exec(date);
  return match ? `${MONTHS[Number(match[2]) - 1] ?? ''} ${match[1]}`.trim() : '';
}

/** "Audrey Adkins, A-CSM" → "AA". */
export function initialsOf(name = '') {
  return name
    .replace(/,.*$/, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(word => word[0].toUpperCase())
    .join('');
}

function Card({ item, index, total }) {
  const [open, setOpen] = useState(false);
  const textId = useId();
  const long = item.quote.length > LONG;
  const paragraphs = item.quote.split(/\n\s*\n/).map(part => part.trim()).filter(Boolean);
  const meta = [item.relationship, monthOf(item.date)].filter(Boolean).join(' · ');

  return (
    <div
      role="group"
      aria-roledescription="slide"
      aria-label={`${index + 1} of ${total}`}
      className={styles.slide}
    >
      <figure className={styles.card}>
        <blockquote
          id={textId}
          className={styles.quote}
          data-folded={(long && !open) || undefined}
        >
          {paragraphs.map((text, i) => (
            <p key={i}>{text}</p>
          ))}
        </blockquote>
        {long && (
          <button
            type="button"
            className={styles.more}
            aria-expanded={open}
            aria-controls={textId}
            onClick={() => setOpen(value => !value)}
          >
            {open ? 'Show less' : 'Read more'}
          </button>
        )}
        <figcaption className={styles.author}>
          <span className={styles.avatar} aria-hidden>
            {initialsOf(item.author)}
          </span>
          <span className={styles.who}>
            <strong>{item.author}</strong>
            {item.role && <span>{item.role}</span>}
            {meta && <span className={styles.meta}>{meta}</span>}
          </span>
        </figcaption>
        {item.url && (
          <a
            className={styles.source}
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            data-track="click_linkedin_recommendation"
          >
            <Icon icon="linkedin" size={16} />
            Recommended on LinkedIn
            <span className={styles.hidden}> (opens in a new tab)</span>
          </a>
        )}
      </figure>
    </div>
  );
}

/**
 * Scroll-snap carousel of recommendations (WAI-ARIA carousel pattern, no auto-rotation).
 * Works as a swipeable row without JavaScript; the buttons move one card at a time.
 */
export function RecommendationCarousel({ items, label }) {
  const trackRef = useRef(null);
  const [state, setState] = useState({ current: 0, atStart: true, atEnd: items.length <= 1 });

  const update = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const left = Math.abs(track.scrollLeft);
    const max = track.scrollWidth - track.clientWidth;
    let current = 0;
    [...track.children].forEach((slide, index) => {
      if (slide.offsetLeft <= left + 8) current = index;
    });
    setState({ current, atStart: left <= 8, atEnd: left >= max - 8 });
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    update();
    track.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      track.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [update]);

  const move = direction => {
    const track = trackRef.current;
    const slide = track.children[0];
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    track.scrollBy({
      left: direction * (slide.offsetWidth + gap),
      behavior: reduce ? 'auto' : 'smooth',
    });
  };

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      className={styles.carousel}
    >
      <div className={styles.controls}>
        <p className={styles.count} aria-live="polite">
          {state.current + 1} of {items.length}
        </p>
        <button
          type="button"
          className={styles.arrow}
          aria-label="Previous recommendation"
          disabled={state.atStart}
          onClick={() => move(-1)}
        >
          <Icon icon="arrow-left" size={20} />
        </button>
        <button
          type="button"
          className={styles.arrow}
          aria-label="Next recommendation"
          disabled={state.atEnd}
          onClick={() => move(1)}
        >
          <Icon icon="arrow-right" size={20} />
        </button>
      </div>
      <div ref={trackRef} className={styles.track}>
        {items.map((item, index) => (
          <Card
            key={`${item.author}-${index}`}
            item={item}
            index={index}
            total={items.length}
          />
        ))}
      </div>
    </div>
  );
}

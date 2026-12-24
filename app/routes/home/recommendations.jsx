import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Icon } from '~/components/icon';
import styles from './recommendations.module.css';

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
/** Quotes longer than this start folded, with a "Read more" button. */
const LONG = 320;

/** "2026-12-09" → "Dec 2026"; anything else → "". */
export function monthOf(date = '') {
  const match = /^(\d{4})-(\d{2})/.exec(date);
  return match ? `${MONTHS[Number(match[2]) - 1] ?? ''} ${match[1]}`.trim() : '';
}

/** True for links to linkedin.com, so other reviews are never labelled as LinkedIn ones. */
export function isLinkedIn(url = '') {
  try {
    return /(^|\.)linkedin\.com$/.test(new URL(url).hostname);
  } catch {
    return false;
  }
}

/**
 * Number shown in "x of y": the first card in view, or the last card once the row can't scroll
 * further (several fit side by side, so the last one never reaches the left edge).
 */
export function currentSlide(offsets, left, max) {
  if (left > 8 && left >= max - 8) return offsets.length - 1;
  return Math.max(0, offsets.findLastIndex(offset => offset <= left + 8));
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
  const linkedIn = isLinkedIn(item.url);
  const long = item.quote.length > LONG;
  const paragraphs = item.quote
    .split(/\n\s*\n/)
    .map(part => part.trim())
    .filter(Boolean);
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
            data-track={
              linkedIn ? 'click_linkedin_recommendation' : 'click_recommendation'
            }
          >
            <Icon icon={linkedIn ? 'linkedin' : 'external'} size={16} />
            {linkedIn ? 'Recommended on LinkedIn' : 'Read the original'}
            <span className={styles.hidden}> (opens in a new tab)</span>
          </a>
        )}
      </figure>
    </div>
  );
}

/** Time each recommendation stays put while the carousel moves by itself. */
const AUTO_MS = 5000;

/**
 * Scroll-snap carousel of recommendations (WAI-ARIA carousel pattern).
 * Works as a swipeable row without JavaScript; the buttons move one card at a time.
 * With `autoPlay` it also moves by itself: it waits while a card is hovered or focused, or the
 * carousel is off screen, and stops for good once the visitor takes over (WCAG 2.2.2).
 */
export function RecommendationCarousel({ items, label, header, autoPlay = false }) {
  const trackRef = useRef(null);
  const waiting = useRef({ hover: false, focus: false });
  const [playing, setPlaying] = useState(autoPlay);
  const [state, setState] = useState({
    current: 0,
    atStart: true,
    atEnd: items.length <= 1,
  });

  const update = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const left = Math.abs(track.scrollLeft);
    const max = track.scrollWidth - track.clientWidth;
    const current = currentSlide(
      [...track.children].map(slide => slide.offsetLeft),
      left,
      max
    );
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

  const move = useCallback(direction => {
    const track = trackRef.current;
    const slide = track.children[0];
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    track.scrollBy({
      left: direction * (slide.offsetWidth + gap),
      behavior: reduce ? 'auto' : 'smooth',
    });
  }, []);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setPlaying(false);
  }, []);

  useEffect(() => {
    if (!playing) return;
    const track = trackRef.current;
    let onScreen = false;
    const observer = new IntersectionObserver(
      ([entry]) => (onScreen = entry.isIntersecting),
      {
        threshold: 0.4,
      }
    );
    observer.observe(track);
    const timer = setInterval(() => {
      if (!onScreen || waiting.current.hover || waiting.current.focus || document.hidden) return;
      const atEnd =
        Math.abs(track.scrollLeft) >= track.scrollWidth - track.clientWidth - 8;
      if (atEnd) track.scrollTo({ left: 0, behavior: 'smooth' });
      else move(1);
    }, AUTO_MS);
    return () => {
      clearInterval(timer);
      observer.disconnect();
    };
  }, [playing, move]);

  const step = direction => {
    setPlaying(false);
    move(direction);
  };
  const wait = (reason, value) => () => {
    waiting.current[reason] = value;
  };

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      className={styles.carousel}
    >
      <div className={styles.top}>
        {header}
        <div className={styles.controls}>
          {/* Silent while it moves by itself, so screen readers are not interrupted. */}
          <p className={styles.count} aria-live={playing ? 'off' : 'polite'}>
            {state.current + 1} of {items.length}
          </p>
          {autoPlay && (
            <button
              type="button"
              className={styles.arrow}
              aria-label={playing ? 'Pause recommendations' : 'Play recommendations'}
              onClick={() => setPlaying(value => !value)}
            >
              <Icon icon={playing ? 'pause' : 'play'} size={20} />
            </button>
          )}
          <button
            type="button"
            className={styles.arrow}
            aria-label="Previous recommendation"
            disabled={state.atStart}
            onClick={() => step(-1)}
          >
            <Icon icon="arrow-left" size={20} />
          </button>
          <button
            type="button"
            className={styles.arrow}
            aria-label="Next recommendation"
            disabled={state.atEnd}
            onClick={() => step(1)}
          >
            <Icon icon="arrow-right" size={20} />
          </button>
        </div>
      </div>
      <div
        ref={trackRef}
        className={styles.track}
        onPointerEnter={event => event.pointerType === 'mouse' && wait('hover', true)()}
        onPointerLeave={wait('hover', false)}
        onFocus={wait('focus', true)}
        onBlur={wait('focus', false)}
        // Swiping or opening a card means the visitor has taken over.
        onPointerDown={() => setPlaying(false)}
      >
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

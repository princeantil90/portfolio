import { useEffect, useState } from 'react';
import { introStanding } from '~/components/site-loader';
import { VisuallyHidden } from '~/components/visually-hidden';
import { isInk } from '~/lib/tech-stack';
import { BRAND_ICONS } from './brand-icons';
import styles from './hero-usps.module.css';

const prefersLessMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A logo name from WordPress (bigcommerce, claude…) or the URL of an uploaded badge. */
function Mark({ logo }) {
  if (/^https:\/\//i.test(logo)) return <img src={logo} alt="" width="18" height="18" />;
  const icon = BRAND_ICONS[logo];
  if (!icon) return null;
  return (
    <svg viewBox="0 0 24 24" aria-hidden style={isInk(icon.hex) ? undefined : { color: icon.hex }}>
      <path d={icon.path} fill="currentColor" />
    </svg>
  );
}

/** Counts a figure such as "14+" up from zero once; the server renders the final value. */
function Count({ value }) {
  const [shown, setShown] = useState(value);

  useEffect(() => {
    const match = /^(\d+)(.*)$/.exec(value);
    if (!match || prefersLessMotion()) return;
    const [, digits, suffix] = match;
    const target = Number(digits);
    let frame;
    let start = performance.now() + 500;
    const step = now => {
      // The count would be over before the site loader opens.
      if (introStanding()) start = now + 500;
      const progress = Math.min(1, Math.max(0, (now - start) / 1100));
      setShown(`${Math.round(target * (1 - (1 - progress) ** 3))}${suffix}`);
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    setShown(`0${suffix}`);
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return shown;
}

/** Option B: the countable credentials as big rainbow figures. */
export function HeroStats({ items }) {
  if (!items.length) return null;
  return (
    <dl className={styles.stats}>
      {items.map(item => (
        <div key={item.big} className={styles.stat}>
          <dt>
            {item.logos.map(logo => (
              <Mark key={logo} logo={logo} />
            ))}
            {item.small}
          </dt>
          <dd data-stat={item.big}>
            <Count value={item.big} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * Pauses every moving part of the banner (WCAG 2.2.2). The banner owns the state, so this one
 * button stops the highlights, the latest-project cycle, the platforms ticker and the live dot.
 */
export function MotionToggle({ paused, onToggle }) {
  return (
    <button
      type="button"
      className={styles.pause}
      aria-label={paused ? 'Play animations' : 'Pause animations'}
      aria-pressed={paused}
      onClick={onToggle}
    >
      <svg viewBox="0 0 16 16" aria-hidden>
        {paused ? <path d="M5 3.5v9l7-4.5z" /> : <path d="M5 3.5h2v9H5zM9 3.5h2v9H9z" />}
      </svg>
    </button>
  );
}

/** Option C: one large line that flips to the next skill, with its logos. Pauses on hover and on request. */
export function HeroReel({ items, paused = false, onTogglePause }) {
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (items.length < 2 || paused || hovered || prefersLessMotion()) return;
    const id = setInterval(() => {
      if (!document.hidden) setIndex(i => (i + 1) % items.length);
    }, 2600);
    return () => clearInterval(id);
  }, [items.length, paused, hovered]);

  if (!items.length) return null;
  const current = items[index];

  return (
    <div
      className={styles.reel}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <ul aria-label="More highlights">
        {items.map(item => (
          <li key={item.small}>
            <VisuallyHidden>{item.small}</VisuallyHidden>
          </li>
        ))}
      </ul>
      {onTogglePause && <MotionToggle paused={paused} onToggle={onTogglePause} />}
      <div className={styles.line} data-reel aria-hidden>
        <span className={styles.chip}>
          {current.logos.length ? (
            current.logos.slice(0, 4).map(logo => <Mark key={logo} logo={logo} />)
          ) : (
            <b>{current.big}</b>
          )}
        </span>
        <span className={styles.window}>
          <span className={styles.track} style={{ '--n': index }}>
            {items.map((item, i) => (
              <span key={item.small} data-on={i === index || undefined}>
                {item.small}
              </span>
            ))}
          </span>
        </span>
      </div>
    </div>
  );
}

/** Splits the banner USPs: rows that start with a number are stats, the rest flip by. */
export function splitUsps(story = []) {
  const isStat = item => /^\d/.test(item.big ?? '');
  return { stats: story.filter(isStat).slice(0, 3), reel: story.filter(item => !isStat(item)) };
}

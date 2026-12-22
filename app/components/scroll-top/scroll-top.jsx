import { useEffect, useState } from 'react';
import styles from './scroll-top.module.css';

/** Floating "back to top" button with a scroll-progress ring (the ring is pure CSS). */
export function ScrollTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setVisible(window.scrollY > window.innerHeight * 0.9);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const toTop = () => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    document.getElementById('main-content')?.focus({ preventScroll: true });
  };

  return (
    <button
      type="button"
      className={styles.button}
      data-visible={visible}
      aria-label="Back to top"
      tabIndex={visible ? 0 : -1}
      aria-hidden={!visible}
      onClick={toTop}
    >
      <svg className={styles.ring} viewBox="0 0 48 48" aria-hidden>
        <defs>
          <linearGradient id="scroll-rainbow" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" style={{ stopColor: 'var(--rainbow1)' }} />
            <stop offset="25%" style={{ stopColor: 'var(--rainbow2)' }} />
            <stop offset="50%" style={{ stopColor: 'var(--rainbow3)' }} />
            <stop offset="75%" style={{ stopColor: 'var(--rainbow4)' }} />
            <stop offset="100%" style={{ stopColor: 'var(--rainbow5)' }} />
          </linearGradient>
        </defs>
        <circle className={styles.track} cx="24" cy="24" r="22" />
        <circle className={styles.progress} cx="24" cy="24" r="22" />
      </svg>
      <svg className={styles.arrow} viewBox="0 0 24 24" aria-hidden>
        <path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" />
      </svg>
    </button>
  );
}

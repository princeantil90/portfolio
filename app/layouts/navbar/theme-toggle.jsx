import { flushSync } from 'react-dom';
import { useTheme } from '~/components/theme-provider';
import styles from './theme-toggle.module.css';

/**
 * Pill switch: on = dark theme. The new theme spreads out in a circle from the switch
 * where the browser supports view transitions; elsewhere it changes at once.
 */
export const ThemeToggle = ({ className, ...rest }) => {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  const handleClick = event => {
    const next = isDark ? 'light' : 'dark';
    const apply = () => {
      flushSync(() => toggleTheme());
      document.body.dataset.theme = next;
    };
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!document.startViewTransition || reduced) return apply();

    const rect = event.currentTarget.getBoundingClientRect();
    const root = document.documentElement;
    root.style.setProperty('--wipeX', `${rect.left + rect.width / 2}px`);
    root.style.setProperty('--wipeY', `${rect.top + rect.height / 2}px`);
    root.dataset.themeSwitch = '';
    const transition = document.startViewTransition(apply);
    transition.finished.finally(() => {
      delete root.dataset.themeSwitch;
      if (document.body.dataset.theme !== next) document.body.dataset.theme = next;
    });
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label="Dark theme"
      className={[styles.switch, className].filter(Boolean).join(' ')}
      onClick={handleClick}
      {...rest}
    >
      <span className={styles.knob} aria-hidden>
        <svg className={styles.moon} viewBox="0 0 24 24">
          <path fill="currentColor" d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
        </svg>
        <svg className={styles.sun} viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="4.5" fill="currentColor" />
          <path
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
          />
        </svg>
      </span>
    </button>
  );
};

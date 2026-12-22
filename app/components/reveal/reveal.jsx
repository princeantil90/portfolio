import { classes } from '~/utils/style';
import styles from './reveal.module.css';

/**
 * Scroll-driven reveal using CSS `animation-timeline: view()`. No JavaScript, no layout shift,
 * and content stays fully visible in browsers without support or with reduced motion.
 */
export function Reveal({ as: Component = 'div', className, delay = 0, children, ...rest }) {
  return (
    <Component
      className={classes(styles.reveal, className)}
      style={delay ? { '--revealDelay': `${delay}%` } : undefined}
      {...rest}
    >
      {children}
    </Component>
  );
}

import { forwardRef } from 'react';
import { classes } from '~/utils/style';
import styles from './section.module.css';

/**
 * Page section. `tone` alternates full-width flat surfaces: "raised" sections sit on the
 * raised surface color, "base" sections on the page background. No patterns, no fades.
 */
export const Section = forwardRef(
  ({ as: Component = 'div', children, className, tone, ...rest }, ref) => (
    <Component
      className={classes(styles.section, className)}
      data-tone={tone}
      ref={ref}
      {...rest}
    >
      {children}
    </Component>
  )
);

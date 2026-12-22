import { forwardRef } from 'react';
import { classes } from '~/utils/style';
import manifest from './manifest.json';
import sprites from './icons.svg';
import styles from './icon.module.css';

export const Icon = forwardRef(({ icon, className, size, ...rest }, ref) => {
  // A viewBox makes the 24-unit symbols scale to any size instead of being cropped.
  const { width = 24, height = 24 } = manifest[icon] ?? {};
  return (
    <svg
      aria-hidden
      ref={ref}
      className={classes(styles.icon, className)}
      width={size || width}
      height={size || height}
      viewBox={`0 0 ${width} ${height}`}
      {...rest}
    >
      <use href={`${sprites}#${icon}`} />
    </svg>
  );
});

Icon.displayName = 'Icon';

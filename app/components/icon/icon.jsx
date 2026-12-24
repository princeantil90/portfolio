import { forwardRef } from 'react';
import { classes } from '~/utils/style';
import manifest from './manifest.json';
import sprites from './icons.svg';
import styles from './icon.module.css';

/** Every icon has its own colour: a stop of the brand rainbow (1–5) or its brand's colour. */
const HUES = {
  send: 1, cart: 1, bolt: 1, cube: 1, rocket: 1, 'map-pin': 1, calendar: 1, star: 1, clock: 1, award: 1, rss: 1,
  'arrow-right': 2, 'arrow-left': 2, 'chevron-right': 2, sparkle: 2, image: 2, mail: 2, plus: 2,
  copy: 3, github: 3, pause: 3, play: 3, layers: 3, robot: 3, workflow: 3, share: 3,
  code: 4, link: 4, chat: 4, search: 4, globe: 4, download: 4, external: 4, list: 4,
  check: 5, chart: 5, shield: 5, phone: 5,
  error: 'error', linkedin: 'linkedin', whatsapp: 'whatsapp', youtube: 'youtube', instagram: 'instagram',
};

export const Icon = forwardRef(({ icon, className, size, hue = HUES[icon], ...rest }, ref) => {
  // A viewBox makes the 24-unit symbols scale to any size instead of being cropped.
  const { width = 24, height = 24 } = manifest[icon] ?? {};
  return (
    <svg
      aria-hidden
      ref={ref}
      className={classes(styles.icon, className)}
      data-hue={hue}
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

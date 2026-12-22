import { forwardRef } from 'react';
import { classes } from '~/utils/style';
import styles from './monogram.module.css';

// "PA" from Instrument Serif Regular as vector paths (interlaced), centred in a 64×64 crest.
const GLYPHS =
  'M27.02 44.81L20.12 44.81Q19.61 44.81 19.61 44.44Q19.61 44.13 20.05 44.03L20.84 43.89Q21.55 43.76 21.77 43.52Q21.99 43.28 21.99 42.57L21.99 22.57Q21.99 21.86 21.77 21.62Q21.55 21.38 20.84 21.25L20.05 21.11Q19.61 21.01 19.61 20.70Q19.61 20.33 20.12 20.33L27.23 20.33Q29.23 20.33 30.76 21.20Q32.29 22.06 33.14 23.59Q33.99 25.12 33.99 27.13Q33.99 29.07 33.14 30.56Q32.29 32.06 30.80 32.89Q29.30 33.73 27.33 33.73L24.88 33.73Q24.41 33.73 24.41 34.20L24.41 42.43Q24.41 43.14 24.68 43.40Q24.95 43.65 25.90 43.82L27.16 44.03Q27.53 44.10 27.53 44.40Q27.53 44.81 27.02 44.81M24.41 22.54L24.41 31.01Q24.41 32.88 26.68 32.88Q28.89 32.88 30.17 31.31Q31.44 29.75 31.44 27.03Q31.44 24.24 30.15 22.71Q28.86 21.18 26.48 21.18Q24.41 21.18 24.41 22.54M32.90 44.81L28.14 44.81Q27.63 44.81 27.63 44.47Q27.63 44.13 28.10 44.03L28.61 43.93Q29.29 43.79 29.63 43.26Q29.97 42.74 30.21 41.78L35.48 20.53Q35.55 20.19 35.70 20.09Q35.85 19.99 35.99 19.99Q36.16 19.99 36.31 20.09Q36.47 20.19 36.53 20.53L41.91 42.09Q42.14 43.04 42.45 43.42Q42.76 43.79 43.40 43.93L43.91 44.03Q44.39 44.13 44.39 44.47Q44.39 44.81 43.88 44.81L38.06 44.81Q37.59 44.81 37.59 44.44Q37.59 44.06 38.17 44.03L38.81 43.96Q39.39 43.89 39.54 43.59Q39.70 43.28 39.53 42.53L38.23 37.26Q38.03 36.38 37.11 36.38L33.54 36.38Q32.66 36.38 32.42 37.26L31.26 41.82Q30.75 43.76 32.28 43.96L32.79 44.03Q33.37 44.13 33.37 44.44Q33.37 44.81 32.90 44.81M33.44 35.36L37.18 35.36Q37.72 35.36 37.62 34.78L35.45 25.67L35.28 25.67L33 34.78Q32.90 35.36 33.44 35.36';

/**
 * Maison monogram: a hairline double-ring crest around an interlaced serif "PA".
 * Drawn in currentColor (gold by default); scales with the `--size` custom property.
 */
export const Monogram = forwardRef(({ className, ...props }, ref) => (
  <svg
    aria-hidden
    focusable="false"
    viewBox="0 0 64 64"
    className={classes(styles.monogram, className)}
    ref={ref}
    {...props}
  >
    <circle className={styles.ring} cx="32" cy="32" r="30.75" />
    <circle className={styles.inner} cx="32" cy="32" r="27.5" />
    <path className={styles.ticks} d="M32 0.5v3M32 60.5v3" />
    <path className={styles.glyphs} d={GLYPHS} />
  </svg>
));

Monogram.displayName = 'Monogram';

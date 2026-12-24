import InterLatin from '~/assets/fonts/inter-latin.woff2';
import InterLatinExt from '~/assets/fonts/inter-latin-ext.woff2';
import InstrumentSerifItalic from '~/assets/fonts/instrument-serif-italic.woff2';
import { createContext, useContext, useEffect, useState } from 'react';
import { classes, media } from '~/utils/style';
import { themes, tokens } from './theme';

export const ThemeContext = createContext({});

/**
 * Resolve 'system' to the visitor's OS preference. On the server (and the first client render,
 * to keep hydration identical) 'system' reports 'dark' with known=false; CSS handles the actual
 * colours via prefers-color-scheme so there is never a flash of the wrong theme.
 */
function useResolvedTheme(preference) {
  // null until the OS preference has been read in the browser.
  const [systemTheme, setSystemTheme] = useState(null);

  useEffect(() => {
    if (preference !== 'system') return;
    const query = window.matchMedia('(prefers-color-scheme: light)');
    const update = () => setSystemTheme(query.matches ? 'light' : 'dark');
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, [preference]);

  if (preference !== 'system') return { theme: preference, known: true };
  return { theme: systemTheme ?? 'dark', known: systemTheme !== null };
}

export const ThemeProvider = ({
  theme: preference = 'system',
  children,
  className,
  as: Component = 'div',
  toggleTheme,
  ...rest
}) => {
  const parentTheme = useTheme();
  const isRootProvider = !parentTheme.theme;
  const { theme, known } = useResolvedTheme(preference);

  // Mirror the resolved theme onto <body> after hydration so theme-specific selectors match.
  // Until the OS preference is read, <body data-theme="system"> lets CSS pick the colours;
  // writing the placeholder 'dark' first made light-mode visitors' pages flash dark.
  useEffect(() => {
    if (isRootProvider && known) document.body.dataset.theme = theme;
  }, [isRootProvider, theme, known]);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        preference,
        toggleTheme: toggleTheme ? () => toggleTheme(theme) : parentTheme.toggleTheme,
      }}
    >
      {isRootProvider && children}
      {/* Nested providers need a div to override theme tokens */}
      {!isRootProvider && (
        <Component className={classes(className)} data-theme={theme} {...rest}>
          {children}
        </Component>
      )}
    </ThemeContext.Provider>
  );
};

export function useTheme() {
  const currentTheme = useContext(ThemeContext);
  return currentTheme;
}

/**
 * Squeeze out spaces and newlines
 */
export function squish(styles) {
  return styles.replace(/\s\s+/g, ' ');
}

/**
 * Transform theme token objects into CSS custom property strings
 */
export function createThemeProperties(theme) {
  return squish(
    Object.keys(theme)
      .map(key => `--${key}: ${theme[key]};`)
      .join('\n\n')
  );
}

/**
 * Transform theme tokens into a React CSSProperties object
 */
export function createThemeStyleObject(theme) {
  let style = {};

  for (const key of Object.keys(theme)) {
    style[`--${key}`] = theme[key];
  }

  return style;
}

/**
 * Generate media queries for tokens
 */
export function createMediaTokenProperties() {
  return squish(
    Object.keys(media)
      .map(key => {
        return `
        @media (max-width: ${media[key]}px) {
          :root {
            ${createThemeProperties(tokens[key])}
          }
        }
      `;
      })
      .join('\n')
  );
}

const layerStyles = squish(`
  @layer theme, base, components, layout;
`);

const tokenStyles = squish(`
  :root {
    ${createThemeProperties(tokens.base)}
  }

  ${createMediaTokenProperties()}

  [data-theme='dark'] {
    ${createThemeProperties(themes.dark)}
  }

  [data-theme='light'] {
    ${createThemeProperties(themes.light)}
  }

  [data-theme='system'] {
    ${createThemeProperties(themes.dark)}
    color-scheme: dark;
  }

  @media (prefers-color-scheme: light) {
    [data-theme='system'] {
      ${createThemeProperties(themes.light)}
      color-scheme: light;
    }
  }

  [data-theme='dark'] { color-scheme: dark; }
  [data-theme='light'] { color-scheme: light; }
`);

const latinRange =
  'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';
const latinExtRange =
  'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF';

// Inter is a variable font (weight 100–900, optical size 14–32) so one file covers every weight and size.
// Metric-matched fallback keeps layout shift at zero while the font loads.
const fontStyles = squish(`
  @font-face {
    font-family: Inter;
    font-weight: 100 900;
    font-style: normal;
    font-display: swap;
    src: url(${InterLatin}) format('woff2');
    unicode-range: ${latinRange};
  }

  @font-face {
    font-family: Inter;
    font-weight: 100 900;
    font-style: normal;
    font-display: swap;
    src: url(${InterLatinExt}) format('woff2');
    unicode-range: ${latinExtRange};
  }

  @font-face {
    font-family: 'Instrument Serif';
    font-weight: 400;
    font-style: italic;
    font-display: swap;
    src: url(${InstrumentSerifItalic}) format('woff2');
    unicode-range: ${latinRange};
  }

  @font-face {
    font-family: 'Inter Fallback';
    src: local('Arial');
    size-adjust: 107.12%;
    ascent-override: 90.44%;
    descent-override: 22.52%;
    line-gap-override: 0%;
  }
`);

export const themeStyles = squish(`
  ${layerStyles}

  @layer theme {
    ${tokenStyles}
    ${fontStyles}
  }
`);

export const fontPreloads = [InterLatin, InstrumentSerifItalic];

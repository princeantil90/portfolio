import { pxToRem } from '~/utils/style';

// Full list of tokens
const baseTokens = {
  black: 'oklch(0% 0 0)',
  white: 'oklch(100% 0 0)',
  bezierFastoutSlowin: 'cubic-bezier(0.4, 0.0, 0.2, 1)',
  durationXS: '200ms',
  durationS: '300ms',
  durationM: '400ms',
  durationL: '600ms',
  durationXL: '800ms',
  systemFontStack:
    'system-ui, -apple-system, BlinkMacSystemFont, San Francisco, Roboto, Segoe UI, Ubuntu, Helvetica Neue, sans-serif',
  fontStack: `Inter, 'Inter Fallback', var(--systemFontStack)`,
  serifFontStack: `'Instrument Serif', ui-serif, Georgia, serif`,
  monoFontStack:
    'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, Liberation Mono, Courier New, monospace',
  fontWeightRegular: 400,
  fontWeightMedium: 560,
  fontWeightBold: 680,
  fontSizeH0: pxToRem(140),
  fontSizeH1: pxToRem(100),
  fontSizeH2: pxToRem(58),
  fontSizeH3: pxToRem(38),
  fontSizeH4: pxToRem(28),
  fontSizeH5: pxToRem(24),
  fontSizeBodyXL: pxToRem(22),
  fontSizeBodyL: pxToRem(20),
  fontSizeBodyM: pxToRem(18),
  fontSizeBodyS: pxToRem(16),
  fontSizeBodyXS: pxToRem(14),
  lineHeightTitle: '1.05',
  letterSpacingTitle: '-0.04em',
  radiusS: '8px',
  radiusM: '14px',
  radiusL: '22px',
  radiusXL: '32px',
  bezierSpring: 'cubic-bezier(0.22, 1, 0.36, 1)',
  lineHeightBody: '1.6',
  maxWidthS: '540px',
  maxWidthM: '720px',
  maxWidthL: '1096px',
  maxWidthXL: '1680px',
  spaceOuter: '64px',
  spaceXS: '4px',
  spaceS: '8px',
  spaceM: '16px',
  spaceL: '24px',
  spaceXL: '32px',
  space2XL: '48px',
  space3XL: '64px',
  space4XL: '96px',
  space5XL: '128px',
  zIndex0: 0,
  zIndex1: 4,
  zIndex2: 8,
  zIndex3: 16,
  zIndex4: 32,
  zIndex5: 64,
};

// Tokens that change based on viewport size
const tokensDesktop = {
  fontSizeH0: pxToRem(120),
  fontSizeH1: pxToRem(80),
};

const tokensLaptop = {
  maxWidthS: '480px',
  maxWidthM: '640px',
  maxWidthL: '1000px',
  maxWidthXL: '1100px',
  spaceOuter: '48px',
  fontSizeH0: pxToRem(100),
  fontSizeH1: pxToRem(70),
  fontSizeH2: pxToRem(50),
  fontSizeH3: pxToRem(36),
  fontSizeH4: pxToRem(26),
  fontSizeH5: pxToRem(22),
};

const tokensTablet = {
  fontSizeH0: pxToRem(80),
  fontSizeH1: pxToRem(60),
  fontSizeH2: pxToRem(48),
  fontSizeH3: pxToRem(32),
  fontSizeH4: pxToRem(24),
  fontSizeH5: pxToRem(20),
};

const tokensMobile = {
  spaceOuter: '24px',
  fontSizeH0: pxToRem(56),
  fontSizeH1: pxToRem(40),
  fontSizeH2: pxToRem(34),
  fontSizeH3: pxToRem(28),
  fontSizeH4: pxToRem(22),
  fontSizeH5: pxToRem(18),
  fontSizeBodyL: pxToRem(17),
  fontSizeBodyM: pxToRem(16),
  fontSizeBodyS: pxToRem(14),
};

const tokensMobileSmall = {
  spaceOuter: '16px',
  fontSizeH0: pxToRem(42),
  fontSizeH1: pxToRem(38),
  fontSizeH2: pxToRem(28),
  fontSizeH3: pxToRem(24),
  fontSizeH4: pxToRem(20),
};

// Tokens that change based on theme
// Black & white: ink is the only brand colour. White ink on black (dark), black ink on white (light).
// Hex values (not oklch) so tests can verify WCAG contrast.
const dark = {
  background: '#0A0A0A',
  backgroundLight: '#141414',
  surface: 'rgb(20 20 20 / 0.78)',
  surfaceStrong: '#1C1C1C',
  border: 'rgb(255 255 255 / 0.1)',
  borderStrong: 'rgb(255 255 255 / 0.18)',
  primary: '#FFFFFF',
  accent: '#FFFFFF',
  accentText: '#FFFFFF',
  accentStrong: '#FFFFFF',
  accentAlt: '#FFFFFF',
  onAccent: '#0A0A0A',
  // Colour lives in a soft rainbow: shadows, glows, emphasis and thin accents. Ink stays black & white.
  glow: 'rgb(182 156 255 / 0.2)',
  shadowGlow:
    '0 14px 36px -22px oklch(74% 0.17 var(--glowHue) / 0.4), 0 8px 24px -18px oklch(74% 0.17 calc(var(--glowHue) + 120deg) / 0.28)',
  rainbow: 'linear-gradient(90deg, #FF8A65, #FF6FB5, #B69CFF, #6EC1FF, #5EEAD4)',
  rainbowVertical: 'linear-gradient(180deg, #FF8A65, #FF6FB5, #B69CFF, #6EC1FF, #5EEAD4)',
  rainbow1: '#FF8A65',
  rainbow2: '#FF6FB5',
  rainbow3: '#B69CFF',
  rainbow4: '#6EC1FF',
  rainbow5: '#5EEAD4',
  textGradient: 'linear-gradient(100deg, #FF8A65, #FF6FB5, #B69CFF, #6EC1FF, #5EEAD4)',
  textGradientInverse: 'linear-gradient(100deg, #C2410C, #BE185D, #6D28D9, #1D4ED8, #0F766E)',
  success: '#3DDC84',
  error: '#F08A7E',
  text: '#FFFFFF',
  textTitle: 'var(--text)',
  textBody: 'color-mix(in lab, var(--text) 78%, transparent)',
  textLight: 'color-mix(in lab, var(--text) 62%, transparent)',
  gradient: 'linear-gradient(120deg, #FFFFFF, #BDBDBD)',
};

const light = {
  background: '#FFFFFF',
  backgroundLight: '#F5F5F5',
  surface: 'rgb(255 255 255 / 0.84)',
  surfaceStrong: '#EDEDED',
  border: 'rgb(10 10 10 / 0.1)',
  borderStrong: 'rgb(10 10 10 / 0.18)',
  primary: '#0A0A0A',
  accent: '#0A0A0A',
  accentText: '#0A0A0A',
  accentStrong: '#000000',
  accentAlt: '#0A0A0A',
  onAccent: '#FFFFFF',
  glow: 'rgb(182 156 255 / 0.16)',
  shadowGlow:
    '0 14px 36px -22px oklch(70% 0.17 var(--glowHue) / 0.34), 0 8px 24px -18px oklch(70% 0.17 calc(var(--glowHue) + 120deg) / 0.22)',
  rainbow: 'linear-gradient(90deg, #C2410C, #BE185D, #6D28D9, #1D4ED8, #0F766E)',
  rainbowVertical: 'linear-gradient(180deg, #C2410C, #BE185D, #6D28D9, #1D4ED8, #0F766E)',
  rainbow1: '#C2410C',
  rainbow2: '#BE185D',
  rainbow3: '#6D28D9',
  rainbow4: '#1D4ED8',
  rainbow5: '#0F766E',
  textGradient: 'linear-gradient(100deg, #C2410C, #BE185D, #6D28D9, #1D4ED8, #0F766E)',
  textGradientInverse: 'linear-gradient(100deg, #FF8A65, #FF6FB5, #B69CFF, #6EC1FF, #5EEAD4)',
  success: '#1E7A46',
  error: '#B3261E',
  text: '#0A0A0A',
  textTitle: 'var(--text)',
  textBody: 'color-mix(in lab, var(--text) 80%, transparent)',
  textLight: 'color-mix(in lab, var(--text) 64%, transparent)',
  gradient: 'linear-gradient(120deg, #0A0A0A, #4A4A4A)',
};

export const tokens = {
  base: baseTokens,
  desktop: tokensDesktop,
  laptop: tokensLaptop,
  tablet: tokensTablet,
  mobile: tokensMobile,
  mobileS: tokensMobileSmall,
};

export const themes = { dark, light };

/**
 * Shared design tokens. This is the only place raw design values should live.
 * tailwind.config.ts turns them into class names whose colors follow the look
 * the person chose, and code that needs a plain value takes it from useTheme().
 */

/** The same in both looks, because they sit on photos or on the dark panels. */
const fixed = {
  /** Large dark areas, such as the top of the login page. */
  panel: '#1F1F1E',
  /** White text and icons on photos and panels. Black buttons use on-primary. */
  'on-dark': '#FFFFFF',
  /** Small signals only: something waits, or a light is on. */
  accent: '#FFB224',
  'on-accent': '#1A1A19',
  /** Behind white text on photos. */
  scrim: '#141413',
};

type Status = 'success' | 'warning' | 'danger' | 'info' | 'neutral';
/** Text and background pairs for listing, booking, viewing and report statuses. */
type StatusColors = Record<Status, { text: string; background: string }>;

const light = {
  colors: {
    ...fixed,
    /** Buttons and whatever is chosen. Black here, white in the dark look. */
    primary: '#1A1A19',
    'on-primary': '#FFFFFF',
    'primary-soft': '#E2E2DE',
    /** Icons, links and outlines that carry the theme. */
    tint: '#1A1A19',
    background: '#F8F8F7',
    /** Anything that floats above the page with a shadow. */
    card: '#FFFFFF',
    /** The moving part of a control, on top of a surface. */
    thumb: '#FFFFFF',
    glass: 'rgba(255,255,255,0.55)',
    surface: '#EEEEEB',
    border: '#E3E3DF',
    /** Lines drawn on a surface. */
    line: '#D3D3CE',
    text: '#1A1A19',
    'text-muted': '#5E5E5A',
    heart: '#E5304F',
  },
  /** Parts of a whole, next to each other in a bar. */
  parts: ['#1A1A19', '#7D7D78', '#FFB224', '#B4B4AE', '#D3D3CE'],
  statusColors: {
    success: { text: '#17633A', background: '#E4F4EA' },
    warning: { text: '#7A4B00', background: '#FDF1D8' },
    danger: { text: '#A3261D', background: '#FCE8E6' },
    info: { text: '#1D4F91', background: '#E6EFFB' },
    neutral: { text: '#4D4D4A', background: '#E9E9E5' },
  } as StatusColors,
  shadows: {
    card: '0px 1px 2px rgba(0,0,0,0.06), 0px 8px 24px rgba(0,0,0,0.10)',
    floating: '0px 2px 6px rgba(0,0,0,0.16), 0px 12px 32px rgba(0,0,0,0.22)',
  },
};

export type Theme = typeof light;

/** Plain black and grays. Higher things are lighter. */
const dark: Theme = {
  colors: {
    ...fixed,
    primary: '#F4F4F2',
    'on-primary': '#1A1A19',
    'primary-soft': '#383836',
    tint: '#F4F4F2',
    background: '#111110',
    card: '#1C1C1B',
    thumb: '#4A4A47',
    glass: 'rgba(17,17,16,0.5)',
    surface: '#242423',
    border: '#333331',
    line: '#3D3D3A',
    text: '#EDEDEB',
    'text-muted': '#ABABA6',
    heart: '#FF5470',
  },
  parts: ['#F4F4F2', '#A0A09B', '#FFB224', '#6E6E6A', '#4A4A47'],
  statusColors: {
    success: { text: '#78DBA3', background: '#1B3226' },
    warning: { text: '#FFCB66', background: '#382C15' },
    danger: { text: '#FF9D94', background: '#402220' },
    info: { text: '#9AC3FF', background: '#1E2C40' },
    neutral: { text: '#C4C4BF', background: '#333331' },
  },
  shadows: {
    card: '0px 1px 2px rgba(0,0,0,0.28), 0px 8px 24px rgba(0,0,0,0.30)',
    floating: '0px 2px 6px rgba(0,0,0,0.40), 0px 12px 32px rgba(0,0,0,0.45)',
  },
};

export const themes = { light, dark };

/** Each color as a CSS variable, which is what the class names point to. */
export function cssVariables({ colors, statusColors }: Theme) {
  return Object.fromEntries([
    ...Object.entries(colors).map(([name, value]) => [`--${name}`, value]),
    ...Object.entries(statusColors).flatMap(([name, { text, background }]) => [
      [`--${name}`, text],
      [`--${name}-soft`, background],
    ]),
  ]) as Record<`--${string}`, string>;
}

/** Every color class there is, such as the "text-muted" in "text-text-muted". */
export const colorNames = Object.keys(cssVariables(light)).map((name) => name.slice(2));

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, '2xl': 48 } as const;

export const radii = { sm: 10, md: 16, lg: 24, xl: 32, full: 9999 } as const;

/**
 * Libre Baskerville for page titles. Everything else uses the phone's own font, San Francisco
 * on iPhone and Roboto on Android, so it has no family here and only needs a weight.
 */
export const fonts = { heading: 'LibreBaskerville_400Regular' } as const;

export const typography = {
  caption: { fontSize: 13, lineHeight: 18, letterSpacing: 0 },
  label: { fontSize: 15, lineHeight: 21, letterSpacing: -0.1 },
  body: { fontSize: 16, lineHeight: 24, letterSpacing: -0.2 },
  subtitle: { fontSize: 20, lineHeight: 26, letterSpacing: -0.4 },
  title: { fontSize: 26, lineHeight: 35, letterSpacing: -0.5 },
  display: { fontSize: 34, lineHeight: 44, letterSpacing: -0.8 },
} as const;

export const layout = {
  /** Width at which navigation moves from the bottom to the side. */
  tabletBreakpoint: 768,
  maxContentWidth: 720,
} as const;

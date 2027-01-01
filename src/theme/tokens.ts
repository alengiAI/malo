/**
 * Shared design tokens. This is the only place raw design values should live.
 * tailwind.config.ts turns them into class names whose colors follow the look
 * the person chose, and code that needs a plain value takes it from useTheme().
 */

/** The same in both looks, because they sit on photos or on blue. */
const fixed = {
  'on-primary': '#FFFFFF',
  /** Small signals only: something waits, or a light is on. */
  accent: '#FFB224',
  'on-accent': '#0E1220',
  /** Behind white text on photos. Never for buttons or cards: those are blue. */
  scrim: '#0E1220',
};

type Status = 'success' | 'warning' | 'danger' | 'info' | 'neutral';
/** Text and background pairs for listing, booking, viewing and report statuses. */
type StatusColors = Record<Status, { text: string; background: string }>;

const light = {
  colors: {
    ...fixed,
    /** Blue areas with white text on them. */
    primary: '#2347D9',
    'primary-soft': '#E9EEFF',
    /** Blue text, icons and outlines. Lighter in the dark look, where primary is hard to read. */
    tint: '#2347D9',
    background: '#FFFFFF',
    /** Anything that floats above the page with a shadow. */
    card: '#FFFFFF',
    /** The moving part of a control, on top of a surface. */
    thumb: '#FFFFFF',
    glass: 'rgba(255,255,255,0.55)',
    surface: '#F3F4F7',
    border: '#E6E8EE',
    /** Lines drawn on a surface. */
    line: '#D3D7E1',
    text: '#0E1220',
    'text-muted': '#5C6274',
    heart: '#E5304F',
  },
  statusColors: {
    success: { text: '#17633A', background: '#E4F4EA' },
    warning: { text: '#7A4B00', background: '#FDF1D8' },
    danger: { text: '#A3261D', background: '#FCE8E6' },
    info: { text: '#1D4F91', background: '#E6EFFB' },
    neutral: { text: '#474E63', background: '#ECEEF4' },
  } as StatusColors,
  shadows: {
    card: '0px 1px 2px rgba(14,18,32,0.06), 0px 8px 24px rgba(14,18,32,0.10)',
    floating: '0px 2px 6px rgba(14,18,32,0.16), 0px 12px 32px rgba(14,18,32,0.22)',
  },
};

export type Theme = typeof light;

/** Night blue instead of black, so Malo stays blue. Higher things are lighter. */
const dark: Theme = {
  colors: {
    ...fixed,
    primary: '#3A5BEF',
    'primary-soft': '#1B2750',
    tint: '#9BB0FF',
    background: '#0C1122',
    card: '#171D33',
    thumb: '#3B4670',
    glass: 'rgba(12,17,34,0.5)',
    surface: '#1C2440',
    border: '#2A3355',
    line: '#333D63',
    text: '#F2F4FC',
    'text-muted': '#A7B0CC',
    heart: '#FF5470',
  },
  statusColors: {
    success: { text: '#78DBA3', background: '#15362A' },
    warning: { text: '#FFCB66', background: '#3B2E14' },
    danger: { text: '#FF9D94', background: '#43202A' },
    info: { text: '#9AC3FF', background: '#1A2F55' },
    neutral: { text: '#BCC4DC', background: '#293254' },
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

/** Bricolage Grotesque for headings and prices, Figtree for everything else. */
export const fonts = {
  heading: 'BricolageGrotesque_700Bold',
  regular: 'Figtree_400Regular',
  medium: 'Figtree_500Medium',
  semibold: 'Figtree_600SemiBold',
  bold: 'Figtree_700Bold',
} as const;

export const typography = {
  caption: { fontSize: 13, lineHeight: 18, letterSpacing: 0 },
  label: { fontSize: 15, lineHeight: 21, letterSpacing: 0 },
  body: { fontSize: 16, lineHeight: 25, letterSpacing: 0 },
  subtitle: { fontSize: 21, lineHeight: 26, letterSpacing: -0.4 },
  title: { fontSize: 29, lineHeight: 34, letterSpacing: -0.8 },
  display: { fontSize: 38, lineHeight: 42, letterSpacing: -1.4 },
} as const;

export const layout = {
  /** Width at which navigation moves from the bottom to the side. */
  tabletBreakpoint: 768,
  maxContentWidth: 720,
} as const;

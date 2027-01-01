/**
 * Shared design tokens. This is the only place raw design values should live:
 * tailwind.config.ts turns them into class names, and code that needs a plain
 * value (such as the tab bar) imports them directly.
 */
export const colors = {
  primary: '#2347D9',
  'primary-dark': '#1A36A8',
  'primary-soft': '#E9EEFF',
  /** Small signals only: something waits, or a light is on. */
  accent: '#FFB224',
  /** Behind white text on photos. Never for buttons or cards: those are blue. */
  scrim: '#0E1220',
  background: '#FFFFFF',
  surface: '#F3F4F7',
  border: '#E6E8EE',
  text: '#0E1220',
  'text-muted': '#5C6274',
  'on-primary': '#FFFFFF',
  heart: '#E5304F',
} as const;

/** Text and background pairs for listing, booking, viewing and report statuses. */
export const statusColors = {
  success: { text: '#17633A', background: '#E4F4EA' },
  warning: { text: '#7A4B00', background: '#FDF1D8' },
  danger: { text: '#A3261D', background: '#FCE8E6' },
  info: { text: '#1D4F91', background: '#E6EFFB' },
  neutral: { text: '#474E63', background: '#ECEEF4' },
} as const;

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

export const shadows = {
  card: '0px 1px 2px rgba(14,18,32,0.06), 0px 8px 24px rgba(14,18,32,0.10)',
  floating: '0px 2px 6px rgba(14,18,32,0.16), 0px 12px 32px rgba(14,18,32,0.22)',
} as const;

export const layout = {
  /** Width at which navigation moves from the bottom to the side. */
  tabletBreakpoint: 768,
  maxContentWidth: 720,
} as const;

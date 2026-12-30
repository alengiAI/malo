/**
 * Shared design tokens. This is the only place raw design values should live:
 * tailwind.config.ts turns them into class names, and code that needs a plain
 * value (such as the tab bar) imports them directly.
 */
export const colors = {
  primary: '#0F6B5C',
  'primary-soft': '#E3F1EE',
  background: '#FFFFFF',
  surface: '#F6F7F5',
  border: '#DDE1DC',
  text: '#17211E',
  'text-muted': '#55625E',
  'on-primary': '#FFFFFF',
} as const;

/** Text and background pairs for listing, booking, viewing and report statuses. */
export const statusColors = {
  success: { text: '#17633A', background: '#E4F4EA' },
  warning: { text: '#7A4B00', background: '#FDF1D8' },
  danger: { text: '#A3261D', background: '#FCE8E6' },
  info: { text: '#1D4F91', background: '#E6EFFB' },
  neutral: { text: '#4A5551', background: '#ECEFEC' },
} as const;

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, '2xl': 48 } as const;

export const radii = { sm: 6, md: 12, lg: 20, full: 9999 } as const;

export const typography = {
  caption: { fontSize: 13, lineHeight: 18 },
  body: { fontSize: 16, lineHeight: 24 },
  subtitle: { fontSize: 18, lineHeight: 26 },
  title: { fontSize: 24, lineHeight: 32 },
  display: { fontSize: 30, lineHeight: 38 },
} as const;

export const layout = {
  /** Width at which navigation moves from the bottom to the side. */
  tabletBreakpoint: 768,
  maxContentWidth: 720,
} as const;

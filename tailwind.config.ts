import type { Config } from 'tailwindcss';
import nativewind from 'nativewind/preset';

import {
  colors,
  fonts,
  layout,
  radii,
  spacing,
  statusColors,
  typography,
} from './src/theme/tokens';

const px = (values: Record<string, number>) =>
  Object.fromEntries(Object.entries(values).map(([name, value]) => [name, `${value}px`]));

const statuses = Object.fromEntries(
  Object.entries(statusColors).map(([name, { text, background }]) => [
    name,
    { DEFAULT: text, soft: background },
  ]),
);

export default {
  content: ['./src/**/*.{ts,tsx}'],
  presets: [nativewind],
  theme: {
    extend: {
      colors: { ...colors, ...statuses },
      fontFamily: Object.fromEntries(
        Object.entries(fonts).map(([name, family]) => [name, [family]]),
      ),
      spacing: px(spacing),
      borderRadius: px(radii),
      maxWidth: { content: `${layout.maxContentWidth}px` },
      fontSize: Object.fromEntries(
        Object.entries(typography).map(([name, { fontSize, lineHeight, letterSpacing }]) => [
          name,
          [`${fontSize}px`, { lineHeight: `${lineHeight}px`, letterSpacing: `${letterSpacing}px` }],
        ]),
      ),
    },
  },
} satisfies Config;

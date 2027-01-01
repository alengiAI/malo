import type { Config } from 'tailwindcss';
import nativewind from 'nativewind/preset';

import { colorNames, fonts, layout, radii, spacing, themes, typography } from './src/theme/tokens';

const px = (values: Record<string, number>) =>
  Object.fromEntries(Object.entries(values).map(([name, value]) => [name, `${value}px`]));

/** Scrim stays a plain value, because it is also used half see-through. */
const colors = {
  ...Object.fromEntries(colorNames.map((name) => [name, `var(--${name})`])),
  scrim: themes.light.colors.scrim,
};

export default {
  content: ['./src/**/*.{ts,tsx}'],
  presets: [nativewind],
  theme: {
    extend: {
      colors,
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

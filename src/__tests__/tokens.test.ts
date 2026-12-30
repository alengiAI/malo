import { colors, statusColors } from '@/theme/tokens';

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

const pairs: [string, string, string][] = [
  ['text', colors.text, colors.background],
  ['text-muted', colors['text-muted'], colors.surface],
  ['on-primary', colors['on-primary'], colors.primary],
  ...Object.entries(statusColors).map(([name, c]): [string, string, string] => [
    name,
    c.text,
    c.background,
  ]),
];

test.each(pairs)('%s is readable on its background (WCAG AA)', (_name, text, background) => {
  expect(contrast(text, background)).toBeGreaterThanOrEqual(4.5);
});

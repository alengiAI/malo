import { themes } from '@/theme/tokens';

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

const pairs = Object.entries(themes).flatMap(([look, { colors, statusColors }]) => {
  const words: [string, string, string][] = [
    ['text on a page', colors.text, colors.background],
    ['text on a card', colors.text, colors.card],
    ['text on a surface', colors.text, colors.surface],
    ['text on a thumb', colors.text, colors.thumb],
    ['muted text on a page', colors['text-muted'], colors.background],
    ['muted text on a card', colors['text-muted'], colors.card],
    ['muted text on a surface', colors['text-muted'], colors.surface],
    ['links on a page', colors.tint, colors.background],
    ['links on a surface', colors.tint, colors.surface],
    ['links on the soft color', colors.tint, colors['primary-soft']],
    ['muted text on the soft color', colors['text-muted'], colors['primary-soft']],
    ['words on a button', colors['on-primary'], colors.primary],
    ['white on a dark panel', colors['on-dark'], colors.panel],
    ['white on the scrim', colors['on-dark'], colors.scrim],
    ['words on the accent', colors['on-accent'], colors.accent],
    ['a check on green', colors.background, statusColors.success.text],
    ...Object.entries(statusColors).map(([name, pair]): [string, string, string] => [
      name,
      pair.text,
      pair.background,
    ]),
  ];
  return words.map((row) => [look, ...row] as const);
});

test.each(pairs)('%s look: %s is readable (WCAG AA)', (_look, _name, text, background) => {
  expect(contrast(text, background)).toBeGreaterThanOrEqual(4.5);
});

import { Pressable, StyleSheet, View } from 'react-native';

import { haptics } from '@/lib/haptics';
import { useTheme } from '@/theme/theme';

import { Icon, type IconName } from './icon';
import { Txt } from './ui';

export type MenuItem = {
  icon: IconName;
  label: string;
  /** A second line, for what the reader would otherwise have to open the page to learn. */
  detail?: string;
  /** How many things wait here. Zero shows nothing. */
  count?: number;
  /** Rows that act at once have no arrow. */
  acts?: boolean;
  onPress: () => void;
};

/** Rows that belong together, in one rounded group. */
export function Menu({ title, items }: { title?: string; items: MenuItem[] }) {
  const { colors } = useTheme();
  return (
    <View className="gap-[12px]">
      {title && <Txt variant="subtitle">{title}</Txt>}
      <View className="overflow-hidden rounded-lg bg-surface">
        {items.map(({ icon, label, detail, count = 0, acts = false, onPress }, i) => (
          <Pressable
            key={label}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityValue={count > 0 ? { text: String(count) } : undefined}
            onPress={() => {
              haptics.tap();
              onPress();
            }}
            style={({ pressed }) => ({
              backgroundColor: pressed ? colors['primary-soft'] : 'transparent',
            })}
          >
            <View className="min-h-[56px] flex-row items-center gap-[14px] px-[18px] py-[12px]">
              <Icon name={icon} size={20} color={colors.tint} />
              <View className="flex-1">
                <Txt variant="strong">{label}</Txt>
                {detail && <Txt variant="muted">{detail}</Txt>}
              </View>
              {count > 0 && (
                <View className="h-[26px] min-w-[26px] items-center justify-center rounded-full bg-accent px-[8px]">
                  <Txt variant="caption" className="text-on-accent">
                    {count}
                  </Txt>
                </View>
              )}
              {!acts && <Icon name="next" size={17} color={colors['text-muted']} />}
            </View>
            {i < items.length - 1 && (
              <View
                style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.line }}
                className="ml-[52px]"
              />
            )}
          </Pressable>
        ))}
      </View>
    </View>
  );
}

import { View } from 'react-native';

import { propertyTypes } from '@/data/reference';
import { haptics } from '@/lib/haptics';
import { strings } from '@/strings/en';
import { useTheme } from '@/theme/theme';

import { Icon, isIcon } from './icon';
import { PressableScale } from './pressable-scale';
import { Txt } from './ui';

type Props = {
  value: string | null;
  onPress: (type: string) => void;
  /** How many places each type has right now. */
  counts?: Record<string, number>;
};

export function TypeTiles({ value, onPress, counts }: Props) {
  const { colors } = useTheme();
  return (
    <View className="flex-row flex-wrap gap-[10px]">
      {propertyTypes.map((type) => {
        const selected = value === type;
        return (
          <PressableScale
            key={type}
            accessibilityRole="button"
            accessibilityLabel={strings.propertyTypes[type]}
            accessibilityState={{ selected }}
            onPress={() => {
              haptics.select();
              onPress(type);
            }}
            className={`h-[96px] w-[31%] justify-between rounded-md p-[14px] ${selected ? 'bg-primary' : 'bg-surface'}`}
          >
            <View className="flex-row items-start justify-between">
              <Icon
                name={isIcon(type) ? type : 'home'}
                size={24}
                color={selected ? colors['on-primary'] : colors.tint}
              />
              {counts && (
                <Txt variant="caption" className={selected ? 'text-on-primary' : 'text-text-muted'}>
                  {counts[type]}
                </Txt>
              )}
            </View>
            <Txt variant="caption" className={selected ? 'text-on-primary' : 'text-text'}>
              {strings.propertyTypes[type]}
            </Txt>
          </PressableScale>
        );
      })}
    </View>
  );
}

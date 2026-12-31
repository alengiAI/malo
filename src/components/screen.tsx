import type { ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CollapsingBar } from './collapsing-bar';
import { Txt } from './ui';

/** Space for the floating tab bar on iOS and the solid one on Android. */
export const TAB_SPACE = 120;

type ScreenProps = { title: string; children: ReactNode };

/** Standard tab page. The large title shrinks into a blurred bar while scrolling. */
export function Screen({ title, children }: ScreenProps) {
  const insets = useSafeAreaInsets();
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => scrollY.set(event.contentOffset.y));
  return (
    <View className="flex-1 bg-background">
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentInsetAdjustmentBehavior="never"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingTop: insets.top + 20,
          paddingBottom: TAB_SPACE,
          paddingHorizontal: 20,
          alignItems: 'center',
        }}
      >
        <View className="w-full max-w-content gap-lg">
          <Txt variant="display">{title}</Txt>
          {children}
        </View>
      </Animated.ScrollView>
      <CollapsingBar scrollY={scrollY} from={24} to={64}>
        <Txt variant="strong" accessibilityRole="text">
          {title}
        </Txt>
      </CollapsingBar>
    </View>
  );
}

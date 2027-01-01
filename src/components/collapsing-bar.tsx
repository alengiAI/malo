import { BlurView } from 'expo-blur';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedProps,
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/theme';

/** Android draws a nearly solid sheet, because live blur there costs too much battery. */
export const Frost = () => {
  const { colors, scheme } = useTheme();
  return Platform.OS === 'ios' ? (
    <BlurView
      intensity={70}
      tint={scheme === 'dark' ? 'systemChromeMaterialDark' : 'systemChromeMaterialLight'}
      style={StyleSheet.absoluteFill}
    />
  ) : (
    <View
      style={[StyleSheet.absoluteFill, { backgroundColor: colors.background, opacity: 0.97 }]}
    />
  );
};

type Props = { scrollY: SharedValue<number>; from: number; to: number; children: ReactNode };

/** Top bar that appears between two scroll positions. */
export function CollapsingBar({ scrollY, from, to, children }: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.get(), [from, to], [0, 1], Extrapolation.CLAMP),
    transform: [
      { translateY: interpolate(scrollY.get(), [from, to], [-8, 0], Extrapolation.CLAMP) },
    ],
  }));
  const animatedProps = useAnimatedProps(() => ({
    pointerEvents: scrollY.get() > (from + to) / 2 ? ('box-none' as const) : ('none' as const),
  }));
  return (
    <Animated.View
      animatedProps={animatedProps}
      style={[
        {
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          paddingTop: insets.top,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: colors.border,
        },
        style,
      ]}
    >
      <Frost />
      <View className="h-[52px] items-center justify-center px-[20px]">{children}</View>
    </Animated.View>
  );
}

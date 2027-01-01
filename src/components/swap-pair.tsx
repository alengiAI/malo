import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';

import type { SwapHome } from '@/data/types';
import { usePlaces } from '@/hooks/queries';
import { strings } from '@/strings/en';
import { useTheme } from '@/theme/theme';

import { Icon } from './icon';
import { Txt } from './ui';

type Side = Pick<SwapHome, 'area' | 'photos'>;

function Half({ home, label, height }: { home: Side; label: string; height: number }) {
  const { areaName } = usePlaces();
  return (
    <View style={{ height }} className="flex-1 overflow-hidden rounded-lg bg-primary">
      {home.photos[0] ? (
        <Image
          source={home.photos[0]}
          style={{ width: '100%', height: '100%' }}
          contentFit="cover"
          transition={220}
        />
      ) : (
        <View className="flex-1 items-center justify-center pb-lg">
          <Icon name="home" size={32} color="#FFFFFF" />
        </View>
      )}
      <LinearGradient
        colors={['transparent', 'rgba(8,10,20,0.8)']}
        locations={[0.35, 1]}
        style={{ position: 'absolute', inset: 0 }}
      />
      <View className="absolute bottom-[12px] left-[14px] right-[8px]">
        <Txt variant="caption" className="text-on-primary">
          {label}
        </Txt>
        <Txt
          variant="subtitle"
          accessibilityRole="text"
          numberOfLines={1}
          className="text-on-primary"
        >
          {areaName(home.area)}
        </Txt>
      </View>
    </View>
  );
}

type Props = { mine: Side; theirs: Side; height?: number; labels?: [string, string] };

/** Two homes that slide together, joined by the swap sign. */
export function SwapPair({
  mine,
  theirs,
  height = 176,
  labels = [strings.swap.yours, strings.swap.theirs],
}: Props) {
  const { colors, shadows } = useTheme();
  const joined = useSharedValue(0);
  useEffect(() => {
    joined.set(withDelay(120, withSpring(1, { damping: 14, stiffness: 110 })));
  }, [joined]);
  const left = useAnimatedStyle(() => ({
    transform: [{ translateX: interpolate(joined.get(), [0, 1], [-18, 0]) }],
  }));
  const right = useAnimatedStyle(() => ({
    transform: [{ translateX: interpolate(joined.get(), [0, 1], [18, 0]) }],
  }));
  const sign = useAnimatedStyle(() => ({
    transform: [
      { scale: joined.get() },
      { rotate: `${interpolate(joined.get(), [0, 1], [-180, 0])}deg` },
    ],
  }));
  return (
    <View className="flex-row items-center gap-[6px]">
      <Animated.View style={[{ flex: 1 }, left]}>
        <Half home={mine} label={labels[0]} height={height} />
      </Animated.View>
      <Animated.View style={[{ flex: 1 }, right]}>
        <Half home={theirs} label={labels[1]} height={height} />
      </Animated.View>
      <View pointerEvents="none" className="absolute w-full items-center">
        <Animated.View
          style={[
            {
              width: 52,
              height: 52,
              borderRadius: 26,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.card,
              boxShadow: shadows.floating,
            },
            sign,
          ]}
        >
          <Icon name="swap" size={25} color={colors.tint} />
        </Animated.View>
      </View>
    </View>
  );
}

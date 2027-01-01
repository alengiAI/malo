import { Image } from 'expo-image';
import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';

import { defaultFilters } from '@/data/filter-listings';
import { useListings } from '@/hooks/queries';
import { useTheme } from '@/theme/theme';

import { Button, Txt } from './ui';

const poses = [
  { x: -78, y: 14, rotate: -11 },
  { x: 78, y: 18, rotate: 10 },
  { x: 0, y: 0, rotate: -2 },
];

function Print({ url, index }: { url: string; index: number }) {
  const { colors, shadows } = useTheme();
  const open = useSharedValue(0);
  useEffect(() => {
    open.set(withDelay(80 + index * 70, withSpring(1, { damping: 13, stiffness: 120 })));
  }, [index, open]);
  const { x, y, rotate } = poses[index];
  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: x * open.get() },
      { translateY: y * open.get() },
      { rotate: `${rotate * open.get()}deg` },
    ],
  }));
  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          borderRadius: 22,
          borderWidth: 5,
          borderColor: colors.background,
          boxShadow: shadows.floating,
        },
        style,
      ]}
    >
      <Image
        source={url}
        style={{ width: 148, height: 188, borderRadius: 17, backgroundColor: colors.surface }}
        contentFit="cover"
        transition={220}
      />
    </Animated.View>
  );
}

type Props = { title: string; body: string; action?: { title: string; onPress: () => void } };

/** Signed-out and empty pages show real places instead of a blank space. */
export function Showcase({ title, body, action }: Props) {
  const { data = [] } = useListings(defaultFilters);
  const photos = [...new Set(data.map((listing) => listing.photos[0]).filter(Boolean))].slice(0, 3);
  return (
    <View className="gap-sm pt-md">
      <View className="mb-lg h-[230px] items-center justify-center">
        {photos.map((url, i) => (
          <Print key={url} url={url} index={i} />
        ))}
      </View>
      <Txt variant="title">{title}</Txt>
      <Txt className="text-text-muted">{body}</Txt>
      {action && (
        <View className="mt-md">
          <Button title={action.title} onPress={action.onPress} />
        </View>
      )}
    </View>
  );
}

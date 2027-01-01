import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { strings } from '@/strings/en';
import { useTheme } from '@/theme/theme';

import { Icon } from './icon';
import { Txt } from './ui';

function Dot({ index, page }: { index: number; page: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const distance = Math.min(1, Math.abs(page.get() - index));
    return {
      width: interpolate(distance, [0, 1], [18, 6]),
      opacity: interpolate(distance, [0, 1], [1, 0.6]),
    };
  });
  return <Animated.View style={[{ height: 6, borderRadius: 3, backgroundColor: '#FFF' }, style]} />;
}

type Props = {
  photos: string[];
  /** Passed in, because measuring does not work while the page zooms open. */
  width: number;
  height: number;
  onPress?: (index: number) => void;
  onIndexChange?: (index: number) => void;
  /** The listing page shows a counter instead of dots. */
  dots?: boolean;
};

export function PhotoCarousel({
  photos,
  width,
  height,
  onPress,
  onIndexChange,
  dots = true,
}: Props) {
  const { colors } = useTheme();
  const [index, setIndex] = useState(0);
  const page = useSharedValue(0);

  function change(next: number) {
    setIndex(next);
    onIndexChange?.(next);
  }

  const onScroll = useAnimatedScrollHandler((event) => {
    const before = Math.round(page.get());
    page.set(event.contentOffset.x / width);
    const after = Math.round(page.get());
    if (after !== before) scheduleOnRN(change, after);
  });

  if (photos.length === 0) {
    return (
      <View style={{ height }} className="w-full items-center justify-center gap-sm bg-surface">
        <Icon name="image" size={40} color={colors['text-muted']} />
        <Txt variant="muted">{strings.listing.noPhoto}</Txt>
      </View>
    );
  }

  return (
    <View style={{ width, height }} className="bg-surface">
      <Animated.ScrollView
        horizontal
        pagingEnabled
        nestedScrollEnabled
        scrollEnabled={photos.length > 1}
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={onScroll}
      >
        {photos.map((url, i) => {
          // Only load the photo on screen and the next one, to save mobile data.
          const image = i <= index + 1 && (
            <Image
              source={url}
              style={{ width, height }}
              contentFit="cover"
              transition={220}
              cachePolicy="disk"
              accessibilityLabel={strings.listing.photo(i + 1, photos.length)}
            />
          );
          return onPress ? (
            <Pressable
              key={url}
              accessibilityRole="imagebutton"
              accessibilityLabel={strings.listing.photo(i + 1, photos.length)}
              onPress={() => onPress(i)}
              style={{ width, height }}
            >
              {image}
            </Pressable>
          ) : (
            <View key={url} style={{ width, height }}>
              {image}
            </View>
          );
        })}
      </Animated.ScrollView>
      {dots && photos.length > 1 && (
        <View
          pointerEvents="none"
          className="absolute bottom-[14px] w-full flex-row justify-center gap-[5px]"
        >
          {photos.map((url, i) => (
            <Dot key={url} index={i} page={page} />
          ))}
        </View>
      )}
    </View>
  );
}

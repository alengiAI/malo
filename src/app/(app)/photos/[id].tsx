import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState } from 'react';
import { FlatList, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PressableScale } from '@/components/pressable-scale';
import { goBack } from '@/components/sheet';
import { IconButton, Txt } from '@/components/ui';
import { useListing, useSwapHome } from '@/hooks/queries';
import { haptics } from '@/lib/haptics';
import { strings } from '@/strings/en';

const t = strings.listing;
const BLACK = '#07080D';

/** Pinch to look closer; the photo springs back when released. */
function ZoomPhoto({ url, label }: { url: string; label: string }) {
  const { width, height } = useWindowDimensions();
  const scale = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const pinch = Gesture.Pinch()
    .onUpdate((event) => {
      scale.set(Math.max(1, Math.min(4, event.scale)));
      x.set((width / 2 - event.focalX) * (scale.get() - 1));
      y.set((height / 2 - event.focalY) * (scale.get() - 1));
    })
    .onFinalize(() => {
      const calm = { damping: 20, stiffness: 200 };
      scale.set(withSpring(1, calm));
      x.set(withSpring(0, calm));
      y.set(withSpring(0, calm));
    });
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }, { translateY: y.get() }, { scale: scale.get() }],
  }));
  return (
    <GestureDetector gesture={pinch}>
      <Animated.View style={[{ width, height, justifyContent: 'center' }, style]}>
        <Image
          source={url}
          style={{ width, height: height * 0.72 }}
          contentFit="contain"
          accessibilityLabel={label}
        />
      </Animated.View>
    </GestureDetector>
  );
}

export default function PhotosScreen() {
  const { id, index, kind } = useLocalSearchParams<{
    id: string;
    index?: string;
    kind?: 'swap';
  }>();
  const swap = kind === 'swap';
  const listing = useListing(id, !swap).data;
  const home = useSwapHome(id, swap).data;
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const first = Number(index) || 0;
  const [current, setCurrent] = useState(first);
  const pager = useRef<FlatList<string>>(null);
  const photos = (swap ? home : listing)?.photos ?? [];

  return (
    <View style={{ flex: 1, backgroundColor: BLACK }}>
      <StatusBar style="light" />
      {photos.length > 0 && (
        <FlatList
          ref={pager}
          data={photos}
          keyExtractor={(url) => url}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          initialScrollIndex={Math.min(first, photos.length - 1)}
          getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
          onMomentumScrollEnd={(event) =>
            setCurrent(Math.round(event.nativeEvent.contentOffset.x / width))
          }
          renderItem={({ item, index: i }) => (
            <ZoomPhoto url={item} label={t.photo(i + 1, photos.length)} />
          )}
        />
      )}
      <View
        pointerEvents="box-none"
        style={{ top: insets.top + 4 }}
        className="absolute w-full flex-row items-center justify-between px-[16px]"
      >
        <IconButton icon="close" label={strings.common.close} onPress={goBack} />
        <Txt variant="label" className="text-on-primary">
          {t.counter(current + 1, photos.length)}
        </Txt>
        <View className="w-[44px]" />
      </View>
      <View
        style={{ bottom: Math.max(insets.bottom, 16) }}
        className="absolute w-full flex-row justify-center gap-sm"
      >
        {photos.map((url, i) => (
          <PressableScale
            key={url}
            accessibilityRole="button"
            accessibilityLabel={t.photo(i + 1, photos.length)}
            onPress={() => {
              haptics.select();
              setCurrent(i);
              pager.current?.scrollToIndex({ index: i });
            }}
            style={{ opacity: i === current ? 1 : 0.45 }}
          >
            <Image
              source={url}
              style={{
                width: 58,
                height: 58,
                borderRadius: 14,
                borderWidth: i === current ? 2 : 0,
                borderColor: '#FFFFFF',
              }}
              contentFit="cover"
            />
          </PressableScale>
        ))}
      </View>
    </View>
  );
}

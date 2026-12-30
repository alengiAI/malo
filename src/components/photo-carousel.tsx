import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { strings } from '@/strings/en';
import { colors } from '@/theme/tokens';

import { Txt } from './ui';

type Props = { photos: string[]; aspectRatio: number; onPress?: () => void };

export function PhotoCarousel({ photos, aspectRatio, onPress }: Props) {
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);

  if (photos.length === 0) {
    return (
      <Pressable
        onPress={onPress}
        disabled={!onPress}
        style={{ aspectRatio }}
        className="w-full items-center justify-center gap-xs bg-surface"
      >
        <Ionicons name="image-outline" size={36} color={colors['text-muted']} />
        <Txt variant="muted">{strings.listing.noPhoto}</Txt>
      </Pressable>
    );
  }

  return (
    <View
      style={{ width: '100%', aspectRatio }}
      className="bg-surface"
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={32}
        onScroll={(event) =>
          width > 0 && setIndex(Math.round(event.nativeEvent.contentOffset.x / width))
        }
      >
        {photos.map((url, i) => (
          <Pressable
            key={url}
            onPress={onPress}
            disabled={!onPress}
            accessibilityRole="image"
            accessibilityLabel={strings.listing.photo(i + 1, photos.length)}
            style={{ width, height: width / aspectRatio }}
          >
            {/* Only load the photo on screen and the next one, to save mobile data. */}
            {i <= index + 1 && (
              <Image
                source={url}
                style={{ width: '100%', height: '100%' }}
                contentFit="cover"
                transition={150}
                cachePolicy="disk"
              />
            )}
          </Pressable>
        ))}
      </ScrollView>
      {photos.length > 1 && (
        <View
          pointerEvents="none"
          className="absolute bottom-sm w-full flex-row justify-center gap-xs"
        >
          {photos.map((url, i) => (
            <View
              key={url}
              className={`h-[7px] w-[7px] rounded-full ${i === index ? 'bg-background' : 'bg-background/50'}`}
            />
          ))}
        </View>
      )}
    </View>
  );
}

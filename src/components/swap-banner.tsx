import { Image } from 'expo-image';
import { router } from 'expo-router';
import { View } from 'react-native';

import { useMySwapHome, useSwapHomes } from '@/hooks/queries';
import { haptics } from '@/lib/haptics';
import { groupSwaps } from '@/lib/swap';
import { strings } from '@/strings/en';
import { useTheme } from '@/theme/theme';

import { Icon } from './icon';
import { PressableScale } from './pressable-scale';
import { Txt } from './ui';

const t = strings.home;
const PHOTO = {
  width: 58,
  height: 72,
  borderRadius: 15,
  borderWidth: 3,
};

/** The way from Explore to house swaps. Counts real matches once a home is listed. */
export function SwapBanner() {
  const { colors } = useTheme();
  const { data: homes = [] } = useSwapHomes();
  const { data: mine } = useMySwapHome();
  const matches = mine?.status === 'approved' ? groupSwaps(mine, homes).direct.length : 0;
  const photos = homes.flatMap((home) => home.photos[0] ?? []).slice(0, 2);
  const body = matches > 0 ? t.swapMatches(matches) : t.swapBody;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${t.swapTitle}. ${body}`}
      scaleTo={0.98}
      onPress={() => {
        haptics.tap();
        router.navigate('/swap');
      }}
      className="min-h-[104px] flex-row items-center gap-md rounded-lg bg-primary py-[14px] pl-[20px] pr-[18px]"
    >
      <View className="flex-1 gap-[3px]">
        <Txt variant="subtitle" accessibilityRole="text" className="text-on-primary">
          {t.swapTitle}
        </Txt>
        <Txt variant="caption" className="text-on-primary opacity-80">
          {body}
        </Txt>
      </View>
      {photos.length === 2 && (
        <View className="flex-row items-center">
          <Image
            source={photos[0]}
            style={[PHOTO, { borderColor: colors.primary, transform: [{ rotate: '-7deg' }] }]}
            contentFit="cover"
          />
          <Image
            source={photos[1]}
            style={[
              PHOTO,
              { borderColor: colors.primary, marginLeft: -8, transform: [{ rotate: '7deg' }] },
            ]}
            contentFit="cover"
          />
          <View className="absolute w-full items-center">
            <View className="h-[30px] w-[30px] items-center justify-center rounded-full bg-accent">
              <Icon name="swap" size={16} color={colors['on-accent']} />
            </View>
          </View>
        </View>
      )}
    </PressableScale>
  );
}

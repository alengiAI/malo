import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Link } from 'expo-router';
import { View } from 'react-native';

import type { SwapHome } from '@/data/types';
import { usePlaces } from '@/hooks/queries';
import { strings } from '@/strings/en';
import { useTheme } from '@/theme/theme';

import { Icon } from './icon';
import { VerificationBadge } from './listing-card';
import { PressableScale } from './pressable-scale';
import { Txt } from './ui';

const t = strings.swap;

export const swapTitle = (home: SwapHome, areaName: (id: string) => string) =>
  t.homeTitle(home.bedrooms, strings.propertyTypes[home.propertyType], areaName(home.area));

/** Areas as small tags. The one that matters to the reader comes first, filled in. */
export function AreaTags({
  areas,
  highlight,
  max = areas.length,
}: {
  areas: string[];
  highlight?: string;
  max?: number;
}) {
  const { areaName } = usePlaces();
  const { colors } = useTheme();
  const sorted = [...areas].sort((a, b) => Number(b === highlight) - Number(a === highlight));
  return (
    <View className="flex-1 flex-row flex-wrap gap-[6px]">
      {sorted.slice(0, max).map((area) => {
        const mine = area === highlight;
        return (
          <View
            key={area}
            className={`flex-row items-center gap-[4px] rounded-full px-[11px] py-[5px] ${mine ? 'bg-primary' : 'bg-surface'}`}
          >
            {mine && <Icon name="check" size={13} color={colors['on-primary']} />}
            <Txt variant="caption" className={mine ? 'text-on-primary' : 'text-text'}>
              {areaName(area)}
            </Txt>
          </View>
        );
      })}
      {areas.length > max && (
        <Txt variant="caption" className="py-[5px]">
          {t.more(areas.length - max)}
        </Txt>
      )}
    </View>
  );
}

type Props = { home: SwapHome; myArea?: string; match?: boolean };

/** One card: where the home is on the photo, where the resident wants to go under it. */
export function SwapCard({ home, myArea, match = false }: Props) {
  const { areaName } = usePlaces();
  const { colors, shadows } = useTheme();
  return (
    <Link href={{ pathname: '/swap/[id]', params: { id: home.id } }} asChild>
      <PressableScale
        accessibilityLabel={swapTitle(home, areaName)}
        scaleTo={0.98}
        className="rounded-lg bg-card p-sm"
        style={{ boxShadow: shadows.card }}
      >
        <Link.AppleZoom>
          <View className="h-[236px] overflow-hidden rounded-md bg-surface">
            <Image
              source={home.photos[0]}
              style={{ width: '100%', height: '100%' }}
              contentFit="cover"
              transition={220}
            />
            <LinearGradient
              colors={['transparent', 'rgba(0,0,0,0.82)']}
              locations={[0.4, 1]}
              style={{ position: 'absolute', inset: 0 }}
            />
            <View className="absolute left-[14px] top-[14px]">
              {match ? (
                <View className="h-[32px] flex-row items-center gap-[6px] rounded-full bg-primary pl-[11px] pr-[13px]">
                  <Icon name="swap" size={16} color={colors['on-primary']} />
                  <Txt variant="caption" className="text-on-primary">
                    {t.match}
                  </Txt>
                </View>
              ) : (
                <VerificationBadge level={home.verificationLevel} />
              )}
            </View>
            <View className="absolute bottom-[16px] left-[18px] right-[18px]">
              <Txt variant="title" accessibilityRole="text" className="text-on-dark">
                {areaName(home.area)}
              </Txt>
              <Txt variant="label" className="text-on-dark">
                {[
                  strings.propertyTypes[home.propertyType],
                  strings.listing.bedrooms(home.bedrooms),
                  strings.listing.bathrooms(home.bathrooms),
                ].join(' · ')}
              </Txt>
            </View>
          </View>
        </Link.AppleZoom>
        <View className="flex-row gap-[10px] px-[10px] pb-[8px] pt-[14px]">
          <Txt variant="label" className="pt-[3px]">
            {t.wants}
          </Txt>
          <AreaTags areas={home.wantedAreas} highlight={myArea} max={3} />
        </View>
      </PressableScale>
    </Link>
  );
}

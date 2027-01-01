import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Link } from 'expo-router';
import { useWindowDimensions, View } from 'react-native';

import type { Listing, SearchMode } from '@/data/types';
import { usePlaces } from '@/hooks/queries';
import { formatMoney, headlinePrice, moveInTotal } from '@/lib/pricing';
import { strings } from '@/strings/en';
import { useTheme } from '@/theme/theme';
import { layout, radii } from '@/theme/tokens';

import { Icon, type IconName } from './icon';
import { PhotoCarousel } from './photo-carousel';
import { PressableScale } from './pressable-scale';
import { SaveButton } from './save-button';
import { Txt } from './ui';

export const listingHref = (listing: Listing, mode: SearchMode) =>
  ({ pathname: '/listing/[id]', params: { id: listing.id, mode } }) as const;

export function VerificationBadge({ level }: { level: number }) {
  const { colors, statusColors } = useTheme();
  const checked = level >= 2;
  return (
    <View className="h-[32px] flex-row items-center gap-[5px] rounded-full bg-background pl-[9px] pr-[12px]">
      <Icon
        name="verified"
        size={18}
        color={checked ? colors.background : statusColors.neutral.text}
        fill={checked ? statusColors.success.text : 'none'}
      />
      <Txt variant="caption" className="text-text">
        {strings.listing.badges[level]}
      </Txt>
    </View>
  );
}

export function Price({ listing, mode }: { listing: Listing; mode: SearchMode }) {
  const price = headlinePrice(listing.pricing, mode);
  if (!price) return null;
  return (
    <Txt variant="subtitle" accessibilityRole="text">
      {formatMoney(price.amount)}
      <Txt variant="muted"> {strings.units[price.unit]}</Txt>
    </Txt>
  );
}

const place = (listing: Listing, areaName: (id: string) => string) =>
  `${strings.propertyTypes[listing.propertyType] ?? listing.propertyType} in ${areaName(listing.area)}`;

type Props = { listing: Listing; mode: SearchMode };

/** Space between the edge of a card and its photo. The photo's corners follow the card's. */
const EDGE = 8;

function Fact({ icon, label }: { icon: IconName; label: string }) {
  const { colors } = useTheme();
  return (
    <View className="flex-row items-center gap-[6px]">
      <Icon name={icon} size={18} color={colors['text-muted']} />
      <Txt variant="muted">{label}</Txt>
    </View>
  );
}

/** Main result card: swipeable photos and the details together. The photo grows into the page. */
export function ListingCard({ listing, mode }: Props) {
  const { areaName } = usePlaces();
  const { shadows } = useTheme();
  const screen = useWindowDimensions();
  const width = Math.min(screen.width, layout.maxContentWidth) - 40 - EDGE * 2;

  return (
    <View>
      <Link href={listingHref(listing, mode)} asChild>
        <PressableScale
          accessibilityLabel={listing.title}
          scaleTo={0.98}
          className="rounded-lg bg-card"
          style={{ padding: EDGE, boxShadow: shadows.card }}
        >
          <Link.AppleZoom>
            <View className="overflow-hidden rounded-md">
              <PhotoCarousel photos={listing.photos} width={width} height={270} />
            </View>
          </Link.AppleZoom>
          <View className="px-[10px] pb-[8px] pt-[14px]">
            <Txt variant="strong" numberOfLines={1} className="text-[18px]">
              {listing.title}
            </Txt>
            <Txt variant="muted" numberOfLines={1} className="mt-[2px]">
              {place(listing, areaName)}
            </Txt>
            <View className="mt-[12px] flex-row flex-wrap gap-x-[18px] gap-y-[6px]">
              <Fact icon="bed" label={strings.listing.bedrooms(listing.bedrooms)} />
              <Fact icon="bath" label={strings.listing.bathrooms(listing.bathrooms)} />
              {mode === 'stay' && !!listing.maxGuests && (
                <Fact icon="guests" label={strings.listing.guests(listing.maxGuests)} />
              )}
            </View>
            <View className="mt-[14px] flex-row flex-wrap items-baseline justify-between gap-x-sm border-t border-border pt-[12px]">
              <Price listing={listing} mode={mode} />
              {mode === 'rent' && (
                <Txt variant="caption">
                  {strings.listing.moveIn(formatMoney(moveInTotal(listing.pricing)))}
                </Txt>
              )}
            </View>
          </View>
        </PressableScale>
      </Link>
      <View pointerEvents="none" className="absolute left-[20px] top-[20px]">
        <VerificationBadge level={listing.verificationLevel} />
      </View>
      <View className="absolute right-[14px] top-[14px]">
        <SaveButton listing={listing} />
      </View>
    </View>
  );
}

/** Tall photo with the words on top, for the featured row. */
export function FeatureCard({ listing, mode, width }: Props & { width: number }) {
  const { areaName } = usePlaces();
  return (
    <View style={{ width }}>
      <Link href={listingHref(listing, mode)} asChild>
        <PressableScale accessibilityLabel={listing.title} scaleTo={0.97}>
          <Link.AppleZoom>
            <View
              style={{ height: width * 1.28 }}
              className="overflow-hidden rounded-xl bg-surface"
            >
              <Image
                source={listing.photos[0]}
                style={{ width: '100%', height: '100%' }}
                contentFit="cover"
                transition={220}
              />
              <LinearGradient
                colors={['transparent', 'rgba(8,10,20,0.28)', 'rgba(8,10,20,0.86)']}
                locations={[0.4, 0.62, 1]}
                style={{ position: 'absolute', inset: 0 }}
              />
              <View className="absolute bottom-[20px] left-[20px] right-[20px] gap-[6px]">
                <Txt variant="title" numberOfLines={2} className="text-on-primary">
                  {listing.title}
                </Txt>
                <Txt variant="label" className="text-on-primary">
                  {areaName(listing.area)} · {priceLine(listing, mode)}
                </Txt>
              </View>
            </View>
          </Link.AppleZoom>
        </PressableScale>
      </Link>
      <View pointerEvents="none" className="absolute left-[16px] top-[16px]">
        <VerificationBadge level={listing.verificationLevel} />
      </View>
      <View className="absolute right-[10px] top-[10px]">
        <SaveButton listing={listing} />
      </View>
    </View>
  );
}

export function priceLine(listing: Listing, mode: SearchMode) {
  const price = headlinePrice(listing.pricing, mode);
  return price ? `${formatMoney(price.amount)} ${strings.units[price.unit]}` : '';
}

/** For narrow cards: the unit moves down as a whole when it does not fit beside the amount. */
function SmallPrice({ listing, mode }: Props) {
  const price = headlinePrice(listing.pricing, mode);
  if (!price) return null;
  return (
    <View className="mt-[6px] flex-row flex-wrap items-baseline gap-x-[5px]">
      <Txt variant="strong">{formatMoney(price.amount)}</Txt>
      <Txt variant="caption">{strings.units[price.unit]}</Txt>
    </View>
  );
}

/** Compact card for similar places and saved places. */
export function TileCard({
  listing,
  mode,
  width,
  ratio = 1.15,
}: Props & { width: number; ratio?: number }) {
  const { areaName } = usePlaces();
  const { shadows } = useTheme();
  const photo = width - EDGE * 2;
  return (
    <View style={{ width }}>
      <Link href={listingHref(listing, mode)} asChild>
        <PressableScale
          accessibilityLabel={listing.title}
          className="rounded-lg bg-card"
          style={{ padding: EDGE, boxShadow: shadows.card }}
        >
          <Link.AppleZoom>
            <Image
              source={listing.photos[0]}
              style={{ width: photo, height: photo * ratio, borderRadius: radii.md }}
              contentFit="cover"
              transition={220}
            />
          </Link.AppleZoom>
          <View className="px-[6px] pb-[6px] pt-[10px]">
            <Txt variant="label" numberOfLines={1}>
              {listing.title}
            </Txt>
            <Txt variant="caption" numberOfLines={1}>
              {areaName(listing.area)}
            </Txt>
            <SmallPrice listing={listing} mode={mode} />
          </View>
        </PressableScale>
      </Link>
      <View className="absolute right-[10px] top-[10px]">
        <SaveButton listing={listing} />
      </View>
    </View>
  );
}

/** Horizontal card that floats over the map. */
export function MapCard({ listing, mode, width }: Props & { width: number }) {
  const { areaName } = usePlaces();
  const { shadows } = useTheme();
  return (
    <Link href={listingHref(listing, mode)} asChild>
      <PressableScale
        accessibilityLabel={listing.title}
        scaleTo={0.98}
        style={{ width, boxShadow: shadows.floating }}
        className="flex-row overflow-hidden rounded-lg bg-card"
      >
        <Link.AppleZoom>
          <Image
            source={listing.photos[0]}
            style={{ width: 124, height: 132 }}
            contentFit="cover"
            transition={220}
          />
        </Link.AppleZoom>
        <View className="flex-1 justify-center gap-[3px] px-md">
          <Txt variant="caption" numberOfLines={1}>
            {place(listing, areaName)}
          </Txt>
          <Txt variant="label" numberOfLines={2}>
            {listing.title}
          </Txt>
          <SmallPrice listing={listing} mode={mode} />
        </View>
      </PressableScale>
    </Link>
  );
}

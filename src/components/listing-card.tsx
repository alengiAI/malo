import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Link } from 'expo-router';
import { useWindowDimensions, View } from 'react-native';

import { areaName } from '@/data/reference';
import type { Listing, SearchMode } from '@/data/types';
import { formatMoney, headlinePrice, moveInTotal } from '@/lib/pricing';
import { strings } from '@/strings/en';
import { layout, shadows, statusColors } from '@/theme/tokens';

import { Icon } from './icon';
import { PhotoCarousel } from './photo-carousel';
import { PressableScale } from './pressable-scale';
import { SaveButton } from './save-button';
import { Txt } from './ui';

export const listingHref = (listing: Listing, mode: SearchMode) =>
  ({ pathname: '/listing/[id]', params: { id: listing.id, mode } }) as const;

export function VerificationBadge({ level }: { level: number }) {
  const checked = level >= 2;
  return (
    <View className="h-[32px] flex-row items-center gap-[5px] rounded-full bg-background pl-[9px] pr-[12px]">
      <Icon
        name="verified"
        size={18}
        weight={checked ? 'fill' : 'regular'}
        color={checked ? statusColors.success.text : statusColors.neutral.text}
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

const place = (listing: Listing) =>
  `${strings.propertyTypes[listing.propertyType] ?? listing.propertyType} in ${areaName(listing.area)}`;

type Props = { listing: Listing; mode: SearchMode };

/** Main result card: a large swipeable photo that grows into the listing page. */
export function ListingCard({ listing, mode }: Props) {
  const screen = useWindowDimensions();
  const width = Math.min(screen.width, layout.maxContentWidth) - 40;
  const facts = [
    strings.listing.bedrooms(listing.bedrooms),
    strings.listing.bathrooms(listing.bathrooms),
    mode === 'stay' && listing.maxGuests ? strings.listing.guests(listing.maxGuests) : null,
  ].filter(Boolean);

  return (
    <View>
      <Link href={listingHref(listing, mode)} asChild>
        <PressableScale accessibilityLabel={listing.title} scaleTo={0.98} className="gap-[14px]">
          <Link.AppleZoom>
            <View className="overflow-hidden rounded-lg">
              <PhotoCarousel photos={listing.photos} width={width} height={330} />
            </View>
          </Link.AppleZoom>
          <View className="gap-[3px]">
            <Txt variant="strong" numberOfLines={1} className="text-[17px]">
              {listing.title}
            </Txt>
            <Txt variant="muted" numberOfLines={1}>
              {[place(listing), ...facts].join(' · ')}
            </Txt>
            <View className="mt-[5px] flex-row flex-wrap items-baseline justify-between gap-x-sm">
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
      <View pointerEvents="none" className="absolute left-[14px] top-[14px]">
        <VerificationBadge level={listing.verificationLevel} />
      </View>
      <View className="absolute right-[8px] top-[8px]">
        <SaveButton listing={listing} />
      </View>
    </View>
  );
}

/** Tall photo with the words on top, for the featured row. */
export function FeatureCard({ listing, mode, width }: Props & { width: number }) {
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

/** Compact card for the map, similar places and saved places. */
export function TileCard({
  listing,
  mode,
  width,
  ratio = 1.15,
}: Props & { width: number; ratio?: number }) {
  return (
    <View style={{ width }}>
      <Link href={listingHref(listing, mode)} asChild>
        <PressableScale accessibilityLabel={listing.title} className="gap-[10px]">
          <Link.AppleZoom>
            <Image
              source={listing.photos[0]}
              style={{ width, height: width * ratio, borderRadius: 20 }}
              contentFit="cover"
              transition={220}
            />
          </Link.AppleZoom>
          <View>
            <Txt variant="label" numberOfLines={1}>
              {listing.title}
            </Txt>
            <Txt variant="caption" numberOfLines={1}>
              {areaName(listing.area)}
            </Txt>
            <Txt variant="label" numberOfLines={1} className="mt-[3px]">
              {priceLine(listing, mode)}
            </Txt>
          </View>
        </PressableScale>
      </Link>
      <View className="absolute right-[4px] top-[4px]">
        <SaveButton listing={listing} />
      </View>
    </View>
  );
}

/** Horizontal card that floats over the map. */
export function MapCard({ listing, mode, width }: Props & { width: number }) {
  return (
    <Link href={listingHref(listing, mode)} asChild>
      <PressableScale
        accessibilityLabel={listing.title}
        scaleTo={0.98}
        style={{ width, boxShadow: shadows.floating }}
        className="flex-row overflow-hidden rounded-lg bg-background"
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
            {place(listing)}
          </Txt>
          <Txt variant="label" numberOfLines={2}>
            {listing.title}
          </Txt>
          <View className="mt-xs">
            <Price listing={listing} mode={mode} />
          </View>
        </View>
      </PressableScale>
    </Link>
  );
}

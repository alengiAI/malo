import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { areaName } from '@/data/reference';
import type { Listing, SearchMode } from '@/data/types';
import { formatDay } from '@/lib/dates';
import { formatMoney, headlinePrice, moveInTotal } from '@/lib/pricing';
import { strings } from '@/strings/en';
import { statusColors } from '@/theme/tokens';

import { PhotoCarousel } from './photo-carousel';
import { SaveButton } from './save-button';
import { Txt } from './ui';

export function VerificationBadge({ level }: { level: number }) {
  const checked = level >= 2;
  return (
    <View
      className={`flex-row items-center gap-xs rounded-full px-sm py-xs ${checked ? 'bg-success-soft' : 'bg-neutral-soft'}`}
    >
      <Ionicons
        name={checked ? 'shield-checkmark' : 'shield-outline'}
        size={14}
        color={checked ? statusColors.success.text : statusColors.neutral.text}
      />
      <Txt variant="caption" className={checked ? 'text-success' : 'text-neutral'}>
        {strings.listing.badges[level]}
      </Txt>
    </View>
  );
}

export function ListingCard({ listing, mode }: { listing: Listing; mode: SearchMode }) {
  const price = headlinePrice(listing.pricing, mode);
  const open = () => router.push({ pathname: '/listing/[id]', params: { id: listing.id, mode } });
  const facts = [
    strings.listing.bedrooms(listing.bedrooms),
    strings.listing.bathrooms(listing.bathrooms),
    mode === 'stay' && listing.maxGuests ? strings.listing.guests(listing.maxGuests) : null,
  ].filter(Boolean);

  return (
    <View className="gap-sm">
      <View className="overflow-hidden rounded-lg">
        <PhotoCarousel photos={listing.photos} aspectRatio={4 / 3} onPress={open} />
        <View pointerEvents="none" className="absolute left-[12px] top-[12px]">
          <VerificationBadge level={listing.verificationLevel} />
        </View>
        <View className="absolute right-[12px] top-[12px]">
          <SaveButton listing={listing} />
        </View>
      </View>
      <Pressable accessibilityRole="button" onPress={open} className="gap-[2px] active:opacity-70">
        <Txt variant="strong" numberOfLines={1}>
          {listing.title}
        </Txt>
        <Txt variant="muted" numberOfLines={1}>
          {[areaName(listing.area), ...facts].join('  ·  ')}
        </Txt>
        {price && (
          <Txt variant="subtitle" accessibilityRole="text" className="mt-xs">
            {formatMoney(price.amount)}
            <Txt variant="muted"> / {strings.units[price.unit]}</Txt>
          </Txt>
        )}
        {mode === 'rent' && (
          <Txt variant="label" className="text-primary">
            {strings.listing.moveIn(formatMoney(moveInTotal(listing.pricing)))}
          </Txt>
        )}
        {listing.lastVerifiedAt && (
          <Txt variant="caption">
            {strings.listing.lastChecked(formatDay(listing.lastVerifiedAt))}
          </Txt>
        )}
      </Pressable>
    </View>
  );
}

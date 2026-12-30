import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import type { ReactNode } from 'react';
import { Alert, Linking, ScrollView, Share, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { VerificationBadge } from '@/components/listing-card';
import { PhotoCarousel } from '@/components/photo-carousel';
import { SaveButton } from '@/components/save-button';
import { goBack } from '@/components/sheet';
import {
  Button,
  ErrorMessage,
  IconButton,
  Loading,
  Message,
  Txt,
  type IconName,
} from '@/components/ui';
import { useAuth } from '@/context/auth';
import { api } from '@/data/api';
import { areaName } from '@/data/reference';
import type { Listing, SearchMode } from '@/data/types';
import { useListing } from '@/hooks/queries';
import { formatDay } from '@/lib/dates';
import { formatMoney, headlinePrice, moveInTotal, supportsMode } from '@/lib/pricing';
import { strings } from '@/strings/en';
import { colors, statusColors } from '@/theme/tokens';

const t = strings.listing;

const amenityIcons: Record<string, IconName> = {
  wifi: 'wifi',
  parking: 'car-outline',
  'backup-power': 'flash-outline',
  'water-tank': 'water-outline',
  security: 'shield-outline',
  fence: 'grid-outline',
  kitchen: 'restaurant-outline',
  'hot-water': 'thermometer-outline',
  'air-con': 'snow-outline',
  tv: 'tv-outline',
  garden: 'leaf-outline',
  furnished: 'bed-outline',
};

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <View className="gap-md border-t border-border pt-lg">
    <Txt variant="subtitle">{title}</Txt>
    {children}
  </View>
);

function CostRow({ label, amount }: { label: string; amount: number | null }) {
  if (!amount) return null;
  return (
    <View className="flex-row justify-between gap-md">
      <Txt variant="muted" className="flex-1">
        {label}
      </Txt>
      <Txt variant="label">{formatMoney(amount)}</Txt>
    </View>
  );
}

function Costs({ listing, mode }: { listing: Listing; mode: SearchMode }) {
  const p = listing.pricing;
  if (mode === 'stay') {
    return (
      <Section title={t.stayCosts}>
        <View className="gap-sm">
          <CostRow label={t.perNight} amount={p.nightly} />
          <CostRow label={t.perWeek} amount={p.weekly} />
          <CostRow label={t.perMonth} amount={p.monthly} />
          <CostRow label={t.otherFees} amount={p.otherFees} />
        </View>
      </Section>
    );
  }
  const months = p.rent ? p.advanceRent / p.rent : 0;
  return (
    <Section title={t.rentCosts}>
      <View className="gap-sm rounded-lg bg-surface p-md">
        {p.advanceRent > 0 ? (
          <CostRow
            label={Number.isInteger(months) ? t.advanceMonths(months) : t.advance}
            amount={p.advanceRent}
          />
        ) : (
          <CostRow label={t.rent} amount={p.rent} />
        )}
        <CostRow label={t.deposit} amount={p.deposit} />
        <CostRow label={t.viewingFee} amount={p.viewingFee} />
        <CostRow label={t.agentFee} amount={p.agentFee} />
        <CostRow label={t.otherFees} amount={p.otherFees} />
        <View className="mt-xs flex-row items-center justify-between gap-md border-t border-border pt-md">
          <Txt variant="label" className="flex-1">
            {t.total}
          </Txt>
          <Txt variant="subtitle" accessibilityRole="text" className="text-primary">
            {formatMoney(moveInTotal(p))}
          </Txt>
        </View>
      </View>
    </Section>
  );
}

function Checks({ listing }: { listing: Listing }) {
  return (
    <Section title={t.trust}>
      <View className="gap-sm">
        {t.levels.slice(1).map((label, i) => {
          const done = listing.verificationLevel > i;
          return (
            <View key={label} className="flex-row items-center gap-sm">
              <Ionicons
                name={done ? 'checkmark-circle' : 'ellipse-outline'}
                size={20}
                color={done ? statusColors.success.text : colors['text-muted']}
              />
              <Txt variant={done ? 'label' : 'muted'} className="flex-1">
                {label}
              </Txt>
            </View>
          );
        })}
      </View>
      {listing.lastVerifiedAt && (
        <Txt variant="caption">{t.lastChecked(formatDay(listing.lastVerifiedAt))}</Txt>
      )}
      <Txt variant="caption">{t.trustNote}</Txt>
    </Section>
  );
}

function Contact({ listing }: { listing: Listing }) {
  const { userId } = useAuth();

  async function contact(method: 'whatsapp' | 'call') {
    if (!userId) return router.push('/sign-in');
    try {
      const { phone } = await api.getContact(listing.id);
      if (!phone) {
        return Alert.alert(api.isSample ? t.contactSample : t.contactUnavailable);
      }
      const digits = phone.replace(/\D/g, '');
      const message = encodeURIComponent(t.whatsappMessage(listing.title, listing.reference));
      await Linking.openURL(
        method === 'call' ? `tel:+${digits}` : `https://wa.me/${digits}?text=${message}`,
      );
    } catch {
      Alert.alert(strings.common.errorTitle, t.contactFailed);
    }
  }

  return (
    <View className="flex-row gap-sm">
      <Button
        title={t.whatsapp}
        icon="logo-whatsapp"
        kind="outline"
        className="flex-1"
        onPress={() => contact('whatsapp')}
      />
      <Button
        title={t.call}
        icon="call-outline"
        kind="outline"
        className="flex-1"
        onPress={() => contact('call')}
      />
    </View>
  );
}

function ReportButton({ listing }: { listing: Listing }) {
  const { userId } = useAuth();

  function report() {
    if (!userId) return router.push('/sign-in');
    const send = async (category: string) => {
      try {
        await api.reportListing(listing.id, category);
        Alert.alert(t.reported);
      } catch {
        Alert.alert(strings.common.errorTitle, strings.common.errorBody);
      }
    };
    // Android shows at most three buttons; tapping outside closes the dialog there.
    Alert.alert(
      t.reportTitle,
      undefined,
      Object.entries(t.reportOptions).map(([category, text]) => ({
        text,
        onPress: () => send(category),
      })),
      { cancelable: true },
    );
  }

  return <Button title={t.report} icon="flag-outline" kind="plain" onPress={report} />;
}

export default function ListingScreen() {
  const params = useLocalSearchParams<{ id: string; mode?: SearchMode }>();
  const { data: listing, isPending, isError, refetch } = useListing(params.id);
  const insets = useSafeAreaInsets();

  if (!listing) {
    return (
      <SafeAreaView style={{ flex: 1 }}>
        <View className="p-md">
          <IconButton icon="arrow-back" label={strings.common.back} onPress={goBack} />
        </View>
        {isPending ? (
          <Loading />
        ) : isError ? (
          <ErrorMessage onRetry={refetch} />
        ) : (
          <Message icon="home-outline" title={t.notFound} body={t.notFoundBody} />
        )}
      </SafeAreaView>
    );
  }

  const wanted = params.mode === 'rent' ? 'rent' : 'stay';
  const mode: SearchMode = supportsMode(listing, wanted)
    ? wanted
    : wanted === 'rent'
      ? 'stay'
      : 'rent';
  const price = headlinePrice(listing.pricing, mode);
  const priceText = price ? `${formatMoney(price.amount)} / ${strings.units[price.unit]}` : '';
  const facts: [IconName, string][] = [
    ['bed-outline', t.bedrooms(listing.bedrooms)],
    ['water-outline', t.bathrooms(listing.bathrooms)],
  ];
  if (mode === 'stay' && listing.maxGuests) {
    facts.push(['people-outline', t.guests(listing.maxGuests)]);
  }

  return (
    <View className="flex-1 bg-background">
      <ScrollView contentContainerClassName="items-center pb-lg">
        <View className="w-full max-w-content">
          <PhotoCarousel photos={listing.photos} aspectRatio={1.15} />
          <View className="gap-lg p-md">
            <View className="gap-sm">
              <View className="flex-row flex-wrap items-center gap-sm">
                <VerificationBadge level={listing.verificationLevel} />
                <Txt variant="caption">
                  {t.reference} {listing.reference}
                </Txt>
              </View>
              <Txt variant="title">{listing.title}</Txt>
              <Txt variant="muted">
                {[
                  strings.propertyTypes[listing.propertyType],
                  areaName(listing.area),
                  listing.landmark,
                ]
                  .filter(Boolean)
                  .join('  ·  ')}
              </Txt>
              <View className="flex-row flex-wrap gap-md">
                {facts.map(([icon, label]) => (
                  <View key={label} className="flex-row items-center gap-xs">
                    <Ionicons name={icon} size={18} color={colors.primary} />
                    <Txt variant="label">{label}</Txt>
                  </View>
                ))}
              </View>
              <Txt variant="label" className="text-text-muted">
                {t.listedBy[listing.listedBy]}
              </Txt>
            </View>
            <Costs listing={listing} mode={mode} />
            {listing.description !== '' && (
              <Section title={t.about}>
                <Txt>{listing.description}</Txt>
              </Section>
            )}
            {listing.amenities.length > 0 && (
              <Section title={t.amenities}>
                <View className="flex-row flex-wrap gap-y-md">
                  {listing.amenities.map((id) => (
                    <View key={id} className="w-1/2 flex-row items-center gap-sm">
                      <Ionicons
                        name={amenityIcons[id] ?? 'checkmark'}
                        size={20}
                        color={colors.text}
                      />
                      <Txt variant="label" className="flex-1">
                        {strings.amenities[id] ?? id}
                      </Txt>
                    </View>
                  ))}
                </View>
              </Section>
            )}
            <Checks listing={listing} />
            <View className="gap-xs rounded-lg bg-warning-soft p-md">
              <Txt variant="label" className="text-warning">
                {t.safetyTitle}
              </Txt>
              <Txt variant="muted" className="text-warning">
                {t.safetyBody}
              </Txt>
            </View>
            <Contact listing={listing} />
            <ReportButton listing={listing} />
          </View>
        </View>
      </ScrollView>
      <View
        style={{ top: insets.top + 4 }}
        className="absolute w-full flex-row justify-between px-md"
      >
        <IconButton icon="arrow-back" label={strings.common.back} onPress={goBack} />
        <View className="flex-row gap-sm">
          <IconButton
            icon="share-outline"
            label={t.share}
            onPress={() =>
              Share.share({ message: t.shareMessage(listing.title, priceText, listing.reference) })
            }
          />
          <SaveButton listing={listing} />
        </View>
      </View>
      <View
        style={{ paddingBottom: Math.max(insets.bottom, 12) }}
        className="flex-row items-center gap-md border-t border-border bg-background px-md pt-[12px]"
      >
        <View className="flex-1">
          <Txt variant="subtitle" accessibilityRole="text" numberOfLines={1} adjustsFontSizeToFit>
            {price ? formatMoney(price.amount) : ''}
          </Txt>
          <Txt variant="caption">{price ? `/ ${strings.units[price.unit]}` : ''}</Txt>
        </View>
        <Button
          title={mode === 'stay' ? t.requestStay : t.requestViewing}
          disabled={!price}
          onPress={() =>
            router.push({ pathname: '/request/[id]', params: { id: listing.id, mode } })
          }
        />
      </View>
    </View>
  );
}

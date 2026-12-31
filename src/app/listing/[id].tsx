import { router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import {
  Alert,
  Linking,
  Platform,
  ScrollView,
  Share,
  useWindowDimensions,
  View,
} from 'react-native';
import MapView, { Circle } from 'react-native-maps';
import Animated, {
  Extrapolation,
  FadeIn,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { toast } from 'sonner-native';

import { CollapsingBar, Frost } from '@/components/collapsing-bar';
import { Icon, isIcon, type IconName } from '@/components/icon';
import { TileCard, VerificationBadge } from '@/components/listing-card';
import { PhotoCarousel } from '@/components/photo-carousel';
import { SaveButton } from '@/components/save-button';
import { goBack } from '@/components/sheet';
import { Button, ErrorMessage, IconButton, Loading, Message, Txt } from '@/components/ui';
import { useAuth } from '@/context/auth';
import { api } from '@/data/api';
import { defaultFilters } from '@/data/filter-listings';
import { areaName } from '@/data/reference';
import type { Listing, SearchMode } from '@/data/types';
import { useListing, useListings } from '@/hooks/queries';
import { formatDay } from '@/lib/dates';
import { approximatePoint } from '@/lib/location';
import {
  formatMoney,
  headlinePrice,
  longStaySaving,
  moveInTotal,
  supportsMode,
} from '@/lib/pricing';
import { strings } from '@/strings/en';
import { colors } from '@/theme/tokens';

const t = strings.listing;

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <View className="gap-md">
    <Txt variant="subtitle">{title}</Txt>
    {children}
  </View>
);

function Fact({ icon, value }: { icon: IconName; value: string }) {
  return (
    <View className="flex-1 gap-sm rounded-md bg-surface p-[14px]">
      <Icon name={icon} size={26} weight="duotone" />
      <Txt variant="label" numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Txt>
    </View>
  );
}

/** Longer stays, with how much each one saves. */
function StayPrices({ listing }: { listing: Listing }) {
  const p = listing.pricing;
  const rows = [
    { label: t.perNight, amount: p.nightly, saving: 0 },
    { label: t.perWeek, amount: p.weekly, saving: longStaySaving(p, 'weekly') },
    { label: t.perMonth, amount: p.monthly, saving: longStaySaving(p, 'monthly') },
  ].filter((row) => row.amount !== null);
  return (
    <Section title={rows.some((row) => row.saving > 0) ? t.stayCosts : t.stayCostsPlain}>
      <View>
        {rows.map((row, i) => (
          <View
            key={row.label}
            className={`min-h-[64px] flex-row items-center justify-between py-[12px] ${i > 0 ? 'border-t border-border' : ''}`}
          >
            <View>
              <Txt variant="strong">{row.label}</Txt>
              {row.saving > 0 && (
                <Txt variant="caption" className="text-success">
                  {t.cheaper(row.saving)}
                </Txt>
              )}
            </View>
            <Txt variant="subtitle" accessibilityRole="text">
              {formatMoney(row.amount!)}
            </Txt>
          </View>
        ))}
        {p.otherFees > 0 && (
          <Txt variant="muted" className="pt-sm">
            {t.otherFees}: {formatMoney(p.otherFees)}
          </Txt>
        )}
      </View>
    </Section>
  );
}

/** One bar split into what the money is for, then the same parts as a list. */
function MoveInCosts({ listing }: { listing: Listing }) {
  const p = listing.pricing;
  const months = p.rent ? p.advanceRent / p.rent : 0;
  const parts = [
    {
      label:
        p.advanceRent === 0
          ? t.rent
          : Number.isInteger(months)
            ? t.advanceMonths(months)
            : t.advance,
      amount: p.advanceRent || p.rent || 0,
      color: colors.ink,
    },
    { label: t.deposit, amount: p.deposit, color: colors.primary },
    { label: t.agentFee, amount: p.agentFee, color: colors.accent },
    { label: t.viewingFee, amount: p.viewingFee, color: '#8FA6FF' },
    { label: t.otherFees, amount: p.otherFees, color: '#B9BECC' },
  ].filter((part) => part.amount > 0);
  return (
    <Section title={t.rentCosts}>
      <View className="gap-md">
        <Txt variant="display" accessibilityRole="text">
          {formatMoney(moveInTotal(p))}
        </Txt>
        <View className="h-[14px] flex-row gap-[3px]">
          {parts.map((part) => (
            <View
              key={part.label}
              style={{ flexGrow: part.amount, minWidth: 6, backgroundColor: part.color }}
              className="rounded-full"
            />
          ))}
        </View>
        <View>
          {parts.map((part) => (
            <View key={part.label} className="flex-row items-center gap-[12px] py-[9px]">
              <View
                style={{ backgroundColor: part.color }}
                className="h-[12px] w-[12px] rounded-full"
              />
              <Txt variant="muted" className="flex-1 text-text">
                {part.label}
              </Txt>
              <Txt variant="label">{formatMoney(part.amount)}</Txt>
            </View>
          ))}
        </View>
      </View>
    </Section>
  );
}

function Amenities({ ids }: { ids: string[] }) {
  if (ids.length === 0) return null;
  return (
    <Section title={t.amenities}>
      <View className="flex-row flex-wrap gap-y-[18px]">
        {ids.map((id) => (
          <View key={id} className="w-1/2 flex-row items-center gap-[12px] pr-sm">
            <Icon name={isIcon(id) ? id : 'check'} size={27} weight="duotone" />
            <Txt variant="muted" className="flex-1 text-text">
              {strings.amenities[id] ?? id}
            </Txt>
          </View>
        ))}
      </View>
    </Section>
  );
}

/** The checks in the order the team does them, joined by a line that stops where they stopped. */
function Checks({ listing }: { listing: Listing }) {
  const steps = t.levels.slice(1);
  return (
    <Section title={t.trust}>
      <View>
        {steps.map((label, i) => {
          const done = listing.verificationLevel > i;
          const last = i === steps.length - 1;
          return (
            <View key={label} className="flex-row gap-md">
              <View className="items-center">
                <View
                  className={`h-[28px] w-[28px] items-center justify-center rounded-full ${done ? 'bg-success' : 'border-2 border-border'}`}
                >
                  {done && <Icon name="check" size={15} weight="bold" color="#FFFFFF" />}
                </View>
                {!last && (
                  <View
                    className={`w-[2px] flex-1 ${listing.verificationLevel > i + 1 ? 'bg-success' : 'bg-border'}`}
                  />
                )}
              </View>
              <Txt
                variant={done ? 'label' : 'muted'}
                className={`flex-1 pt-[3px] ${last ? '' : 'pb-[22px]'}`}
              >
                {label}
              </Txt>
            </View>
          );
        })}
      </View>
      <Txt variant="caption">
        {listing.lastVerifiedAt && `${t.lastChecked(formatDay(listing.lastVerifiedAt))}. `}
        {t.trustNote}
      </Txt>
    </Section>
  );
}

function Where({ listing }: { listing: Listing }) {
  const point = approximatePoint(listing);
  if (!point) return null;
  return (
    <Section title={t.where}>
      <View className="h-[220px] overflow-hidden rounded-lg bg-surface" pointerEvents="none">
        <MapView
          style={{ flex: 1 }}
          mapType={Platform.OS === 'ios' ? 'mutedStandard' : 'standard'}
          liteMode={Platform.OS === 'android'}
          initialRegion={{ ...point, latitudeDelta: 0.032, longitudeDelta: 0.032 }}
        >
          <Circle
            center={point}
            radius={650}
            strokeWidth={2}
            strokeColor={colors.primary}
            fillColor="rgba(35,71,217,0.16)"
          />
        </MapView>
      </View>
      <View className="gap-[2px]">
        <Txt variant="strong">
          {[areaName(listing.area), listing.landmark].filter(Boolean).join(', ')}
        </Txt>
        <Txt variant="muted">{t.whereBody}</Txt>
      </View>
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
    <Section title={t.contact}>
      <Txt variant="muted">
        {t.listedBy[listing.listedBy]}. {t.safetyBody}
      </Txt>
      <View className="flex-row gap-sm">
        <Button
          title={t.whatsapp}
          icon="whatsapp"
          kind="outline"
          className="flex-1"
          onPress={() => contact('whatsapp')}
        />
        <Button
          title={t.call}
          icon="phone"
          kind="outline"
          className="flex-1"
          onPress={() => contact('call')}
        />
      </View>
    </Section>
  );
}

function Similar({ listing, mode }: { listing: Listing; mode: SearchMode }) {
  const { data = [] } = useListings({ ...defaultFilters, mode });
  const others = data.filter((item) => item.id !== listing.id).slice(0, 6);
  if (others.length === 0) return null;
  return (
    <Section title={t.similar}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="-mx-[20px]"
        contentContainerStyle={{ paddingHorizontal: 20, gap: 14 }}
      >
        {others.map((item) => (
          <TileCard key={item.id} listing={item} mode={mode} width={172} />
        ))}
      </ScrollView>
    </Section>
  );
}

function ReportButton({ listing }: { listing: Listing }) {
  const { userId } = useAuth();

  function report() {
    if (!userId) return router.push('/sign-in');
    const send = async (category: string) => {
      try {
        await api.reportListing(listing.id, category);
        toast(t.reported);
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

  return <Button title={t.report} icon="flag" kind="plain" onPress={report} />;
}

function ListingPage({ listing, mode }: { listing: Listing; mode: SearchMode }) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [photo, setPhoto] = useState(0);
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => scrollY.set(event.contentOffset.y));
  const hero = Math.min(Math.round(height * 0.5), 520);

  // Pulling down stretches the photo; scrolling up slides it away at half speed.
  const heroStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(scrollY.get(), [-hero, 0, hero], [-hero / 2, 0, hero * 0.45]) },
      { scale: interpolate(scrollY.get(), [-hero, 0], [2, 1], Extrapolation.CLAMP) },
    ],
  }));

  const price = headlinePrice(listing.pricing, mode);
  const priceText = price ? `${formatMoney(price.amount)} ${strings.units[price.unit]}` : '';

  return (
    <View className="flex-1 bg-background">
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentInsetAdjustmentBehavior="never"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 120 }}
      >
        <Animated.View style={heroStyle}>
          <PhotoCarousel
            photos={listing.photos}
            width={width}
            height={hero}
            dots={false}
            onIndexChange={setPhoto}
            onPress={(index) =>
              router.push({ pathname: '/photos/[id]', params: { id: listing.id, index } })
            }
          />
          {listing.photos.length > 1 && (
            <View
              pointerEvents="none"
              className="absolute bottom-[48px] right-[20px] rounded-full bg-ink/70 px-[12px] py-[6px]"
            >
              <Txt variant="caption" className="text-on-primary">
                {t.counter(photo + 1, listing.photos.length)}
              </Txt>
            </View>
          )}
        </Animated.View>
        <View className="-mt-[32px] items-center rounded-t-xl bg-background px-[20px] pt-[28px]">
          <View className="w-full max-w-content gap-[40px]">
            <View className="gap-[10px]">
              <View className="flex-row items-center justify-between">
                <View className="-ml-[9px]">
                  <VerificationBadge level={listing.verificationLevel} />
                </View>
                <Txt variant="caption">{listing.reference}</Txt>
              </View>
              <Txt variant="display" className="text-[34px] leading-[37px]">
                {listing.title}
              </Txt>
              <Txt className="text-text-muted">
                {strings.propertyTypes[listing.propertyType]} in {areaName(listing.area)}
              </Txt>
              <View className="mt-md flex-row gap-[10px]">
                <Fact icon="bed" value={t.bedrooms(listing.bedrooms)} />
                <Fact icon="bath" value={t.bathrooms(listing.bathrooms)} />
                {mode === 'stay' && listing.maxGuests ? (
                  <Fact icon="guests" value={t.guests(listing.maxGuests)} />
                ) : (
                  <Fact icon="key" value={t.listedByShort[listing.listedBy]} />
                )}
              </View>
            </View>
            {listing.description !== '' && <Txt>{listing.description}</Txt>}
            {mode === 'rent' ? <MoveInCosts listing={listing} /> : <StayPrices listing={listing} />}
            <Amenities ids={listing.amenities} />
            <Checks listing={listing} />
            <Where listing={listing} />
            <Contact listing={listing} />
            <Similar listing={listing} mode={mode} />
            <ReportButton listing={listing} />
          </View>
        </View>
      </Animated.ScrollView>
      <CollapsingBar scrollY={scrollY} from={hero - 150} to={hero - 90}>
        <Txt variant="label" numberOfLines={1} className="px-[104px]">
          {listing.title}
        </Txt>
      </CollapsingBar>
      <View
        pointerEvents="box-none"
        style={{ top: insets.top + 4 }}
        className="absolute w-full flex-row justify-between px-[16px]"
      >
        <IconButton icon="back" label={strings.common.back} look="glass" onPress={goBack} />
        <View className="flex-row gap-sm">
          <IconButton
            icon="share"
            label={t.share}
            look="glass"
            onPress={() =>
              Share.share({ message: t.shareMessage(listing.title, priceText, listing.reference) })
            }
          />
          <SaveButton listing={listing} look="glass" />
        </View>
      </View>
      <Animated.View
        entering={FadeIn.delay(120)}
        style={{ paddingBottom: Math.max(insets.bottom, 14) }}
        className="absolute bottom-0 w-full border-t border-border pt-[14px]"
      >
        <Frost />
        <View className="flex-row items-center gap-md px-[20px]">
          <View className="flex-1">
            <Txt variant="subtitle" accessibilityRole="text" numberOfLines={1} adjustsFontSizeToFit>
              {price ? formatMoney(price.amount) : ''}
            </Txt>
            <Txt variant="caption">{price ? strings.units[price.unit] : ''}</Txt>
          </View>
          <Button
            title={mode === 'stay' ? t.requestStay : t.requestViewing}
            disabled={!price}
            onPress={() =>
              router.push({ pathname: '/request/[id]', params: { id: listing.id, mode } })
            }
          />
        </View>
      </Animated.View>
    </View>
  );
}

export default function ListingScreen() {
  const params = useLocalSearchParams<{ id: string; mode?: SearchMode }>();
  const { data: listing, isPending, isError, refetch } = useListing(params.id);
  const insets = useSafeAreaInsets();

  if (!listing) {
    return (
      <View
        style={{ paddingTop: insets.top + 4 }}
        className="flex-1 gap-lg bg-background px-[16px]"
      >
        <IconButton icon="back" label={strings.common.back} onPress={goBack} />
        {isPending ? (
          <Loading />
        ) : isError ? (
          <ErrorMessage onRetry={refetch} />
        ) : (
          <Message icon="home" title={t.notFound} body={t.notFoundBody} />
        )}
      </View>
    );
  }

  const wanted = params.mode === 'rent' ? 'rent' : 'stay';
  const other = wanted === 'rent' ? 'stay' : 'rent';
  return <ListingPage listing={listing} mode={supportsMode(listing, wanted) ? wanted : other} />;
}

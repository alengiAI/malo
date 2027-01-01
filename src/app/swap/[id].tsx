import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CollapsingBar, Frost } from '@/components/collapsing-bar';
import { Icon } from '@/components/icon';
import { VerificationBadge } from '@/components/listing-card';
import { PhotoCarousel } from '@/components/photo-carousel';
import { Checks, Fact, Section, Where } from '@/components/place-details';
import { goBack } from '@/components/sheet';
import { AreaTags, swapTitle } from '@/components/swap-card';
import { SwapPair } from '@/components/swap-pair';
import { Button, ErrorMessage, IconButton, Loading, Message, Txt } from '@/components/ui';
import { useAuth } from '@/context/auth';
import { api } from '@/data/api';
import type { SwapHome } from '@/data/types';
import { useMySwapHome, useSwapHome, useSwapProposals, usePlaces } from '@/hooks/queries';
import { askReport } from '@/lib/contact';
import { formatMoney } from '@/lib/pricing';
import { compareSwap } from '@/lib/swap';
import { strings } from '@/strings/en';
import { useTheme } from '@/theme/theme';

const t = strings.swap;
const FIT = ['iWantTheirs', 'theyWantMine', 'bigEnoughForMe', 'bigEnoughForThem'] as const;

function Fit({ mine, theirs }: { mine: SwapHome; theirs: SwapHome }) {
  const { statusColors } = useTheme();
  const fit = compareSwap(mine, theirs);
  return (
    <Section title={t.fitTitle}>
      <SwapPair mine={mine} theirs={theirs} height={156} />
      <View className="gap-[14px] pt-sm">
        {FIT.map((key) => {
          const good = fit[key];
          return (
            <View key={key} className="flex-row items-center gap-[12px]">
              <View
                className={`h-[28px] w-[28px] items-center justify-center rounded-full ${good ? 'bg-success-soft' : 'bg-warning-soft'}`}
              >
                <Icon
                  name={good ? 'check' : 'minus'}
                  size={15}
                  color={good ? statusColors.success.text : statusColors.warning.text}
                />
              </View>
              <Txt variant="label" className="flex-1">
                {t.fit[key][good ? 0 : 1]}
              </Txt>
            </View>
          );
        })}
      </View>
    </Section>
  );
}

/** What this person can do about this home right now. */
function useNextStep(home: SwapHome): { title: string; note?: string; onPress?: () => void } {
  const { data: mine } = useMySwapHome();
  const { data: proposals = [] } = useSwapProposals();
  const talking = proposals.some(
    (item) =>
      item.theirs.id === home.id && ['pending', 'accepted', 'completed'].includes(item.status),
  );
  if (talking) return { title: t.seeProposal, onPress: () => router.dismissTo('/swap') };
  if (!mine || mine.status === 'swapped') {
    return { title: t.list, note: t.listFirst, onPress: () => router.push('/swap/edit') };
  }
  if (home.status !== 'approved') return { title: t.propose, note: t.notFound };
  if (mine.status !== 'approved') {
    return { title: t.propose, note: mine.status === 'paused' ? t.showFirst : t.waitForCheck };
  }
  return {
    title: t.propose,
    onPress: () => router.push({ pathname: '/swap/propose/[id]', params: { id: home.id } }),
  };
}

function SwapHomePage({ home }: { home: SwapHome }) {
  const { areaName } = usePlaces();
  const { userId } = useAuth();
  const { data: mine } = useMySwapHome();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [photo, setPhoto] = useState(0);
  const hero = Math.min(Math.round(height * 0.45), 480);
  const next = useNextStep(home);
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => scrollY.set(event.contentOffset.y));

  return (
    <View className="flex-1 bg-background">
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentInsetAdjustmentBehavior="never"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 140 }}
      >
        <PhotoCarousel
          photos={home.photos}
          width={width}
          height={hero}
          dots={false}
          onIndexChange={setPhoto}
          onPress={(index) =>
            router.push({
              pathname: '/photos/[id]',
              params: { id: home.id, index, kind: 'swap' },
            })
          }
        />
        {home.photos.length > 1 && (
          <View
            pointerEvents="none"
            style={{ top: hero - 78 }}
            className="absolute right-[20px] rounded-full bg-scrim/70 px-[12px] py-[6px]"
          >
            <Txt variant="caption" className="text-on-primary">
              {strings.listing.counter(photo + 1, home.photos.length)}
            </Txt>
          </View>
        )}
        <View className="-mt-[32px] items-center rounded-t-xl bg-background px-[20px] pt-[28px]">
          <View className="w-full max-w-content gap-[40px]">
            <View className="gap-[10px]">
              <View className="flex-row items-center justify-between">
                <View className="-ml-[9px]">
                  <VerificationBadge level={home.verificationLevel} />
                </View>
                <Txt variant="caption">{home.reference}</Txt>
              </View>
              <Txt variant="title">{swapTitle(home, areaName)}</Txt>
              {home.landmark && <Txt className="text-text-muted">{home.landmark}</Txt>}
              <View className="mt-md flex-row gap-[10px]">
                <Fact icon="bed" value={strings.listing.bedrooms(home.bedrooms)} />
                <Fact icon="bath" value={strings.listing.bathrooms(home.bathrooms)} />
                <Fact icon="key" value={t.tenure[home.tenure]} />
              </View>
            </View>
            {mine && <Fit mine={mine} theirs={home} />}
            <Section title={t.wantsTitle}>
              <View className="flex-row">
                <AreaTags areas={home.wantedAreas} highlight={mine?.area} />
              </View>
              <Txt variant="muted">
                {home.minBedrooms > 0 ? t.atLeast(home.minBedrooms) : t.anySize}
              </Txt>
            </Section>
            {home.description !== '' && (
              <Section title={strings.listing.about}>
                <Txt>{home.description}</Txt>
              </Section>
            )}
            {home.monthlyRent !== null && (
              <Section title={t.rentNow}>
                <Txt variant="title" accessibilityRole="text">
                  {formatMoney(home.monthlyRent)}
                  <Txt variant="muted"> {strings.units.month}</Txt>
                </Txt>
                <Txt variant="muted">{t.rentNote}</Txt>
              </Section>
            )}
            <Checks place={home} />
            <Where place={home} note={t.whereBody} />
            <Section title={t.safetyTitle}>
              <Txt variant="muted">{home.tenure === 'tenant' ? t.safetyTenant : t.safetyOwner}</Txt>
            </Section>
            <Button
              title={t.report}
              icon="flag"
              kind="plain"
              onPress={() =>
                userId
                  ? askReport((category) => api.reportSwapHome(home.id, category))
                  : router.push('/sign-in')
              }
            />
          </View>
        </View>
      </Animated.ScrollView>
      <CollapsingBar scrollY={scrollY} from={hero - 150} to={hero - 90}>
        <Txt variant="label" numberOfLines={1} className="px-[52px]">
          {swapTitle(home, areaName)}
        </Txt>
      </CollapsingBar>
      <View style={{ top: insets.top + 4 }} className="absolute left-[16px]">
        <IconButton icon="back" label={strings.common.back} look="glass" onPress={goBack} />
      </View>
      <View
        style={{ paddingBottom: Math.max(insets.bottom, 14) }}
        className="absolute bottom-0 w-full border-t border-border pt-[14px]"
      >
        <Frost />
        <View className="gap-[10px] px-[20px]">
          {next.note && (
            <Txt variant="caption" className="text-center">
              {next.note}
            </Txt>
          )}
          <Button
            title={next.title}
            icon="swap"
            disabled={!next.onPress}
            onPress={() => next.onPress?.()}
          />
        </View>
      </View>
    </View>
  );
}

export default function SwapHomeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: home, isPending, isError, refetch } = useSwapHome(id);
  const insets = useSafeAreaInsets();
  if (home) return <SwapHomePage home={home} />;
  return (
    <View style={{ paddingTop: insets.top + 4 }} className="flex-1 gap-lg bg-background px-[16px]">
      <IconButton icon="back" label={strings.common.back} onPress={goBack} />
      {isPending ? (
        <Loading />
      ) : isError ? (
        <ErrorMessage onRetry={refetch} />
      ) : (
        <Message icon="home" title={t.notFound} />
      )}
    </View>
  );
}

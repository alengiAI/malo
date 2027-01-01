import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import { RefreshControl, ScrollView, useWindowDimensions, View } from 'react-native';
import Animated, {
  FadeInDown,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CollapsingBar } from '@/components/collapsing-bar';
import { Icon, isIcon, type IconName } from '@/components/icon';
import { FeatureCard, ListingCard } from '@/components/listing-card';
import { PressableScale } from '@/components/pressable-scale';
import { TAB_SPACE } from '@/components/screen';
import { SwapBanner } from '@/components/swap-banner';
import { Button, ErrorMessage, Message, Segmented, Skeleton, Txt } from '@/components/ui';
import { useFilters } from '@/context/filters';
import { api } from '@/data/api';
import { countFilters, defaultFilters } from '@/data/filter-listings';
import { propertyTypes } from '@/data/reference';
import type { Filters, Listing, SearchMode } from '@/data/types';
import { useListings, usePlaces } from '@/hooks/queries';
import { haptics } from '@/lib/haptics';
import { formatMoney } from '@/lib/pricing';
import { strings } from '@/strings/en';
import { useTheme } from '@/theme/theme';
import { layout, radii } from '@/theme/tokens';

const t = strings.home;
const GUTTER = 20;
const TYPE_WIDTH = 92;
/** Level 3 means the team went there in person. */
const VISITED = 3;

function searchSummary(filters: Filters) {
  return [
    filters.maxPrice === null ? t.anyPrice : strings.filters.upTo(formatMoney(filters.maxPrice)),
    filters.minBedrooms === 0 ? t.anySize : `${filters.minBedrooms}+ ${strings.filters.beds}`,
  ].join(' · ');
}

function SearchBar({ filters }: { filters: Filters }) {
  const { areaName } = usePlaces();
  const { colors, shadows } = useTheme();
  const count = countFilters(filters);
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={t.search}
      onPress={() => router.push('/filters')}
      scaleTo={0.98}
      style={{ boxShadow: shadows.card }}
      className="h-[64px] flex-row items-center gap-[14px] rounded-full bg-card pl-[22px] pr-[10px]"
    >
      <Icon name="search" size={24} />
      <View className="flex-1">
        <Txt variant="strong" numberOfLines={1}>
          {filters.area ? areaName(filters.area) : t.anywhere}
        </Txt>
        <Txt variant="caption" numberOfLines={1}>
          {searchSummary(filters)}
        </Txt>
      </View>
      <View className="h-[46px] w-[46px] items-center justify-center rounded-full bg-primary">
        {count > 0 ? (
          <Txt variant="label" className="text-on-primary">
            {count}
          </Txt>
        ) : (
          <Icon name="filters" size={21} color={colors['on-primary']} />
        )}
      </View>
    </PressableScale>
  );
}

function TypeRail({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (v: string | null) => void;
}) {
  const { colors } = useTheme();
  const items: { id: string | null; icon: IconName; label: string }[] = [
    { id: null, icon: 'all', label: t.allTypes },
    ...propertyTypes.map((id) => ({
      id,
      icon: isIcon(id) ? id : ('home' as const),
      label: strings.propertyTypes[id],
    })),
  ];
  const index = items.findIndex((item) => item.id === value);
  const line = useAnimatedStyle(() => ({
    transform: [{ translateX: withSpring(index * TYPE_WIDTH, { damping: 20, stiffness: 220 }) }],
  }));
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ marginHorizontal: -GUTTER }}
      contentContainerStyle={{ paddingHorizontal: GUTTER - 12 }}
    >
      {items.map(({ id, icon, label }) => {
        const selected = id === value;
        return (
          <PressableScale
            key={label}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ selected }}
            onPress={() => {
              haptics.select();
              onChange(id);
            }}
            style={{ width: TYPE_WIDTH }}
            className="items-center gap-[7px] pb-[14px]"
          >
            <Icon name={icon} size={26} color={selected ? colors.tint : colors['text-muted']} />
            <Txt variant="caption" className={selected ? 'text-tint' : 'text-text-muted'}>
              {label}
            </Txt>
          </PressableScale>
        );
      })}
      <Animated.View
        style={[
          {
            position: 'absolute',
            bottom: 0,
            left: GUTTER - 12 + TYPE_WIDTH / 2 - 14,
            width: 28,
            height: 3,
            borderRadius: 2,
            backgroundColor: colors.tint,
          },
          line,
        ]}
      />
    </ScrollView>
  );
}

function Featured({ listings, mode }: { listings: Listing[]; mode: SearchMode }) {
  const { width } = useWindowDimensions();
  const card = Math.min(width - GUTTER * 2 - 36, 380);
  return (
    <View className="gap-md">
      <View className="gap-[2px]">
        <Txt variant="subtitle">{t.featured}</Txt>
        <Txt variant="muted">{t.featuredBody}</Txt>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={card + 14}
        style={{ marginHorizontal: -GUTTER }}
        contentContainerStyle={{ paddingHorizontal: GUTTER, gap: 14 }}
      >
        {listings.map((listing) => (
          <FeatureCard key={listing.id} listing={listing} mode={mode} width={card} />
        ))}
      </ScrollView>
    </View>
  );
}

function Areas({ listings, onPick }: { listings: Listing[]; onPick: (area: string) => void }) {
  const { areaName } = usePlaces();
  const groups = new Map<string, Listing[]>();
  for (const item of listings) groups.set(item.area, [...(groups.get(item.area) ?? []), item]);
  return (
    <View className="gap-md">
      <Txt variant="subtitle">{t.byArea}</Txt>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginHorizontal: -GUTTER }}
        contentContainerStyle={{ paddingHorizontal: GUTTER, gap: 12 }}
      >
        {[...groups].map(([area, items]) => (
          <PressableScale
            key={area}
            accessibilityRole="button"
            accessibilityLabel={`${areaName(area)}, ${t.results(items.length)}`}
            onPress={() => {
              haptics.select();
              onPick(area);
            }}
            className="h-[178px] w-[138px] overflow-hidden rounded-lg bg-surface"
          >
            <Image
              source={items[0].photos[1] ?? items[0].photos[0]}
              style={{ width: '100%', height: '100%' }}
              contentFit="cover"
              transition={220}
            />
            <LinearGradient
              colors={['transparent', 'rgba(0,0,0,0.78)']}
              locations={[0.4, 1]}
              style={{ position: 'absolute', inset: 0 }}
            />
            <View className="absolute bottom-[14px] left-[14px]">
              <Txt variant="subtitle" accessibilityRole="text" className="text-on-dark">
                {areaName(area)}
              </Txt>
              <Txt variant="caption" className="text-on-dark">
                {t.results(items.length)}
              </Txt>
            </View>
          </PressableScale>
        ))}
      </ScrollView>
    </View>
  );
}

const CardSkeleton = () => {
  const { shadows } = useTheme();
  return (
    <View
      accessibilityLabel={strings.common.loading}
      className="rounded-lg bg-card p-sm"
      style={{ boxShadow: shadows.card }}
    >
      <Skeleton style={{ height: 270, borderRadius: radii.md }} />
      <View className="gap-[12px] px-[10px] pb-[14px] pt-[16px]">
        <Skeleton style={{ height: 20, width: '72%' }} />
        <Skeleton style={{ height: 16, width: '50%' }} />
        <Skeleton style={{ height: 24, width: '60%' }} />
      </View>
    </View>
  );
};

export default function ExploreScreen() {
  const { areaName } = usePlaces();
  const { colors, shadows } = useTheme();
  const { filters, setFilters } = useFilters();
  const { data, isPending, isError, refetch } = useListings(filters);
  const [refreshing, setRefreshing] = useState(false);
  const insets = useSafeAreaInsets();
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => scrollY.set(event.contentOffset.y));

  const { mode } = filters;
  const listings = data ?? [];
  const browsing = !filters.area && countFilters(filters) === 0;
  const visited = listings.filter((item) => item.verificationLevel >= VISITED);

  async function refresh() {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }

  const header = (
    <View className="gap-[20px] pb-lg">
      <View className="flex-row items-center justify-between gap-md">
        <Txt variant="title" numberOfLines={1} className="flex-1">
          {t.city}
        </Txt>
        <View className="w-[188px]">
          <Segmented
            compact
            value={mode}
            // Prices per night and per month are not comparable, so the limit does not carry over.
            onChange={(next) => setFilters({ ...filters, mode: next, maxPrice: null })}
            options={[
              { value: 'stay', label: strings.modes.stay, icon: 'bed' },
              { value: 'rent', label: strings.modes.rent, icon: 'key' },
            ]}
          />
        </View>
      </View>
      <SearchBar filters={filters} />
      <TypeRail
        value={filters.propertyType}
        onChange={(propertyType) => setFilters({ ...filters, propertyType })}
      />
      {browsing && <SwapBanner />}
      {browsing && visited.length > 0 && <Featured listings={visited} mode={mode} />}
      {browsing && listings.length > 0 && (
        <View className="pt-sm">
          <Areas listings={listings} onPick={(area) => setFilters({ ...filters, area })} />
        </View>
      )}
      {listings.length > 0 && (
        <View className="gap-[2px] pt-sm">
          <Txt variant="subtitle">{browsing ? t.everything[mode] : t.results(listings.length)}</Txt>
          {api.isSample && <Txt variant="muted">{strings.sampleNotice}</Txt>}
        </View>
      )}
    </View>
  );

  return (
    <View className="flex-1 bg-background">
      <Animated.FlatList
        data={listings}
        keyExtractor={(item) => item.id}
        renderItem={({ item, index }) => (
          <Animated.View
            entering={FadeInDown.delay(Math.min(index, 4) * 60)
              .springify()
              .damping(18)}
          >
            <ListingCard listing={item} mode={mode} />
          </Animated.View>
        )}
        ItemSeparatorComponent={() => <View style={{ height: 24 }} />}
        ListHeaderComponent={header}
        ListEmptyComponent={
          isPending ? (
            <CardSkeleton />
          ) : isError ? (
            <ErrorMessage onRetry={refetch} />
          ) : browsing ? (
            <Message icon="home" title={t.nothingYet} body={t.nothingYetBody} />
          ) : (
            <Message icon="search" title={t.emptyTitle} body={t.emptyBody}>
              <Button title={t.clear} onPress={() => setFilters({ ...defaultFilters, mode })} />
            </Message>
          )
        }
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentInsetAdjustmentBehavior="never"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            progressViewOffset={insets.top}
          />
        }
        contentContainerStyle={{
          paddingTop: insets.top + 12,
          paddingHorizontal: GUTTER,
          paddingBottom: TAB_SPACE + 50,
          width: '100%',
          maxWidth: layout.maxContentWidth,
          alignSelf: 'center',
        }}
      />
      <CollapsingBar scrollY={scrollY} from={90} to={130}>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={t.search}
          onPress={() => router.push('/filters')}
          className="h-[42px] w-full max-w-content flex-row items-center gap-sm rounded-full bg-card px-md"
          style={{ boxShadow: shadows.card }}
        >
          <Icon name="search" size={18} />
          <Txt variant="label" numberOfLines={1} className="flex-1">
            {filters.area ? areaName(filters.area) : t.anywhere}
          </Txt>
          <Txt variant="caption">{strings.modes[mode]}</Txt>
        </PressableScale>
      </CollapsingBar>
      {listings.length > 0 && (
        <View
          pointerEvents="box-none"
          style={{ bottom: insets.bottom + 14 }}
          className="absolute w-full items-center"
        >
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={t.showMap}
            onPress={() => {
              haptics.tap();
              router.push('/map');
            }}
            style={{ boxShadow: shadows.floating }}
            className="h-[48px] flex-row items-center gap-sm rounded-full bg-card pl-[18px] pr-[22px]"
          >
            <Icon name="map" size={20} color={colors.tint} />
            <Txt variant="label">{t.showMap}</Txt>
          </PressableScale>
        </View>
      )}
    </View>
  );
}

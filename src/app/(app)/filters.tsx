import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useState, type ReactNode } from 'react';
import { ScrollView, Switch, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';

import { Icon } from '@/components/icon';
import { AreaCard, PlaceSelect } from '@/components/place-select';
import { PressableScale } from '@/components/pressable-scale';
import { PriceCurve } from '@/components/price-curve';
import { goBack, Sheet } from '@/components/sheet';
import { TypeTiles } from '@/components/type-tiles';
import { Button, Segmented, Txt } from '@/components/ui';
import { useFilters } from '@/context/filters';
import { defaultFilters, filterListings } from '@/data/filter-listings';
import { propertyTypes } from '@/data/reference';
import type { Area, Listing } from '@/data/types';
import { useListings, usePlaces } from '@/hooks/queries';
import { haptics } from '@/lib/haptics';
import { kilometresBetween } from '@/lib/places';
import { headlinePrice } from '@/lib/pricing';
import { strings } from '@/strings/en';
import { useTheme } from '@/theme/theme';

const t = strings.filters;

const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <View className="gap-md">
    <Txt variant="subtitle">{title}</Txt>
    {children}
  </View>
);

/** Nothing to compare keeps the usual order, and areas without a position come last. */
const farFrom = (from: Area | undefined, to: Area) =>
  !from?.center ? 0 : to.center ? kilometresBetween(from.center, to.center) : 1000;

type AreaTileProps = { area: Area; photo: string; count: number; onPress: () => void };

/** A shortcut to an area that has places now. */
function AreaTile({ area, photo, count, onPress }: AreaTileProps) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${area.name}, ${strings.home.results(count)}`}
      onPress={() => {
        haptics.select();
        onPress();
      }}
      className="h-[150px] w-[126px] overflow-hidden rounded-md bg-panel"
    >
      <Image
        source={photo}
        style={{ width: '100%', height: '100%', opacity: count > 0 ? 1 : 0.45 }}
        contentFit="cover"
        transition={220}
      />
      <LinearGradient
        colors={['transparent', 'rgba(0,0,0,0.82)']}
        locations={[0.35, 1]}
        style={{ position: 'absolute', inset: 0 }}
      />
      <View className="absolute inset-x-[12px] bottom-[10px]">
        <Txt variant="label" className="text-on-dark">
          {area.name}
        </Txt>
        {area.knownAs !== '' && (
          <Txt variant="caption" numberOfLines={2} className="text-on-dark">
            {area.knownAs}
          </Txt>
        )}
        <Txt variant="caption" className="text-on-dark">
          {strings.home.results(count)}
        </Txt>
      </View>
    </PressableScale>
  );
}

/** The places behind the number on the button, changing as the choices change. */
function Preview({ listings }: { listings: Listing[] }) {
  const { colors } = useTheme();
  return (
    <View className="flex-row pl-[10px]" pointerEvents="none">
      {listings.slice(0, 3).map((listing) => (
        <Animated.View
          key={listing.id}
          entering={FadeIn}
          exiting={FadeOut}
          layout={LinearTransition}
          style={{ marginLeft: -10 }}
        >
          <Image
            source={listing.photos[0]}
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              borderWidth: 3,
              borderColor: colors.background,
              backgroundColor: colors.surface,
            }}
            contentFit="cover"
          />
        </Animated.View>
      ))}
    </View>
  );
}

export default function FiltersScreen() {
  const { colors } = useTheme();
  const { filters, setFilters } = useFilters();
  const [draft, setDraft] = useState(filters);
  const { areas, areaOf } = usePlaces();
  const { data: matches = [] } = useListings(draft);
  const { data: everything = [] } = useListings({ ...defaultFilters, mode: draft.mode });
  const prices = everything.flatMap(
    (listing) => headlinePrice(listing.pricing, draft.mode)?.amount ?? [],
  );

  // What each choice would give, with the other choices kept as they are.
  const inAnyArea = filterListings(everything, { ...draft, area: null });
  const ofAnyType = filterListings(everything, { ...draft, propertyType: null });
  const counts: Record<string, number> = {};
  for (const { area } of inAnyArea) counts[area] = (counts[area] ?? 0) + 1;
  const chosen = areaOf(draft.area);
  const empty = draft.area !== null && !counts[draft.area];
  // Areas with places, and the nearest ones first when the chosen area has none.
  const areaTiles = areas
    .flatMap((area) => {
      const photo = everything.find((listing) => listing.area === area.id)?.photos[0];
      return photo && area.id !== draft.area ? [{ area, photo }] : [];
    })
    .filter(({ area }) => !empty || counts[area.id])
    .sort((a, b) => farFrom(chosen, a.area) - farFrom(chosen, b.area));
  const typeCounts = Object.fromEntries(
    propertyTypes.map((type) => [
      type,
      ofAnyType.filter((listing) => listing.propertyType === type).length,
    ]),
  );

  return (
    <Sheet
      title={t.title}
      footer={
        <View className="flex-row items-center gap-md">
          {matches.length > 0 && <Preview listings={matches} />}
          <Button
            title={t.show(matches.length)}
            disabled={matches.length === 0}
            className="flex-1"
            onPress={() => {
              setFilters(draft);
              goBack();
            }}
          />
        </View>
      }
    >
      <Group title={t.where}>
        <PlaceSelect
          selected={draft.area ? [draft.area] : []}
          counts={counts}
          onPress={(area) => setDraft({ ...draft, area })}
          onAny={() => setDraft({ ...draft, area: null })}
        />
        {draft.area && <AreaCard id={draft.area} />}
        {(!draft.area || empty) && areaTiles.length > 0 && (
          <View className="gap-[12px]">
            <Txt variant="muted">{empty ? t.nearest : t.withPlaces}</Txt>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              className="-mx-[20px]"
              contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}
            >
              {areaTiles.map(({ area, photo }) => (
                <AreaTile
                  key={area.id}
                  area={area}
                  photo={photo}
                  count={counts[area.id] ?? 0}
                  onPress={() => setDraft({ ...draft, area: area.id })}
                />
              ))}
            </ScrollView>
          </View>
        )}
      </Group>
      {prices.length > 1 && (
        <Group title={t.maxPrice[draft.mode]}>
          <PriceCurve
            prices={prices}
            value={draft.maxPrice}
            onChange={(maxPrice) => setDraft((now) => ({ ...now, maxPrice }))}
          />
        </Group>
      )}
      <Group title={t.type}>
        <TypeTiles
          value={draft.propertyType}
          counts={typeCounts}
          onPress={(type) =>
            setDraft({ ...draft, propertyType: draft.propertyType === type ? null : type })
          }
        />
      </Group>
      <Group title={t.bedrooms}>
        <Segmented
          value={draft.minBedrooms}
          onChange={(minBedrooms) => setDraft({ ...draft, minBedrooms })}
          options={[0, 1, 2, 3, 4].map((count) => ({
            value: count,
            label: count === 0 ? t.any : `${count}+`,
          }))}
        />
      </Group>
      <View className="flex-row items-center gap-md rounded-lg bg-surface p-md">
        <Icon name="verified" size={24} color={colors.tint} />
        <View className="flex-1">
          <Txt variant="strong">{t.verified}</Txt>
          <Txt variant="caption">{t.verifiedBody}</Txt>
        </View>
        <Switch
          accessibilityLabel={t.verified}
          value={draft.verifiedOnly}
          onValueChange={(verifiedOnly) => setDraft({ ...draft, verifiedOnly })}
          trackColor={{ true: colors.primary, false: colors.border }}
          thumbColor={draft.verifiedOnly ? colors['on-primary'] : '#FFFFFF'}
        />
      </View>
      <Button
        title={t.clear}
        kind="plain"
        onPress={() => setDraft({ ...defaultFilters, mode: draft.mode })}
      />
    </Sheet>
  );
}

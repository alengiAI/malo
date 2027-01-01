import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useState, type ReactNode } from 'react';
import { ScrollView, Switch, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';

import { areaLabel, AreaSearch } from '@/components/area-picker';
import { Icon } from '@/components/icon';
import { PressableScale } from '@/components/pressable-scale';
import { PriceCurve } from '@/components/price-curve';
import { goBack, Sheet } from '@/components/sheet';
import { TypeTiles } from '@/components/type-tiles';
import { Button, Segmented, Txt } from '@/components/ui';
import { useFilters } from '@/context/filters';
import { defaultFilters, filterListings } from '@/data/filter-listings';
import { areaKnownAs, areaName, findAreas, propertyTypes } from '@/data/reference';
import type { Listing } from '@/data/types';
import { useListings } from '@/hooks/queries';
import { haptics } from '@/lib/haptics';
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

type AreaTileProps = {
  id: string;
  knownAs: string;
  photo?: string;
  count: number;
  selected: boolean;
};

function AreaTile({
  id,
  knownAs,
  photo,
  count,
  selected,
  onPress,
}: AreaTileProps & { onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${areaLabel(id)}, ${strings.home.results(count)}`}
      accessibilityState={{ selected }}
      onPress={() => {
        haptics.select();
        onPress();
      }}
      style={{ borderColor: selected ? colors.tint : 'transparent' }}
      className="h-[156px] w-[126px] rounded-[22px] border-[3px] p-[3px]"
    >
      <View className="flex-1 overflow-hidden rounded-md bg-primary">
        {photo ? (
          <Image
            source={photo}
            style={{ width: '100%', height: '100%', opacity: count > 0 ? 1 : 0.45 }}
            contentFit="cover"
            transition={220}
          />
        ) : (
          <View className="items-center pt-[26px]">
            <Icon name="pin" size={24} color="#FFFFFF" />
          </View>
        )}
        <LinearGradient
          colors={['transparent', 'rgba(8,10,20,0.82)']}
          locations={[0.35, 1]}
          style={{ position: 'absolute', inset: 0 }}
        />
        <View className="absolute inset-x-[12px] bottom-[10px]">
          <Txt variant="label" className="text-on-primary">
            {areaName(id)}
          </Txt>
          {knownAs !== '' && (
            <Txt variant="caption" numberOfLines={2} className="text-on-primary">
              {knownAs}
            </Txt>
          )}
          <Txt variant="caption" className="text-on-primary">
            {strings.home.results(count)}
          </Txt>
        </View>
        {selected && (
          <View className="absolute right-[8px] top-[8px] h-[24px] w-[24px] items-center justify-center rounded-full bg-background">
            <Icon name="check" size={13} />
          </View>
        )}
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
  const [areaQuery, setAreaQuery] = useState('');
  const { data: matches = [] } = useListings(draft);
  const { data: everything = [] } = useListings({ ...defaultFilters, mode: draft.mode });
  const prices = everything.flatMap(
    (listing) => headlinePrice(listing.pricing, draft.mode)?.amount ?? [],
  );

  // What each choice would give, with the other choices kept as they are.
  const inAnyArea = filterListings(everything, { ...draft, area: null });
  const ofAnyType = filterListings(everything, { ...draft, propertyType: null });
  const searching = areaQuery.trim() !== '';
  const areaTiles = findAreas(areaQuery)
    .map((id) => ({
      id,
      count: inAnyArea.filter((listing) => listing.area === id).length,
      photo: everything.find((listing) => listing.area === id)?.photos[0],
    }))
    // Empty areas only show when someone looks for them.
    .filter(({ id, photo }) => searching || photo || draft.area === id);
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
      <Group title={t.area}>
        <AreaSearch value={areaQuery} onChange={setAreaQuery} />
        {areaTiles.length === 0 && <Txt variant="muted">{strings.areas.notFound}</Txt>}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="-mx-[20px]"
          contentContainerStyle={{ paddingHorizontal: 14, gap: 2 }}
        >
          {areaTiles.map(({ id, count, photo }) => (
            <AreaTile
              key={id}
              id={id}
              knownAs={areaKnownAs(id, areaQuery)}
              photo={photo}
              count={count}
              selected={draft.area === id}
              onPress={() => setDraft({ ...draft, area: draft.area === id ? null : id })}
            />
          ))}
        </ScrollView>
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
          thumbColor="#FFFFFF"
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

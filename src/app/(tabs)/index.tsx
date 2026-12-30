import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ListingCard } from '@/components/listing-card';
import { Button, Chip, ErrorMessage, Loading, Message, Txt } from '@/components/ui';
import { useFilters } from '@/context/filters';
import { api } from '@/data/api';
import { countFilters, defaultFilters } from '@/data/filter-listings';
import { areaName, areas } from '@/data/reference';
import type { SearchMode } from '@/data/types';
import { useListings } from '@/hooks/queries';
import { strings } from '@/strings/en';
import { colors, layout } from '@/theme/tokens';

const MODES: { mode: SearchMode; icon: 'bed-outline' | 'key-outline' }[] = [
  { mode: 'stay', icon: 'bed-outline' },
  { mode: 'rent', icon: 'key-outline' },
];

function ModeSwitch() {
  const { filters, setFilters } = useFilters();
  return (
    <View className="flex-row rounded-full bg-surface p-xs">
      {MODES.map(({ mode, icon }) => {
        const selected = filters.mode === mode;
        return (
          <Pressable
            key={mode}
            accessibilityRole="button"
            accessibilityLabel={strings.modes[mode]}
            accessibilityState={{ selected }}
            // A nightly price limit means nothing for monthly rent, so it is dropped.
            onPress={() => !selected && setFilters({ ...filters, mode, maxPrice: null })}
            className={`min-h-[44px] flex-1 flex-row items-center justify-center gap-sm rounded-full ${selected ? 'bg-primary' : ''}`}
          >
            <Ionicons
              name={icon}
              size={18}
              color={selected ? colors['on-primary'] : colors['text-muted']}
            />
            <Txt variant="strong" className={selected ? 'text-on-primary' : 'text-text-muted'}>
              {strings.modes[mode]}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

function SearchBar() {
  const { filters } = useFilters();
  const count = countFilters(filters);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={strings.filters.title}
      onPress={() => router.push('/filters')}
      className="min-h-[56px] flex-row items-center gap-sm rounded-full border border-border bg-background pl-md pr-sm active:bg-surface"
    >
      <Ionicons name="search" size={20} color={colors.primary} />
      <Txt variant="label" className="flex-1" numberOfLines={1}>
        {filters.area ? areaName(filters.area) : strings.home.searchTitle[filters.mode]}
      </Txt>
      <View className="h-[40px] flex-row items-center gap-xs rounded-full bg-primary-soft px-sm">
        <Ionicons name="options-outline" size={20} color={colors.primary} />
        {count > 0 && (
          <Txt variant="label" className="text-primary">
            {count}
          </Txt>
        )}
      </View>
    </Pressable>
  );
}

function AreaChips() {
  const { filters, setFilters } = useFilters();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      className="-mx-md"
      contentContainerClassName="gap-sm px-md"
    >
      <Chip
        label={strings.home.allAreas}
        selected={filters.area === null}
        onPress={() => setFilters({ ...filters, area: null })}
      />
      {areas.map((area) => (
        <Chip
          key={area}
          label={areaName(area)}
          selected={filters.area === area}
          onPress={() => setFilters({ ...filters, area })}
        />
      ))}
    </ScrollView>
  );
}

export default function ExploreScreen() {
  const { filters, setFilters } = useFilters();
  const { data, isPending, isError, isRefetching, refetch } = useListings(filters);
  const columns = useWindowDimensions().width >= layout.tabletBreakpoint ? 2 : 1;

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1 }}>
      <FlatList
        key={columns}
        numColumns={columns}
        data={isError ? [] : data}
        keyExtractor={(listing) => listing.id}
        renderItem={({ item }) => (
          <View style={{ flex: 1 / columns }}>
            <ListingCard listing={item} mode={filters.mode} />
          </View>
        )}
        contentContainerClassName="gap-lg p-md pb-2xl"
        columnWrapperClassName={columns > 1 ? 'gap-md' : undefined}
        initialNumToRender={3}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => void refetch()}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        ListHeaderComponent={
          <View className="gap-md">
            <Txt variant="display">{strings.home.title}</Txt>
            <ModeSwitch />
            <SearchBar />
            <AreaChips />
            {api.isSample && (
              <View className="flex-row items-center gap-sm rounded-md bg-warning-soft px-md py-sm">
                <Ionicons name="information-circle-outline" size={18} color={colors.text} />
                <Txt variant="caption" className="flex-1 text-warning">
                  {strings.sampleNotice}
                </Txt>
              </View>
            )}
            {data && !isError && data.length > 0 && (
              <Txt variant="label">{strings.home.results(data.length)}</Txt>
            )}
          </View>
        }
        ListEmptyComponent={
          isError ? (
            <ErrorMessage onRetry={refetch} />
          ) : isPending ? (
            <Loading />
          ) : (
            <Message
              icon="search-outline"
              title={strings.home.emptyTitle}
              body={strings.home.emptyBody}
            >
              <Button
                title={strings.home.clear}
                kind="secondary"
                onPress={() => setFilters({ ...defaultFilters, mode: filters.mode })}
              />
            </Message>
          )
        }
      />
    </SafeAreaView>
  );
}

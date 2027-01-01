import { useRef, useState } from 'react';
import { FlatList, Platform, useWindowDimensions, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { MapCard } from '@/components/listing-card';
import { PressableScale } from '@/components/pressable-scale';
import { goBack } from '@/components/sheet';
import { IconButton, Txt } from '@/components/ui';
import { useFilters } from '@/context/filters';
import type { Listing } from '@/data/types';
import { useListings, usePlaces } from '@/hooks/queries';
import { haptics } from '@/lib/haptics';
import { approximatePoint } from '@/lib/location';
import { headlinePrice, shortMoney } from '@/lib/pricing';
import { strings } from '@/strings/en';
import { useTheme } from '@/theme/theme';

const GAP = 12;
const WHOLE_CITY = {
  latitude: -13.945,
  longitude: 33.782,
  latitudeDelta: 0.17,
  longitudeDelta: 0.1,
};

function PricePin({ label, selected }: { label: string; selected: boolean }) {
  const { shadows } = useTheme();
  return (
    <View className="p-[6px]">
      <View
        style={{ boxShadow: shadows.card }}
        className={`h-[36px] justify-center rounded-full px-[13px] ${selected ? 'bg-primary' : 'bg-card'}`}
      >
        <Txt variant="label" className={selected ? 'text-on-primary' : 'text-text'}>
          {label}
        </Txt>
      </View>
    </View>
  );
}

export default function MapScreen() {
  const { scheme, shadows } = useTheme();
  const { areaOf, areaName } = usePlaces();
  const { filters } = useFilters();
  const { data = [] } = useListings(filters);
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const map = useRef<MapView>(null);
  const list = useRef<FlatList<Listing>>(null);
  const [selected, setSelected] = useState(0);

  const places = data.flatMap((listing) => {
    const point = approximatePoint(listing.id, areaOf(listing.area)?.center);
    return point ? [{ listing, point }] : [];
  });
  const center = areaOf(filters.area)?.center;
  const card = Math.min(width - 56, 380);

  function focus(index: number) {
    const place = places[index];
    if (!place || index === selected) return;
    haptics.select();
    setSelected(index);
    map.current?.animateToRegion(
      // Sit the pin above the cards.
      {
        ...place.point,
        latitude: place.point.latitude - 0.008,
        latitudeDelta: 0.06,
        longitudeDelta: 0.035,
      },
      450,
    );
  }

  return (
    <View className="flex-1 bg-surface">
      <MapView
        userInterfaceStyle={scheme}
        ref={map}
        style={{ flex: 1 }}
        initialRegion={
          center ? { ...center, latitudeDelta: 0.05, longitudeDelta: 0.03 } : WHOLE_CITY
        }
        mapType={Platform.OS === 'ios' ? 'mutedStandard' : 'standard'}
        onMapReady={() => {
          if (places.length < 2) return;
          map.current?.fitToCoordinates(
            places.map((place) => place.point),
            { edgePadding: { top: 60, right: 50, bottom: 60, left: 50 }, animated: false },
          );
        }}
        showsPointsOfInterests={false}
        pitchEnabled={false}
        rotateEnabled={false}
        toolbarEnabled={false}
        mapPadding={{ top: insets.top + 60, right: 0, bottom: 190, left: 0 }}
      >
        {places.map(({ listing, point }, index) => {
          const price = headlinePrice(listing.pricing, filters.mode);
          const active = index === selected;
          return (
            <Marker
              // Android keeps a picture of the pin, so a new key redraws it when it changes.
              key={`${listing.id}-${Platform.OS === 'android' && active}`}
              coordinate={point}
              zIndex={active ? 2 : 1}
              onPress={() => {
                focus(index);
                list.current?.scrollToOffset({ offset: index * (card + GAP), animated: true });
              }}
              accessibilityLabel={listing.title}
            >
              <PricePin label={price ? shortMoney(price.amount) : ''} selected={active} />
            </Marker>
          );
        })}
      </MapView>
      <View
        pointerEvents="box-none"
        style={{ top: insets.top + 8 }}
        className="absolute w-full flex-row items-center gap-sm px-[20px]"
      >
        <IconButton icon="back" label={strings.map.list} look="glass" onPress={goBack} />
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={strings.home.search}
          onPress={() => router.push('/filters')}
          style={{ boxShadow: shadows.card }}
          className="h-[48px] flex-1 flex-row items-center gap-sm rounded-full bg-card px-md"
        >
          <Icon name="search" size={19} />
          <Txt variant="label" numberOfLines={1} className="flex-1">
            {filters.area ? areaName(filters.area) : strings.home.anywhere}
          </Txt>
          <Icon name="filters" size={20} />
        </PressableScale>
      </View>
      <View
        pointerEvents="box-none"
        style={{ bottom: Math.max(insets.bottom, 16) }}
        className="absolute w-full gap-[12px]"
      >
        <View
          className="self-center rounded-full bg-card px-[14px] py-[6px]"
          style={{ boxShadow: shadows.card }}
        >
          <Txt variant="caption">{places.length > 0 ? strings.map.note : strings.map.empty}</Txt>
        </View>
        <FlatList
          ref={list}
          data={places.map((place) => place.listing)}
          keyExtractor={(item) => item.id}
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={card + GAP}
          decelerationRate="fast"
          // Room for the card shadows, which would otherwise be cut off.
          style={{ marginBottom: -30 }}
          contentContainerStyle={{
            gap: GAP,
            paddingHorizontal: (width - card) / 2,
            paddingBottom: 30,
          }}
          onMomentumScrollEnd={(event) =>
            focus(Math.round(event.nativeEvent.contentOffset.x / (card + GAP)))
          }
          renderItem={({ item }) => <MapCard listing={item} mode={filters.mode} width={card} />}
        />
      </View>
    </View>
  );
}

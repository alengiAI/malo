import { useState } from 'react';
import { FlatList, Modal, Platform, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Area, City } from '@/data/types';
import { usePlaces } from '@/hooks/queries';
import { haptics } from '@/lib/haptics';
import { areaLine, findAreas, kilometresBetween } from '@/lib/places';
import { strings } from '@/strings/en';
import { useTheme } from '@/theme/theme';

import { CircleMap } from './circle-map';
import { Icon, type IconName } from './icon';
import { PressableScale } from './pressable-scale';
import { Button, ErrorMessage, IconButton, Loading, Txt } from './ui';

const t = strings.places;

/** How far an area is from the middle of its city, for people who do not know the numbers. */
const distance = (area: Area, city: City | undefined) =>
  area.center && city ? kilometresBetween(area.center, city.center) : null;

type SelectProps = { icon: IconName; label: string; value: string; onPress: () => void };

function Select({ icon, label, value, onPress }: SelectProps) {
  const { colors } = useTheme();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${value}`}
      scaleTo={0.98}
      onPress={() => {
        haptics.select();
        onPress();
      }}
      className="h-[68px] flex-row items-center gap-[14px] px-[18px]"
    >
      <Icon name={icon} size={20} color={colors.tint} />
      <View className="flex-1">
        <Txt variant="caption">{label}</Txt>
        <Txt variant="label" numberOfLines={1}>
          {value}
        </Txt>
      </View>
      <Icon name="down" size={20} color={colors['text-muted']} />
    </PressableScale>
  );
}

type RowProps = {
  badge: string | null;
  title: string;
  line?: string;
  count?: number;
  chosen: boolean;
  resting?: boolean;
  onPress: () => void;
};

function Row({ badge, title, line, count = 0, chosen, resting = false, onPress }: RowProps) {
  const { colors } = useTheme();
  const places = count > 0 ? strings.home.results(count) : null;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={[title, line, places].filter(Boolean).join(', ')}
      accessibilityState={{ selected: chosen, disabled: resting }}
      disabled={resting}
      scaleTo={0.98}
      onPress={() => {
        haptics.select();
        onPress();
      }}
      style={{ opacity: resting ? 0.45 : 1 }}
      className="min-h-[68px] flex-row items-center gap-[14px] px-[20px] py-[10px]"
    >
      <View
        className={`h-[42px] w-[42px] items-center justify-center rounded-[14px] ${chosen ? 'bg-primary' : 'bg-primary-soft'}`}
      >
        {badge ? (
          <Txt variant="label" className={chosen ? 'text-on-primary' : 'text-tint'}>
            {badge}
          </Txt>
        ) : (
          <Icon name="pin" size={18} color={chosen ? colors['on-primary'] : colors.tint} />
        )}
      </View>
      <View className="flex-1">
        <Txt variant="label">{title}</Txt>
        {line ? (
          <Txt variant="caption" numberOfLines={2}>
            {line}
          </Txt>
        ) : null}
      </View>
      {chosen ? (
        <Icon name="check" size={20} color={colors.tint} />
      ) : (
        places && <Txt variant="caption">{places}</Txt>
      )}
    </PressableScale>
  );
}

function SearchField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const { colors } = useTheme();
  return (
    <View className="mx-[20px] mb-sm h-[52px] flex-row items-center gap-[12px] rounded-full bg-surface pl-[18px] pr-[4px]">
      <Icon name="search" size={20} color={colors['text-muted']} />
      <TextInput
        accessibilityLabel={t.search}
        placeholder={t.placeholder}
        placeholderTextColor={colors['text-muted']}
        selectionColor={colors.primary}
        value={value}
        onChangeText={onChange}
        autoCorrect={false}
        returnKeyType="search"
        className="h-full flex-1 text-[16px] font-medium text-text"
      />
      {value !== '' && (
        <IconButton icon="close" label={t.clearSearch} onPress={() => onChange('')} />
      )}
    </View>
  );
}

type Props = {
  selected: string[];
  onPress: (area: string) => void;
  /** Adds a first row that means no area in particular. */
  onAny?: () => void;
  /** Lets people choose more than one, and no more than this. */
  max?: number;
  /** An area that makes no sense here, such as the one someone already lives in. */
  without?: string | null;
  /** How many places each area has. */
  counts?: Record<string, number>;
};

/** Two dropdowns: the city first, then one of its areas. */
export function PlaceSelect({ selected, onPress, onAny, max, without, counts }: Props) {
  const { cities, areas, areaName, areaOf, isError, refetch } = usePlaces();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [list, setList] = useState<'city' | 'area'>('area');
  const [cityId, setCityId] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const wantedCity = cityId ?? areaOf(selected[0])?.city;
  const city = cities.find(({ id }) => id === wantedCity) ?? cities[0];
  const inCity = areas.filter((area) => area.city === city?.id && area.id !== without);
  const many = max !== undefined;
  const full = many && selected.length >= max;
  const close = () => setOpen(false);

  function show(next: 'city' | 'area') {
    setQuery('');
    setList(next);
    setOpen(true);
  }

  const value = many
    ? t.chosen(selected.length)
    : selected[0]
      ? [areaName(selected[0]), areaOf(selected[0])?.knownAs].filter(Boolean).join(', ')
      : onAny
        ? t.anyArea
        : t.chooseArea;

  return (
    <View>
      <View className="overflow-hidden rounded-lg bg-surface">
        <Select
          icon="pin"
          label={t.city}
          value={city?.name ?? t.loading}
          onPress={() => show('city')}
        />
        <View className="ml-[52px] h-px bg-line" />
        <Select
          icon="map"
          label={many ? t.areas : t.area}
          value={value}
          onPress={() => show('area')}
        />
      </View>

      <Modal
        visible={open}
        animationType="slide"
        presentationStyle="pageSheet"
        allowSwipeDismissal
        onRequestClose={close}
      >
        <View
          className="flex-1 bg-background"
          style={{ paddingTop: Platform.OS === 'ios' ? 0 : insets.top }}
        >
          <View className="flex-row items-center justify-between px-[20px] pb-md pt-[20px]">
            <Txt variant="title" className="flex-1">
              {list === 'city' ? t.cityTitle : t.areaTitle(city?.name ?? '')}
            </Txt>
            <IconButton icon="close" label={strings.common.close} onPress={close} />
          </View>
          {areas.length === 0 ? (
            <View className="px-[20px]">
              {isError ? <ErrorMessage onRetry={refetch} /> : <Loading />}
            </View>
          ) : list === 'city' ? (
            cities.map((item) => (
              <Row
                key={item.id}
                badge={null}
                title={item.name}
                line={t.areaCount(areas.filter((area) => area.city === item.id).length)}
                chosen={item.id === city?.id}
                // The area is what comes next, so go straight on to it.
                onPress={() => {
                  setCityId(item.id);
                  show('area');
                }}
              />
            ))
          ) : (
            <>
              <SearchField value={query} onChange={setQuery} />
              <FlatList
                data={findAreas(inCity, query)}
                keyExtractor={(area) => area.id}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
                automaticallyAdjustKeyboardInsets
                initialNumToRender={14}
                contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
                ListHeaderComponent={
                  onAny && query === '' ? (
                    <Row
                      badge={null}
                      title={t.anyArea}
                      line={t.anyAreaBody(city?.name ?? '')}
                      chosen={selected.length === 0}
                      onPress={() => {
                        onAny();
                        close();
                      }}
                    />
                  ) : undefined
                }
                ListEmptyComponent={
                  <Txt variant="muted" className="px-[20px] pt-md">
                    {t.notFound}
                  </Txt>
                }
                renderItem={({ item }) => {
                  const chosen = selected.includes(item.id);
                  const away = distance(item, city);
                  return (
                    <Row
                      badge={item.number === null ? null : `${item.number}`}
                      title={item.name}
                      line={[areaLine(item, query), away !== null && t.awayShort(away)]
                        .filter(Boolean)
                        .join(' · ')}
                      count={counts?.[item.id]}
                      chosen={chosen}
                      resting={full && !chosen}
                      onPress={() => {
                        onPress(item.id);
                        if (!many) close();
                      }}
                    />
                  );
                }}
              />
              {many && (
                <View
                  className="bg-background px-[20px] pt-md"
                  style={{ paddingBottom: Math.max(insets.bottom, 16) }}
                >
                  <Button title={t.done(selected.length)} onPress={close} />
                </View>
              )}
            </>
          )}
        </View>
      </Modal>
    </View>
  );
}

/** Shows someone who is new in town where an area is and what is there. */
export function AreaCard({ id }: { id: string }) {
  const { areaOf, cities } = usePlaces();
  const area = areaOf(id);
  if (!area) return null;
  const away = distance(
    area,
    cities.find((city) => city.id === area.city),
  );
  return (
    <View className="gap-[12px]">
      {area.center && <CircleMap point={area.center} height={170} radius={900} zoom={0.075} />}
      <View className="gap-[2px]">
        {area.description !== '' && <Txt variant="strong">{area.description}</Txt>}
        <Txt variant="muted">{away === null ? t.noMap : t.away(away)}</Txt>
      </View>
    </View>
  );
}

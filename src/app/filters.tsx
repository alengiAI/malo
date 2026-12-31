import { useState, type ReactNode } from 'react';
import { Switch, View } from 'react-native';

import { Icon, isIcon } from '@/components/icon';
import { PressableScale } from '@/components/pressable-scale';
import { PriceCurve } from '@/components/price-curve';
import { goBack, Sheet } from '@/components/sheet';
import { Button, Chip, Segmented, Txt } from '@/components/ui';
import { useFilters } from '@/context/filters';
import { defaultFilters } from '@/data/filter-listings';
import { areaName, areas, propertyTypes } from '@/data/reference';
import { useListings } from '@/hooks/queries';
import { haptics } from '@/lib/haptics';
import { headlinePrice } from '@/lib/pricing';
import { strings } from '@/strings/en';
import { colors } from '@/theme/tokens';

const t = strings.filters;

const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <View className="gap-md">
    <Txt variant="subtitle">{title}</Txt>
    {children}
  </View>
);

export default function FiltersScreen() {
  const { filters, setFilters } = useFilters();
  const [draft, setDraft] = useState(filters);
  const { data: matches } = useListings(draft);
  const { data: everything } = useListings({ ...defaultFilters, mode: draft.mode });
  const prices = (everything ?? []).flatMap(
    (listing) => headlinePrice(listing.pricing, draft.mode)?.amount ?? [],
  );

  return (
    <Sheet
      title={strings.home.filters}
      footer={
        <View className="flex-row gap-sm">
          <Button
            title={t.clear}
            kind="outline"
            onPress={() => setDraft({ ...defaultFilters, mode: draft.mode })}
          />
          <Button
            title={t.show(matches?.length ?? 0)}
            disabled={!matches?.length}
            className="flex-1"
            onPress={() => {
              setFilters(draft);
              goBack();
            }}
          />
        </View>
      }
    >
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
        <View className="flex-row flex-wrap gap-[10px]">
          {propertyTypes.map((type) => {
            const selected = draft.propertyType === type;
            return (
              <PressableScale
                key={type}
                accessibilityRole="button"
                accessibilityLabel={strings.propertyTypes[type]}
                accessibilityState={{ selected }}
                onPress={() => {
                  haptics.select();
                  setDraft({ ...draft, propertyType: selected ? null : type });
                }}
                className={`h-[96px] w-[31%] justify-between rounded-md p-[14px] ${selected ? 'bg-ink' : 'bg-surface'}`}
              >
                <Icon
                  name={isIcon(type) ? type : 'home'}
                  size={28}
                  weight="duotone"
                  color={selected ? '#FFFFFF' : colors.text}
                />
                <Txt variant="caption" className={selected ? 'text-on-primary' : 'text-text'}>
                  {strings.propertyTypes[type]}
                </Txt>
              </PressableScale>
            );
          })}
        </View>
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
      <Group title={t.area}>
        <View className="flex-row flex-wrap gap-sm">
          {areas.map((area) => (
            <Chip
              key={area}
              label={areaName(area)}
              selected={draft.area === area}
              onPress={() => setDraft({ ...draft, area: draft.area === area ? null : area })}
            />
          ))}
        </View>
      </Group>
      <View className="flex-row items-center gap-md">
        <Icon name="verified" size={30} weight="duotone" />
        <View className="flex-1">
          <Txt variant="strong">{t.verified}</Txt>
          <Txt variant="muted">{t.verifiedBody}</Txt>
        </View>
        <Switch
          accessibilityLabel={t.verified}
          value={draft.verifiedOnly}
          onValueChange={(verifiedOnly) => setDraft({ ...draft, verifiedOnly })}
          trackColor={{ true: colors.primary, false: colors.border }}
          thumbColor={colors.background}
        />
      </View>
    </Sheet>
  );
}

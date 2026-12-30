import { useState } from 'react';
import { Switch, View } from 'react-native';

import { goBack, Sheet } from '@/components/sheet';
import { Button, Chip, Txt } from '@/components/ui';
import { useFilters } from '@/context/filters';
import { defaultFilters } from '@/data/filter-listings';
import { areaName, areas, propertyTypes } from '@/data/reference';
import { formatMoney } from '@/lib/pricing';
import { strings } from '@/strings/en';
import { colors } from '@/theme/tokens';

const PRICES = {
  stay: [50000, 75000, 100000, 200000],
  rent: [100000, 250000, 500000, 1000000, 2500000],
};

type Option<T> = { value: T; label: string };

function Options<T>(props: {
  title: string;
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <View className="gap-sm">
      <Txt variant="strong">{props.title}</Txt>
      <View className="flex-row flex-wrap gap-sm">
        {props.options.map(({ value, label }) => (
          <Chip
            key={label}
            label={label}
            selected={props.value === value}
            onPress={() => props.onChange(value)}
          />
        ))}
      </View>
    </View>
  );
}

export default function FiltersScreen() {
  const { filters, setFilters } = useFilters();
  const [draft, setDraft] = useState(filters);
  const { any } = strings.filters;

  return (
    <Sheet
      title={strings.filters.title}
      footer={
        <View className="flex-row gap-sm">
          <Button
            title={strings.filters.clear}
            kind="outline"
            onPress={() => setDraft({ ...defaultFilters, mode: draft.mode })}
          />
          <Button
            title={strings.filters.show}
            className="flex-1"
            onPress={() => {
              setFilters(draft);
              goBack();
            }}
          />
        </View>
      }
    >
      <Options
        title={strings.filters.area}
        options={[
          { value: null, label: strings.home.allAreas },
          ...areas.map((area) => ({ value: area as string | null, label: areaName(area) })),
        ]}
        value={draft.area}
        onChange={(area) => setDraft({ ...draft, area })}
      />
      <Options
        title={strings.filters.maxPrice[draft.mode]}
        options={[
          { value: null, label: any },
          ...PRICES[draft.mode].map((price) => ({
            value: price as number | null,
            label: strings.filters.upTo(formatMoney(price)),
          })),
        ]}
        value={draft.maxPrice}
        onChange={(maxPrice) => setDraft({ ...draft, maxPrice })}
      />
      <Options
        title={strings.filters.bedrooms}
        options={[0, 1, 2, 3, 4].map((count) => ({
          value: count,
          label: count === 0 ? any : `${count}+`,
        }))}
        value={draft.minBedrooms}
        onChange={(minBedrooms) => setDraft({ ...draft, minBedrooms })}
      />
      <Options
        title={strings.filters.type}
        options={[
          { value: null, label: any },
          ...propertyTypes.map((type) => ({
            value: type as string | null,
            label: strings.propertyTypes[type],
          })),
        ]}
        value={draft.propertyType}
        onChange={(propertyType) => setDraft({ ...draft, propertyType })}
      />
      <View className="flex-row items-center gap-md">
        <View className="flex-1">
          <Txt variant="strong">{strings.filters.verified}</Txt>
          <Txt variant="muted">{strings.filters.verifiedBody}</Txt>
        </View>
        <Switch
          accessibilityLabel={strings.filters.verified}
          value={draft.verifiedOnly}
          onValueChange={(verifiedOnly) => setDraft({ ...draft, verifiedOnly })}
          trackColor={{ true: colors.primary, false: colors.border }}
          thumbColor={colors.background}
        />
      </View>
    </Sheet>
  );
}

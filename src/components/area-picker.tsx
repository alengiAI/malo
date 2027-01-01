import { useState } from 'react';
import { TextInput, View } from 'react-native';

import { areaKnownAs, areaName, areas, findAreas, popularAreas } from '@/data/reference';
import { haptics } from '@/lib/haptics';
import { strings } from '@/strings/en';
import { useTheme } from '@/theme/theme';

import { Icon } from './icon';
import { PressableScale } from './pressable-scale';
import { Button, IconButton, Txt } from './ui';

const t = strings.areas;

/** What a screen reader says: the number people write, and the name they say. */
export const areaLabel = (id: string) => [areaName(id), areaKnownAs(id)].filter(Boolean).join(', ');

type SearchProps = { value: string; onChange: (value: string) => void };

export function AreaSearch({ value, onChange }: SearchProps) {
  const { colors } = useTheme();
  return (
    <View className="h-[52px] flex-row items-center gap-[12px] rounded-full bg-surface pl-[18px] pr-[4px]">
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
        className="h-full flex-1 font-medium text-[16px] text-text"
      />
      {value !== '' && (
        <IconButton icon="close" label={t.clearSearch} onPress={() => onChange('')} />
      )}
    </View>
  );
}

type PickerProps = {
  selected: string[];
  onPress: (id: string) => void;
  /** An area that makes no sense here, such as the one someone already lives in. */
  without?: string | null;
  /** How many can be chosen. The others rest once that many are. */
  max?: number;
};

export function AreaPicker({ selected, onPress, without, max }: PickerProps) {
  const { colors } = useTheme();
  const [query, setQuery] = useState('');
  const [all, setAll] = useState(false);
  const searching = query.trim() !== '';
  const full = max !== undefined && selected.length >= max;

  const shown = (searching || all ? findAreas(query) : areas).filter(
    (id) =>
      id !== without && (searching || all || popularAreas.includes(id) || selected.includes(id)),
  );

  return (
    <View className="gap-md">
      <AreaSearch value={query} onChange={setQuery} />
      {shown.length === 0 && <Txt variant="muted">{t.notFound}</Txt>}
      <View className="flex-row flex-wrap justify-between gap-y-[10px]">
        {shown.map((id) => {
          const chosen = selected.includes(id);
          const resting = full && !chosen;
          return (
            <PressableScale
              key={id}
              accessibilityRole="button"
              accessibilityLabel={areaLabel(id)}
              accessibilityState={{ selected: chosen, disabled: resting }}
              disabled={resting}
              onPress={() => {
                haptics.select();
                onPress(id);
              }}
              style={{ opacity: resting ? 0.45 : 1 }}
              className={`h-[66px] w-[48.6%] flex-row items-center gap-sm rounded-md px-[14px] ${chosen ? 'bg-primary' : 'bg-surface'}`}
            >
              <View className="flex-1">
                <Txt
                  variant="label"
                  numberOfLines={1}
                  className={chosen ? 'text-on-primary' : 'text-text'}
                >
                  {areaName(id)}
                </Txt>
                {areaKnownAs(id, query) !== '' && (
                  <Txt
                    variant="caption"
                    numberOfLines={1}
                    className={chosen ? 'text-on-primary' : 'text-text-muted'}
                  >
                    {areaKnownAs(id, query)}
                  </Txt>
                )}
              </View>
              {chosen && <Icon name="check" size={16} color={colors['on-primary']} />}
            </PressableScale>
          );
        })}
      </View>
      {!searching && (
        <Button
          title={all ? t.showFewer : t.showAll(areas.length)}
          kind="plain"
          onPress={() => setAll(!all)}
        />
      )}
    </View>
  );
}

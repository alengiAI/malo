import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { formatDay, monthGrid, monthTitle, shiftMonth } from '@/lib/dates';
import { strings } from '@/strings/en';

import { IconButton, Txt } from './ui';

export type DateRange = { from: string | null; to: string | null };
type Props = { value: DateRange; onChange: (range: DateRange) => void; minDate: string };

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

export function DateRangePicker({ value, onChange, minDate }: Props) {
  const firstMonth = `${minDate.slice(0, 7)}-01`;
  const [month, setMonth] = useState(firstMonth);
  const cells = monthGrid(month);

  function pick(day: string) {
    // Start again unless this day can end the stay that was just started.
    if (value.from && !value.to && day > value.from) onChange({ from: value.from, to: day });
    else onChange({ from: day, to: null });
  }

  return (
    <View className="gap-sm rounded-lg border border-border p-md">
      <View className="flex-row items-center justify-between">
        <IconButton
          icon="chevron-back"
          label={strings.request.previousMonth}
          disabled={month <= firstMonth}
          onPress={() => setMonth(shiftMonth(month, -1))}
        />
        <Txt variant="strong">{monthTitle(month)}</Txt>
        <IconButton
          icon="chevron-forward"
          label={strings.request.nextMonth}
          disabled={month >= shiftMonth(firstMonth, 11)}
          onPress={() => setMonth(shiftMonth(month, 1))}
        />
      </View>
      <View className="flex-row">
        {WEEKDAYS.map((day) => (
          <Txt key={day} variant="caption" className="flex-1 text-center">
            {day}
          </Txt>
        ))}
      </View>
      {Array.from({ length: cells.length / 7 }, (_, week) => (
        <View key={week} className="flex-row">
          {cells.slice(week * 7, week * 7 + 7).map((day, i) => {
            if (!day) return <View key={i} className="h-[44px] flex-1" />;
            const past = day < minDate;
            const edge = day === value.from || day === value.to;
            const inside = value.from && value.to && day > value.from && day < value.to;
            return (
              <Pressable
                key={day}
                accessibilityRole="button"
                accessibilityLabel={formatDay(day)}
                accessibilityState={{ disabled: past, selected: edge }}
                disabled={past}
                onPress={() => pick(day)}
                className={`h-[44px] flex-1 items-center justify-center ${edge ? 'rounded-md bg-primary' : inside ? 'bg-primary-soft' : ''}`}
              >
                <Txt
                  variant="label"
                  className={edge ? 'text-on-primary' : past ? 'text-text-muted opacity-40' : ''}
                >
                  {Number(day.slice(8))}
                </Txt>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeInLeft, FadeInRight } from 'react-native-reanimated';

import { formatDay, monthGrid, monthTitle, shiftMonth } from '@/lib/dates';
import { haptics } from '@/lib/haptics';
import { strings } from '@/strings/en';

import { IconButton, Txt } from './ui';

export type DateRange = { from: string | null; to: string | null };
type Props = { value: DateRange; onChange: (range: DateRange) => void; minDate: string };

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

type DayProps = { day: string; value: DateRange; minDate: string; onPick: (day: string) => void };

function Day({ day, value: { from, to }, minDate, onPick }: DayProps) {
  const past = day < minDate;
  const edge = day === from || day === to;
  const between = from && to && day > from && day < to;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={formatDay(day)}
      accessibilityState={{ disabled: past, selected: edge }}
      disabled={past}
      onPress={() => {
        haptics.select();
        onPick(day);
      }}
      className="h-[48px] flex-1 items-center justify-center"
    >
      {/* The band runs under the round ends, so the whole stay reads as one shape. */}
      {from && to && (between || edge) && (
        <View
          className={`absolute h-[44px] bg-primary-soft ${day === from ? 'left-1/2 right-0' : day === to ? 'left-0 right-1/2' : 'left-0 right-0'}`}
        />
      )}
      <View
        className={`h-[44px] w-[44px] items-center justify-center rounded-full ${edge ? 'bg-primary' : ''}`}
      >
        <Txt
          variant="strong"
          className={
            edge
              ? 'text-on-primary'
              : past
                ? 'text-text-muted line-through opacity-40'
                : 'text-text'
          }
        >
          {Number(day.slice(8))}
        </Txt>
      </View>
    </Pressable>
  );
}

export function DateRangePicker({ value, onChange, minDate }: Props) {
  const firstMonth = `${minDate.slice(0, 7)}-01`;
  const [{ month, forward }, setPage] = useState({ month: firstMonth, forward: true });
  const cells = monthGrid(month);
  const turn = (by: 1 | -1) => setPage({ month: shiftMonth(month, by), forward: by > 0 });

  function pick(day: string) {
    // Start again unless this day can end the stay that was just started.
    if (value.from && !value.to && day > value.from) onChange({ from: value.from, to: day });
    else onChange({ from: day, to: null });
  }

  return (
    <View className="gap-sm">
      <View className="flex-row items-center justify-between">
        <Txt variant="subtitle" accessibilityRole="text">
          {monthTitle(month)}
        </Txt>
        <View className="flex-row gap-sm">
          <IconButton
            icon="previous"
            label={strings.request.previousMonth}
            disabled={month <= firstMonth}
            onPress={() => turn(-1)}
          />
          <IconButton
            icon="next"
            label={strings.request.nextMonth}
            disabled={month >= shiftMonth(firstMonth, 11)}
            onPress={() => turn(1)}
          />
        </View>
      </View>
      <View className="flex-row pt-sm">
        {WEEKDAYS.map((day) => (
          <Txt key={day} variant="caption" className="flex-1 text-center">
            {day}
          </Txt>
        ))}
      </View>
      {/* Six rows of height, so the page does not jump between months. */}
      <Animated.View
        key={month}
        entering={(forward ? FadeInRight : FadeInLeft).duration(220)}
        style={{ height: 6 * 48 + 5 * 4, gap: 4 }}
      >
        {Array.from({ length: cells.length / 7 }, (_, week) => (
          <View key={week} className="flex-row">
            {cells
              .slice(week * 7, week * 7 + 7)
              .map((day, i) =>
                day ? (
                  <Day key={day} day={day} value={value} minDate={minDate} onPick={pick} />
                ) : (
                  <View key={i} className="h-[48px] flex-1" />
                ),
              )}
          </View>
        ))}
      </Animated.View>
    </View>
  );
}

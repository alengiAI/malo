import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, LinearTransition } from 'react-native-reanimated';

import { DateRangePicker, type DateRange } from '@/components/date-range-picker';
import { Icon } from '@/components/icon';
import { PressableScale } from '@/components/pressable-scale';
import { Sheet } from '@/components/sheet';
import { SuccessCheck } from '@/components/success-check';
import { Button, ErrorMessage, Loading, Stepper, Txt } from '@/components/ui';
import { useAuth } from '@/context/auth';
import { api } from '@/data/api';
import type { Listing, SearchMode, TimeSlot } from '@/data/types';
import { useAction, useListing, usePlaces } from '@/hooks/queries';
import { addDays, formatDate, nightsBetween, todayInMalawi } from '@/lib/dates';
import { haptics } from '@/lib/haptics';
import { formatMoney, stayTotal } from '@/lib/pricing';
import { strings } from '@/strings/en';
import { useTheme } from '@/theme/theme';

const t = strings.request;
const TIMES: TimeSlot[] = ['morning', 'afternoon', 'evening'];

const Summary = ({ listing }: { listing: Listing }) => {
  const { areaName } = usePlaces();
  const { colors } = useTheme();
  return (
    <View className="flex-row items-center gap-md">
      <Image
        source={listing.photos[0]}
        style={{ width: 64, height: 64, borderRadius: 16, backgroundColor: colors.surface }}
        contentFit="cover"
      />
      <View className="flex-1">
        <Txt variant="strong" numberOfLines={1}>
          {listing.title}
        </Txt>
        <Txt variant="muted">{areaName(listing.area)}</Txt>
      </View>
    </View>
  );
};

type SentProps = { listing: Listing; reference: string; when: string };

function Sent({ listing, reference, when }: SentProps) {
  return (
    <Sheet footer={<Button title={t.seeRequests} onPress={() => router.dismissTo('/requests')} />}>
      <View className="gap-lg pt-lg">
        <SuccessCheck />
        <Animated.View entering={FadeInDown.delay(260)} className="gap-sm">
          <Txt variant="display">{t.sentTitle}</Txt>
          <Txt className="text-text-muted">{t.sentBody(reference)}</Txt>
        </Animated.View>
        <Animated.View
          entering={FadeInDown.delay(380)}
          className="gap-md rounded-lg bg-surface p-[18px]"
        >
          <Summary listing={listing} />
          <Txt variant="strong">{when}</Txt>
        </Animated.View>
      </View>
    </Sheet>
  );
}

/** Sends the request, or asks the person to sign in first and keeps what they entered. */
function useSend(action: () => Promise<string>) {
  const { userId } = useAuth();
  const { mutate, data, error, isPending } = useAction(action);
  return {
    send: () => (userId ? mutate(undefined) : router.push('/sign-in')),
    reference: data,
    error: error?.message,
    isPending,
  };
}

function Footer({ error, children }: { error?: string; children: ReactNode }) {
  return (
    <View className="gap-[12px]">
      {error && <Txt variant="error">{error}</Txt>}
      {children}
      <Txt variant="caption" className="text-center">
        {t.estimateNote}
      </Txt>
    </View>
  );
}

function StayRequest({ listing }: { listing: Listing }) {
  const [range, setRange] = useState<DateRange>({ from: null, to: null });
  const [guests, setGuests] = useState(1);
  const nights = range.from && range.to ? nightsBetween(range.from, range.to) : 0;
  const total = stayTotal(listing.pricing, nights);
  const when = [range.from, range.to].flatMap((day) => (day ? formatDate(day) : [])).join(' – ');
  const { send, reference, error, isPending } = useSend(() =>
    api.requestBooking({
      listingId: listing.id,
      checkIn: range.from!,
      checkOut: range.to!,
      guests,
    }),
  );

  if (reference) return <Sent listing={listing} reference={reference} when={when} />;

  return (
    <Sheet
      title={t.whenStay}
      footer={
        <Footer error={error}>
          <View className="min-h-[48px] flex-row items-center justify-between">
            <View>
              <Txt variant="strong">{when || t.pickDates}</Txt>
              {nights > 0 && <Txt variant="caption">{t.nights(nights)}</Txt>}
            </View>
            {total !== null && (
              <Animated.View key={total} entering={FadeIn.duration(200)} className="items-end">
                <Txt variant="title" accessibilityRole="text">
                  {formatMoney(total)}
                </Txt>
                <Txt variant="caption">{t.estimate}</Txt>
              </Animated.View>
            )}
          </View>
          <Button title={t.send} disabled={nights < 1} loading={isPending} onPress={send} />
        </Footer>
      }
    >
      <Summary listing={listing} />
      <Stepper
        label={t.guests}
        note={listing.maxGuests ? t.maxGuests(listing.maxGuests) : undefined}
        value={guests}
        min={1}
        max={listing.maxGuests ?? 50}
        onChange={setGuests}
        fewer={t.fewer}
        more={t.more}
      />
      <DateRangePicker value={range} onChange={setRange} minDate={todayInMalawi()} />
    </Sheet>
  );
}

function ViewingRequest({ listing }: { listing: Listing }) {
  const { colors } = useTheme();
  // Starting tomorrow gives the host time to answer.
  const [days] = useState(() =>
    Array.from({ length: 14 }, (_, i) => addDays(todayInMalawi(), i + 1)),
  );
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<TimeSlot | null>(null);
  const { send, reference, error, isPending } = useSend(() =>
    api.requestViewing({ listingId: listing.id, date: date!, time: time! }),
  );
  const when = [date && formatDate(date), time && t.times[time].toLowerCase()]
    .filter(Boolean)
    .join(', ');

  if (reference) return <Sent listing={listing} reference={reference} when={when} />;

  const fee = listing.pricing.viewingFee;
  return (
    <Sheet
      title={t.whenViewing}
      footer={
        <Footer error={error}>
          <Button title={t.send} disabled={!date || !time} loading={isPending} onPress={send} />
        </Footer>
      }
    >
      <Summary listing={listing} />
      <View className="gap-md">
        <Txt variant="subtitle">{t.day}</Txt>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="-mx-[20px]"
          contentContainerStyle={{ gap: 10, paddingHorizontal: 20 }}
        >
          {days.map((day) => {
            const [weekday, number, month] = formatDate(day).split(' ');
            const selected = date === day;
            return (
              <PressableScale
                key={day}
                accessibilityRole="button"
                accessibilityLabel={formatDate(day)}
                accessibilityState={{ selected }}
                onPress={() => {
                  haptics.select();
                  setDate(day);
                }}
                className={`h-[104px] w-[74px] items-center justify-center rounded-lg ${selected ? 'bg-primary' : 'bg-surface'}`}
              >
                <Txt variant="caption" className={selected ? 'text-on-primary' : 'text-text-muted'}>
                  {weekday}
                </Txt>
                <Txt
                  variant="title"
                  accessibilityRole="text"
                  className={selected ? 'text-on-primary' : 'text-text'}
                >
                  {number}
                </Txt>
                <Txt variant="caption" className={selected ? 'text-on-primary' : 'text-text-muted'}>
                  {month}
                </Txt>
              </PressableScale>
            );
          })}
        </ScrollView>
      </View>
      <Animated.View layout={LinearTransition} className="gap-md">
        <Txt variant="subtitle">{t.time}</Txt>
        <View className="flex-row gap-[10px]">
          {TIMES.map((slot) => {
            const selected = time === slot;
            return (
              <PressableScale
                key={slot}
                accessibilityRole="button"
                accessibilityLabel={t.times[slot]}
                accessibilityState={{ selected }}
                onPress={() => {
                  haptics.select();
                  setTime(slot);
                }}
                className={`h-[104px] flex-1 justify-between rounded-lg p-[14px] ${selected ? 'bg-primary' : 'bg-surface'}`}
              >
                <Icon name={slot} size={24} color={selected ? '#FFFFFF' : colors.tint} />
                <Txt variant="label" className={selected ? 'text-on-primary' : 'text-text'}>
                  {t.times[slot]}
                </Txt>
              </PressableScale>
            );
          })}
        </View>
      </Animated.View>
      <Txt variant="muted">{fee > 0 ? t.viewingNote(formatMoney(fee)) : t.noViewingFee}</Txt>
    </Sheet>
  );
}

export default function RequestScreen() {
  const { id, mode } = useLocalSearchParams<{ id: string; mode: SearchMode }>();
  const { data: listing, isPending, refetch } = useListing(id);

  if (!listing) {
    return (
      <Sheet title={mode === 'rent' ? t.whenViewing : t.whenStay}>
        {isPending ? <Loading /> : <ErrorMessage onRetry={refetch} />}
      </Sheet>
    );
  }
  return mode === 'rent' ? <ViewingRequest listing={listing} /> : <StayRequest listing={listing} />;
}

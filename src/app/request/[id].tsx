import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { DateRangePicker, type DateRange } from '@/components/date-range-picker';
import { Sheet } from '@/components/sheet';
import { Button, Chip, ErrorMessage, IconButton, Loading, Message, Txt } from '@/components/ui';
import { useAuth } from '@/context/auth';
import { api } from '@/data/api';
import type { Listing, SearchMode, TimeSlot } from '@/data/types';
import { useAction, useListing } from '@/hooks/queries';
import { addDays, formatDate, nightsBetween, todayInMalawi } from '@/lib/dates';
import { formatMoney, stayTotal } from '@/lib/pricing';
import { strings } from '@/strings/en';

const t = strings.request;
const TIMES: TimeSlot[] = ['morning', 'afternoon', 'evening'];

function Sent({ title, reference }: { title: string; reference: string }) {
  return (
    <Sheet title={title}>
      <Message icon="checkmark-circle-outline" title={t.sentTitle} body={t.sentBody(reference)}>
        <Button title={t.seeRequests} onPress={() => router.dismissTo('/requests')} />
      </Message>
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

const DateBox = ({ label, date }: { label: string; date: string | null }) => (
  <View className="flex-1 rounded-md border border-border p-md">
    <Txt variant="caption">{label}</Txt>
    <Txt variant="strong">{date ? formatDate(date) : t.addDate}</Txt>
  </View>
);

function StayRequest({ listing }: { listing: Listing }) {
  const [range, setRange] = useState<DateRange>({ from: null, to: null });
  const [guests, setGuests] = useState(1);
  const nights = range.from && range.to ? nightsBetween(range.from, range.to) : 0;
  const total = stayTotal(listing.pricing, nights);
  const { send, reference, error, isPending } = useSend(() =>
    api.requestBooking({
      listingId: listing.id,
      checkIn: range.from!,
      checkOut: range.to!,
      guests,
    }),
  );

  if (reference) return <Sent title={t.stayTitle} reference={reference} />;

  return (
    <Sheet
      title={t.stayTitle}
      footer={
        <View className="gap-sm">
          {error && <Txt variant="error">{error}</Txt>}
          {total !== null && (
            <View className="flex-row items-center justify-between">
              <Txt variant="muted">
                {t.estimate}, {t.nights(nights)}
              </Txt>
              <Txt variant="subtitle" accessibilityRole="text">
                {formatMoney(total)}
              </Txt>
            </View>
          )}
          <Button title={t.send} disabled={nights < 1} loading={isPending} onPress={send} />
          <Txt variant="caption" className="text-center">
            {t.estimateNote}
          </Txt>
        </View>
      }
    >
      <Txt variant="strong">{listing.title}</Txt>
      <View className="flex-row gap-sm">
        <DateBox label={t.checkIn} date={range.from} />
        <DateBox label={t.checkOut} date={range.to} />
      </View>
      <DateRangePicker value={range} onChange={setRange} minDate={todayInMalawi()} />
      <View className="flex-row items-center justify-between">
        <Txt variant="strong">{t.guests}</Txt>
        <View className="flex-row items-center gap-md">
          <IconButton
            icon="remove-circle-outline"
            label={t.fewer}
            disabled={guests <= 1}
            onPress={() => setGuests(guests - 1)}
          />
          <Txt variant="strong">{guests}</Txt>
          <IconButton
            icon="add-circle-outline"
            label={t.more}
            disabled={guests >= (listing.maxGuests ?? 50)}
            onPress={() => setGuests(guests + 1)}
          />
        </View>
      </View>
    </Sheet>
  );
}

function ViewingRequest({ listing }: { listing: Listing }) {
  // Starting tomorrow gives the host time to answer.
  const [days] = useState(() =>
    Array.from({ length: 14 }, (_, i) => addDays(todayInMalawi(), i + 1)),
  );
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<TimeSlot | null>(null);
  const { send, reference, error, isPending } = useSend(() =>
    api.requestViewing({ listingId: listing.id, date: date!, time: time! }),
  );

  if (reference) return <Sent title={t.viewingTitle} reference={reference} />;

  const fee = listing.pricing.viewingFee;
  return (
    <Sheet
      title={t.viewingTitle}
      footer={
        <View className="gap-sm">
          {error && <Txt variant="error">{error}</Txt>}
          <Button title={t.send} disabled={!date || !time} loading={isPending} onPress={send} />
          <Txt variant="caption" className="text-center">
            {t.estimateNote}
          </Txt>
        </View>
      }
    >
      <Txt variant="strong">{listing.title}</Txt>
      <View className="gap-sm">
        <Txt variant="strong">{t.day}</Txt>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="-mx-md"
          contentContainerClassName="gap-sm px-md"
        >
          {days.map((day) => (
            <Chip
              key={day}
              label={formatDate(day)}
              selected={date === day}
              onPress={() => setDate(day)}
            />
          ))}
        </ScrollView>
      </View>
      <View className="gap-sm">
        <Txt variant="strong">{t.time}</Txt>
        <View className="flex-row flex-wrap gap-sm">
          {TIMES.map((slot) => (
            <Chip
              key={slot}
              label={t.times[slot]}
              selected={time === slot}
              onPress={() => setTime(slot)}
            />
          ))}
        </View>
      </View>
      <Txt variant="muted">{fee > 0 ? t.viewingNote(formatMoney(fee)) : t.noViewingFee}</Txt>
    </Sheet>
  );
}

export default function RequestScreen() {
  const { id, mode } = useLocalSearchParams<{ id: string; mode: SearchMode }>();
  const { data: listing, isPending, refetch } = useListing(id);
  const title = mode === 'rent' ? t.viewingTitle : t.stayTitle;

  if (!listing) {
    return (
      <Sheet title={title}>{isPending ? <Loading /> : <ErrorMessage onRetry={refetch} />}</Sheet>
    );
  }
  return mode === 'rent' ? <ViewingRequest listing={listing} /> : <StayRequest listing={listing} />;
}

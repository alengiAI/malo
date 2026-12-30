import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Alert, Pressable, View } from 'react-native';

import { Screen } from '@/components/screen';
import { SignedOut } from '@/components/signed-out';
import { Button, ErrorMessage, Loading, Message, Txt } from '@/components/ui';
import { useAuth } from '@/context/auth';
import { api } from '@/data/api';
import type { MaloRequest, RequestStatus } from '@/data/types';
import { useAction, useRequests } from '@/hooks/queries';
import { formatDate } from '@/lib/dates';
import { formatMoney } from '@/lib/pricing';
import { strings } from '@/strings/en';

const t = strings.requests;

const statusStyle: Record<RequestStatus, [box: string, text: string]> = {
  pending: ['bg-warning-soft', 'text-warning'],
  accepted: ['bg-success-soft', 'text-success'],
  rejected: ['bg-danger-soft', 'text-danger'],
  rescheduled: ['bg-info-soft', 'text-info'],
  cancelled: ['bg-neutral-soft', 'text-neutral'],
  completed: ['bg-success-soft', 'text-success'],
};

const OPEN: RequestStatus[] = ['pending', 'accepted', 'rescheduled'];

function RequestCard({ request }: { request: MaloRequest }) {
  const cancel = useAction(() => api.cancelRequest(request.id));
  const [box, text] = statusStyle[request.status];
  const booking = request.kind === 'booking';

  const confirmCancel = () =>
    Alert.alert(t.cancelTitle, undefined, [
      { text: t.cancelKeep, style: 'cancel' },
      { text: t.cancel, style: 'destructive', onPress: () => cancel.mutate(undefined) },
    ]);

  return (
    <View className="gap-md rounded-lg border border-border p-md">
      <Pressable
        accessibilityRole="button"
        className="flex-row gap-md active:opacity-70"
        onPress={() =>
          router.push({
            pathname: '/listing/[id]',
            params: { id: request.listingId, mode: booking ? 'stay' : 'rent' },
          })
        }
      >
        <Image
          source={request.photo}
          style={{ width: 76, height: 76, borderRadius: 12 }}
          contentFit="cover"
        />
        <View className="flex-1 gap-[2px]">
          <Txt variant="caption">
            {booking ? t.booking : t.viewing} · {request.reference}
          </Txt>
          <Txt variant="strong" numberOfLines={1}>
            {request.listingTitle}
          </Txt>
          <Txt variant="muted">
            {request.kind === 'booking'
              ? `${formatDate(request.checkIn)} – ${formatDate(request.checkOut)}`
              : `${formatDate(request.date)}, ${strings.request.times[request.time].toLowerCase()}`}
          </Txt>
          {request.kind === 'booking' && (
            <Txt variant="label">{formatMoney(request.quotedTotal)}</Txt>
          )}
        </View>
      </Pressable>
      <View className="min-h-[36px] flex-row items-center justify-between">
        <View className={`rounded-full px-sm py-xs ${box}`}>
          <Txt variant="caption" className={text}>
            {t.status[request.status]}
          </Txt>
        </View>
        {OPEN.includes(request.status) && (
          <Button
            title={t.cancel}
            kind="danger"
            className="px-sm"
            loading={cancel.isPending}
            onPress={confirmCancel}
          />
        )}
      </View>
      {cancel.isError && <Txt variant="error">{strings.common.errorBody}</Txt>}
    </View>
  );
}

export default function RequestsScreen() {
  const { userId } = useAuth();
  const { data, isPending, isError, refetch } = useRequests();

  return (
    <Screen title={t.title}>
      {!userId ? (
        <SignedOut icon="calendar-outline" title={t.emptyTitle} body={t.signedOut} />
      ) : isPending ? (
        <Loading />
      ) : isError ? (
        <ErrorMessage onRetry={refetch} />
      ) : data.length === 0 ? (
        <Message icon="calendar-outline" title={t.emptyTitle} body={t.emptyBody} />
      ) : (
        <View className="gap-md">
          {data.map((request) => (
            <RequestCard key={request.id} request={request} />
          ))}
        </View>
      )}
    </Screen>
  );
}

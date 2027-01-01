import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';
import { toast } from 'sonner-native';

import { PressableScale } from '@/components/pressable-scale';
import { Screen } from '@/components/screen';
import { Showcase } from '@/components/showcase';
import { SignedOut } from '@/components/signed-out';
import { Button, ErrorMessage, Loading, Segmented, Txt } from '@/components/ui';
import { useAuth } from '@/context/auth';
import { api } from '@/data/api';
import type { MaloRequest, RequestStatus } from '@/data/types';
import { useAction, useRequests } from '@/hooks/queries';
import { formatDate } from '@/lib/dates';
import { formatMoney } from '@/lib/pricing';
import { strings } from '@/strings/en';
import { useTheme } from '@/theme/theme';

const t = strings.requests;
const OPEN: RequestStatus[] = ['pending', 'accepted', 'rescheduled'];

const statusStyle: Record<RequestStatus, [box: string, text: string]> = {
  pending: ['bg-warning-soft', 'text-warning'],
  accepted: ['bg-success-soft', 'text-success'],
  rejected: ['bg-danger-soft', 'text-danger'],
  rescheduled: ['bg-info-soft', 'text-info'],
  cancelled: ['bg-neutral-soft', 'text-neutral'],
  completed: ['bg-success-soft', 'text-success'],
};

/** Sent, host replies, confirmed. */
function Progress({ status }: { status: RequestStatus }) {
  const reached = status === 'accepted' ? 3 : status === 'rescheduled' ? 2 : 1;
  return (
    <View className="flex-row gap-[6px]">
      {t.steps.map((step, i) => (
        <View key={step} className="flex-1 gap-[7px]">
          <View className={`h-[5px] rounded-full ${i < reached ? 'bg-primary' : 'bg-border'}`} />
          <Txt variant="caption" className={i < reached ? 'text-text' : 'text-text-muted'}>
            {step}
          </Txt>
        </View>
      ))}
    </View>
  );
}

function RequestCard({ request }: { request: MaloRequest }) {
  const { colors, shadows } = useTheme();
  const cancel = useAction(async () => {
    await api.cancelRequest(request.id);
    toast(t.cancelled);
  });
  const [box, text] = statusStyle[request.status];
  const booking = request.kind === 'booking';
  const open = OPEN.includes(request.status);

  const confirmCancel = () =>
    Alert.alert(t.cancelTitle, undefined, [
      { text: t.cancelKeep, style: 'cancel' },
      { text: t.cancel, style: 'destructive', onPress: () => cancel.mutate(undefined) },
    ]);

  return (
    <View style={{ boxShadow: shadows.card }} className="rounded-lg bg-card">
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={request.listingTitle}
        scaleTo={0.98}
        onPress={() =>
          router.push({
            pathname: '/listing/[id]',
            params: { id: request.listingId, mode: booking ? 'stay' : 'rent' },
          })
        }
      >
        <Image
          source={request.photo}
          style={{
            width: '100%',
            height: 168,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            backgroundColor: colors.surface,
          }}
          contentFit="cover"
          transition={220}
        />
        <View className={`absolute left-[14px] top-[14px] rounded-full px-[13px] py-[6px] ${box}`}>
          <Txt variant="caption" className={text}>
            {t.status[request.status]}
          </Txt>
        </View>
        <View className="gap-[3px] px-[18px] pt-[16px]">
          <Txt variant="caption">
            {booking ? t.booking : t.viewing} {request.reference}
          </Txt>
          <Txt variant="subtitle" accessibilityRole="text" numberOfLines={1}>
            {request.listingTitle}
          </Txt>
          <Txt variant="muted">
            {request.kind === 'booking'
              ? `${formatDate(request.checkIn)} – ${formatDate(request.checkOut)} · ${formatMoney(request.quotedTotal)}`
              : `${formatDate(request.date)}, ${strings.request.times[request.time].toLowerCase()}`}
          </Txt>
        </View>
      </PressableScale>
      <View className="gap-sm px-[18px] pb-[10px] pt-[18px]">
        {open && <Progress status={request.status} />}
        {cancel.isError && <Txt variant="error">{strings.common.errorBody}</Txt>}
        {open && (
          <Button
            title={t.cancel}
            kind="danger"
            loading={cancel.isPending}
            onPress={confirmCancel}
          />
        )}
      </View>
    </View>
  );
}

function RequestList({ requests }: { requests: MaloRequest[] }) {
  const [tab, setTab] = useState<'open' | 'past'>('open');
  const shown = requests.filter((item) => OPEN.includes(item.status) === (tab === 'open'));
  return (
    <View className="gap-lg">
      <Segmented
        value={tab}
        onChange={setTab}
        options={[
          { value: 'open', label: t.open },
          { value: 'past', label: t.past },
        ]}
      />
      {shown.length === 0 && <Txt variant="muted">{tab === 'open' ? t.noOpen : t.noPast}</Txt>}
      {shown.map((request, i) => (
        <Animated.View
          key={request.id}
          entering={FadeInDown.delay(i * 60)}
          layout={LinearTransition}
        >
          <RequestCard request={request} />
        </Animated.View>
      ))}
    </View>
  );
}

export default function RequestsScreen() {
  const { userId } = useAuth();
  const { data, isPending, isError, refetch } = useRequests();

  return (
    <Screen title={t.title}>
      {!userId ? (
        <SignedOut title={t.signedOutTitle} body={t.signedOut} />
      ) : isPending ? (
        <Loading />
      ) : isError ? (
        <ErrorMessage onRetry={refetch} />
      ) : data.length === 0 ? (
        <Showcase
          title={t.emptyTitle}
          body={t.emptyBody}
          action={{ title: strings.saved.browse, onPress: () => router.navigate('/') }}
        />
      ) : (
        <RequestList requests={data} />
      )}
    </Screen>
  );
}

import { router } from 'expo-router';
import { Alert, View } from 'react-native';
import Animated, { LinearTransition } from 'react-native-reanimated';

import { api } from '@/data/api';
import type { SwapHome, SwapProposal } from '@/data/types';
import { useAction } from '@/hooks/queries';
import { openContact } from '@/lib/contact';
import { haptics } from '@/lib/haptics';
import { strings } from '@/strings/en';
import { useTheme } from '@/theme/theme';

import { PressableScale } from './pressable-scale';
import { SwapPair } from './swap-pair';
import { Button, Txt } from './ui';

const t = strings.swap;

const statusStyle: Record<SwapProposal['status'], [box: string, text: string]> = {
  pending: ['bg-warning-soft', 'text-warning'],
  accepted: ['bg-success-soft', 'text-success'],
  rejected: ['bg-neutral-soft', 'text-neutral'],
  cancelled: ['bg-neutral-soft', 'text-neutral'],
  completed: ['bg-success-soft', 'text-success'],
};

const reached = { pending: 1, accepted: 2, completed: 3, rejected: 0, cancelled: 0 };

function Steps({ status }: { status: SwapProposal['status'] }) {
  if (reached[status] === 0) return null;
  return (
    <View className="flex-row gap-[6px]">
      {t.steps.map((step, i) => {
        const done = i < reached[status];
        return (
          <View key={step} className="flex-1 gap-[7px]">
            <View className={`h-[5px] rounded-full ${done ? 'bg-primary' : 'bg-border'}`} />
            <Txt variant="caption" className={done ? 'text-text' : 'text-text-muted'}>
              {step}
            </Txt>
          </View>
        );
      })}
    </View>
  );
}

/** One conversation between two homes, with whatever this person can do next. */
export function SwapProposalCard({ proposal, mine }: { proposal: SwapProposal; mine: SwapHome }) {
  const { colors, shadows } = useTheme();
  const { id, status, direction, theirs, message, iConfirmed, theyConfirmed } = proposal;
  const action = useAction((run: () => Promise<void>) => run());
  const received = direction === 'received';
  const [box, text] = statusStyle[status];
  const statusText = received && status === 'pending' ? t.yourTurn : t.status[status];

  const answer = (accept: boolean) => {
    if (accept) haptics.success();
    action.mutate(() => api.answerSwap(id, accept));
  };
  const stop = () =>
    Alert.alert(t.walkAwayTitle, undefined, [
      { text: t.keep, style: 'cancel' },
      {
        text: status === 'pending' ? t.takeBack : t.walkAway,
        style: 'destructive',
        onPress: () => action.mutate(() => api.cancelSwap(id)),
      },
    ]);
  const confirm = () =>
    Alert.alert(t.confirmTitle, t.confirmBody, [
      { text: t.notYet, style: 'cancel' },
      {
        text: t.confirmYes,
        onPress: () => {
          haptics.success();
          action.mutate(() => api.confirmSwap(id));
        },
      },
    ]);
  const talk = (method: 'whatsapp' | 'call') =>
    openContact(method, () => api.getSwapContact(id), {
      message: t.whatsappMessage(proposal.reference),
      missing: api.isSample ? t.contactSample : t.contactUnavailable,
    });

  return (
    <Animated.View
      layout={LinearTransition}
      style={{ boxShadow: shadows.card, borderRadius: 28, backgroundColor: colors.card }}
    >
      <View className="gap-[18px] p-[12px] pb-[18px]">
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={`${received ? t.received : t.sent}, ${statusText}`}
          scaleTo={0.98}
          onPress={() => router.push({ pathname: '/swap/[id]', params: { id: theirs.id } })}
        >
          <SwapPair mine={mine} theirs={theirs} height={150} />
        </PressableScale>
        <View className="gap-[16px] px-[8px]">
          <View className="gap-[8px]">
            <View className={`self-start rounded-full px-[12px] py-[5px] ${box}`}>
              <Txt variant="caption" className={text}>
                {statusText}
              </Txt>
            </View>
            <Txt variant="subtitle" accessibilityRole="text">
              {received ? t.received : t.sent}
            </Txt>
            {message !== '' && <Txt variant="muted">“{message}”</Txt>}
          </View>
          <Steps status={status} />
          {status === 'accepted' && (
            <Txt variant="muted">
              {iConfirmed ? t.waitingForThem : theyConfirmed ? t.theyConfirmed : t.talk}
            </Txt>
          )}
          {status === 'completed' && <Txt variant="muted">{t.completed}</Txt>}
          {action.isError && <Txt variant="error">{action.error.message}</Txt>}
          {status === 'pending' && received && (
            <View className="flex-row gap-sm">
              <Button
                title={t.decline}
                kind="outline"
                className="flex-1 px-md"
                disabled={action.isPending}
                onPress={() => answer(false)}
              />
              <Button
                title={t.accept}
                className="flex-1 px-md"
                loading={action.isPending}
                onPress={() => answer(true)}
              />
            </View>
          )}
          {(status === 'accepted' || status === 'completed') && (
            <View className="flex-row gap-sm">
              <Button
                title={strings.listing.whatsapp}
                icon="whatsapp"
                kind="outline"
                className="flex-1 px-md"
                onPress={() => talk('whatsapp')}
              />
              <Button
                title={strings.listing.call}
                icon="phone"
                kind="outline"
                className="flex-1 px-md"
                onPress={() => talk('call')}
              />
            </View>
          )}
          {status === 'accepted' && !iConfirmed && (
            <Button
              title={t.confirm}
              icon="handshake"
              loading={action.isPending}
              onPress={confirm}
            />
          )}
          {(status === 'accepted' || (status === 'pending' && !received)) && (
            <Button
              title={status === 'pending' ? t.takeBack : t.walkAway}
              kind="danger"
              className="-my-[10px]"
              onPress={stop}
            />
          )}
        </View>
      </View>
    </Animated.View>
  );
}

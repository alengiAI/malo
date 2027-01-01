import { Image } from 'expo-image';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Icon } from '@/components/icon';
import { PressableScale } from '@/components/pressable-scale';
import { Screen } from '@/components/screen';
import { SwapCard, swapTitle } from '@/components/swap-card';
import { SwapPair } from '@/components/swap-pair';
import { SwapProposalCard } from '@/components/swap-proposal';
import { Button, ErrorMessage, Loading, Txt } from '@/components/ui';
import { useAuth } from '@/context/auth';
import { api } from '@/data/api';
import type { SwapHome } from '@/data/types';
import {
  useAction,
  useMySwapHome,
  useMySwapNote,
  useSwapHomes,
  useSwapProposals,
  usePlaces,
} from '@/hooks/queries';
import { groupSwaps } from '@/lib/swap';
import { strings } from '@/strings/en';
import { useTheme } from '@/theme/theme';

const t = strings.swap;

function Group({ title, body, children }: { title: string; body?: string; children: ReactNode }) {
  return (
    <View className="gap-md pt-md">
      <View className="gap-[2px]">
        <Txt variant="subtitle">{title}</Txt>
        {body && <Txt variant="muted">{body}</Txt>}
      </View>
      {children}
    </View>
  );
}

type CardsProps = { homes: SwapHome[]; myArea?: string; match?: boolean };

const Cards = ({ homes, myArea, match }: CardsProps) => (
  <View className="gap-lg">
    {homes.map((home, i) => (
      <Animated.View key={home.id} entering={FadeInDown.delay(Math.min(i, 4) * 60)}>
        <SwapCard home={home} myArea={myArea} match={match} />
      </Animated.View>
    ))}
  </View>
);

/** For people who have not listed a home yet: what a swap is, then real homes. */
function Intro({ homes }: { homes: SwapHome[] }) {
  const { colors } = useTheme();
  // Two homes that want each other's area say more than an explanation.
  const first = homes.find((home) =>
    homes.some((o) => o.wantedAreas.includes(home.area) && home.wantedAreas.includes(o.area)),
  );
  const second = homes.find(
    (home) =>
      first && home.wantedAreas.includes(first.area) && first.wantedAreas.includes(home.area),
  );
  return (
    <View className="gap-lg">
      {first && second && (
        <SwapPair mine={second} theirs={first} height={208} labels={[t.leaving, t.leaving]} />
      )}
      <View className="gap-sm">
        <Txt variant="title">{t.introTitle}</Txt>
        <Txt className="text-text-muted">{t.introBody}</Txt>
      </View>
      <Button title={t.list} icon="plus" onPress={() => router.push('/swap/edit')} />
      <View className="gap-[18px] pt-sm">
        {t.how.map((step) => (
          <View key={step.title} className="flex-row items-center gap-md">
            <Icon name={step.icon} size={24} color={colors.tint} />
            <View className="flex-1">
              <Txt variant="strong">{step.title}</Txt>
              <Txt variant="muted">{step.body}</Txt>
            </View>
          </View>
        ))}
      </View>
      {homes.length > 0 ? (
        <Group title={t.open} body={api.isSample ? t.sampleNotice : t.openBody}>
          <Cards homes={homes} />
        </Group>
      ) : (
        <Txt variant="muted">{t.empty}</Txt>
      )}
    </View>
  );
}

function MyHome({ home }: { home: SwapHome }) {
  const { areaName } = usePlaces();
  const { colors, shadows } = useTheme();
  const pause = useAction(() => api.setSwapPaused(home.status === 'approved'));
  const { data: note } = useMySwapNote(home.status === 'rejected');
  const canPause = home.status === 'approved' || home.status === 'paused';
  return (
    <View style={{ boxShadow: shadows.card }} className="gap-[14px] rounded-lg bg-card p-[14px]">
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={t.edit}
        scaleTo={0.98}
        onPress={() => router.push('/swap/edit')}
        className="flex-row items-center gap-[14px]"
      >
        {home.photos[0] ? (
          <Image
            source={home.photos[0]}
            style={{ width: 68, height: 68, borderRadius: 16, backgroundColor: colors.surface }}
            contentFit="cover"
          />
        ) : (
          <View className="h-[68px] w-[68px] items-center justify-center rounded-md bg-surface">
            <Icon name="home" size={26} color={colors.tint} />
          </View>
        )}
        <View className="flex-1 gap-[2px]">
          <Txt variant="strong" numberOfLines={1}>
            {swapTitle(home, areaName)}
          </Txt>
          <Txt variant="muted" numberOfLines={2}>
            {t.lookingIn(home.wantedAreas.map(areaName).join(', '))}
          </Txt>
        </View>
        <Icon name="edit" size={22} color={colors['text-muted']} />
      </PressableScale>
      <View className="flex-row items-center gap-[10px] border-t border-border pt-[12px]">
        <View
          className={`h-[9px] w-[9px] rounded-full ${home.status === 'approved' ? 'bg-success' : 'bg-accent'}`}
        />
        <Txt variant="caption" className="flex-1">
          {t.mine[home.status]}
        </Txt>
        {canPause && (
          <PressableScale
            accessibilityRole="button"
            disabled={pause.isPending}
            hitSlop={14}
            onPress={() => pause.mutate(undefined)}
          >
            <Txt variant="label" className="text-tint">
              {home.status === 'approved' ? t.pause : t.resume}
            </Txt>
          </PressableScale>
        )}
      </View>
      {home.status === 'rejected' && note ? (
        <Txt variant="label" className="rounded-md bg-warning-soft p-[14px]">
          {t.reason(note)}
        </Txt>
      ) : null}
    </View>
  );
}

function Matches({ mine, homes }: { mine: SwapHome; homes: SwapHome[] }) {
  const { data: proposals = [] } = useSwapProposals();
  const active = proposals.filter(
    (item) => item.status !== 'rejected' && item.status !== 'cancelled',
  );
  // Someone I am already talking to has their own card above.
  const talking = new Set(active.map((item) => item.theirs.id));
  const { direct, wanted, others } = groupSwaps(
    mine,
    homes.filter((home) => !talking.has(home.id)),
  );
  return (
    <View className="gap-lg">
      <MyHome home={mine} />
      {active.length > 0 && (
        <Group title={t.proposals}>
          <View className="gap-lg">
            {active.map((item) => (
              <SwapProposalCard key={item.id} proposal={item} mine={mine} />
            ))}
          </View>
        </Group>
      )}
      {mine.status !== 'swapped' && (
        <>
          {direct.length > 0 ? (
            <Group title={t.direct} body={t.directBody}>
              <Cards homes={direct} myArea={mine.area} match />
            </Group>
          ) : (
            active.length === 0 && <Txt variant="muted">{t.noMatches}</Txt>
          )}
          {wanted.length > 0 && (
            <Group title={t.wanted} body={t.wantedBody}>
              <Cards homes={wanted} myArea={mine.area} />
            </Group>
          )}
          {others.length > 0 && (
            <Group title={t.others}>
              <Cards homes={others} myArea={mine.area} />
            </Group>
          )}
        </>
      )}
      {api.isSample && <Txt variant="caption">{t.sampleNotice}</Txt>}
    </View>
  );
}

export default function SwapScreen() {
  const { userId } = useAuth();
  const homes = useSwapHomes();
  const mine = useMySwapHome();
  const pending = homes.isPending || (userId !== null && mine.isPending);

  return (
    <Screen title={t.title}>
      {pending ? (
        <Loading />
      ) : homes.isError || mine.isError ? (
        <ErrorMessage
          onRetry={() => {
            homes.refetch();
            if (userId) mine.refetch();
          }}
        />
      ) : userId && mine.data ? (
        <Matches mine={mine.data} homes={homes.data} />
      ) : (
        <Intro homes={homes.data} />
      )}
    </Screen>
  );
}

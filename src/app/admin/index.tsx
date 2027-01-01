import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { toast } from 'sonner-native';

import { Icon } from '@/components/icon';
import { PressableScale } from '@/components/pressable-scale';
import { Sheet } from '@/components/sheet';
import { swapTitle } from '@/components/swap-card';
import { Button, ErrorMessage, Loading, Message, Segmented, Txt } from '@/components/ui';
import { api } from '@/data/api';
import type { HomeToCheck, Report } from '@/data/types';
import { useAction, useHomesToCheck, useProfile, useReports, usePlaces } from '@/hooks/queries';
import { formatDay, todayInMalawi } from '@/lib/dates';
import { displayPhone } from '@/lib/phone';
import { strings } from '@/strings/en';
import { useTheme } from '@/theme/theme';

const t = strings.admin;
type Tab = 'homes' | 'reports';

/** The day in Malawi, because times are stored in UTC. */
const sentOn = (at: string) => t.sent(formatDay(todayInMalawi(Date.parse(at))));

function HomeRow({ home }: { home: HomeToCheck }) {
  const { areaName } = usePlaces();
  const { colors } = useTheme();
  const { name, phone } = home.owner;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={swapTitle(home, areaName)}
      scaleTo={0.98}
      onPress={() => router.push({ pathname: '/admin/swap/[id]', params: { id: home.id } })}
      className="flex-row items-center gap-[14px] rounded-lg bg-surface p-[14px]"
    >
      {home.photos[0] ? (
        <Image
          source={home.photos[0]}
          style={{ width: 76, height: 76, borderRadius: 16 }}
          contentFit="cover"
        />
      ) : (
        <View className="h-[76px] w-[76px] items-center justify-center rounded-md bg-background">
          <Icon name="home" size={26} color={colors.tint} />
        </View>
      )}
      <View className="flex-1 gap-[2px]">
        <Txt variant="strong" numberOfLines={1}>
          {swapTitle(home, areaName)}
        </Txt>
        <Txt variant="muted" numberOfLines={1}>
          {name ?? (phone ? displayPhone(`+${phone.replace(/^\+/, '')}`) : t.noName)}
        </Txt>
        <Txt variant="caption">{`${home.reference} · ${sentOn(home.updatedAt)}`}</Txt>
      </View>
      <Icon name="next" size={20} color={colors['text-muted']} />
    </PressableScale>
  );
}

function ReportCard({ report }: { report: Report }) {
  const { shadows } = useTheme();
  const close = useAction(async () => {
    await api.closeReport(report.id);
    toast(t.reportClosed);
  });
  const { targetId: id, targetType } = report;
  const canOpen = report.title !== null && targetType !== 'user';
  return (
    <View style={{ boxShadow: shadows.card }} className="gap-md rounded-lg bg-card p-[18px]">
      <View className="gap-[2px]">
        <Txt variant="strong">{t.reportCategories[report.category] ?? report.category}</Txt>
        <Txt variant="muted">{report.title ?? t.removed}</Txt>
        <Txt variant="caption">{sentOn(report.createdAt)}</Txt>
      </View>
      {close.isError && <Txt variant="error">{strings.common.errorBody}</Txt>}
      <View className="flex-row gap-[10px]">
        {canOpen && (
          <View className="flex-1">
            <Button
              title={t.see}
              kind="outline"
              onPress={() =>
                targetType === 'swap_home'
                  ? router.push({ pathname: '/admin/swap/[id]', params: { id } })
                  : router.push({ pathname: '/listing/[id]', params: { id } })
              }
            />
          </View>
        )}
        <View className="flex-1">
          <Button
            title={t.closeReport}
            loading={close.isPending}
            onPress={() => close.mutate(undefined)}
          />
        </View>
      </View>
    </View>
  );
}

function Homes() {
  const { data, isError, refetch } = useHomesToCheck();
  if (isError) return <ErrorMessage onRetry={refetch} />;
  if (!data) return <Loading />;
  if (data.length === 0) return <Message icon="home" title={t.noHomes} body={t.noHomesBody} />;
  return (
    <View className="gap-md">
      {data.map((home) => (
        <HomeRow key={home.id} home={home} />
      ))}
    </View>
  );
}

function Reports() {
  const { data, isError, refetch } = useReports();
  if (isError) return <ErrorMessage onRetry={refetch} />;
  if (!data) return <Loading />;
  if (data.length === 0) return <Message icon="flag" title={t.noReports} body={t.noReportsBody} />;
  return (
    <View className="gap-md">
      {data.map((report) => (
        <ReportCard key={report.id} report={report} />
      ))}
    </View>
  );
}

export default function AdminScreen() {
  const [tab, setTab] = useState<Tab>('homes');
  const { data: profile, isLoading } = useProfile();
  return (
    <Sheet title={t.title}>
      {isLoading ? (
        <Loading />
      ) : profile?.isAdmin ? (
        <>
          <Segmented<Tab>
            value={tab}
            onChange={setTab}
            options={[
              { value: 'homes', label: t.tabs.homes },
              { value: 'reports', label: t.tabs.reports },
            ]}
          />
          {tab === 'homes' ? <Homes /> : <Reports />}
        </>
      ) : (
        <Message icon="security" title={t.notAllowed} />
      )}
    </Sheet>
  );
}

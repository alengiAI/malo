import Constants from 'expo-constants';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Alert, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Icon } from '@/components/icon';
import { Menu } from '@/components/menu';
import { PressableScale } from '@/components/pressable-scale';
import { ResidentCard } from '@/components/resident-card';
import { Screen } from '@/components/screen';
import { SignedOut } from '@/components/signed-out';
import { swapTitle } from '@/components/swap-card';
import { ErrorMessage, Loading, Segmented, Txt } from '@/components/ui';
import { useAuth } from '@/context/auth';
import { api } from '@/data/api';
import type { ContactMethod, MaloRequest, Profile, SwapHome } from '@/data/types';
import {
  useAction,
  useHomesToCheck,
  useMySwapHome,
  useProfile,
  useReports,
  useRequests,
  useSwapProposals,
  usePlaces,
} from '@/hooks/queries';
import { formatDate, todayInMalawi } from '@/lib/dates';
import { strings } from '@/strings/en';
import { useTheme, type Look } from '@/theme/theme';

const t = strings.profile;

/** Each part rises into place just after the one above it. */
const Rise = ({ order, children }: { order: number; children: ReactNode }) => (
  <Animated.View entering={FadeInDown.delay(order * 55).duration(320)}>{children}</Animated.View>
);

function MyHome({ home }: { home: SwapHome }) {
  const { areaName } = usePlaces();
  const { data: proposals = [] } = useSwapProposals();
  const waiting = proposals.filter(
    (item) => item.direction === 'received' && item.status === 'pending',
  ).length;
  const state = waiting > 0 ? t.proposals(waiting) : t.homeStatus[home.status];
  const needsMe = waiting > 0 || home.status === 'rejected';
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${swapTitle(home, areaName)}. ${state}`}
      scaleTo={0.98}
      onPress={() => router.navigate('/swap')}
      className="h-[196px] overflow-hidden rounded-lg bg-primary"
    >
      {home.photos[0] && (
        <Image
          source={home.photos[0]}
          style={{ width: '100%', height: '100%' }}
          contentFit="cover"
          transition={220}
        />
      )}
      <LinearGradient
        colors={['transparent', 'rgba(8,10,20,0.78)']}
        locations={[0.35, 1]}
        style={{ position: 'absolute', inset: 0 }}
      />
      <View className="absolute left-[14px] top-[14px] h-[34px] flex-row items-center gap-[8px] rounded-full bg-background px-[13px]">
        <View
          className={`h-[9px] w-[9px] rounded-full ${needsMe ? 'bg-accent' : home.status === 'approved' ? 'bg-success' : 'bg-primary'}`}
        />
        <Txt variant="caption" className="text-text">
          {state}
        </Txt>
      </View>
      <View className="absolute bottom-[16px] left-[18px] right-[18px]">
        <Txt variant="title" accessibilityRole="text" className="text-on-primary">
          {areaName(home.area)}
        </Txt>
        <Txt variant="label" numberOfLines={1} className="text-on-primary">
          {strings.swap.lookingIn(home.wantedAreas.map(areaName).join(', '))}
        </Txt>
      </View>
    </PressableScale>
  );
}

const AddHome = () => (
  <PressableScale
    accessibilityRole="button"
    accessibilityLabel={strings.swap.list}
    scaleTo={0.98}
    onPress={() => router.push('/swap/edit')}
    className="flex-row items-center gap-md rounded-lg bg-primary-soft p-[20px]"
  >
    <View className="flex-1 gap-[3px]">
      <Txt variant="subtitle" accessibilityRole="text">
        {t.addHome}
      </Txt>
      <Txt variant="muted">{t.addHomeBody}</Txt>
    </View>
    <View className="h-[48px] w-[48px] items-center justify-center rounded-full bg-primary">
      <Icon name="plus" size={22} color="#FFFFFF" />
    </View>
  </PressableScale>
);

/** The next stay or visit the person has coming, if any. */
function nextRequest(requests: MaloRequest[]) {
  const today = todayInMalawi();
  const day = (item: MaloRequest) => (item.kind === 'booking' ? item.checkIn : item.date);
  return requests
    .filter((item) => ['pending', 'accepted', 'rescheduled'].includes(item.status))
    .filter((item) => day(item) >= today)
    .map((item) => ({ item, day: day(item) }))
    .sort((a, b) => a.day.localeCompare(b.day))[0];
}

function ComingUp({ request, day }: { request: MaloRequest; day: string }) {
  return (
    <View className="gap-[12px]">
      <Txt variant="subtitle">{t.comingUp}</Txt>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={request.listingTitle}
        scaleTo={0.98}
        onPress={() => router.navigate('/requests')}
        className="flex-row items-center gap-[14px] rounded-lg bg-surface p-[12px]"
      >
        <Image
          source={request.photo}
          style={{ width: 76, height: 76, borderRadius: 16 }}
          contentFit="cover"
          transition={220}
        />
        <View className="flex-1 gap-[2px]">
          <Txt variant="label" className="text-tint">
            {`${request.kind === 'booking' ? strings.requests.booking : strings.requests.viewing} · ${formatDate(day)}`}
          </Txt>
          <Txt variant="strong" numberOfLines={1}>
            {request.listingTitle}
          </Txt>
          <Txt variant="caption">{strings.requests.status[request.status]}</Txt>
        </View>
      </PressableScale>
    </View>
  );
}

/** Saves as soon as it is pressed, so there is no form and no save button. */
function ContactChoice({ profile }: { profile: Profile }) {
  const save = useAction((preferredContact: ContactMethod) =>
    api.updateProfile({ preferredContact }),
  );
  return (
    <View className="gap-[12px]">
      <Txt variant="subtitle">{t.contact}</Txt>
      <Segmented<ContactMethod>
        value={save.isPending ? save.variables : profile.preferredContact}
        onChange={(method) => method !== profile.preferredContact && save.mutate(method)}
        options={[
          { value: 'whatsapp', icon: 'whatsapp', label: t.contactMethods.whatsapp },
          { value: 'call', icon: 'phone', label: t.contactMethods.call },
          { value: 'sms', icon: 'sms', label: t.contactMethods.sms },
        ]}
      />
      {save.isError && <Txt variant="error">{strings.common.errorBody}</Txt>}
    </View>
  );
}

/** System follows the phone, which may change by itself in the evening. */
function LookChoice() {
  const { look, setLook } = useTheme();
  return (
    <View className="gap-[12px]">
      <Txt variant="subtitle">{t.look}</Txt>
      <Segmented<Look>
        value={look}
        onChange={setLook}
        options={[
          { value: 'light', icon: 'light', label: t.looks.light },
          { value: 'dark', icon: 'dark', label: t.looks.dark },
          { value: 'system', icon: 'system', label: t.looks.system },
        ]}
      />
    </View>
  );
}

function Account({ profile }: { profile: Profile }) {
  const home = useMySwapHome();
  const { data: requests = [] } = useRequests();
  const { data: homesToCheck = [] } = useHomesToCheck();
  const { data: reports = [] } = useReports();
  const signOut = useAction(() => api.signOut());
  const next = nextRequest(requests);

  const confirmSignOut = () =>
    Alert.alert(t.signOutTitle, undefined, [
      { text: t.stay, style: 'cancel' },
      { text: t.signOut, onPress: () => signOut.mutate(undefined) },
    ]);

  return (
    <View className="gap-xl">
      <View className="gap-md">
        <Rise order={0}>
          <ResidentCard
            profile={profile}
            hasHome={Boolean(home.data)}
            onPress={() => router.push('/account/details')}
          />
        </Rise>
        {home.isSuccess && (
          <Rise order={1}>{home.data ? <MyHome home={home.data} /> : <AddHome />}</Rise>
        )}
      </View>
      {next && (
        <Rise order={2}>
          <ComingUp request={next.item} day={next.day} />
        </Rise>
      )}
      {profile.isAdmin && (
        <Rise order={2}>
          <Menu
            title={t.team}
            items={[
              {
                icon: 'security',
                label: strings.admin.open,
                detail: strings.admin.openBody(homesToCheck.length, reports.length),
                count: homesToCheck.length + reports.length,
                onPress: () => router.push('/admin'),
              },
            ]}
          />
        </Rise>
      )}
      <Rise order={3}>
        <ContactChoice profile={profile} />
      </Rise>
      <Rise order={4}>
        <LookChoice />
      </Rise>
      <Rise order={5}>
        <Menu
          title={t.account}
          items={[
            { icon: 'person', label: t.details, onPress: () => router.push('/account/details') },
            { icon: 'key', label: t.password, onPress: () => router.push('/account/password') },
            { icon: 'signOut', label: t.signOut, acts: true, onPress: confirmSignOut },
          ]}
        />
      </Rise>
      {signOut.isError && <Txt variant="error">{strings.common.errorBody}</Txt>}
      <Txt variant="caption" className="text-center">
        {t.version(Constants.expoConfig?.version ?? '')}
      </Txt>
    </View>
  );
}

export default function ProfileScreen() {
  const { userId } = useAuth();
  const { data, isPending, refetch } = useProfile();

  return (
    <Screen title={t.title}>
      {!userId ? (
        <View className="gap-xl">
          <SignedOut title={t.signedOutTitle} body={t.signedOut} />
          <LookChoice />
        </View>
      ) : isPending ? (
        <Loading />
      ) : data ? (
        <Account profile={data} />
      ) : (
        <ErrorMessage onRetry={refetch} />
      )}
    </Screen>
  );
}

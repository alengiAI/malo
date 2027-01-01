import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { toast } from 'sonner-native';

import { Icon, type IconName } from '@/components/icon';
import { PressableScale } from '@/components/pressable-scale';
import { Screen } from '@/components/screen';
import { SignedOut } from '@/components/signed-out';
import { Button, ErrorMessage, Field, Loading, Txt } from '@/components/ui';
import { useAuth } from '@/context/auth';
import { api } from '@/data/api';
import type { ContactMethod, Profile } from '@/data/types';
import { useAction, useHomesToCheck, useProfile, useReports } from '@/hooks/queries';
import { haptics } from '@/lib/haptics';
import { displayPhone } from '@/lib/phone';
import { strings } from '@/strings/en';
import { colors } from '@/theme/tokens';

const t = strings.profile;
const METHODS: { id: ContactMethod; icon: IconName }[] = [
  { id: 'whatsapp', icon: 'whatsapp' },
  { id: 'call', icon: 'phone' },
  { id: 'sms', icon: 'sms' },
];

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('');

function TeamLink() {
  const { data: homes = [] } = useHomesToCheck();
  const { data: reports = [] } = useReports();
  const waiting = homes.length + reports.length;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={strings.admin.open}
      scaleTo={0.98}
      onPress={() => router.push('/admin')}
      className="flex-row items-center gap-md rounded-lg bg-ink p-[20px]"
    >
      <Icon name="verified" size={34} weight="duotone" color="#FFFFFF" />
      <View className="flex-1">
        <Txt variant="strong" className="text-on-primary">
          {strings.admin.open}
        </Txt>
        <Txt variant="caption" className="text-on-primary opacity-80">
          {strings.admin.openBody(homes.length, reports.length)}
        </Txt>
      </View>
      {waiting > 0 && <View className="h-[12px] w-[12px] rounded-full bg-accent" />}
      <Icon name="next" size={20} color="#FFFFFF" />
    </PressableScale>
  );
}

function ProfileForm({ profile }: { profile: Profile }) {
  const [name, setName] = useState(profile.name ?? '');
  const [preferredContact, setPreferredContact] = useState(profile.preferredContact);
  const save = useAction(async () => {
    await api.updateProfile({ name: name.trim(), preferredContact });
    haptics.success();
    toast(t.saved);
  });
  const signOut = useAction(() => api.signOut());
  const requestDeletion = useAction(() => api.requestDeletion());
  const changed =
    name.trim() !== (profile.name ?? '') || preferredContact !== profile.preferredContact;
  const failed = save.isError || signOut.isError || requestDeletion.isError;

  const confirmDeletion = () =>
    Alert.alert(t.deleteTitle, t.deleteBody, [
      { text: t.keep, style: 'cancel' },
      {
        text: t.deleteConfirm,
        style: 'destructive',
        onPress: () => requestDeletion.mutate(undefined),
      },
    ]);

  return (
    <View className="gap-xl">
      <View className="flex-row items-center gap-md">
        <View className="h-[76px] w-[76px] items-center justify-center rounded-full bg-ink">
          {profile.name ? (
            <Txt variant="title" accessibilityRole="text" className="text-on-primary">
              {initials(profile.name)}
            </Txt>
          ) : (
            <Icon name="person" size={34} weight="duotone" color="#FFFFFF" />
          )}
        </View>
        <View className="flex-1">
          <Txt variant="title" accessibilityRole="text" numberOfLines={1}>
            {profile.name ?? t.newMember}
          </Txt>
          <Txt variant="muted">{displayPhone(profile.phone)}</Txt>
        </View>
      </View>
      {profile.isAdmin && <TeamLink />}
      <Field
        label={t.name}
        placeholder={t.namePlaceholder}
        value={name}
        onChangeText={setName}
        maxLength={80}
        autoComplete="name"
      />
      <View className="gap-sm">
        <Txt variant="label">{t.contact}</Txt>
        <View className="flex-row gap-[10px]">
          {METHODS.map(({ id, icon }) => {
            const selected = preferredContact === id;
            return (
              <PressableScale
                key={id}
                accessibilityRole="button"
                accessibilityLabel={t.contactMethods[id]}
                accessibilityState={{ selected }}
                onPress={() => {
                  haptics.select();
                  setPreferredContact(id);
                }}
                className={`h-[96px] flex-1 justify-between rounded-md p-[14px] ${selected ? 'bg-ink' : 'bg-surface'}`}
              >
                <Icon
                  name={icon}
                  size={28}
                  weight="duotone"
                  color={selected ? '#FFFFFF' : colors.text}
                />
                <Txt variant="label" className={selected ? 'text-on-primary' : 'text-text'}>
                  {t.contactMethods[id]}
                </Txt>
              </PressableScale>
            );
          })}
        </View>
      </View>
      {failed && <Txt variant="error">{strings.common.errorBody}</Txt>}
      {changed && name.trim() !== '' && (
        <Animated.View entering={FadeInDown.duration(220)}>
          <Button title={t.save} loading={save.isPending} onPress={() => save.mutate(undefined)} />
        </Animated.View>
      )}
      <View className="gap-sm">
        <Button
          title={t.signOut}
          kind="outline"
          icon="signOut"
          onPress={() => signOut.mutate(undefined)}
        />
        {profile.deletionRequested ? (
          <Txt variant="muted" className="p-md text-center">
            {t.deleteRequested}
          </Txt>
        ) : (
          <Button title={t.delete} kind="danger" onPress={confirmDeletion} />
        )}
      </View>
    </View>
  );
}

export default function ProfileScreen() {
  const { userId } = useAuth();
  const { data, isPending, refetch } = useProfile();

  return (
    <Screen title={t.title}>
      {!userId ? (
        <SignedOut title={t.signedOutTitle} body={t.signedOut} />
      ) : isPending ? (
        <Loading />
      ) : data ? (
        <ProfileForm profile={data} />
      ) : (
        <ErrorMessage onRetry={refetch} />
      )}
    </Screen>
  );
}

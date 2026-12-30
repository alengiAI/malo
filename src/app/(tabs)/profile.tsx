import { useState } from 'react';
import { Alert, View } from 'react-native';

import { Screen } from '@/components/screen';
import { SignedOut } from '@/components/signed-out';
import { Button, Chip, ErrorMessage, Field, Loading, Txt } from '@/components/ui';
import { useAuth } from '@/context/auth';
import { api } from '@/data/api';
import type { ContactMethod, Profile } from '@/data/types';
import { useAction, useProfile } from '@/hooks/queries';
import { strings } from '@/strings/en';

const t = strings.profile;
const METHODS: ContactMethod[] = ['whatsapp', 'call', 'sms'];

function ProfileForm({ profile }: { profile: Profile }) {
  const [name, setName] = useState(profile.name ?? '');
  const [preferredContact, setPreferredContact] = useState(profile.preferredContact);
  const save = useAction(() => api.updateProfile({ name: name.trim(), preferredContact }));
  const signOut = useAction(() => api.signOut());
  const requestDeletion = useAction(() => api.requestDeletion());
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
    <View className="gap-lg">
      <View className="gap-xs">
        <Txt variant="label">{t.phone}</Txt>
        <Txt>{profile.phone}</Txt>
      </View>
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
        <View className="flex-row flex-wrap gap-sm">
          {METHODS.map((method) => (
            <Chip
              key={method}
              label={t.contactMethods[method]}
              selected={preferredContact === method}
              onPress={() => setPreferredContact(method)}
            />
          ))}
        </View>
      </View>
      {failed && <Txt variant="error">{strings.common.errorBody}</Txt>}
      {save.isSuccess && <Txt variant="label">{t.saved}</Txt>}
      <Button
        title={t.save}
        disabled={name.trim() === ''}
        loading={save.isPending}
        onPress={() => save.mutate(undefined)}
      />
      <View className="border-t border-border pt-md">
        <Button
          title={t.signOut}
          kind="outline"
          icon="log-out-outline"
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
        <SignedOut icon="person-outline" title={t.signedOutTitle} body={t.signedOut} />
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

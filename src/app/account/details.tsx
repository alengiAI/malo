import { useState } from 'react';
import { Alert, View } from 'react-native';
import { toast } from 'sonner-native';

import { Icon } from '@/components/icon';
import { goBack, Sheet } from '@/components/sheet';
import { Button, ErrorMessage, Field, Loading, Txt } from '@/components/ui';
import { api } from '@/data/api';
import type { Profile } from '@/data/types';
import { useAction, useProfile } from '@/hooks/queries';
import { haptics } from '@/lib/haptics';
import { displayPhone } from '@/lib/phone';
import { strings } from '@/strings/en';
import { useTheme } from '@/theme/theme';

const t = strings.profile;

function Details({ profile }: { profile: Profile }) {
  const { colors, statusColors } = useTheme();
  const [name, setName] = useState(profile.name ?? '');
  const save = useAction(async () => {
    await api.updateProfile({ name: name.trim() });
    haptics.success();
    toast(t.saved);
    goBack();
  });
  const requestDeletion = useAction(() => api.requestDeletion());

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
    <Sheet
      title={t.details}
      footer={
        <Button
          title={t.save}
          loading={save.isPending}
          disabled={name.trim() === '' || name.trim() === profile.name}
          onPress={() => save.mutate(undefined)}
        />
      }
    >
      <Field
        label={t.name}
        placeholder={t.namePlaceholder}
        value={name}
        onChangeText={setName}
        maxLength={80}
        autoComplete="name"
        autoFocus={!profile.name}
      />
      <View className="gap-sm">
        <Txt variant="label">{t.phone}</Txt>
        <View className="flex-row items-center gap-sm">
          <Icon
            name="verified"
            size={24}
            color={colors.background}
            fill={statusColors.success.text}
          />
          <Txt variant="strong">{displayPhone(profile.phone)}</Txt>
        </View>
        <Txt variant="caption">{t.phoneNote}</Txt>
      </View>
      {(save.isError || requestDeletion.isError) && (
        <Txt variant="error">{strings.common.errorBody}</Txt>
      )}
      {profile.deletionRequested ? (
        <Txt variant="muted" className="text-center">
          {t.deleteRequested}
        </Txt>
      ) : (
        <Button title={t.delete} kind="danger" onPress={confirmDeletion} />
      )}
    </Sheet>
  );
}

export default function DetailsScreen() {
  const { data, isLoading, refetch } = useProfile();
  if (data) return <Details profile={data} />;
  return (
    <Sheet title={t.details}>{isLoading ? <Loading /> : <ErrorMessage onRetry={refetch} />}</Sheet>
  );
}

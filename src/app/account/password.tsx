import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { toast } from 'sonner-native';

import { goBack, Sheet } from '@/components/sheet';
import { Button, PasswordField, Txt } from '@/components/ui';
import { api } from '@/data/api';
import { useAction } from '@/hooks/queries';
import { errorCode } from '@/lib/errors';
import { haptics } from '@/lib/haptics';
import { MIN_PASSWORD } from '@/lib/password';
import { strings } from '@/strings/en';

const t = strings.profile;
const s = strings.signIn;

export default function PasswordScreen() {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [short, setShort] = useState(false);
  const change = useAction(async () => {
    await api.changePassword(current, next);
    haptics.success();
    toast(t.passwordChanged);
    goBack();
  });
  const code = errorCode(change.error);

  function submit() {
    const tooShort = next.length < MIN_PASSWORD;
    setShort(tooShort);
    if (!tooShort) change.mutate(undefined);
  }

  return (
    <Sheet
      title={t.password}
      footer={
        <Button
          title={t.changePassword}
          loading={change.isPending}
          disabled={current === '' || next === ''}
          onPress={submit}
        />
      }
    >
      <PasswordField
        label={t.currentPassword}
        isNew={false}
        value={current}
        onChangeText={setCurrent}
      />
      <View className="gap-sm">
        <PasswordField label={s.newPassword} isNew value={next} onChangeText={setNext} />
        {short ? (
          <Txt variant="error">{s.shortPassword}</Txt>
        ) : (
          <Txt variant="caption">{s.passwordHint}</Txt>
        )}
      </View>
      {change.isError && (
        <Txt variant="error">
          {code === 'invalid_credentials'
            ? t.wrongPassword
            : (s.errors[code ?? ''] ?? strings.common.errorBody)}
        </Txt>
      )}
      <Button
        title={t.noPassword}
        kind="plain"
        onPress={() => router.replace({ pathname: '/sign-in', params: { mode: 'reset' } })}
      />
    </Sheet>
  );
}

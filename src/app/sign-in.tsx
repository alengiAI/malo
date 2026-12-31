import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import Animated, { FadeInRight } from 'react-native-reanimated';

import { CodeInput } from '@/components/code-input';
import { goBack, Sheet } from '@/components/sheet';
import { Button, Field, Txt } from '@/components/ui';
import { api } from '@/data/api';
import { SAMPLE_CODE } from '@/data/sample-api';
import { useAction } from '@/hooks/queries';
import { normalizePhone } from '@/lib/phone';
import { strings } from '@/strings/en';

const t = strings.signIn;

export default function SignInScreen() {
  const [input, setInput] = useState('');
  const [invalid, setInvalid] = useState(false);
  const [phone, setPhone] = useState<string | null>(null);
  const [code, setCode] = useState('');

  const send = useAction(async (number: string) => {
    await api.sendCode(number);
    setPhone(number);
  });
  const verify = useAction(async (entered: string) => {
    await api.verifyCode(phone!, entered);
    goBack();
  });

  function submitPhone() {
    const number = normalizePhone(input);
    setInvalid(!number);
    if (number) send.mutate(number);
  }

  /** The last digit sends the code, so there is no extra button to press. */
  function enterCode(next: string) {
    setCode(next);
    if (verify.isError) verify.reset();
    if (next.length === 6 && next !== code) verify.mutate(next);
  }

  if (!phone) {
    return (
      <Sheet
        title={t.title}
        footer={<Button title={t.send} loading={send.isPending} onPress={submitPhone} />}
      >
        <Txt className="text-text-muted">{t.body}</Txt>
        <View className="gap-sm">
          <Field
            label={t.phone}
            placeholder={t.phonePlaceholder}
            value={input}
            onChangeText={setInput}
            keyboardType="phone-pad"
            autoComplete="tel"
            textContentType="telephoneNumber"
            autoFocus
          />
          {invalid && <Txt variant="error">{t.invalidPhone}</Txt>}
          {send.isError && <Txt variant="error">{t.sendFailed}</Txt>}
        </View>
      </Sheet>
    );
  }

  return (
    <Sheet title={t.codeTitle}>
      <Animated.View entering={FadeInRight.duration(240)} style={{ gap: 24 }}>
        <Txt className="text-text-muted">
          {api.isSample ? t.sampleCode(SAMPLE_CODE) : t.codeBody(phone)}
        </Txt>
        <CodeInput value={code} onChange={enterCode} failed={verify.isError} />
        {verify.isError && <Txt variant="error">{t.verifyFailed}</Txt>}
        {verify.isPending ? (
          <ActivityIndicator />
        ) : (
          <Button
            title={t.change}
            kind="plain"
            onPress={() => {
              setPhone(null);
              setCode('');
              verify.reset();
            }}
          />
        )}
      </Animated.View>
    </Sheet>
  );
}

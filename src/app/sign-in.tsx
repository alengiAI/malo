import { useState } from 'react';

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
  const verify = useAction(async () => {
    await api.verifyCode(phone!, code);
    goBack();
  });

  function submitPhone() {
    const number = normalizePhone(input);
    setInvalid(!number);
    if (number) send.mutate(number);
  }

  if (!phone) {
    return (
      <Sheet title={strings.common.signIn}>
        <Txt variant="title">{t.title}</Txt>
        <Txt variant="muted">{t.body}</Txt>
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
        <Button title={t.send} loading={send.isPending} onPress={submitPhone} />
      </Sheet>
    );
  }

  return (
    <Sheet title={strings.common.signIn}>
      <Txt variant="title">{t.codeTitle}</Txt>
      <Txt variant="muted">{api.isSample ? t.sampleCode(SAMPLE_CODE) : t.codeBody(phone)}</Txt>
      <Field
        label={t.code}
        value={code}
        onChangeText={(text) => setCode(text.replace(/\D/g, ''))}
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        maxLength={6}
        autoFocus
      />
      {verify.isError && <Txt variant="error">{t.verifyFailed}</Txt>}
      <Button
        title={t.verify}
        disabled={code.length !== 6}
        loading={verify.isPending}
        onPress={() => verify.mutate(undefined)}
      />
      <Button
        title={t.change}
        kind="plain"
        onPress={() => {
          setPhone(null);
          setCode('');
          verify.reset();
        }}
      />
    </Sheet>
  );
}

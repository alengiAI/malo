import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import Animated, { FadeInRight } from 'react-native-reanimated';

import { CodeInput } from '@/components/code-input';
import { goBack, Sheet } from '@/components/sheet';
import { Button, Field, PasswordField, Txt } from '@/components/ui';
import { api } from '@/data/api';
import { SAMPLE_CODE } from '@/data/sample-api';
import { useAction } from '@/hooks/queries';
import { errorCode } from '@/lib/errors';
import { MIN_PASSWORD } from '@/lib/password';
import { displayPhone, normalizePhone } from '@/lib/phone';
import { strings } from '@/strings/en';

const t = strings.signIn;

type Mode = 'signIn' | 'create' | 'reset';
/** 'password' is only reached when the code was right but the password could not be saved. */
type Step = 'details' | 'code' | 'password';

const messageFor = (error: unknown, fallback: string) =>
  t.errors[errorCode(error) ?? ''] ?? fallback;

export default function SignInScreen() {
  const params = useLocalSearchParams<{ mode?: Mode }>();
  const [mode, setMode] = useState<Mode>(params.mode ?? 'signIn');
  const [step, setStep] = useState<Step>('details');
  const [input, setInput] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [invalid, setInvalid] = useState<'phone' | 'password' | null>(null);
  const phone = normalizePhone(input);

  const submit = useAction(async (number: string) => {
    if (mode === 'signIn') {
      await api.signIn(number, password);
      goBack();
    } else {
      await api.sendCode(number, mode);
      setCode('');
      setStep('code');
    }
  });
  const save = useAction(async () => {
    await api.setPassword(password);
    goBack();
  });
  const verify = useAction(async (entered: string) => {
    await api.verifyCode(phone!, entered);
    // The code is used up now, so a failure from here on is not about the code.
    setStep('password');
    save.mutate(undefined);
  });

  const passwordOk = mode === 'signIn' ? password !== '' : password.length >= MIN_PASSWORD;

  function submitDetails() {
    const problem = !phone ? 'phone' : !passwordOk ? 'password' : null;
    setInvalid(problem);
    if (!problem) submit.mutate(phone!);
  }

  function change(next: Mode) {
    setMode(next);
    setPassword('');
    setInvalid(null);
    submit.reset();
  }

  /** The last digit sends the code, so there is no extra button to press. */
  function enterCode(next: string) {
    setCode(next);
    if (verify.isError) verify.reset();
    if (next.length === 6 && next !== code) verify.mutate(next);
  }

  const passwordField = (
    <View className="gap-sm">
      <PasswordField
        label={mode === 'reset' ? t.newPassword : t.password}
        isNew={mode !== 'signIn'}
        value={password}
        onChangeText={setPassword}
      />
      {invalid === 'password' ? (
        <Txt variant="error">{mode === 'signIn' ? t.enterPassword : t.shortPassword}</Txt>
      ) : (
        mode !== 'signIn' && <Txt variant="caption">{t.passwordHint}</Txt>
      )}
    </View>
  );

  if (step === 'password') {
    return (
      <Sheet
        title={t.savePasswordTitle}
        footer={
          <Button
            title={t.savePassword}
            loading={save.isPending}
            onPress={() => {
              setInvalid(passwordOk ? null : 'password');
              if (passwordOk) save.mutate(undefined);
            }}
          />
        }
      >
        {passwordField}
        {save.isError && <Txt variant="error">{messageFor(save.error, t.saveFailed)}</Txt>}
      </Sheet>
    );
  }

  if (step === 'code') {
    return (
      <Sheet title={t.codeTitle}>
        <Animated.View entering={FadeInRight.duration(240)} style={{ gap: 24 }}>
          <Txt className="text-text-muted">
            {api.isSample ? t.sampleCode(SAMPLE_CODE) : t.codeBody(displayPhone(phone!))}
          </Txt>
          <CodeInput value={code} onChange={enterCode} failed={verify.isError} />
          {verify.isError && <Txt variant="error">{messageFor(verify.error, t.verifyFailed)}</Txt>}
          {verify.isPending ? (
            <ActivityIndicator />
          ) : (
            <Button
              title={t.change}
              kind="plain"
              onPress={() => {
                setStep('details');
                verify.reset();
              }}
            />
          )}
        </Animated.View>
      </Sheet>
    );
  }

  return (
    <Sheet
      title={t.titles[mode]}
      footer={<Button title={t.submit[mode]} loading={submit.isPending} onPress={submitDetails} />}
    >
      <Txt className="text-text-muted">{t.bodies[mode]}</Txt>
      <View className="gap-lg">
        <View className="gap-sm">
          <Field
            label={t.phone}
            placeholder={t.phonePlaceholder}
            value={input}
            onChangeText={setInput}
            keyboardType="phone-pad"
            autoComplete="tel"
            textContentType={mode === 'signIn' ? 'username' : 'telephoneNumber'}
            autoFocus
          />
          {invalid === 'phone' && <Txt variant="error">{t.invalidPhone}</Txt>}
        </View>
        {passwordField}
        {submit.isError && (
          <Txt variant="error">
            {messageFor(submit.error, mode === 'signIn' ? t.signInFailed : t.sendFailed)}
          </Txt>
        )}
      </View>
      {mode === 'signIn' ? (
        <View className="gap-sm">
          <Button title={t.forgot} kind="plain" onPress={() => change('reset')} />
          <Button title={t.toCreate} kind="outline" onPress={() => change('create')} />
        </View>
      ) : (
        <Button title={t.toSignIn} kind="plain" onPress={() => change('signIn')} />
      )}
    </Sheet>
  );
}

import { useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import Animated, { FadeInRight } from 'react-native-reanimated';

import { useAuth } from '@/context/auth';
import { api } from '@/data/api';
import { SAMPLE_CODE } from '@/data/sample-api';
import { useAction } from '@/hooks/queries';
import { errorCode } from '@/lib/errors';
import { MIN_PASSWORD } from '@/lib/password';
import { displayPhone, normalizePhone } from '@/lib/phone';
import { strings } from '@/strings/en';

import { CodeInput } from './code-input';
import { Button, Field, PasswordField, Txt, type Input } from './ui';

const t = strings.signIn;

type Mode = 'signIn' | 'create' | 'reset';
/** 'password' is only reached when the code was right but the password could not be saved. */
type Step = 'details' | 'code' | 'password';

const messageFor = (error: unknown, fallback: string) =>
  t.errors[errorCode(error) ?? ''] ?? fallback;

type Props = {
  /** The number of someone who is signed in and forgot their password. They cannot change it here. */
  ownPhone?: string;
  onDone?: () => void;
  children: (page: { title: string; body?: string; content: ReactNode }) => ReactNode;
};

/** Signing in, creating an account and choosing a new password. The page around it is up to you. */
export function AuthForm({ ownPhone, onDone, children }: Props) {
  const { userId, setFinishing } = useAuth();
  const [mode, setMode] = useState<Mode>(ownPhone ? 'reset' : 'signIn');
  const [step, setStep] = useState<Step>('details');
  const [input, setInput] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [invalid, setInvalid] = useState<'phone' | 'password' | null>(null);
  const passwordInput = useRef<Input>(null);
  const phone = ownPhone ?? normalizePhone(input);

  const submit = useAction(async (number: string) => {
    if (mode === 'signIn') {
      await api.signIn(number, password);
      onDone?.();
    } else {
      await api.sendCode(number, mode);
      setCode('');
      setStep('code');
    }
  });
  const save = useAction(async () => {
    await api.setPassword(password);
    setFinishing(false);
    onDone?.();
  });
  const verify = useAction(async (entered: string) => {
    if (!userId) setFinishing(true);
    try {
      await api.verifyCode(phone!, entered);
    } catch (error) {
      setFinishing(false);
      throw error;
    }
    // The code is used up now, so a failure from here on is not about the code.
    setStep('password');
    save.mutate(undefined);
  });

  const passwordOk = mode === 'signIn' ? password !== '' : password.length >= MIN_PASSWORD;

  function submitDetails() {
    const problem = !phone ? 'phone' : !passwordOk ? 'password' : null;
    setInvalid(problem);
    if (!problem && !submit.isPending) submit.mutate(phone!);
  }

  function savePassword() {
    setInvalid(passwordOk ? null : 'password');
    if (passwordOk && !save.isPending) save.mutate(undefined);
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

  const passwordField = (onSubmit: () => void) => (
    <View className="gap-sm">
      <PasswordField
        ref={passwordInput}
        label={mode === 'reset' ? t.newPassword : t.password}
        isNew={mode !== 'signIn'}
        value={password}
        onChangeText={setPassword}
        returnKeyType="go"
        onSubmitEditing={onSubmit}
      />
      {invalid === 'password' ? (
        <Txt variant="error">{mode === 'signIn' ? t.enterPassword : t.shortPassword}</Txt>
      ) : (
        mode !== 'signIn' && <Txt variant="caption">{t.passwordHint}</Txt>
      )}
    </View>
  );

  if (step === 'password') {
    return children({
      title: t.savePasswordTitle,
      content: (
        <View className="gap-lg">
          {passwordField(savePassword)}
          {save.isError && <Txt variant="error">{messageFor(save.error, t.saveFailed)}</Txt>}
          <Button title={t.savePassword} loading={save.isPending} onPress={savePassword} />
        </View>
      ),
    });
  }

  if (step === 'code') {
    return children({
      title: t.codeTitle,
      body: api.isSample ? t.sampleCode(SAMPLE_CODE) : t.codeBody(displayPhone(phone!)),
      content: (
        <Animated.View entering={FadeInRight.duration(240)} style={{ gap: 24 }}>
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
      ),
    });
  }

  return children({
    title: t.titles[mode],
    body: ownPhone ? t.resetOwn(displayPhone(ownPhone)) : t.bodies[mode],
    content: (
      <View className="gap-lg">
        <View className="gap-[18px]">
          {!ownPhone && (
            <View className="gap-sm">
              <Field
                label={t.phone}
                placeholder={t.phonePlaceholder}
                value={input}
                onChangeText={setInput}
                keyboardType="phone-pad"
                autoComplete="tel"
                textContentType={mode === 'signIn' ? 'username' : 'telephoneNumber'}
                returnKeyType="next"
                // iOS leaves the cursor here after it fills in a password it remembers.
                onSubmitEditing={() =>
                  password ? submitDetails() : passwordInput.current?.focus()
                }
              />
              {invalid === 'phone' && <Txt variant="error">{t.invalidPhone}</Txt>}
            </View>
          )}
          {passwordField(submitDetails)}
          {mode === 'signIn' && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.forgot}
              hitSlop={12}
              className="self-end"
              onPress={() => change('reset')}
            >
              <Txt variant="label" className="text-tint">
                {t.forgot}
              </Txt>
            </Pressable>
          )}
          {submit.isError && (
            <Txt variant="error">
              {messageFor(submit.error, mode === 'signIn' ? t.signInFailed : t.sendFailed)}
            </Txt>
          )}
        </View>
        <Button title={t.submit[mode]} loading={submit.isPending} onPress={submitDetails} />
        {!ownPhone && (
          <View className="flex-row flex-wrap items-center justify-center gap-x-[6px]">
            <Txt variant="muted">{t.other[mode]}</Txt>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={mode === 'signIn' ? t.toCreate : t.toSignIn}
              hitSlop={12}
              onPress={() => change(mode === 'signIn' ? 'create' : 'signIn')}
            >
              <Txt variant="label" className="text-tint">
                {mode === 'signIn' ? t.toCreate : t.toSignIn}
              </Txt>
            </Pressable>
          </View>
        )}
      </View>
    ),
  });
}

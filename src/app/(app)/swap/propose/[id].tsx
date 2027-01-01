import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Sheet } from '@/components/sheet';
import { SuccessCheck } from '@/components/success-check';
import { SwapPair } from '@/components/swap-pair';
import { Button, ErrorMessage, Field, Loading, Txt } from '@/components/ui';
import { api } from '@/data/api';
import { useAction, useMySwapHome, useSwapHome } from '@/hooks/queries';
import { strings } from '@/strings/en';

const t = strings.swap;

export default function ProposeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theirs = useSwapHome(id);
  const mine = useMySwapHome();
  const [message, setMessage] = useState('');
  const {
    mutate,
    data: reference,
    error,
    isPending,
  } = useAction(() => api.proposeSwap(id, message.trim()));

  if (!theirs.data || !mine.data) {
    return (
      <Sheet title={t.proposeTitle}>
        {theirs.isPending || mine.isPending ? (
          <Loading />
        ) : (
          <ErrorMessage
            onRetry={() => {
              theirs.refetch();
              mine.refetch();
            }}
          />
        )}
      </Sheet>
    );
  }

  if (reference) {
    return (
      <Sheet footer={<Button title={t.seeSwaps} onPress={() => router.dismissTo('/swap')} />}>
        <View className="gap-lg pt-lg">
          <SuccessCheck />
          <Animated.View entering={FadeInDown.delay(260)} className="gap-sm">
            <Txt variant="display">{t.sentTitle}</Txt>
            <Txt className="text-text-muted">{t.sentBody(reference)}</Txt>
          </Animated.View>
          <Animated.View entering={FadeInDown.delay(380)}>
            <SwapPair mine={mine.data} theirs={theirs.data} />
          </Animated.View>
        </View>
      </Sheet>
    );
  }

  return (
    <Sheet
      title={t.proposeTitle}
      footer={
        <View className="gap-[12px]">
          {error && <Txt variant="error">{error.message}</Txt>}
          <Button
            title={t.send}
            icon="send"
            loading={isPending}
            onPress={() => mutate(undefined)}
          />
        </View>
      }
    >
      <SwapPair mine={mine.data} theirs={theirs.data} height={196} />
      <Field
        label={t.message}
        placeholder={t.messagePlaceholder}
        value={message}
        onChangeText={setMessage}
        maxLength={500}
        multiline
      />
      <Txt variant="muted">{t.proposeNote}</Txt>
    </Sheet>
  );
}

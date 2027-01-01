import { useEffect } from 'react';
import { TextInput, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { haptics } from '@/lib/haptics';
import { strings } from '@/strings/en';

import { Txt } from './ui';

const LENGTH = 6;

type Props = { value: string; onChange: (code: string) => void; failed: boolean };

/** Six boxes over one hidden field, so SMS autofill and pasting still work. */
export function CodeInput({ value, onChange, failed }: Props) {
  const shake = useSharedValue(0);
  useEffect(() => {
    if (!failed) return;
    haptics.error();
    shake.set(
      withSequence(
        withRepeat(withTiming(8, { duration: 55 }), 5, true),
        withTiming(0, { duration: 55 }),
      ),
    );
  }, [failed, shake]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: shake.get() }] }));

  return (
    <Animated.View style={style}>
      <View className="flex-row gap-sm" pointerEvents="none">
        {Array.from({ length: LENGTH }, (_, i) => (
          <View
            key={i}
            className={`h-[66px] flex-1 items-center justify-center rounded-md border-2 ${
              failed
                ? 'border-danger bg-danger-soft'
                : i === value.length
                  ? 'border-primary bg-background'
                  : 'border-surface bg-surface'
            }`}
          >
            <Txt variant="title" accessibilityRole="text">
              {value[i] ?? ''}
            </Txt>
          </View>
        ))}
      </View>
      <TextInput
        accessibilityLabel={strings.signIn.code}
        value={value}
        onChangeText={(text) => onChange(text.replace(/\D/g, '').slice(0, LENGTH))}
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        caretHidden
        autoFocus
        className="absolute h-full w-full text-transparent opacity-[0.02]"
      />
    </Animated.View>
  );
}

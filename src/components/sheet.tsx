import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { strings } from '@/strings/en';

import { IconButton, Txt } from './ui';

type SheetProps = { title: string; children: ReactNode; footer?: ReactNode };

export const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** Page opened on top of the tabs, with a close button and an optional fixed footer. */
export function Sheet({ title, children, footer }: SheetProps) {
  return (
    <SafeAreaView
      edges={Platform.OS === 'ios' ? ['bottom'] : ['top', 'bottom']}
      style={{ flex: 1 }}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={60}
      >
        <View className="flex-row items-center justify-between border-b border-border px-md py-sm">
          <Txt variant="subtitle">{title}</Txt>
          <IconButton icon="close" label={strings.common.close} onPress={goBack} />
        </View>
        <ScrollView
          contentContainerClassName="items-center p-md pb-xl"
          keyboardShouldPersistTaps="handled"
        >
          <View className="w-full max-w-content gap-lg">{children}</View>
        </ScrollView>
        {footer && (
          <View className="items-center border-t border-border bg-background p-md">
            <View className="w-full max-w-content">{footer}</View>
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

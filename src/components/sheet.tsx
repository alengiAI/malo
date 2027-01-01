import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { strings } from '@/strings/en';

import { IconButton, Txt } from './ui';

type SheetProps = { title?: string; children: ReactNode; footer?: ReactNode };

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
        // Android draws the app behind the keyboard too, so it needs this as much as iOS.
        behavior="padding"
        keyboardVerticalOffset={Platform.OS === 'ios' ? 60 : 0}
      >
        <View className="flex-row items-center justify-between px-[20px] pb-sm pt-[20px]">
          <Txt variant="title" className="flex-1">
            {title}
          </Txt>
          <IconButton icon="close" label={strings.common.close} onPress={goBack} />
        </View>
        <ScrollView
          contentContainerClassName="items-center px-[20px] pt-md pb-xl"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="w-full max-w-content gap-xl">{children}</View>
        </ScrollView>
        {footer && (
          <View className="items-center bg-background px-[20px] pb-sm pt-md">
            <View className="w-full max-w-content">{footer}</View>
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

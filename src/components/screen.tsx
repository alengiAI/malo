import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Txt } from './ui';

type ScreenProps = { title: string; children: ReactNode };

/** Standard tab page: safe areas, scrolling, and a readable width on larger screens. */
export function Screen({ title, children }: ScreenProps) {
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1 }}>
      <ScrollView
        contentContainerClassName="grow items-center p-md pb-2xl"
        keyboardShouldPersistTaps="handled"
      >
        <View className="w-full max-w-content gap-lg">
          <Txt variant="display">{title}</Txt>
          {children}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

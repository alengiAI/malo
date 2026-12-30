import type { ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type ScreenProps = { title: string; children: ReactNode };

/** Standard page: safe areas, scrolling, and a readable width on larger screens. */
export function Screen({ title, children }: ScreenProps) {
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1 }}>
      <ScrollView contentContainerClassName="grow items-center p-md">
        <View className="w-full max-w-content gap-lg">
          <Text accessibilityRole="header" className="text-display font-bold text-text">
            {title}
          </Text>
          {children}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

import { StatusBar } from 'expo-status-bar';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuthForm } from '@/components/auth-form';
import { PANEL, Street } from '@/components/street';
import { Txt } from '@/components/ui';
import { strings } from '@/strings/en';

/** One window after another, as people come home in the evening. */
const HOMES = [2, 0, 4, 1, 3] as const;

/** The first page for anyone who is not signed in. Nothing else in the app can be reached from it. */
export default function SignInScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  return (
    <View className="flex-1 bg-background">
      <StatusBar style="light" />
      {/* Stays behind the clock while the page scrolls. */}
      <View style={{ height: insets.top, backgroundColor: PANEL }} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior="padding"
        // The list does this by itself on iOS, and brings the field being typed in into view.
        enabled={Platform.OS === 'android'}
      >
        <ScrollView
          automaticallyAdjustKeyboardInsets
          bounces={false}
          overScrollMode="never"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        >
          <View style={{ backgroundColor: PANEL }} className="pt-[20px]">
            <View className="w-full max-w-content gap-[2px] self-center px-[20px]">
              <Txt variant="display" accessibilityRole="text" className="text-on-dark">
                {strings.signIn.brand}
              </Txt>
              <Txt className="text-on-dark">{strings.signIn.promise}</Txt>
            </View>
            <View className="mt-[12px]">
              <Street lit={HOMES} height={Math.min(width, 720) * 0.3} />
            </View>
          </View>
          <View className="w-full max-w-content gap-lg self-center px-[20px] pt-[28px]">
            <AuthForm>
              {({ title, body, content }) => (
                <>
                  <View className="gap-[4px]">
                    <Txt variant="title">{title}</Txt>
                    {body && <Txt className="text-text-muted">{body}</Txt>}
                  </View>
                  {content}
                </>
              )}
            </AuthForm>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

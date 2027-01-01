import '@/global.css';

import { BricolageGrotesque_700Bold } from '@expo-google-fonts/bricolage-grotesque/700Bold';
import { Figtree_400Regular } from '@expo-google-fonts/figtree/400Regular';
import { Figtree_500Medium } from '@expo-google-fonts/figtree/500Medium';
import { Figtree_600SemiBold } from '@expo-google-fonts/figtree/600SemiBold';
import { Figtree_700Bold } from '@expo-google-fonts/figtree/700Bold';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Toaster } from 'sonner-native';

import { Icon } from '@/components/icon';
import { AuthProvider, useAuth } from '@/context/auth';
import { FiltersProvider } from '@/context/filters';
import { LookProvider, useTheme } from '@/theme/theme';
import { fonts } from '@/theme/tokens';

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 60_000 } } });

/** Everything that is drawn in the look the person chose. */
function App() {
  const { colors, scheme } = useTheme();
  const { ready, signedIn } = useAuth();

  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);

  // The splash screen is still up, so nobody sees the login page for a moment and then the app.
  if (!ready) return null;

  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const theme = {
    ...base,
    colors: {
      ...base.colors,
      primary: colors.primary,
      background: colors.background,
      card: colors.background,
      text: colors.text,
      border: colors.border,
    },
  };
  return (
    <ThemeProvider value={theme}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }}>
        {/* Signing out closes every page of the app at once and leaves only the login page. */}
        <Stack.Protected guard={signedIn} redirectTo="sign-in">
          <Stack.Screen name="(app)" options={{ animation: 'fade' }} />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn} redirectTo="(app)">
          <Stack.Screen name="sign-in" options={{ animation: 'fade' }} />
        </Stack.Protected>
      </Stack>
      <Toaster
        position="top-center"
        duration={1800}
        icons={{ info: <Icon name="check" size={18} color={colors['on-primary']} /> }}
        toastOptions={{
          style: { backgroundColor: colors.primary, borderRadius: 999 },
          titleStyle: { color: colors['on-primary'], fontFamily: fonts.semibold },
        }}
      />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    BricolageGrotesque_700Bold,
    Figtree_400Regular,
    Figtree_500Medium,
    Figtree_600SemiBold,
    Figtree_700Bold,
  });
  // If the fonts fail, the app still opens with the system font.
  if (!fontsLoaded && !fontError) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <FiltersProvider>
            <LookProvider>
              <App />
            </LookProvider>
          </FiltersProvider>
        </AuthProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}

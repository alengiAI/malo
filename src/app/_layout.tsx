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
import { AuthProvider } from '@/context/auth';
import { FiltersProvider } from '@/context/filters';
import { LookProvider, useTheme } from '@/theme/theme';
import { fonts } from '@/theme/tokens';

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 60_000 } } });

export const unstable_settings = { anchor: '(tabs)' };

/** Everything that is drawn in the look the person chose. */
function App() {
  const { colors, scheme } = useTheme();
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
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="listing/[id]" />
        <Stack.Screen name="map" options={{ animation: 'fade' }} />
        <Stack.Screen
          name="photos/[id]"
          options={{ presentation: 'fullScreenModal', animation: 'fade' }}
        />
        <Stack.Screen name="filters" options={{ presentation: 'modal' }} />
        <Stack.Screen name="request/[id]" options={{ presentation: 'modal' }} />
        <Stack.Screen name="swap/[id]" />
        <Stack.Screen name="swap/edit" options={{ presentation: 'modal' }} />
        <Stack.Screen name="swap/propose/[id]" options={{ presentation: 'modal' }} />
        <Stack.Screen name="account/details" options={{ presentation: 'modal' }} />
        <Stack.Screen name="account/password" options={{ presentation: 'modal' }} />
        <Stack.Screen name="admin/index" options={{ presentation: 'modal' }} />
        <Stack.Screen name="admin/swap/[id]" options={{ presentation: 'modal' }} />
        <Stack.Screen name="sign-in" options={{ presentation: 'modal' }} />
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
  const ready = fontsLoaded || fontError !== null;

  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);

  if (!ready) return null;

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

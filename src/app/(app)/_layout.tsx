import { Stack } from 'expo-router';

export const unstable_settings = { anchor: '(tabs)' };

/** Everything that only people who are signed in can open. */
export default function AppLayout() {
  return (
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
      <Stack.Screen name="account/reset" options={{ presentation: 'modal' }} />
      <Stack.Screen name="admin/index" options={{ presentation: 'modal' }} />
      <Stack.Screen name="admin/swap/[id]" options={{ presentation: 'modal' }} />
    </Stack>
  );
}

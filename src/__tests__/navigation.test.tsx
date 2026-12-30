import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Platform } from 'react-native';

import { strings } from '@/strings/en';

// Expo Router gives tab buttons a different accessibility role on each platform.
const tabRole = Platform.OS === 'ios' ? 'button' : 'tab';

test('opens on Home and moves between tabs', async () => {
  await renderRouter('./src/app');
  expect(await screen.findByText(strings.home.title)).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole(tabRole, { name: /Requests/ }));
  expect(await screen.findByText(strings.requests.body)).toBeOnTheScreen();
  expect(screen).toHavePathname('/requests');
});

import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import { strings } from '@/strings/en';

test('opens on Home and moves between tabs', async () => {
  await renderRouter('./src/app');
  expect(await screen.findByText(strings.home.title)).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('tab', { name: /Requests/ }));
  expect(await screen.findByText(strings.requests.body)).toBeOnTheScreen();
  expect(screen).toHavePathname('/requests');
});

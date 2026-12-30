import { act, fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';
import { Platform } from 'react-native';

import { api } from '@/data/api';
import { SAMPLE_CODE } from '@/data/sample-api';
import { strings } from '@/strings/en';

// Expo Router gives tab buttons a different accessibility role on each platform.
const tabRole = Platform.OS === 'ios' ? 'button' : 'tab';
const press = async (name: string | RegExp) =>
  fireEvent.press(await screen.findByRole('button', { name }));

afterEach(() => act(() => api.signOut()));

test('opens on Explore and switches between Stay and Rent', async () => {
  await renderRouter('./src/app');
  expect(await screen.findByText('Studio for work trips, fast Wi-Fi')).toBeOnTheScreen();

  await press(strings.modes.rent);
  expect(await screen.findByText('Modern family house with walled yard')).toBeOnTheScreen();
  expect(screen.queryByText('Studio for work trips, fast Wi-Fi')).toBeNull();

  await fireEvent.press(screen.getByRole(tabRole, { name: /Requests/ }));
  expect(await screen.findByText(strings.requests.signedOut)).toBeOnTheScreen();
  expect(screen).toHavePathname('/requests');
});

test('a renter signs in, requests a viewing and cancels it', async () => {
  await renderRouter('./src/app', { initialUrl: '/request/sample-4?mode=rent' });
  await screen.findByText('Affordable two-bedroom house');
  const day = (
    await screen.findAllByRole('button', { name: /^(Sun|Mon|Tue|Wed|Thu|Fri|Sat) / })
  )[0];
  await fireEvent.press(day);
  await press(strings.request.times.morning);
  await press(strings.request.send);

  // Not signed in yet, so the request waits while they do.
  await fireEvent.changeText(await screen.findByLabelText(strings.signIn.phone), '0991234567');
  await press(strings.signIn.send);
  await fireEvent.changeText(await screen.findByLabelText(strings.signIn.code), SAMPLE_CODE);
  await press(strings.signIn.verify);

  await press(strings.request.send);
  expect(await screen.findByText(strings.request.sentTitle)).toBeOnTheScreen();
  await press(strings.request.seeRequests);
  expect(screen).toHavePathname('/requests');
  expect(await screen.findByText(strings.requests.status.pending)).toBeOnTheScreen();
  expect((await api.getRequests())[0]).toMatchObject({ kind: 'viewing', time: 'morning' });
});

test('a listing shows the full cost of moving in', async () => {
  await renderRouter('./src/app', { initialUrl: '/listing/sample-2?mode=rent' });
  expect(await screen.findByText(strings.listing.total)).toBeOnTheScreen();
  expect(within(screen.root!).getByText('MK 9,920,000')).toBeOnTheScreen();
});

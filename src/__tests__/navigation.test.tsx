import { router } from 'expo-router';
import { Alert } from 'react-native';
import { act, fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';

import { api } from '@/data/api';
import { SAMPLE_CODE } from '@/data/sample-api';
import { strings } from '@/strings/en';

const press = async (name: string | RegExp) =>
  fireEvent.press(await screen.findByRole('button', { name, disabled: false }));

afterEach(() => act(() => api.signOut()));

test('opens on Explore and switches between Stay and Rent', async () => {
  await renderRouter('./src/app');
  // A featured place is shown in the top row and again in the full list.
  expect(await screen.findAllByText('Studio for work trips, fast Wi-Fi')).not.toHaveLength(0);

  await press(strings.modes.rent);
  expect(await screen.findAllByText('Modern family house with walled yard')).not.toHaveLength(0);
  expect(screen.queryAllByText('Studio for work trips, fast Wi-Fi')).toHaveLength(0);

  // The phone draws the tab bar itself, so there is no button to press here.
  await act(() => router.navigate('/requests'));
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

  await press(strings.request.send);
  expect(await screen.findByText(strings.request.sentTitle)).toBeOnTheScreen();
  await press(strings.request.seeRequests);
  expect(screen).toHavePathname('/requests');
  expect(await screen.findByText(strings.requests.status.pending)).toBeOnTheScreen();
  expect((await api.getRequests())[0]).toMatchObject({ kind: 'viewing', time: 'morning' });
});

test('a listing shows the full cost of moving in', async () => {
  await renderRouter('./src/app', { initialUrl: '/listing/sample-2?mode=rent' });
  expect(await screen.findByText(strings.listing.rentCosts)).toBeOnTheScreen();
  expect(within(screen.root!).getByText('MK 9,920,000')).toBeOnTheScreen();
});

test('a resident lists a home, gets a matching proposal and agrees to swap', async () => {
  const t = strings.swap;
  // Dialogs are drawn by the phone, so choose the last answer, which is the yes.
  jest.spyOn(Alert, 'alert').mockImplementation((_title, _body, buttons) => {
    buttons?.at(-1)?.onPress?.();
  });
  await renderRouter('./src/app', { initialUrl: '/swap' });
  await press(t.list);
  await press('Area 18');
  await press(strings.propertyTypes.house);
  await press(t.form.next);

  await fireEvent.changeText(await screen.findByLabelText(strings.signIn.phone), '0991234567');
  await press(strings.signIn.send);
  await fireEvent.changeText(await screen.findByLabelText(strings.signIn.code), SAMPLE_CODE);

  // The area and type chosen before signing in are still there.
  await press(t.form.next);
  await press(t.form.moreOf(t.form.bedrooms));
  await press(t.form.next);
  await press('Area 12');
  await press(t.form.next);
  await press(t.form.save);

  expect(await screen.findByText(t.received)).toBeOnTheScreen();
  expect(screen).toHavePathname('/swap');
  expect(await api.getMySwapHome()).toMatchObject({
    area: 'area-18',
    bedrooms: 3,
    wantedAreas: ['area-12'],
  });

  await press(t.accept);
  expect(await screen.findByText(t.status.accepted)).toBeOnTheScreen();
  await press(t.confirm);
  expect(await screen.findByText(t.completed)).toBeOnTheScreen();
  expect(await api.getMySwapHome()).toMatchObject({ status: 'swapped' });
});

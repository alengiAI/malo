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

const signIn = () => act(() => api.verifyCode('+265991234567', SAMPLE_CODE));

test('an admin turns a home down with a reason and closes a report', async () => {
  const t = strings.admin;
  const decide = jest.spyOn(api, 'decideHome');
  await signIn();
  await renderRouter('./src/app', { initialUrl: '/profile' });
  await press(t.open);
  expect(screen).toHavePathname('/admin');
  await press(/Area.12/);
  expect(await screen.findByText('SH-2100')).toBeOnTheScreen();
  // Nothing can be approved before saying what was checked.
  expect(screen.getByRole('button', { name: t.approve })).toBeDisabled();
  await press(t.turnDown);
  expect(screen.getByRole('button', { name: t.sendReason })).toBeDisabled();
  await press(t.reasons[0]);
  await press(t.sendReason);
  expect(await screen.findByText(t.noHomes)).toBeOnTheScreen();
  expect(decide).toHaveBeenCalledWith(
    expect.objectContaining({ approve: false, note: t.reasons[0] }),
  );

  await press(t.tabs.reports);
  expect(await screen.findByText(t.reportCategories.wrong_details)).toBeOnTheScreen();
  await press(t.closeReport);
  expect(await screen.findByText(t.noReports)).toBeOnTheScreen();
  // While the app is still open, so it also clears what it remembers about this person.
  await act(() => api.signOut());
});

test('people who are not admins see neither the link nor the page', async () => {
  await signIn();
  const profile = (await api.getProfile())!;
  const spy = jest.spyOn(api, 'getProfile').mockResolvedValue({ ...profile, isAdmin: false });
  await renderRouter('./src/app', { initialUrl: '/profile' });
  expect(await screen.findByLabelText(strings.profile.name)).toBeOnTheScreen();
  expect(screen.queryByText(strings.admin.open)).toBeNull();
  await act(() => router.navigate('/admin'));
  expect(await screen.findByText(strings.admin.notAllowed)).toBeOnTheScreen();
  spy.mockRestore();
});

import { router } from 'expo-router';
import { Alert, Appearance } from 'react-native';
import { act, fireEvent, renderRouter, screen, waitFor, within } from 'expo-router/testing-library';

import { api } from '@/data/api';
import { SAMPLE_CODE } from '@/data/sample-api';
import { strings } from '@/strings/en';

const { places } = strings;

const press = async (name: string | RegExp) =>
  fireEvent.press(await screen.findByRole('button', { name, disabled: false }));

const type = async (label: string, text: string) =>
  fireEvent.changeText(await screen.findByLabelText(label), text);

async function createAccount() {
  await press(strings.signIn.toCreate);
  await type(strings.signIn.phone, '0991234567');
  await type(strings.signIn.password, 'first-password');
  await press(strings.signIn.submit.create);
  await type(strings.signIn.code, SAMPLE_CODE);
}

/** Dialogs are drawn by the phone, so choose the last answer, which is the yes. */
const sayYes = () =>
  jest.spyOn(Alert, 'alert').mockImplementation((_title, _body, buttons) => {
    buttons?.at(-1)?.onPress?.();
  });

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
  await createAccount();

  await press(strings.request.send);
  expect(await screen.findByText(strings.request.sentTitle)).toBeOnTheScreen();
  await press(strings.request.seeRequests);
  expect(screen).toHavePathname('/requests');
  // Shown here, and as the next thing coming up on Profile.
  expect(await screen.findAllByText(strings.requests.status.pending)).not.toHaveLength(0);
  expect((await api.getRequests())[0]).toMatchObject({ kind: 'viewing', time: 'morning' });
});

test('a listing shows the full cost of moving in', async () => {
  await renderRouter('./src/app', { initialUrl: '/listing/sample-2?mode=rent' });
  expect(await screen.findByText(strings.listing.rentCosts)).toBeOnTheScreen();
  expect(within(screen.root!).getByText('MK 9,920,000')).toBeOnTheScreen();
});

test('a resident lists a home, gets a matching proposal and agrees to swap', async () => {
  const t = strings.swap;
  sayYes();
  await renderRouter('./src/app', { initialUrl: '/swap' });
  await press(t.list);
  await press(`${places.area}, ${places.chooseArea}`);
  await type(places.search, 'chimutu');
  await press(/^Area 18/);
  await press(strings.propertyTypes.house);
  await press(t.form.next);

  await createAccount();

  // The area and type chosen before signing in are still there.
  await press(t.form.next);
  await press(t.form.moreOf(t.form.bedrooms));
  await press(t.form.next);
  await press(`${places.areas}, ${places.chosen(0)}`);
  await press(/^Area 12/);
  await press(places.done(1));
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
  expect(await screen.findByText(strings.profile.account)).toBeOnTheScreen();
  expect(screen.queryByText(strings.admin.open)).toBeNull();
  await act(() => router.navigate('/admin'));
  expect(await screen.findByText(strings.admin.notAllowed)).toBeOnTheScreen();
  spy.mockRestore();
});

test('codes are for new accounts and forgotten passwords, a password is for signing in', async () => {
  const t = strings.signIn;
  sayYes();
  const sendCode = jest.spyOn(api, 'sendCode');
  // The page behind the sheet has a button with the same name.
  const submitSignIn = async () =>
    await fireEvent.press(
      (await screen.findAllByRole('button', { name: t.submit.signIn })).at(-1)!,
    );
  await renderRouter('./src/app', { initialUrl: '/profile' });
  await act(() => router.push('/sign-in'));

  // A number nobody has used cannot sign in or reset a password.
  await type(t.phone, '0888000111');
  await type(t.password, 'whatever');
  await submitSignIn();
  expect(await screen.findByText(t.errors.invalid_credentials)).toBeOnTheScreen();
  await press(t.forgot);
  await type(t.newPassword, 'short');
  await press(t.submit.reset);
  expect(await screen.findByText(t.shortPassword)).toBeOnTheScreen();
  await type(t.newPassword, 'long-enough');
  await press(t.submit.reset);
  expect(await screen.findByText(t.errors.otp_disabled)).toBeOnTheScreen();

  await press(t.toSignIn);
  await createAccount();
  await press(strings.profile.signOut);

  // Signing in again needs no code.
  sendCode.mockClear();
  await act(() => router.push('/sign-in'));
  await type(t.phone, '0991234567');
  await type(t.password, 'first-password');
  await submitSignIn();
  await press(strings.profile.signOut);
  expect(sendCode).not.toHaveBeenCalled();

  // When the new password cannot be saved, it can be tried again without another code.
  jest.spyOn(api, 'setPassword').mockRejectedValueOnce(new Error('offline'));
  await act(() => router.push('/sign-in'));
  await press(t.forgot);
  await type(t.phone, '0991234567');
  await type(t.newPassword, 'second-password');
  await press(t.submit.reset);
  await type(t.code, SAMPLE_CODE);
  expect(await screen.findByText(t.saveFailed)).toBeOnTheScreen();
  await press(t.savePassword);
  await press(strings.profile.signOut);
  await expect(api.signIn('+265991234567', 'first-password')).rejects.toThrow();
  await act(() => api.signIn('+265991234567', 'second-password'));
});

test('profile saves a contact choice at once, a new name, and a new password', async () => {
  const t = strings.profile;
  await signIn();
  await act(() => api.setPassword('first-password'));
  await renderRouter('./src/app', { initialUrl: '/profile' });
  await press(t.contactMethods.call);
  const call = { name: t.contactMethods.call, selected: true };
  expect(await screen.findByRole('button', call)).toBeOnTheScreen();

  await fireEvent.press((await screen.findAllByRole('button', { name: t.details }))[0]);
  await type(t.name, ' Tadala Banda ');
  await press(t.save);
  expect(await screen.findByText('Tadala Banda')).toBeOnTheScreen();
  expect(await api.getProfile()).toMatchObject({ name: 'Tadala Banda', preferredContact: 'call' });

  await press(t.password);
  await type(t.currentPassword, 'not-this-one');
  await type(strings.signIn.newPassword, 'second-password');
  await press(t.changePassword);
  expect(await screen.findByText(t.wrongPassword)).toBeOnTheScreen();
  await type(t.currentPassword, 'first-password');
  await press(t.changePassword);
  await waitFor(() => expect(screen).toHavePathname('/profile'));
  await act(() => api.signIn('+265991234567', 'second-password'));
});

test('the look can be light, dark or the same as the phone, and is remembered', async () => {
  const phone = jest.spyOn(Appearance, 'setColorScheme').mockImplementation(() => {});
  await renderRouter('./src/app', { initialUrl: '/profile' });
  const { looks } = strings.profile;
  const selected = (name: string) => screen.findByRole('button', { name, selected: true });
  expect(await selected(looks.system)).toBeOnTheScreen();

  await fireEvent.press(await screen.findByRole('button', { name: looks.dark }));
  expect(await selected(looks.dark)).toBeOnTheScreen();
  expect(localStorage.getItem('malo.look')).toBe('dark');
  expect(phone).toHaveBeenLastCalledWith('dark');

  await fireEvent.press(await screen.findByRole('button', { name: looks.system }));
  expect(await selected(looks.system)).toBeOnTheScreen();
  expect(phone).toHaveBeenLastCalledWith('auto');
});

test('someone new in town picks the city, then an area, and sees where it is', async () => {
  await renderRouter('./src/app', { initialUrl: '/filters' });
  await press(`${places.city}, Lilongwe`);
  // Choosing the city leads straight to its areas.
  await press(/^Lilongwe/);
  expect(await screen.findByText(places.areaTitle('Lilongwe'))).toBeOnTheScreen();
  await press(/^Area 14, MAGU campus/);
  expect(await screen.findByText('MAGU campus and residential houses')).toBeOnTheScreen();
  expect(screen.getByText(places.away(1.6))).toBeOnTheScreen();
  // Nothing is listed there yet, so the nearest area that has something comes first.
  expect(screen.getByText(strings.filters.nearest)).toBeOnTheScreen();
  const near = screen.getAllByRole('button', { name: /^(Area \d+|City Centre), 1 place$/ });
  expect(near[0]).toHaveAccessibleName('City Centre, 1 place');

  await press(/^Area, Area 14/);
  await press(new RegExp(`^${places.anyArea}`));
  await press(`${places.area}, ${places.anyArea}`);
  await press(/^Area 10, Nyama.*1 place$/);
  await press(strings.filters.show(1));
  expect((await screen.findAllByText('Area 10')).length).toBeGreaterThan(0);
});

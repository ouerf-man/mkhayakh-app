import { ActionSheetIOS, Alert, Linking, Platform } from 'react-native';
import { LINKS } from '@/src/core/links';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { fill } from '@/src/core/copy/copy';
import { ar } from '@/src/core/copy/ar-TN';
import { createMemoryStore } from '@/src/core/history/store';
import { defaultSettings, HistoryRepo } from '@/src/core/history/repo';
import { MockUsageSource } from '@/src/platform/mock/MockUsageSource';
import { AppProvider } from '@/src/state/AppProvider';
import Settings from '@/app/(tabs)/settings';

async function setup(limitMinutes: number | null, firstDay = false) {
  const store = createMemoryStore();
  const repo = new HistoryRepo(store);
  repo.saveSettings({ ...defaultSettings(), onboardedAt: firstDay ? '2026-10-28' : '2026-10-01', baselineEndsOn: firstDay ? '2026-11-04' : '2026-10-08',
    limitMinutes, limitSetOn: firstDay ? '2026-10-28' : '2026-10-22', limitReviewDone: !firstDay });
  await render(<AppProvider source={new MockUsageSource()} store={store} now={() => new Date(2026, 9, 28, 10)}><Settings /></AppProvider>);
  return repo;
}

test('limit stepper works on day one and marks it as override', async () => {
  const repo = await setup(60, true);
  await waitFor(() => expect(screen.getByText(fill(ar.settings.limitValue, { n: 60 }))).toBeTruthy());
  await act(async () => { await fireEvent.press(screen.getByLabelText(ar.settings.minus)); });
  expect(repo.getSettings()).toMatchObject({ limitMinutes: 55, limitIsOverride: true });
  expect(screen.getByText(fill(ar.settings.limitValue, { n: 55 }))).toBeTruthy();
});

test('shows next week preview on day one', async () => {
  await setup(60, true);
  await waitFor(() => expect(screen.getByText(new RegExp(fill(ar.settings.nextWeek, { n: 50 })))).toBeTruthy());
});

test('an accepted suggestion shows when it starts; a manual change applies it now (D-040)', async () => {
  const store = createMemoryStore();
  const repo = new HistoryRepo(store);
  repo.saveSettings({ ...defaultSettings(), onboardedAt: '2026-10-20', baselineEndsOn: '2026-10-27', limitMinutes: 60,
    limitSetOn: '2026-10-29', limitReviewDone: true, pendingLimit: { minutes: 35, from: '2026-10-29' } });
  await render(<AppProvider source={new MockUsageSource()} store={store} now={() => new Date(2026, 9, 28, 10)}><Settings /></AppProvider>);
  await waitFor(() => expect(screen.getByText(fill(ar.settings.fromTomorrow, { n: 35 }))).toBeTruthy());
  expect(screen.getByText(fill(ar.settings.limitValue, { n: 60 }))).toBeTruthy();
  await act(async () => { await fireEvent.press(screen.getByLabelText(ar.settings.minus)); });
  expect(repo.getSettings()).toMatchObject({ limitMinutes: 30, pendingLimit: null, limitIsOverride: true, limitSetOn: '2026-10-28' });
});

test('roast toggle saves', async () => {
  const repo = await setup(60);
  await waitFor(() => expect(screen.getByLabelText(ar.settings.roast)).toBeTruthy());
  await act(async () => { await fireEvent(screen.getByLabelText(ar.settings.roast), 'valueChange', false); });
  expect(repo.getSettings().roastOn).toBe(false);
});



test('quiet hours are absent on iOS while stored settings stay compatible', async () => {
  const repo = await setup(60);
  expect(screen.queryByText('23:00 – 07:00')).toBeNull();
  expect(repo.getSettings().quietHours).toEqual({ start: '23:00', end: '07:00' });
});


const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
const mockChoose = jest.fn<Promise<void>, [string]>(async () => {});
jest.mock('@/src/platform/language', () => ({ chooseLanguage: (l: string) => mockChoose(l) }));
jest.mock('expo-constants', () => ({ __esModule: true, default: { expoConfig: { version: '1.0.0' } } }));

test('feedback and follow open Instagram', async () => {
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  await setup(60);
  await fireEvent.press(screen.getByText(ar.settings.feedback));
  expect(open).toHaveBeenCalledWith(LINKS.feedback);
  await fireEvent.press(screen.getByText(ar.settings.follow));
  expect(open).toHaveBeenCalledWith(LINKS.instagram);
});

test('sources row opens the sources screen', async () => {
  await setup(60);
  await fireEvent.press(screen.getByText(ar.settings.sources));
  expect(mockPush).toHaveBeenCalledWith('/sources');
});

test('language choice needs separate restart confirmation', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const sheet = jest.spyOn(ActionSheetIOS, 'showActionSheetWithOptions').mockImplementation(() => {});
  await setup(60);
  await fireEvent.press(screen.getByText(ar.settings.language));
  expect(sheet.mock.calls[0]![0].options).toEqual([ar.languageNames.ar, ar.languageNames.fr, ar.languageNames.en, ar.settings.languageConfirmNo]);
  await act(() => { sheet.mock.calls[0]![1](2); });
  expect(mockChoose).not.toHaveBeenCalled();
  const buttons = alert.mock.calls[0]![2]!;
  expect(buttons.map((b) => b.text)).toEqual([ar.settings.languageConfirmNo, ar.settings.languageConfirmYes]);
  await act(() => { buttons[1]!.onPress!(); });
  expect(mockChoose).toHaveBeenCalledWith('en');
});

test('cancelling language selection leaves the current choice alone', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const sheet = jest.spyOn(ActionSheetIOS, 'showActionSheetWithOptions').mockImplementation(() => {});
  await setup(60);
  await fireEvent.press(screen.getByText(ar.settings.language));
  await act(() => { sheet.mock.calls[0]![1](3); });
  expect(alert).not.toHaveBeenCalled();
  expect(mockChoose).not.toHaveBeenCalled();
});

test('on Android the language choice is an alert (ActionSheetIOS does not exist there)', async () => {
  const os = Platform.OS;
  Object.defineProperty(Platform, 'OS', { configurable: true, get: () => 'android' });
  try {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const sheet = jest.spyOn(ActionSheetIOS, 'showActionSheetWithOptions').mockImplementation(() => {});
    await setup(60);
    await fireEvent.press(screen.getByText(ar.settings.language));
    expect(sheet).not.toHaveBeenCalled();
    const [title, , choices, options] = alert.mock.calls[0]!;
    expect(title).toBe(ar.settings.language);
    expect(choices!.map((b) => b.text)).toEqual([ar.languageNames.ar, ar.languageNames.fr, ar.languageNames.en]);
    expect(options).toMatchObject({ cancelable: true });
    await act(() => { choices![1]!.onPress!(); });
    const confirm = alert.mock.calls[1]![2]!;
    expect(confirm.map((b) => b.text)).toEqual([ar.settings.languageConfirmNo, ar.settings.languageConfirmYes]);
    await act(() => { confirm[1]!.onPress!(); });
    expect(mockChoose).toHaveBeenCalledWith('fr');
  } finally {
    Object.defineProperty(Platform, 'OS', { configurable: true, get: () => os });
  }
});

test('shows the app version', async () => {
  await setup(60);
  expect(screen.getByText(fill(ar.settings.version, { v: '1.0.0' }))).toBeTruthy();
});

beforeEach(() => jest.clearAllMocks());


test('a blocked external link shows a recoverable message', async () => {
  jest.spyOn(Linking, 'openURL').mockRejectedValueOnce(new Error('unavailable'));
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await setup(60);
  await fireEvent.press(screen.getByText(ar.settings.feedback));
  await waitFor(() => expect(alert).toHaveBeenCalledWith(ar.settings.linkErrorTitle, ar.settings.linkErrorBody));
});

const mockNotificationStatus = jest.fn<Promise<boolean | undefined>, []>(async () => undefined);
const mockRequestNotifications = jest.fn<Promise<boolean | undefined>, []>(async () => true);
jest.mock('@/src/platform/notificationPermission', () => ({
  notificationPermissionStatus: () => mockNotificationStatus(),
  requestNotificationPermission: () => mockRequestNotifications(),
}));
beforeEach(() => { mockNotificationStatus.mockReset().mockResolvedValue(undefined); mockRequestNotifications.mockReset().mockResolvedValue(true); });
test('revoked OS notifications turn the app preference off when Settings opens', async () => {
  mockNotificationStatus.mockResolvedValueOnce(false);
  const repo = await setup(60);
  await waitFor(() => expect(repo.getSettings().notificationsOn).toBe(false));
});
test('denied notification permission never turns the switch on', async () => {
  const repo = await setup(60);
  await fireEvent(screen.getByLabelText(ar.settings.notifications), 'valueChange', false);
  mockRequestNotifications.mockResolvedValueOnce(false);
  await fireEvent(screen.getByLabelText(ar.settings.notifications), 'valueChange', true);
  expect(repo.getSettings().notificationsOn).toBe(false);
  expect(Alert.alert).toHaveBeenCalledWith(ar.settings.notifications, ar.recovery.notification, expect.any(Array));
});

test('the limit stepper disables the control at its bound', async () => {
  await setup(5, true);
  expect(await screen.findByRole('button', { name: ar.settings.minus, disabled: true })).toBeTruthy();
});

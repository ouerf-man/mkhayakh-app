import { getCopy, setLanguage } from '@/src/core/copy';
import { fill } from '@/src/core/copy/copy';
import Language from '@/app/(onboarding)/language';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { AccessibilityInfo, Linking } from 'react-native';
import { ar } from '@/src/core/copy/ar-TN';
import { defaultSettings, HistoryRepo } from '@/src/core/history/repo';
import { createMemoryStore } from '@/src/core/history/store';
import { MockUsageSource } from '@/src/platform/mock/MockUsageSource';
import { AppProvider } from '@/src/state/AppProvider';
import LimitPick from '@/app/(onboarding)/baseline';
import Permissions from '@/app/(onboarding)/permissions';
import Welcome from '@/app/(onboarding)/welcome';

const mockPush = jest.fn();
const mockBack = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush, replace: mockPush, back: mockBack }) }));

const wrap = (ui: React.ReactElement, source = new MockUsageSource({ auth: 'notDetermined' })) =>
  render(<AppProvider source={source} store={createMemoryStore()}>{ui}</AppProvider>);

beforeEach(() => { mockPush.mockClear(); mockChoose.mockClear(); });

test('welcome → permissions', async () => {
  await wrap(<Welcome />);
  await fireEvent.press(screen.getByText(ar.onboarding.welcomeCta));
  expect(mockPush).toHaveBeenCalledWith('/permissions');
});

test('permissions granted → app picker, then limit pick', async () => {
  await wrap(<Permissions />);
  await fireEvent.press(screen.getByText(ar.onboarding.permCta));
  await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/pick-apps?next=/baseline'));
});

test('permissions denied → explains, opens Settings, and lets the user retry', async () => {
  const source = new MockUsageSource({ auth: 'denied' });
  jest.spyOn(source, 'requestAuthorization').mockResolvedValueOnce('denied').mockResolvedValueOnce('granted');
  const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {});
  const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
  try {
    await wrap(<Permissions />, source);
    await fireEvent.press(screen.getByRole('button', { name: ar.onboarding.permCta }));
    await waitFor(() => expect(screen.getByText(ar.onboarding.permDenied)).toBeTruthy());
    expect(announce).toHaveBeenCalledWith(ar.onboarding.permDenied);
    expect(mockPush).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: ar.onboarding.openSettings }));
    expect(openSettings).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole('button', { name: ar.onboarding.retry }));
    await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/pick-apps?next=/baseline'));
  } finally {
    openSettings.mockRestore();
    announce.mockRestore();
  }
});

const mockChoose = jest.fn<Promise<void>, [string]>(async () => {});
jest.mock('@/src/platform/language', () => ({ chooseLanguage: (l: string) => mockChoose(l), savedLanguage: () => null }));

test('language screen preselects the current language and continues to welcome', async () => {
  await wrap(<Language />);
  expect(screen.getByLabelText(fill(ar.a11y.language, { name: ar.languageNames.ar }))).toBeTruthy();
  await fireEvent.press(screen.getByText(ar.onboarding.languageCta));
  expect(mockChoose).toHaveBeenCalledWith('ar');
  expect(mockPush).toHaveBeenCalledWith('/welcome');
});

test('picking another language saves it (the app then reloads)', async () => {
  await wrap(<Language />);
  await fireEvent.press(screen.getByText('English'));
  await fireEvent.press(screen.getByText(ar.onboarding.languageCta));
  expect(mockChoose).toHaveBeenCalledWith('en');
});


afterEach(() => setLanguage('ar'));
test.each(['ar', 'fr', 'en'] as const)('preselects %s from the boot language', async (language) => {
  setLanguage(language);
  const c = getCopy(language);
  await wrap(<Language />);
  expect(screen.getByLabelText(fill(c.a11y.language, { name: c.languageNames[language] }))).toBeTruthy();
  await fireEvent.press(screen.getByText(c.onboarding.languageCta));
  expect(mockChoose).toHaveBeenCalledWith(language);
});

test('unexpected permission failure stays recoverable and retry succeeds', async () => {
  const source = new MockUsageSource();
  jest.spyOn(source, 'requestAuthorization').mockRejectedValueOnce(new Error('native unavailable'));
  await wrap(<Permissions />, source);
  await fireEvent.press(screen.getByText(ar.onboarding.permCta));
  await waitFor(() => expect(screen.getByText(ar.onboarding.retry)).toBeTruthy());
  expect(mockPush).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByText(ar.onboarding.retry));
  expect(mockPush).toHaveBeenCalledWith('/pick-apps?next=/baseline');
});

test('existing users re-grant permission without starting a new baseline, and can close the screen', async () => {
  const store = createMemoryStore(); const repo = new HistoryRepo(store);
  repo.saveSettings({ ...defaultSettings(), onboardedAt: '2026-10-01', baselineEndsOn: '2026-10-08', limitMinutes: 60, limitSetOn: '2026-10-22' });
  await render(<AppProvider source={new MockUsageSource()} store={store} now={() => new Date(2026, 9, 28)}><Permissions /></AppProvider>);
  await fireEvent.press(screen.getByText(ar.onboarding.permCta));
  expect(mockPush).toHaveBeenCalledWith('/pick-apps?next=/(tabs)');
  expect(repo.getSettings().onboardedAt).toBe('2026-10-01');
  await fireEvent.press(screen.getByLabelText(ar.games.close));
  expect(mockBack).toHaveBeenCalled();
});

test('prefills 60 minutes, supports quick picks and the stepper, and saves the selection', async () => {
  const store = createMemoryStore(); const repo = new HistoryRepo(store);
  const source = new MockUsageSource();
  await render(<AppProvider source={source} store={store} now={() => new Date(2026, 9, 28)}><LimitPick /></AppProvider>);
  expect(screen.getByRole('button', { name: fill(ar.settings.limitValue, { n: 60 }), selected: true })).toBeTruthy();
  expect(screen.getByText(ar.onboarding.limitNote)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: fill(ar.settings.limitValue, { n: 45 }) }));
  expect(screen.getByRole('button', { name: fill(ar.settings.limitValue, { n: 45 }), selected: true })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: ar.settings.plus }));
  expect(screen.getByTestId('picked-limit')).toHaveTextContent(fill(ar.settings.limitValue, { n: 50 }));
  await fireEvent.press(screen.getByRole('button', { name: ar.onboarding.limitCta }));
  await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/(tabs)'));
  expect(repo.getSettings()).toMatchObject({ limitMinutes: 50, onboardedAt: '2026-10-28', baselineEndsOn: '2026-11-04', limitReviewDone: false });
  expect(source.lastPlan?.limitMinutes).toBe(50);
});

test('a failed storage write keeps the choice on screen and can be retried', async () => {
  const store = createMemoryStore();
  await render(<AppProvider source={new MockUsageSource()} store={store}><LimitPick /></AppProvider>);
  await fireEvent.press(screen.getByRole('button', { name: fill(ar.settings.limitValue, { n: 90 }) }));
  const write = jest.spyOn(store, 'set').mockImplementationOnce(() => { throw new Error('disk unavailable'); });
  await fireEvent.press(screen.getByRole('button', { name: ar.onboarding.limitCta }));
  expect(await screen.findByText(ar.recovery.sync)).toBeTruthy();
  expect(mockPush).not.toHaveBeenCalled();
  expect(screen.getByTestId('picked-limit')).toHaveTextContent(fill(ar.settings.limitValue, { n: 90 }));
  await fireEvent.press(screen.getByRole('button', { name: ar.onboarding.limitCta }));
  await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/(tabs)'));
  expect(new HistoryRepo(store).getSettings().limitMinutes).toBe(90);
  write.mockRestore();
});

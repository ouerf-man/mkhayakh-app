import { getCopy, setLanguage } from '@/src/core/copy';
import { fill } from '@/src/core/copy/copy';
import Language from '@/app/(onboarding)/language';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { ar } from '@/src/core/copy/ar-TN';
import { createMemoryStore } from '@/src/core/history/store';
import { MockUsageSource } from '@/src/platform/mock/MockUsageSource';
import { AppProvider } from '@/src/state/AppProvider';
import Permissions from '@/app/(onboarding)/permissions';
import Welcome from '@/app/(onboarding)/welcome';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush, replace: mockPush }) }));

const wrap = (ui: React.ReactElement, source = new MockUsageSource({ auth: 'notDetermined' })) =>
  render(<AppProvider source={source} store={createMemoryStore()}>{ui}</AppProvider>);

beforeEach(() => { mockPush.mockClear(); mockChoose.mockClear(); });

test('welcome → permissions', async () => {
  await wrap(<Welcome />);
  await fireEvent.press(screen.getByText(ar.onboarding.welcomeCta));
  expect(mockPush).toHaveBeenCalledWith('/permissions');
});

test('permissions granted → app picker, then baseline', async () => {
  await wrap(<Permissions />);
  await fireEvent.press(screen.getByText(ar.onboarding.permCta));
  await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/pick-apps?next=/baseline'));
});

test('permissions denied → explains and offers retry', async () => {
  await wrap(<Permissions />, new MockUsageSource({ auth: 'denied' }));
  await fireEvent.press(screen.getByText(ar.onboarding.permCta));
  await waitFor(() => expect(screen.getByText(ar.onboarding.permDenied)).toBeTruthy());
  expect(screen.getByText(ar.onboarding.retry)).toBeTruthy();
  expect(mockPush).not.toHaveBeenCalled();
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

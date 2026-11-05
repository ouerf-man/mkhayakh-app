import { render, screen, waitFor } from '@testing-library/react-native';
import { setLanguage } from '@/src/core/copy';
import { fr } from '@/src/core/copy/fr';
import { createMemoryStore } from '@/src/core/history/store';
import { MockUsageSource } from '@/src/platform/mock/MockUsageSource';
import { AppProvider } from '@/src/state/AppProvider';
import Settings from '@/app/(tabs)/settings';

jest.mock('@/src/platform/language', () => ({ chooseLanguage: jest.fn() }));

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));
afterEach(() => setLanguage('ar'));

test('settings renders in French', async () => {
  setLanguage('fr');
  await render(<AppProvider source={new MockUsageSource()} store={createMemoryStore()}><Settings /></AppProvider>);
  await waitFor(() => expect(screen.getByText(fr.settings.title)).toBeTruthy());
});

test('text direction follows the language at load time', () => {
  jest.isolateModules(() => {
    jest.requireActual<typeof import('@/src/core/copy')>('@/src/core/copy').setLanguage('en');
    expect(jest.requireActual<typeof import('@/src/ui/theme')>('@/src/ui/theme').type.body.writingDirection).toBe('ltr');
  });
  jest.isolateModules(() => {
    expect(jest.requireActual<typeof import('@/src/ui/theme')>('@/src/ui/theme').type.body.writingDirection).toBe('rtl');
  });
});

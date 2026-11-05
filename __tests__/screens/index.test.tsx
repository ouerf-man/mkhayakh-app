import { render } from '@testing-library/react-native';
import Index from '@/app/index';

let mockOnboarded = false;
let mockStatus = 'ready';
let mockLanguage: string | null = null;
const mockRedirect = jest.fn<null, [{ href: string }]>(() => null);
jest.mock('expo-router', () => ({ Redirect: (props: { href: string }) => mockRedirect(props) }));
jest.mock('@/src/state/AppProvider', () => ({ useApp: () => ({ status: mockStatus, onboarded: mockOnboarded }) }));
jest.mock('@/src/platform/language', () => ({ savedLanguage: () => mockLanguage }));
beforeEach(() => { jest.clearAllMocks(); mockStatus = 'ready'; });

test.each([
  [false, null, '/language'],
  [false, 'fr', '/welcome'],
  [true, 'ar', '/(tabs)'],
  [true, null, '/(tabs)'],
])('onboarded=%s, language=%s routes to %s', async (onboarded, language, href) => {
  mockOnboarded = onboarded; mockLanguage = language;
  await render(<Index />);
  expect(mockRedirect).toHaveBeenCalledWith({ href });
});

test('waits for storage hydration before redirecting', async () => {
  mockStatus = 'loading';
  await render(<Index />);
  expect(mockRedirect).not.toHaveBeenCalled();
});

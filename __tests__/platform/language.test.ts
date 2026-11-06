import { I18nManager } from 'react-native';
import { getLanguage, setLanguage } from '@/src/core/copy';
import { bootLanguage, chooseLanguage, deviceLanguage, savedLanguage } from '@/src/platform/language';

const mockStore = new Map<string, string>();
jest.mock('react-native-mmkv', () => ({
  createMMKV: () => ({
    getString: (k: string) => mockStore.get(k),
    set: (k: string, v: string) => void mockStore.set(k, v),
    remove: (k: string) => mockStore.delete(k),
  }),
}));
const mockReload = jest.fn<Promise<void>, unknown[]>(async () => {});
jest.mock('expo', () => ({ reloadAppAsync: (...a: unknown[]) => mockReload(...a) }));
let mockLocale = 'fr-FR';
jest.mock('expo-localization', () => ({ getLocales: () => [{ languageCode: mockLocale.slice(0, 2), languageTag: mockLocale }] }));


let rtl = true;
beforeEach(() => {
  mockStore.clear(); mockReload.mockClear(); mockLocale = 'fr-FR'; rtl = true; setLanguage('ar');
  Object.defineProperty(I18nManager, 'isRTL', { get: () => rtl, configurable: true });
  jest.spyOn(I18nManager, 'forceRTL').mockImplementation((v: boolean) => { rtl = v; });
  jest.spyOn(I18nManager, 'allowRTL').mockImplementation(() => {});
});

test('nothing saved → device language, not saved yet', () => {
  expect(savedLanguage()).toBeNull();
  expect(deviceLanguage()).toBe('fr');
});

test('boot uses the saved language over the device one', () => {
  mockStore.set('language', 'ar');
  expect(bootLanguage()).toBe('ar');
  expect(getLanguage()).toBe('ar');
  expect(mockReload).not.toHaveBeenCalled();
});

test('boot fixes a direction mismatch with one reload', () => {
  // device French, nothing saved, app started RTL
  expect(bootLanguage()).toBe('fr');
  expect(I18nManager.forceRTL).toHaveBeenCalledWith(false);
  expect(mockReload).toHaveBeenCalledTimes(1);
});

test('boot never reloads twice in a row (no reload loop)', () => {
  bootLanguage();
  rtl = true; // pretend the reload did not flip the direction
  bootLanguage();
  expect(mockReload).toHaveBeenCalledTimes(1);
});

test('choosing a language saves it, flips direction and reloads', async () => {
  rtl = true;
  await chooseLanguage('en');
  expect(mockStore.get('language')).toBe('en');
  expect(getLanguage()).toBe('en');
  expect(I18nManager.forceRTL).toHaveBeenLastCalledWith(false);
  expect(mockReload).toHaveBeenCalledTimes(1);
});

test('choosing the current language in the current direction saves without reloading', async () => {
  setLanguage('ar'); rtl = true;
  await chooseLanguage('ar');
  expect(mockStore.get('language')).toBe('ar');
  expect(mockReload).not.toHaveBeenCalled();
});

test('failed reload is handled with close-and-reopen guidance, without a rejection or loop', async () => {
  mockReload.mockRejectedValueOnce(new Error('reload unavailable'));
  await expect(chooseLanguage('en')).resolves.toBe(false);
  expect(mockStore.get('language')).toBe('en');
  expect(getLanguage()).toBe('ar');
  expect(mockStore.has('language.reloading')).toBe(false);
});

test('a failed language write leaves the active language unchanged', async () => {
  const write = jest.spyOn(mockStore, 'set').mockImplementationOnce(() => { throw new Error('disk full'); });
  await expect(chooseLanguage('en')).resolves.toBe(false);
  expect(getLanguage()).toBe('ar'); expect(mockReload).not.toHaveBeenCalled();
  write.mockRestore();
});

test('an unsupported stored language falls back to the device choice', () => {
  mockStore.set('language', 'broken');
  expect(savedLanguage()).toBeNull();
  expect(bootLanguage()).toBe('fr');
});

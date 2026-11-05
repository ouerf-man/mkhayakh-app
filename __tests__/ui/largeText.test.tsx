import { render, screen } from '@testing-library/react-native';
import * as RN from 'react-native';
import { Button } from '@/src/ui/components/Button';
import { Screen } from '@/src/ui/components/Screen';
import { Calendar } from '@/src/ui/components/Calendar';
import { getCopy, setLanguage } from '@/src/core/copy';
import { ar } from '@/src/core/copy/ar-TN';

afterEach(() => { setLanguage('ar'); jest.restoreAllMocks(); });

test('a full-screen flow becomes scrollable at accessibility text sizes', async () => {
  jest.spyOn(RN, 'useWindowDimensions').mockReturnValue({ width: 440, height: 956, scale: 3, fontScale: 3.12 });
  await render(<Screen><RN.Text>{ar.onboarding.welcomeBody}</RN.Text></Screen>);
  expect(screen.getByTestId('screen-scroll')).toBeTruthy();
});

test('action buttons can grow with multi-line enlarged labels', async () => {
  await render(<Button label={ar.onboarding.welcomeCta} onPress={() => {}} />);
  const style = RN.StyleSheet.flatten(screen.getByRole('button').props.style);
  expect(style.height).toBeUndefined();
  expect(style.minHeight).toBeGreaterThanOrEqual(56);
});

test('calendar exposes the date with its HP as one readable item', async () => {
  await render(<Calendar cells={[{ kind: 'day', date: '2026-11-05', day: 5, hp: 64, mood: 'ok', isToday: true, isFuture: false }]} />);
  expect(screen.getByLabelText(/5.*64.*HP/)).toBeTruthy();
});

test.each(['fr', 'en'] as const)('%s calendar supports repeated weekday initials', async (lang) => {
  setLanguage(lang);
  const error = jest.spyOn(console, 'error').mockImplementation(() => {});
  await render(<Calendar cells={[]} />);
  expect(error).not.toHaveBeenCalled();
  for (const day of getCopy(lang).weekdaysLong) expect(screen.getByLabelText(day)).toBeTruthy();
});

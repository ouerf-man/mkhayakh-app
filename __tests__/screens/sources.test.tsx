import { fireEvent, render, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { ar } from '@/src/core/copy/ar-TN';
import { FACT_SOURCES } from '@/src/core/facts';
import Sources from '@/app/sources';

jest.mock('expo-router', () => ({ useRouter: () => ({ back: jest.fn() }) }));

test('lists every fact with its finding and opens the study', async () => {
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  await render(<Sources />);
  for (const f of ar.facts) expect(screen.getByText(f)).toBeTruthy();
  for (const f of ar.factFindings) expect(screen.getByText(f)).toBeTruthy();
  await fireEvent.press(screen.getByText(FACT_SOURCES[2]!.ref));
  expect(open).toHaveBeenCalledWith(FACT_SOURCES[2]!.url);
});

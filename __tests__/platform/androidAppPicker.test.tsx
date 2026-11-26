import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { ScrollView } from 'react-native';
import type { AppInfo, MkUsageNative } from '@/modules/usage-android';
import { ar } from '@/src/core/copy/ar-TN';
import { AndroidAppPicker } from '@/src/platform/android/AndroidAppPicker';

const apps: AppInfo[] = [
  { packageName: 'com.whatsapp', label: 'WhatsApp' },
  { packageName: 'com.instagram.android', label: 'Instagram' },
  { packageName: 'com.zhiliaoapp.musically', label: 'TikTok' },
];
const fake = (o: Partial<MkUsageNative> = {}) => ({
  listLauncherApps: jest.fn(async () => apps), getPickedApps: jest.fn(() => [] as AppInfo[]), setPickedApps: jest.fn(), ...o,
}) as unknown as MkUsageNative;

test('TikTok and Instagram come first and are pre-checked on first pick', async () => {
  const n = fake();
  await render(<AndroidAppPicker onDone={jest.fn()} native={() => n} />);
  await waitFor(() => expect(screen.getAllByRole('checkbox')).toHaveLength(3));
  const boxes = screen.getAllByRole('checkbox');
  expect(boxes[0]).toBeChecked();
  expect(boxes[1]).toBeChecked();
  expect(screen.getByRole('checkbox', { name: 'WhatsApp' })).not.toBeChecked();
});

test('saved picks win over the defaults; done saves labels without icons', async () => {
  const n = fake({ getPickedApps: jest.fn(() => [{ packageName: 'com.whatsapp', label: 'WhatsApp' }]) });
  const onDone = jest.fn();
  await render(<AndroidAppPicker onDone={onDone} native={() => n} />);
  await waitFor(() => expect(screen.getByRole('checkbox', { name: 'WhatsApp' })).toBeChecked());
  await fireEvent.press(screen.getByText(ar.picker.done));
  expect(n.setPickedApps).toHaveBeenCalledWith([{ packageName: 'com.whatsapp', label: 'WhatsApp' }], expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/));
  expect(onDone).toHaveBeenCalledWith(true);
});

test('nothing picked → onDone(false)', async () => {
  const n = fake({ listLauncherApps: jest.fn(async () => [apps[0]!]) });
  const onDone = jest.fn();
  await render(<AndroidAppPicker onDone={onDone} native={() => n} />);
  await waitFor(() => expect(screen.getAllByRole('checkbox')).toHaveLength(1));
  await fireEvent.press(screen.getByText(ar.picker.done));
  expect(onDone).toHaveBeenCalledWith(false);
});

test('a failed list shows the Android error', async () => {
  const n = fake({ listLauncherApps: jest.fn(async () => { throw new Error('x'); }) });
  await render(<AndroidAppPicker onDone={jest.fn()} native={() => n} />);
  await waitFor(() => expect(screen.getByText(ar.android.noApps)).toBeTruthy());
});

test('inside the screen ScrollView the list is plain rows, not a nested VirtualizedList', async () => {
  const n = fake();
  await render(<ScrollView><AndroidAppPicker onDone={jest.fn()} native={() => n} /></ScrollView>);
  await waitFor(() => expect(screen.getAllByRole('checkbox')).toHaveLength(3));
  const count = (node: unknown): number => {
    if (!node || typeof node !== 'object') return 0;
    if (Array.isArray(node)) return node.reduce((n: number, c) => n + count(c), 0);
    const { type, children } = node as { type?: string; children?: unknown };
    return (type === 'RCTScrollView' ? 1 : 0) + count(children);
  };
  expect(count(screen.toJSON())).toBe(1); // only the outer ScrollView
});

test('while the app list loads: a loader, and done stays disabled', async () => {
  let resolve: (list: AppInfo[]) => void = () => {};
  const n = fake({ listLauncherApps: jest.fn(() => new Promise<AppInfo[]>((r) => { resolve = r; })) });
  const onDone = jest.fn();
  await render(<AndroidAppPicker onDone={onDone} native={() => n} />);
  expect(screen.getByText(ar.android.loadingApps)).toBeTruthy();
  expect(screen.getByRole('button', { name: ar.picker.done })).toBeDisabled();
  await fireEvent.press(screen.getByText(ar.picker.done));
  expect(onDone).not.toHaveBeenCalled();

  resolve(apps);
  await waitFor(() => expect(screen.getAllByRole('checkbox')).toHaveLength(3));
  expect(screen.queryByText(ar.android.loadingApps)).toBeNull();
  expect(screen.getByRole('button', { name: ar.picker.done })).toBeEnabled();
});

test('a failed list hides the loader', async () => {
  const n = fake({ listLauncherApps: jest.fn(async () => { throw new Error('x'); }) });
  await render(<AndroidAppPicker onDone={jest.fn()} native={() => n} />);
  await waitFor(() => expect(screen.getByText(ar.android.noApps)).toBeTruthy());
  expect(screen.queryByText(ar.android.loadingApps)).toBeNull();
});

import { createMMKV } from 'react-native-mmkv';
import type { KeyValueStore } from '../core/history/store';

export function createMmkvStore(): KeyValueStore {
  const mmkv = createMMKV({ id: 'mkhayakh' });
  return {
    getString: (k) => mmkv.getString(k),
    set: (k, v) => mmkv.set(k, v),
    delete: (k) => void mmkv.remove(k),
    getAllKeys: () => mmkv.getAllKeys(),
  };
}

import { createUsageSource } from '@/src/platform';
import { MockUsageSource } from '@/src/platform/mock/MockUsageSource';

test('dev builds get the mock source', () => {
  expect(createUsageSource(true)).toBeInstanceOf(MockUsageSource);
});
test('release builds refuse fake data until wave 2', () => {
  expect(() => createUsageSource(false)).toThrow(/wave 2/);
});

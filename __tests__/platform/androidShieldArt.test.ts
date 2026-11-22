import { readFileSync } from 'node:fs';

test.each(['tired', 'rotting', 'yogurt'])('the Android block screen uses the same %s art as the iOS shield', (mood) => {
  const ios = readFileSync(`assets/shield/${mood}.png`);
  const android = readFileSync(`modules/usage-android/android/src/main/res/drawable-nodpi/mk_shield_${mood}.png`);
  expect(android.equals(ios)).toBe(true);
});

import { SCENES } from '@/src/ui/share/scenes';

test('every scene has an image and two hex colors', () => {
  for (const name of ['day', 'tired', 'night', 'yogurt'] as const) {
    expect(SCENES[name].image).toBeTruthy();
    expect(SCENES[name].top).toMatch(/^#[0-9A-F]{6}$/i);
    expect(SCENES[name].bottom).toMatch(/^#[0-9A-F]{6}$/i);
  }
});

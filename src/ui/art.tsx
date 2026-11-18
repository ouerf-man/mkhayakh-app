import { Image, type ImageSourcePropType } from 'react-native';
import type { Mood } from '../core/types';

export const sceneArt = {
  day: require('../../assets/ui/scene-day.webp'),
  tired: require('../../assets/ui/scene-tired.webp'),
  night: require('../../assets/ui/scene-night.webp'),
  yogurt: require('../../assets/ui/scene-yogurt.webp'),
} satisfies Record<string, ImageSourcePropType>;

export const sceneForMood = {
  happy: 'day', ok: 'day', tired: 'tired', rotting: 'night', yogurt: 'yogurt',
} satisfies Record<Mood, keyof typeof sceneArt>;

const stickers = {
  tea: require('../../assets/ui/icon-tea.png'),
  gym: require('../../assets/ui/icon-gym.png'),
  phone: require('../../assets/ui/icon-phone.png'),
  mechmoum: require('../../assets/ui/icon-mechmoum.png'),
  hourglass: require('../../assets/ui/icon-hourglass.png'),
  apps: require('../../assets/ui/icon-apps.png'),
  bell: require('../../assets/ui/icon-bell.png'),
  lock: require('../../assets/ui/icon-lock.png'),
  medal: require('../../assets/ui/icon-medal.png'),
} satisfies Record<string, ImageSourcePropType>;

export type StickerName = keyof typeof stickers;

export function Sticker({ name, size = 44 }: { name: StickerName; size?: number }) {
  return <Image source={stickers[name]} resizeMode="contain" accessible={false} style={{ width: size, height: size }} />;
}

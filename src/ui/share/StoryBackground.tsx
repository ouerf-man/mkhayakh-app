// StoryBackground.tsx — the 9:16 story frame: mood scene + optional sticker in the lower half (D-062).
import type { ReactNode } from 'react';
import { Image, View } from 'react-native';
import type { StoryCard } from '../../core/share/card';
import { SCENES } from './scenes';

export const STORY_SIZE = { width: 360, height: 640 } as const;

export function StoryBackground({ card, children }: { card: StoryCard; children?: ReactNode }) {
  return (
    <View collapsable={false} style={{ width: STORY_SIZE.width, height: STORY_SIZE.height, overflow: 'hidden', alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 150 }}>
      {/* View + absolute Image (ImageBackground is deprecated in RN 0.88). Explicit size: a required
          asset carries its own 1080×1920, which would win over absoluteFill and zoom the scene 3×. */}
      <Image testID={`story-bg-${card.scene}`} source={SCENES[card.scene].image} resizeMode="cover"
        style={{ position: 'absolute', top: 0, left: 0, width: STORY_SIZE.width, height: STORY_SIZE.height }} />
      {children}
    </View>
  );
}

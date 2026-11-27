// StoryBackground.tsx — the 9:16 story frame: mood scene + optional sticker in the lower half (D-062).
import type { ReactNode } from 'react';
import { ImageBackground, View } from 'react-native';
import type { StoryCard } from '../../core/share/card';
import { SCENES } from './scenes';

export const STORY_SIZE = { width: 360, height: 640 } as const;

export function StoryBackground({ card, children }: { card: StoryCard; children?: ReactNode }) {
  return (
    <View collapsable={false} style={{ width: STORY_SIZE.width, height: STORY_SIZE.height, overflow: 'hidden' }}>
      <ImageBackground testID={`story-bg-${card.scene}`} source={SCENES[card.scene].image} resizeMode="cover"
        style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 150 }}>
        {children}
      </ImageBackground>
    </View>
  );
}

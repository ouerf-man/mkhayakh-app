import { Pressable } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { copy } from '../../core/copy';
import { colors, radius } from '../theme';

export function CloseButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={copy.games.close} onPress={onPress}
      style={({ pressed }) => ({ width: 44, height: 44, borderRadius: radius.pill, backgroundColor: colors.card,
        alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.8 : 1 })}>
      <Svg width={18} height={18} viewBox="0 0 18 18" accessible={false}>
        <Path d="M4 4l10 10M14 4L4 14" stroke={colors.ink2} strokeWidth={2} strokeLinecap="round" />
      </Svg>
    </Pressable>
  );
}

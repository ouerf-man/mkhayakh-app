import { Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { copy } from '../../core/copy';
import { MAX_LIMIT, MIN_LIMIT } from '../../core/limit/limit';
import { colors, radius } from '../theme';

export function LimitStepper({ minutes, onChange }: { minutes: number; onChange: (delta: number) => void }) {
  return (
    <View style={{ flexDirection: 'row', alignSelf: 'flex-start', alignItems: 'center', borderRadius: radius.sm, backgroundColor: colors.bg }}>
      {([-5, 5] as const).map((delta) => {
        const disabled = delta < 0 ? minutes <= MIN_LIMIT : minutes >= MAX_LIMIT;
        return (
          <Pressable key={delta} accessibilityRole="button" accessibilityLabel={delta < 0 ? copy.settings.minus : copy.settings.plus}
            accessibilityState={{ disabled }} disabled={disabled} onPress={() => onChange(delta)}
            style={({ pressed }) => ({ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center',
              borderRadius: radius.sm, backgroundColor: pressed ? colors.border : colors.bg, opacity: disabled ? 0.45 : 1 })}>
            <Svg width={16} height={16} viewBox="0 0 16 16" accessible={false}>
              <Path d={delta < 0 ? 'M3 8h10' : 'M3 8h10M8 3v10'} stroke={colors.ink} strokeWidth={1.5} strokeLinecap="round" />
            </Svg>
          </Pressable>
        );
      })}
    </View>
  );
}

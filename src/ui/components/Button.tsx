import { Pressable, Text } from 'react-native';
import { colors, fonts, radius } from '../theme';

/** `compact` is for buttons that sit side by side inside a card or bubble: 44 pt, the minimum tap target. */
export function Button({ label, onPress, variant = 'primary', size = 'large', accessibilityLabel, disabled = false }: {
  label: string; onPress: () => void; variant?: 'primary' | 'ghost'; size?: 'large' | 'compact'; accessibilityLabel?: string; disabled?: boolean;
}) {
  const primary = variant === 'primary';
  const compact = size === 'compact';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      disabled={disabled}
      accessibilityState={{ disabled }}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: compact ? 44 : 56, paddingVertical: compact ? 8 : 12, paddingHorizontal: 16, borderRadius: compact ? radius.md : radius.xl, alignItems: 'center', justifyContent: 'center', alignSelf: 'stretch',
        backgroundColor: disabled ? colors.border : primary ? (pressed ? colors.blueDark : colors.blue) : 'transparent',
      })}
    >
      <Text style={{ fontFamily: fonts.bodySemi, fontSize: compact ? 16 : 18, textAlign: 'center', color: disabled ? colors.ink2 : primary ? colors.card : colors.blue }}>{label}</Text>
    </Pressable>
  );
}

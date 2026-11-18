import { Pressable, Text } from 'react-native';
import { colors, fonts, radius } from '../theme';

export function Button({ label, onPress, variant = 'primary', accessibilityLabel, disabled = false }: {
  label: string; onPress: () => void; variant?: 'primary' | 'ghost'; accessibilityLabel?: string; disabled?: boolean;
}) {
  const primary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      disabled={disabled}
      accessibilityState={{ disabled }}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 56, paddingVertical: 12, paddingHorizontal: 16, borderRadius: radius.xl, alignItems: 'center', justifyContent: 'center', alignSelf: 'stretch',
        backgroundColor: disabled ? colors.border : primary ? (pressed ? colors.blueDark : colors.blue) : 'transparent',
      })}
    >
      <Text style={{ fontFamily: fonts.bodySemi, fontSize: 18, textAlign: 'center', color: disabled ? colors.ink2 : primary ? colors.card : colors.blue }}>{label}</Text>
    </Pressable>
  );
}

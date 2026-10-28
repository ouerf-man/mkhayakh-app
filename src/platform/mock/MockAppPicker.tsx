import { Text, View } from 'react-native';
import { ar } from '../../core/copy/ar-TN';
import { Button } from '../../ui/components/Button';
import { colors, type } from '../../ui/theme';
import type { AppPickerProps } from '../AppPicker';

export function MockAppPicker({ onDone }: AppPickerProps) {
  return (
    <View style={{ gap: 16 }}>
      <Text style={[type.caption, { color: colors.ink2 }]}>{ar.picker.mockNote}</Text>
      <Button label={ar.picker.done} onPress={() => onDone(true)} />
    </View>
  );
}

import { Text, View } from 'react-native';
import { copy } from '../../core/copy';
import { Button } from '../../ui/components/Button';
import { colors, type } from '../../ui/theme';
import type { AppPickerProps } from '../AppPicker';

export function MockAppPicker({ onDone }: AppPickerProps) {
  return (
    <View style={{ gap: 16 }}>
      <Text style={[type.caption, { color: colors.ink2 }]}>{copy.picker.mockNote}</Text>
      <Button label={copy.picker.done} onPress={() => onDone(true)} />
    </View>
  );
}

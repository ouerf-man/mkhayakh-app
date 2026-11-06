import { useState } from 'react';
import { Text, View } from 'react-native';
import { activitySelectionMetadata, DeviceActivitySelectionView, getFamilyActivitySelectionId, setFamilyActivitySelectionId } from 'react-native-device-activity';
import { copy } from '../../core/copy';
import { Button } from '../../ui/components/Button';
import { colors, radius, type } from '../../ui/theme';
import type { AppPickerProps } from '../AppPicker';
import { SELECTION_ID } from './setup';

export function IosAppPicker({ onDone }: AppPickerProps) {
  const [error, setError] = useState(false);
  const [sel, setSel] = useState<{ token: string | null; count: number }>(() => {
    try {
      const token = getFamilyActivitySelectionId(SELECTION_ID) ?? null;
      const metadata = token ? activitySelectionMetadata({ activitySelectionToken: token }) : undefined;
      return { token, count: (metadata?.applicationCount ?? 0) + (metadata?.categoryCount ?? 0) };
    } catch { return { token: null, count: 0 }; }
  });
  return (
    <View style={{ flex: 1, gap: 16 }}>
      <View style={{ flex: 1, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.card }}>
        <Text style={[type.caption, { position: 'absolute', top: 16, start: 16, end: 16, color: colors.ink2 }]}>{copy.picker.hint}</Text>
        <DeviceActivitySelectionView
          style={{ flex: 1 }}
          familyActivitySelection={sel.token}
          onSelectionChange={(e) => setSel({
            token: e.nativeEvent.familyActivitySelection,
            count: e.nativeEvent.applicationCount + e.nativeEvent.categoryCount,
          })}
        />
      </View>
      {error && <Text style={[type.body, { color: colors.pinkDeep }]}>{copy.recovery.sync}</Text>}
      <Button
        label={copy.picker.done}
        onPress={() => {
          if (!sel.token || !Number.isFinite(sel.count) || sel.count <= 0) { onDone(false); return; }
          try {
            setFamilyActivitySelectionId({ id: SELECTION_ID, familyActivitySelection: sel.token });
            onDone(true);
          } catch { setError(true); }
        }}
      />
    </View>
  );
}

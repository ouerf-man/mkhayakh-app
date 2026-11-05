import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { Text, View, useWindowDimensions } from 'react-native';
import { copy } from '@/src/core/copy';
import { createAppPicker } from '@/src/platform';
import { requestNotificationPermission } from '@/src/platform/notificationPermission';
import { useApp } from '@/src/state/AppProvider';
import { Screen } from '@/src/ui/components/Screen';
import { colors, type } from '@/src/ui/theme';

const Picker = createAppPicker();

export default function PickApps() {
  const router = useRouter();
  const { height, fontScale } = useWindowDimensions();
  const { next } = useLocalSearchParams<{ next?: string }>();
  const { refresh } = useApp();
  const [error, setError] = useState(false);

  const done = async (picked: boolean) => {
    if (!picked) { setError(true); return; }
    if (next) await requestNotificationPermission();
    await refresh();
    if (next) router.replace(next as Href);
    else router.back();
  };

  return (
    <Screen>
      <View style={{ flexGrow: 1, paddingHorizontal: 20, paddingTop: 24, paddingBottom: 32, gap: 12 }}>
        <Text style={[type.display, { fontSize: 28, lineHeight: 36 }]}>{copy.picker.title}</Text>
        <Text style={[type.body, { color: colors.ink2 }]}>{copy.picker.hint}</Text>
        {error && <Text style={[type.body, { color: colors.pinkDeep }]}>{copy.onboarding.noApps}</Text>}
        <View style={{ flex: 1, minHeight: fontScale > 1.3 ? height * 0.6 : 0 }}><Picker onDone={done} /></View>
      </View>
    </Screen>
  );
}

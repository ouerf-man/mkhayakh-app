import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { copy } from '@/src/core/copy';
import { createAppPicker } from '@/src/platform';
import { requestNotificationPermission } from '@/src/platform/notificationPermission';
import { useApp } from '@/src/state/AppProvider';
import { Screen, ScreenHeading } from '@/src/ui/components/Screen';
import { colors, type } from '@/src/ui/theme';

const Picker = createAppPicker();

export default function PickApps() {
  const router = useRouter();
  const { height, fontScale } = useWindowDimensions();
  const { next } = useLocalSearchParams<{ next?: string }>();
  const { refresh, updateSettings } = useApp();
  const [error, setError] = useState<'empty' | 'failed' | null>(null);
  const pending = useRef(false);
  const cancelled = useRef(false);
  useEffect(() => { cancelled.current = false; return () => { cancelled.current = true; }; }, []);
  const cancel = () => { cancelled.current = true; router.back(); };
  const onboarding = next === '/baseline';

  const done = async (picked: boolean) => {
    if (pending.current) return;
    if (!picked) { setError('empty'); return; }
    pending.current = true;
    try {
      if (onboarding && await requestNotificationPermission() === false) await updateSettings({ notificationsOn: false });
      await refresh();
      if (cancelled.current) return;
      if (onboarding) router.replace('/baseline');
      else if (next === '/(tabs)') router.dismissTo('/(tabs)');
      else router.back();
    } catch { pending.current = false; setError('failed'); }
  };

  return (
    <Screen>
      <View style={{ flexGrow: 1, paddingHorizontal: 20, paddingTop: 24, paddingBottom: 32, gap: 12 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={copy.games.close} onPress={cancel} style={{ minWidth: 44, minHeight: 44, alignSelf: 'flex-end', justifyContent: 'center', alignItems: 'center' }}><Text allowFontScaling={false} style={type.title}>×</Text></Pressable>
        <ScreenHeading style={[type.display, { fontSize: 28 }]}>{copy.picker.title}</ScreenHeading>
        <Text style={[type.body, { color: colors.ink2 }]}>{copy.picker.hint}</Text>
        {error && <Text style={[type.body, { color: colors.pinkDeep }]}>{error === 'empty' ? copy.onboarding.noApps : copy.recovery.sync}</Text>}
        <View style={{ flex: 1, minHeight: fontScale > 1.3 ? height * 0.6 : 0 }}><Picker onDone={done} /></View>
      </View>
    </Screen>
  );
}

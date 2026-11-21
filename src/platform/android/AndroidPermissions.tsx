// src/platform/android/AndroidPermissions.tsx
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, AppState, Pressable, Text, View } from 'react-native';
import { mkUsage, type MkUsageNative } from '../../../modules/usage-android';
import { copy } from '../../core/copy';
import { useApp } from '../../state/AppProvider';
import { Sticker } from '../../ui/art';
import { Button } from '../../ui/components/Button';
import { CloseButton } from '../../ui/components/CloseButton';
import { Scene, sheetStyle } from '../../ui/components/Scene';
import { Screen, ScreenHeading } from '../../ui/components/Screen';
import { Mascot } from '../../ui/mascot/Mascot';
import { colors, radius, type } from '../../ui/theme';

const read = (n: MkUsageNative) => ({ usage: n.hasUsageAccess(), overlay: n.canDrawOverlays() });

/** Android grants live in two Settings pages; the list re-reads them each time the user comes back (D-050). */
export function AndroidPermissions({ native = mkUsage }: { native?: () => MkUsageNative }) {
  const router = useRouter();
  const { onboarded } = useApp();
  const [st, setSt] = useState(() => read(native()));

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') setSt(read(native())); });
    return () => sub.remove();
  }, [native]);

  const rowsFor = (s: { usage: boolean; overlay: boolean }) => [
    { key: 'usage', icon: 'hourglass' as const, title: copy.android.usageTitle, body: copy.android.usageBody, done: s.usage, open: () => native().openUsageAccessSettings() },
    { key: 'overlay', icon: 'apps' as const, title: copy.android.overlayTitle, body: copy.android.overlayBody, done: s.overlay, open: () => native().openOverlaySettings() },
  ];
  const rows = rowsFor(st);
  const next = rows.find((r) => !r.done);

  const go = (open: () => void) => {
    native().markAsked();
    try { open(); } catch { Alert.alert(copy.recovery.title, copy.recovery.settings); }
  };
  // Reads the grants again on tap: a Settings page may have changed them without an AppState change.
  const cta = () => {
    const fresh = read(native());
    setSt(fresh);
    const missing = rowsFor(fresh).find((r) => !r.done);
    if (missing) go(missing.open);
    else router.push(onboarded ? '/pick-apps?next=/(tabs)' : '/pick-apps?next=/baseline');
  };

  return (
    <Screen bleed bottom paddingBottom={8}>
      <Scene mood="ok" variant="strip" header={onboarded && (
        <View style={{ alignItems: 'flex-end', paddingHorizontal: 16 }}><CloseButton onPress={() => router.back()} /></View>
      )}>
        <Mascot mood="ok" size={124} accessibilityLabel={copy.appName} />
      </Scene>
      <View style={[sheetStyle, { flexGrow: 1, paddingHorizontal: 20, paddingTop: 18, gap: 10 }]}>
        <ScreenHeading style={type.heading}>{copy.onboarding.permTitle}</ScreenHeading>
        <Text style={[type.body, { color: colors.ink2 }]}>{copy.android.permBody}</Text>
        {rows.map((r) => (
          <Pressable key={r.key} accessibilityRole="button" accessibilityLabel={r.title} onPress={() => go(r.open)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: radius.lg, backgroundColor: colors.card }}>
            <Sticker name={r.icon} size={44} />
            <View style={{ flex: 1, gap: 1 }}>
              <Text style={type.cardTitle}>{r.title}</Text>
              <Text style={[type.caption, { color: colors.ink2 }]}>{r.body}</Text>
            </View>
            {r.done && <Text accessibilityLabel={copy.android.done} style={[type.cardTitle, { color: colors.blue }]}>✓</Text>}
          </Pressable>
        ))}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 4 }}>
          <Sticker name="lock" size={30} />
          <Text style={[type.label, { color: colors.ink2, flex: 1 }]}>{copy.onboarding.privacy}</Text>
        </View>
        <View style={{ flexGrow: 1 }} />
        <Button label={next ? copy.android.openNext : copy.android.continue} onPress={cta} />
      </View>
    </Screen>
  );
}

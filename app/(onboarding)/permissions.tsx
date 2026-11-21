import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { AccessibilityInfo, Platform, Text, View } from 'react-native';
import { AndroidPermissions } from '@/src/platform/android/AndroidPermissions';
import { openSystemSettings } from '@/src/platform/openExternalLink';
import { copy } from '@/src/core/copy';
import { useApp } from '@/src/state/AppProvider';
import { Button } from '@/src/ui/components/Button';
import { Sticker } from '@/src/ui/art';
import { CloseButton } from '@/src/ui/components/CloseButton';
import { Scene, sheetStyle } from '@/src/ui/components/Scene';
import { Screen, ScreenHeading } from '@/src/ui/components/Screen';
import { Mascot } from '@/src/ui/mascot/Mascot';
import { colors, radius, type } from '@/src/ui/theme';

const stepIcons = ['hourglass', 'apps', 'bell'] as const;

function IosPermissions() {
  const router = useRouter();
  const { source, onboarded } = useApp();
  const asking = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const showError = (message: string) => {
    setError(message);
    AccessibilityInfo.announceForAccessibility(message);
  };

  const ask = async () => {
    if (asking.current) return;
    asking.current = true; setBusy(true); setError(null);
    try {
      if ((await source.requestAuthorization()) !== 'granted') { showError(copy.onboarding.permDenied); return; }
      router.push(onboarded ? '/pick-apps?next=/(tabs)' : '/pick-apps?next=/baseline');
    } catch { showError(copy.recovery.sync); }
    finally { asking.current = false; setBusy(false); }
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
        <Text style={[type.body, { color: colors.ink2 }]}>{copy.onboarding.permBody}</Text>
        {copy.onboarding.steps.map((s, i) => (
          <View key={s.title} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10,
            borderRadius: radius.lg, backgroundColor: colors.card }}>
            <Sticker name={stepIcons[i]!} size={44} />
            <View style={{ flex: 1, gap: 1 }}>
              <Text style={type.cardTitle}>{s.title}</Text>
              <Text style={[type.caption, { color: colors.ink2 }]}>{s.body}</Text>
            </View>
          </View>
        ))}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 4 }}>
          <Sticker name="lock" size={30} />
          <Text style={[type.label, { color: colors.ink2, flex: 1 }]}>{copy.onboarding.privacy}</Text>
        </View>
        {error && (
          <View style={{ gap: 8 }}>
            <Text style={[type.body, { color: colors.pinkDeep }]}>{error}</Text>
            <Button variant="ghost" label={copy.onboarding.openSettings} onPress={() => void openSystemSettings()} />
          </View>
        )}
        <View style={{ flexGrow: 1 }} />
        <Button label={error ? copy.onboarding.retry : copy.onboarding.permCta} onPress={ask} disabled={busy} />
      </View>
    </Screen>
  );
}

/** iOS asks once in a system dialog; Android needs two Settings pages (D-050). */
export default function Permissions() {
  return Platform.OS === 'android' ? <AndroidPermissions /> : <IosPermissions />;
}

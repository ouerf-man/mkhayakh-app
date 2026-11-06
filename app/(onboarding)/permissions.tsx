import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { openSystemSettings } from '@/src/platform/openExternalLink';
import { copy } from '@/src/core/copy';
import { useApp } from '@/src/state/AppProvider';
import { Button } from '@/src/ui/components/Button';
import { Card } from '@/src/ui/components/Card';
import { Screen } from '@/src/ui/components/Screen';
import { Mascot } from '@/src/ui/mascot/Mascot';
import { colors, type } from '@/src/ui/theme';

export default function Permissions() {
  const router = useRouter();
  const stepSize = 32 * Math.max(1, useWindowDimensions().fontScale);
  const { source, onboarded } = useApp();
  const asking = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ask = async () => {
    if (asking.current) return;
    asking.current = true; setBusy(true); setError(null);
    try {
      if ((await source.requestAuthorization()) !== 'granted') { setError(copy.onboarding.permDenied); return; }
      router.push(onboarded ? '/pick-apps?next=/(tabs)' : '/pick-apps?next=/baseline');
    } catch { setError(copy.recovery.sync); }
    finally { asking.current = false; setBusy(false); }
  };

  return (
    <Screen scroll>
      <View style={{ paddingHorizontal: 24, paddingTop: 40, gap: 18 }}>
        {onboarded && <Pressable accessibilityRole="button" accessibilityLabel={copy.games.close} onPress={() => router.back()} style={{ minWidth: 44, minHeight: 44, alignSelf: 'flex-end', justifyContent: 'center', alignItems: 'center' }}><Text allowFontScaling={false} style={type.title}>×</Text></Pressable>}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Mascot mood="ok" size={84} accessibilityLabel={copy.appName} />
          <Text style={[type.display, { flex: 1, fontSize: 30, lineHeight: 38 }]}>{copy.onboarding.permTitle}</Text>
        </View>
        <Text style={[type.body, { color: colors.ink2 }]}>{copy.onboarding.permBody}</Text>
        {copy.onboarding.steps.map((s, i) => (
          <Card key={s.title} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 14 }}>
            <View style={{ minWidth: stepSize, minHeight: stepSize, paddingHorizontal: 4, borderRadius: stepSize / 2, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={[type.bodyStrong, { color: colors.card }]}>{i + 1}</Text>
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={type.bodyStrong}>{s.title}</Text>
              <Text style={[type.caption, { color: colors.ink2 }]}>{s.body}</Text>
            </View>
          </Card>
        ))}
        <View style={{ backgroundColor: colors.blueSoft, borderRadius: 16, padding: 14 }}>
          <Text style={[type.caption, { color: colors.blue }]}>{copy.onboarding.privacy}</Text>
        </View>
        {error && (
          <View style={{ gap: 8 }}>
            <Text style={[type.body, { color: colors.pinkDeep }]}>{error}</Text>
            <Button variant="ghost" label={copy.onboarding.openSettings} onPress={() => void openSystemSettings()} />
          </View>
        )}
        <Button label={error ? copy.onboarding.retry : copy.onboarding.permCta} onPress={ask} disabled={busy} />
      </View>
    </Screen>
  );
}

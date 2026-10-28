import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Linking, Text, View } from 'react-native';
import { ar } from '@/src/core/copy/ar-TN';
import { useApp } from '@/src/state/AppProvider';
import { Button } from '@/src/ui/components/Button';
import { Card } from '@/src/ui/components/Card';
import { Screen } from '@/src/ui/components/Screen';
import { Mascot } from '@/src/ui/mascot/Mascot';
import { colors, type } from '@/src/ui/theme';

export default function Permissions() {
  const router = useRouter();
  const { source } = useApp();
  const [error, setError] = useState<string | null>(null);

  const ask = async () => {
    setError(null);
    if ((await source.requestAuthorization()) !== 'granted') { setError(ar.onboarding.permDenied); return; }
    if (!(await source.pickApps())) { setError(ar.onboarding.noApps); return; }
    router.push('/baseline');
  };

  return (
    <Screen scroll>
      <View style={{ paddingHorizontal: 24, paddingTop: 40, gap: 18 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Mascot mood="ok" size={84} accessibilityLabel={ar.appName} />
          <Text style={[type.display, { flex: 1, fontSize: 30, lineHeight: 38 }]}>{ar.onboarding.permTitle}</Text>
        </View>
        <Text style={[type.body, { color: colors.ink2 }]}>{ar.onboarding.permBody}</Text>
        {ar.onboarding.steps.map((s, i) => (
          <Card key={s.title} style={{ flexDirection: 'row', gap: 14 }}>
            <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={[type.bodyStrong, { color: colors.card }]}>{i + 1}</Text>
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={type.bodyStrong}>{s.title}</Text>
              <Text style={[type.caption, { color: colors.ink2 }]}>{s.body}</Text>
            </View>
          </Card>
        ))}
        <View style={{ backgroundColor: colors.blueSoft, borderRadius: 16, padding: 14 }}>
          <Text style={[type.caption, { color: colors.blue }]}>{ar.onboarding.privacy}</Text>
        </View>
        {error && (
          <View style={{ gap: 8 }}>
            <Text style={[type.body, { color: colors.pinkDeep }]}>{error}</Text>
            <Button variant="ghost" label={ar.onboarding.openSettings} onPress={() => Linking.openSettings()} />
          </View>
        )}
        <Button label={error ? ar.onboarding.retry : ar.onboarding.permCta} onPress={ask} />
      </View>
    </Screen>
  );
}

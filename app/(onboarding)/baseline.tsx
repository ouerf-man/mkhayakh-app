import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';
import { copy } from '@/src/core/copy';
import { useApp } from '@/src/state/AppProvider';
import { Button } from '@/src/ui/components/Button';
import { Card } from '@/src/ui/components/Card';
import { OnboardingProgress } from '@/src/ui/components/OnboardingProgress';
import { Screen } from '@/src/ui/components/Screen';
import { Mascot } from '@/src/ui/mascot/Mascot';
import { colors, type } from '@/src/ui/theme';

export default function Baseline() {
  const router = useRouter();
  const { finishOnboarding } = useApp();
  const done = async () => { await finishOnboarding(); router.replace('/(tabs)'); };
  return (
    <Screen>
      <View style={{ flexGrow: 1, alignItems: 'center', paddingHorizontal: 28, paddingTop: 48, paddingBottom: 40, gap: 18 }}>
        <Mascot mood="ok" size={200} accessibilityLabel={copy.appName} />
        <Text style={[type.display, { textAlign: 'center' }]}>{copy.onboarding.baselineTitle}</Text>
        <Text style={[type.body, { textAlign: 'center', color: colors.ink2 }]}>{copy.onboarding.baselineBody}</Text>
        <Card style={{ alignSelf: 'stretch', gap: 12 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'space-between' }}>
            <Text style={type.caption}>{copy.onboarding.baselineProgress}</Text>
            <Text style={[type.caption, { color: colors.ink2 }]}>{copy.onboarding.baselineNoLimit}</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {Array.from({ length: 7 }, (_, i) => (
              <View key={i} style={{ flex: 1, height: 10, borderRadius: 5, backgroundColor: i === 0 ? colors.blue : colors.border }} />
            ))}
          </View>
          <Text style={[type.caption, { color: colors.ink2 }]}>{copy.onboarding.baselineNote}</Text>
        </Card>
        <OnboardingProgress step={2} />
        <View style={{ flex: 1 }} />
        <Button label={copy.onboarding.baselineCta} onPress={done} />
      </View>
    </Screen>
  );
}

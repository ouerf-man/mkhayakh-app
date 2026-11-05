import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';
import { copy } from '@/src/core/copy';
import { Button } from '@/src/ui/components/Button';
import { OnboardingProgress } from '@/src/ui/components/OnboardingProgress';
import { Screen } from '@/src/ui/components/Screen';
import { Mascot } from '@/src/ui/mascot/Mascot';
import { colors, type } from '@/src/ui/theme';

export default function Welcome() {
  const router = useRouter();
  return (
    <Screen>
      <View style={{ flexGrow: 1, alignItems: 'center', paddingHorizontal: 28, paddingTop: 48, paddingBottom: 40, gap: 20 }}>
        <View style={{ width: 300, height: 300, borderRadius: 150, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center' }}>
          <Mascot mood="happy" size={240} accessibilityLabel={copy.appName} />
        </View>
        <Text style={[type.display, { textAlign: 'center', marginTop: 12 }]}>{copy.onboarding.welcomeTitle}</Text>
        <Text style={[type.body, { textAlign: 'center', color: colors.ink2 }]}>{copy.onboarding.welcomeBody}</Text>
        <OnboardingProgress step={0} />
        <View style={{ flex: 1 }} />
        <Button label={copy.onboarding.welcomeCta} onPress={() => router.push('/permissions')} />
        <Text style={[type.caption, { color: colors.ink2 }]}>{copy.onboarding.free}</Text>
      </View>
    </Screen>
  );
}

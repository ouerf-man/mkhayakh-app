import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';
import { copy } from '@/src/core/copy';
import { Sticker } from '@/src/ui/art';
import { Button } from '@/src/ui/components/Button';
import { OnboardingProgress } from '@/src/ui/components/OnboardingProgress';
import { Scene, sheetStyle } from '@/src/ui/components/Scene';
import { Screen, ScreenHeading } from '@/src/ui/components/Screen';
import { Mascot } from '@/src/ui/mascot/Mascot';
import { colors, radius, type } from '@/src/ui/theme';

export default function Welcome() {
  const router = useRouter();
  return (
    <Screen bleed bottom paddingBottom={8}>
      <Scene mood="happy" variant="welcome" bubble={copy.onboarding.welcomeBubble}>
        <Mascot mood="happy" size={210} accessibilityLabel={copy.appName} />
      </Scene>
      <View style={[sheetStyle, { flexGrow: 1, alignItems: 'center', paddingHorizontal: 22, paddingTop: 22, gap: 10 }]}>
        <ScreenHeading style={[type.display, { textAlign: 'center' }]}>{copy.onboarding.welcomeTitle}</ScreenHeading>
        <Text style={[type.body, { textAlign: 'center', color: colors.ink2 }]}>{copy.onboarding.welcomeBody}</Text>
        <OnboardingProgress step={0} />
        <Button label={copy.onboarding.welcomeCta} onPress={() => router.push('/permissions')} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: radius.md, backgroundColor: colors.card, paddingHorizontal: 10, paddingVertical: 3 }}>
          <Sticker name="lock" size={26} />
          <Text style={[type.caption, { flexShrink: 1 }]}>{copy.onboarding.free}</Text>
        </View>
      </View>
    </Screen>
  );
}

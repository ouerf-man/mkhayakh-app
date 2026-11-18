import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';
import { copy } from '@/src/core/copy';
import { fill } from '@/src/core/copy/copy';
import { baselineDay } from '@/src/core/limit/limit';
import { useApp } from '@/src/state/AppProvider';
import { Button } from '@/src/ui/components/Button';
import { OnboardingProgress } from '@/src/ui/components/OnboardingProgress';
import { Scene, sheetStyle } from '@/src/ui/components/Scene';
import { Screen, ScreenHeading } from '@/src/ui/components/Screen';
import { Mascot } from '@/src/ui/mascot/Mascot';
import { colors, radius, terrace, type } from '@/src/ui/theme';

function Jasmine({ open }: { open: boolean }) {
  return (
    <Svg width={32} height={32} viewBox="-17 -17 34 34">
      {open ? (
        <>
          {[0, 72, 144, 216, 288].map((rotation) => (
            <Ellipse key={rotation} rx={5.6} ry={9} cy={-8} transform={`rotate(${rotation})`}
              fill={terrace.petal} stroke={terrace.jasmineOutline} strokeWidth={1.4} />
          ))}
          <Circle r={3.6} fill={colors.sun} />
        </>
      ) : (
        <>
          <Path d="M0 12V4" stroke={colors.jasmineStem} strokeWidth={2} strokeLinecap="round" />
          <Ellipse cy={-3} rx={5} ry={8} fill={terrace.bud} stroke={terrace.jasmineOutline} strokeWidth={1.4} />
        </>
      )}
    </Svg>
  );
}

export default function Baseline() {
  const router = useRouter();
  const { finishOnboarding, settings, today } = useApp();
  const day = baselineDay(settings, today);
  const done = async () => { await finishOnboarding(); router.replace('/(tabs)'); };
  return (
    <Screen bleed bottom paddingBottom={8}>
      <Scene mood="happy" variant="strip">
        <Mascot mood="happy" size={124} accessibilityLabel={copy.appName} />
      </Scene>
      <View style={[sheetStyle, { flexGrow: 1, alignItems: 'stretch', paddingHorizontal: 20, paddingTop: 18, gap: 12 }]}>
        <ScreenHeading style={type.heading}>{copy.onboarding.baselineTitle}</ScreenHeading>
        <Text style={[type.body, { color: colors.ink2 }]}>{copy.onboarding.baselineBody}</Text>
        <View style={{ gap: 9, padding: 12, backgroundColor: colors.card, borderRadius: radius.lg }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'space-between' }}>
            <Text style={type.cardTitle}>{fill(copy.onboarding.baselineProgress, { day })}</Text>
            <Text style={[type.caption, { color: colors.ink2 }]}>{copy.onboarding.baselineNoLimit}</Text>
          </View>
          <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
            style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {Array.from({ length: 7 }, (_, i) => <Jasmine key={i} open={i < day} />)}
          </View>
          <Text style={[type.label, { color: colors.ink2 }]}>{copy.onboarding.baselineNote}</Text>
        </View>
        <View style={{ alignItems: 'center', paddingTop: 4 }}><OnboardingProgress step={2} /></View>
        <View style={{ flexGrow: 1 }} />
        <Button label={copy.onboarding.baselineCta} onPress={done} />
      </View>
    </Screen>
  );
}

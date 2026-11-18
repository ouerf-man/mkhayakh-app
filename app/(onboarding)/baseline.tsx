import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { copy } from '@/src/core/copy';
import { fill } from '@/src/core/copy/copy';
import { clampLimit, DEFAULT_LIMIT } from '@/src/core/limit/limit';
import { useApp } from '@/src/state/AppProvider';
import { Button } from '@/src/ui/components/Button';
import { LimitStepper } from '@/src/ui/components/LimitStepper';
import { OnboardingProgress } from '@/src/ui/components/OnboardingProgress';
import { Scene, sheetStyle } from '@/src/ui/components/Scene';
import { Screen, ScreenHeading } from '@/src/ui/components/Screen';
import { Mascot } from '@/src/ui/mascot/Mascot';
import { colors, radius, type } from '@/src/ui/theme';

const QUICK_PICKS = [30, 45, 60, 90];

export default function LimitPick() {
  const router = useRouter();
  const { finishOnboarding, onboarded, syncError } = useApp();
  const [minutes, setMinutes] = useState(DEFAULT_LIMIT);
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);
  const [showProgress] = useState(!onboarded);

  const done = async () => {
    if (busy.current) return;
    busy.current = true;
    setSaving(true);
    try {
      if (await finishOnboarding(minutes)) router.replace('/(tabs)');
    } finally {
      busy.current = false;
      setSaving(false);
    }
  };

  return (
    <Screen bleed bottom paddingBottom={8}>
      <Scene mood="happy" variant="strip">
        <Mascot mood="happy" size={124} accessibilityLabel={copy.appName} />
      </Scene>
      <View style={[sheetStyle, { flexGrow: 1, alignItems: 'stretch', paddingHorizontal: 20, paddingTop: 18, gap: 12 }]}>
        <ScreenHeading style={type.heading}>{copy.onboarding.limitTitle}</ScreenHeading>
        <Text style={[type.body, { color: colors.ink2 }]}>{copy.onboarding.limitBody}</Text>
        <View style={{ gap: 10, padding: 12, backgroundColor: colors.card, borderRadius: radius.lg }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <Text testID="picked-limit" style={[type.cardTitle, { flexShrink: 1 }]}>{fill(copy.settings.limitValue, { n: minutes })}</Text>
            <LimitStepper minutes={minutes} onChange={delta => setMinutes(n => clampLimit(n + delta))} />
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {QUICK_PICKS.map(pick => {
              const selected = pick === minutes;
              return (
                <Pressable key={pick} accessibilityRole="button" accessibilityState={{ selected }}
                  onPress={() => setMinutes(pick)}
                  style={({ pressed }) => ({
                    flexGrow: 1, minWidth: 60, minHeight: 44, paddingHorizontal: 8, paddingVertical: 6, justifyContent: 'center',
                    borderRadius: radius.sm, backgroundColor: selected ? colors.blue : pressed ? colors.border : colors.bg,
                  })}>
                  <Text style={[type.caption, { textAlign: 'center', color: selected ? colors.card : colors.ink }]}>{fill(copy.settings.limitValue, { n: pick })}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
        <Text style={[type.caption, { color: colors.ink2 }]}>{copy.onboarding.limitNote}</Text>
        {showProgress && <View style={{ alignItems: 'center', paddingTop: 4 }}><OnboardingProgress step={2} /></View>}
        <View style={{ flexGrow: 1 }} />
        {syncError && <Text accessibilityRole="alert" style={[type.caption, { color: colors.ink2 }]}>{copy.recovery.sync}</Text>}
        <Button label={copy.onboarding.limitCta} disabled={saving} onPress={() => void done()} />
      </View>
    </Screen>
  );
}

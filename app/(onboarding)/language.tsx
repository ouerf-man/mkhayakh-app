import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { copy, getLanguage, LANGS, type Lang } from '@/src/core/copy';
import { fill } from '@/src/core/copy/copy';
import { chooseLanguage } from '@/src/platform/language';
import { Button } from '@/src/ui/components/Button';
import { Screen, ScreenHeading } from '@/src/ui/components/Screen';
import { Mascot } from '@/src/ui/mascot/Mascot';
import { colors, type } from '@/src/ui/theme';

export default function LanguageScreen() {
  const router = useRouter();
  const choosing = useRef(false);
  const [busy, setBusy] = useState(false);
  const [picked, setPicked] = useState<Lang>(getLanguage());
  return (
    <Screen>
      <View style={{ flexGrow: 1, alignItems: 'center', paddingHorizontal: 28, paddingTop: 48, paddingBottom: 40, gap: 16 }}>
        <Mascot mood="happy" size={160} accessibilityLabel={copy.appName} />
        <ScreenHeading style={[type.display, { textAlign: 'center' }]}>{copy.onboarding.languageTitle}</ScreenHeading>
        {LANGS.map((l) => {
          const on = l === picked;
          return (
            <Pressable key={l} accessibilityRole="radio" accessibilityState={{ selected: on }}
              accessibilityLabel={on ? fill(copy.a11y.language, { name: copy.languageNames[l] }) : copy.languageNames[l]}
              onPress={() => setPicked(l)}
              style={{ alignSelf: 'stretch', minHeight: 56, borderRadius: 16, borderWidth: 2, borderColor: on ? colors.blue : colors.border, backgroundColor: on ? colors.blueSoft : colors.card, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={[type.title, { color: on ? colors.blue : colors.ink }]}>{copy.languageNames[l]}</Text>
            </Pressable>
          );
        })}
        <View style={{ flex: 1 }} />
        <Button label={copy.onboarding.languageCta} disabled={busy} onPress={async () => {
          if (choosing.current) return;
          choosing.current = true; setBusy(true);
          try { if (await chooseLanguage(picked) !== false) router.push('/welcome'); }
          finally { choosing.current = false; setBusy(false); }
        }} />
      </View>
    </Screen>
  );
}

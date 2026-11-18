import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { copy } from '@/src/core/copy';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { openExternalLink } from '@/src/platform/openExternalLink';
import { FACT_SOURCES } from '@/src/core/facts';
import { Card } from '@/src/ui/components/Card';
import { Screen, ScreenHeading } from '@/src/ui/components/Screen';
import { colors, type } from '@/src/ui/theme';

export default function Sources() {
  return <SafeAreaProvider><SourcesContent /></SafeAreaProvider>;
}

function SourcesContent() {
  const router = useRouter();
  return (
    <Screen scroll>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 16 }}>
        <ScreenHeading style={[type.display, { fontSize: 26, flex: 1 }]}>{copy.sources.title}</ScreenHeading>
        <Pressable accessibilityRole="button" accessibilityLabel={copy.games.close} onPress={() => router.back()} style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Text allowFontScaling={false} style={[type.title, { color: colors.ink2 }]}>✕</Text>
        </Pressable>
      </View>
      <Text style={[type.body, { color: colors.ink2, paddingHorizontal: 20, paddingVertical: 8 }]}>{copy.sources.intro}</Text>
      <Text style={[type.caption, { color: colors.ink2, paddingHorizontal: 20, paddingBottom: 8 }]}>{copy.settings.disclaimer}</Text>
      {copy.facts.map((fact, i) => {
        const src = FACT_SOURCES[i]!;
        return (
          <Card key={i} style={{ marginHorizontal: 20, marginTop: 12, gap: 8 }}>
            <Text style={type.bodyStrong}>{fact}</Text>
            <Text style={[type.caption, { color: colors.ink2 }]}>{copy.factFindings[i]}</Text>
            <Pressable accessibilityRole="link" accessibilityLabel={src.ref} accessibilityHint={copy.sources.open} onPress={() => void openExternalLink(src.url)} style={{ minHeight: 44, justifyContent: 'center' }}>
              <Text style={[type.caption, { color: colors.blue, textDecorationLine: 'underline' }]}>{src.ref}</Text>
            </Pressable>
          </Card>
        );
      })}
      <View style={{ height: 32 }} />
    </Screen>
  );
}

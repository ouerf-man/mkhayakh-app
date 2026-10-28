import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, Switch, Text, View } from 'react-native';
import { ar } from '@/src/core/copy/ar-TN';
import { fill } from '@/src/core/copy/copy';
import { isInBaseline, nextTaperPreview } from '@/src/core/limit/limit';
import { useApp } from '@/src/state/AppProvider';
import { Card } from '@/src/ui/components/Card';
import { Screen } from '@/src/ui/components/Screen';
import { colors, type } from '@/src/ui/theme';

function Row({ title, sub, children, last }: { title: string; sub?: string; children?: ReactNode; last?: boolean }) {
  return (
    <View style={{ minHeight: 60, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: last ? 0 : 1, borderBottomColor: colors.border, gap: 12 }}>
      <View style={{ flex: 1 }}>
        <Text style={type.body}>{title}</Text>
        {sub && <Text style={[type.caption, { color: colors.ink2 }]}>{sub}</Text>}
      </View>
      {children}
    </View>
  );
}

function Stepper({ label, glyph, onPress }: { label: string; glyph: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={[type.title, { color: colors.blue }]}>{glyph}</Text>
    </Pressable>
  );
}

export default function SettingsScreen() {
  const app = useApp();
  const router = useRouter();
  const s = app.settings;
  const baseline = isInBaseline(s, app.today) || s.limitMinutes === null;
  const preview = nextTaperPreview(s.limitMinutes);
  const limitSub = baseline ? ar.settings.limitBaseline
    : `${s.limitIsOverride ? ar.settings.limitOverride : ar.settings.limitSuggested} · ${fill(ar.settings.nextWeek, { n: preview ?? 0 })}`;

  return (
    <Screen scroll>
      <Text style={[type.display, { fontSize: 30, lineHeight: 38, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 }]}>{ar.settings.title}</Text>
      <Card style={{ marginHorizontal: 20, paddingVertical: 0 }}>
        <Row title={ar.settings.apps}>
          <Pressable accessibilityRole="button" onPress={() => router.push('/pick-apps')} style={{ minHeight: 44, justifyContent: 'center' }}>
            <Text style={[type.bodyStrong, { color: colors.blue }]}>{ar.settings.appsChange}</Text>
          </Pressable>
        </Row>
        <Row title={ar.settings.limit} sub={limitSub}>
          {!baseline && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Stepper label={ar.settings.minus} glyph="−" onPress={() => app.changeLimit(-5)} />
              <Text style={[type.title, { minWidth: 52, textAlign: 'center' }]}>{fill(ar.settings.limitValue, { n: s.limitMinutes ?? 0 })}</Text>
              <Stepper label={ar.settings.plus} glyph="+" onPress={() => app.changeLimit(5)} />
            </View>
          )}
        </Row>
        <Row title={ar.settings.extraTaps} sub={ar.settings.extraCost}>
          <Text style={type.bodyStrong}>{fill(ar.settings.extraTapsValue, { n: s.extraTapsPerDay })}</Text>
        </Row>
        <Row title={ar.settings.quiet} sub={ar.settings.quietBody} last>
          <Text style={[type.bodyStrong, { writingDirection: 'ltr' }]}>{`${s.quietHours.start} – ${s.quietHours.end}`}</Text>
        </Row>
      </Card>
      <Card style={{ marginHorizontal: 20, marginTop: 14, paddingVertical: 0 }}>
        <Row title={ar.settings.notifications}>
          <Switch accessibilityLabel={ar.settings.notifications} value={s.notificationsOn} trackColor={{ true: colors.blue }}
            onValueChange={(v) => app.updateSettings({ notificationsOn: v })} />
        </Row>
        <Row title={ar.settings.roast} sub={ar.settings.roastBody} last>
          <Switch accessibilityLabel={ar.settings.roast} value={s.roastOn} trackColor={{ true: colors.blue }}
            onValueChange={(v) => app.updateSettings({ roastOn: v })} />
        </Row>
      </Card>
      <View style={{ marginHorizontal: 20, marginTop: 14, padding: 14, borderRadius: 16, backgroundColor: colors.blueSoft }}>
        <Text style={[type.caption, { color: colors.blue }]}>{ar.settings.privacy}</Text>
      </View>
      <Text style={[type.micro, { color: colors.ink2, paddingHorizontal: 24, paddingTop: 14 }]}>{ar.settings.disclaimer}</Text>
    </Screen>
  );
}

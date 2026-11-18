import { useRouter } from 'expo-router';
import { useEffect, useRef, type ReactNode } from 'react';
import { useWindowDimensions, AppState, ActionSheetIOS, Alert, Pressable, Switch, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { LINKS } from '@/src/core/links';
import { notificationPermissionStatus, requestNotificationPermission } from '@/src/platform/notificationPermission';
import { openExternalLink, openSystemSettings } from '@/src/platform/openExternalLink';
import { chooseLanguage } from '@/src/platform/language';
import { copy, getLanguage, isRtl, LANGS } from '@/src/core/copy';
import { fill, formatHp } from '@/src/core/copy/copy';
import { isInBaseline, nextTaperPreview } from '@/src/core/limit/limit';
import { useApp } from '@/src/state/AppProvider';
import { Card } from '@/src/ui/components/Card';
import { Screen } from '@/src/ui/components/Screen';
import { colors, type } from '@/src/ui/theme';

function Row({ title, sub, children, last }: { title: string; sub?: string; children?: ReactNode; last?: boolean }) {
  const large = useWindowDimensions().fontScale > 1.3;
  return (
    <View style={{ minHeight: 60, paddingVertical: 10, flexDirection: large ? 'column' : 'row', alignItems: large ? 'stretch' : 'center', justifyContent: 'space-between', borderBottomWidth: last ? 0 : 1, borderBottomColor: colors.border, gap: 12 }}>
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
      style={{ minWidth: 44, minHeight: 44, padding: 4, borderRadius: 22, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
      <Text allowFontScaling={false} style={[type.title, { color: colors.blue }]}>{glyph}</Text>
    </Pressable>
  );
}

function LinkRow({ title, sub, value, onPress, last }: { title: string; sub?: string; value?: string; onPress: () => void; last?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityHint={sub} onPress={onPress}>
      <Row title={title} sub={sub} last={last}>
        <Text style={[type.bodyStrong, { color: colors.blue }]}>{value ?? (isRtl(getLanguage()) ? '‹' : '›')}</Text>
      </Row>
    </Pressable>
  );
}

function pickLanguage() {
  ActionSheetIOS.showActionSheetWithOptions({
    title: copy.settings.language,
    options: [...LANGS.map((lang) => copy.languageNames[lang]), copy.settings.languageConfirmNo],
    cancelButtonIndex: LANGS.length,
    userInterfaceStyle: 'light',
  }, (index) => {
    const language = LANGS[index];
    if (!language || language === getLanguage()) return;
    Alert.alert(copy.settings.language, copy.settings.languageConfirm, [
      { text: copy.settings.languageConfirmNo, style: 'cancel' },
      { text: copy.settings.languageConfirmYes, onPress: () => void chooseLanguage(language) },
    ]);
  });
}

export default function SettingsScreen() {
  const app = useApp();
  const router = useRouter();
  const s = app.settings;
  const notificationBusy = useRef(false);
  const updateSettings = app.updateSettings;
  useEffect(() => {
    let alive = true;
    const check = async () => {
      if (await notificationPermissionStatus() === false && alive) await updateSettings({ notificationsOn: false });
    };
    void check();
    const listener = AppState.addEventListener('change', status => { if (status === 'active') void check(); });
    return () => { alive = false; listener.remove(); };
  }, [updateSettings]);
  const changeNotifications = async (enabled: boolean) => {
    if (notificationBusy.current) return;
    notificationBusy.current = true;
    try {
      if (enabled && await requestNotificationPermission() === false) {
        await updateSettings({ notificationsOn: false });
        Alert.alert(copy.settings.notifications, copy.recovery.notification, [
          { text: copy.recovery.dismiss, style: 'cancel' },
          { text: copy.onboarding.openSettings, onPress: () => void openSystemSettings() },
        ]);
      } else await updateSettings({ notificationsOn: enabled });
    } finally { notificationBusy.current = false; }
  };
  const baseline = isInBaseline(s, app.today) || s.limitMinutes === null;
  const preview = nextTaperPreview(s.limitMinutes);
  const limitSub = baseline ? copy.settings.limitBaseline
    : `${s.limitIsOverride ? copy.settings.limitOverride : copy.settings.limitSuggested} · ${fill(copy.settings.nextWeek, { n: preview ?? 0 })}`;

  return (
    <Screen scroll>
      <Text style={[type.display, { fontSize: 30, lineHeight: 38, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 }]}>{copy.settings.title}</Text>
      <Card style={{ marginHorizontal: 20, paddingVertical: 0 }}>
        <Row title={copy.settings.apps}>
          <Pressable accessibilityRole="button" accessibilityLabel={copy.settings.appsChange} onPress={() => router.push('/pick-apps')} style={{ minWidth: 44, minHeight: 44, justifyContent: 'center' }}>
            <Text style={[type.bodyStrong, { color: colors.blue }]}>{copy.settings.appsChange}</Text>
          </Pressable>
        </Row>
        <Row title={copy.settings.limit} sub={limitSub}>
          {!baseline && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
              <Stepper label={copy.settings.minus} glyph="−" onPress={() => app.changeLimit(-5)} />
              <Text style={[type.title, { minWidth: 52, textAlign: 'center' }]}>{fill(copy.settings.limitValue, { n: s.limitMinutes ?? 0 })}</Text>
              <Stepper label={copy.settings.plus} glyph="+" onPress={() => app.changeLimit(5)} />
            </View>
          )}
        </Row>
        <Row title={copy.settings.extraTaps} sub={formatHp(copy.settings.extraCost)} last>
          <Text style={type.bodyStrong}>{fill(copy.settings.extraTapsValue, { n: s.extraTapsPerDay })}</Text>
        </Row>
      </Card>
      <Card style={{ marginHorizontal: 20, marginTop: 14, paddingVertical: 0 }}>
        <Row title={copy.settings.notifications}>
          <Switch hitSlop={8} accessibilityLabel={copy.settings.notifications} value={s.notificationsOn} trackColor={{ true: colors.blue }}
            onValueChange={(v) => void changeNotifications(v)} />
        </Row>
        <Row title={copy.settings.roast} sub={copy.settings.roastBody} last>
          <Switch hitSlop={8} accessibilityLabel={copy.settings.roast} value={s.roastOn} trackColor={{ true: colors.blue }}
            onValueChange={(v) => app.updateSettings({ roastOn: v })} />
        </Row>
      </Card>
      <Text style={[type.title, { paddingHorizontal: 24, paddingTop: 20, paddingBottom: 6 }]}>{copy.settings.about}</Text>
      <Card style={{ marginHorizontal: 20, paddingVertical: 0 }}>
        <LinkRow title={copy.settings.feedback} sub={copy.settings.feedbackSub} onPress={() => void openExternalLink(LINKS.feedback)} />
        <LinkRow title={copy.settings.follow} sub={copy.settings.followSub} onPress={() => void openExternalLink(LINKS.instagram)} />
        <LinkRow title={copy.settings.sources} onPress={() => router.push('/sources')} />
        <LinkRow title={copy.settings.language} value={copy.languageNames[getLanguage()]} onPress={pickLanguage} last />
      </Card>
      <View style={{ marginHorizontal: 20, marginTop: 14, padding: 14, borderRadius: 16, backgroundColor: colors.blueSoft }}>
        <Text style={[type.caption, { color: colors.blue }]}>{copy.settings.privacy}</Text>
      </View>
      <Text style={[type.micro, { color: colors.ink2, paddingHorizontal: 24, paddingTop: 14 }]}>{copy.settings.disclaimer}</Text>
      <Text style={[type.micro, { color: colors.ink2, paddingHorizontal: 24, paddingTop: 6, paddingBottom: 24 }]}>
        {fill(copy.settings.version, { v: Constants.expoConfig?.version ?? '' })}
      </Text>
    </Screen>
  );
}

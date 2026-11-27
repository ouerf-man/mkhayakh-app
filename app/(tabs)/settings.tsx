import { useRouter } from 'expo-router';
import { useEffect, useRef, type ReactNode } from 'react';
import { Platform, useWindowDimensions, AppState, ActionSheetIOS, Alert, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import Constants from 'expo-constants';
import Svg, { Path } from 'react-native-svg';
import { LINKS } from '@/src/core/links';
import { notificationPermissionStatus, requestNotificationPermission } from '@/src/platform/notificationPermission';
import { openExternalLink, openSystemSettings } from '@/src/platform/openExternalLink';
import { chooseLanguage } from '@/src/platform/language';
import { copy, getLanguage, isRtl, LANGS } from '@/src/core/copy';
import { fill, formatHp } from '@/src/core/copy/copy';
import { nextTaperPreview } from '@/src/core/limit/limit';
import { useApp } from '@/src/state/AppProvider';
import { Screen, ScreenHeading } from '@/src/ui/components/Screen';
import { BatteryTip } from '@/src/platform/android/BatteryTip';
import { LimitStepper } from '@/src/ui/components/LimitStepper';
import { colors, radius, type } from '@/src/ui/theme';

function Group({ title, footer, children }: { title: string; footer?: string; children: ReactNode }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={[type.label, { color: colors.ink2, paddingHorizontal: 14 }]}>{title}</Text>
      <View style={{ borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.card }}>{children}</View>
      {footer && <Text style={[type.label, { color: colors.ink2, paddingHorizontal: 14 }]}>{footer}</Text>}
    </View>
  );
}

function Row({ title, sub, value, children, last }: { title: string; sub?: string; value?: string; children?: ReactNode; last?: boolean }) {
  const { fontScale, width } = useWindowDimensions();
  const large = fontScale > 1.3 || width < 360;
  return (
    <>
      <View style={{ minHeight: 48, paddingVertical: 7, paddingHorizontal: 14, gap: 8,
        flexDirection: large ? 'column' : 'row', alignItems: large ? 'stretch' : 'center' }}>
        <View style={{ flex: 1, gap: 1 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 7 }}>
            <Text style={[type.body, { flexShrink: 1 }]}>{title}</Text>
            {value && <Text style={[type.caption, { color: colors.ink2, flexShrink: 1 }]}>{value}</Text>}
          </View>
          {sub && <Text style={[type.label, { color: colors.ink2 }]}>{sub}</Text>}
        </View>
        {children}
      </View>
      {!last && <View style={{ height: StyleSheet.hairlineWidth, marginStart: 14, backgroundColor: colors.border }} />}
    </>
  );
}

function LinkRow({ title, sub, value, label = title, onPress, last }: {
  title: string; sub?: string; value?: string; label?: string; onPress: () => void; last?: boolean;
}) {
  const rtl = isRtl(getLanguage());
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityHint={sub} accessibilityValue={value ? { text: value } : undefined}
      onPress={onPress} style={({ pressed }) => ({ backgroundColor: pressed ? colors.bg : colors.card })}>
      <Row title={title} sub={sub} value={value} last={last}>
        <View style={{ alignSelf: 'flex-end', minHeight: 22, justifyContent: 'center' }}>
          <Svg width={14} height={14} viewBox="0 0 14 14" accessible={false}>
            <Path d={rtl ? 'M9 3 5 7l4 4' : 'M5 3l4 4-4 4'} stroke={colors.ink2} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </Svg>
        </View>
      </Row>
    </Pressable>
  );
}

function confirmLanguage(index: number) {
  const language = LANGS[index];
  if (!language || language === getLanguage()) return;
  Alert.alert(copy.settings.language, copy.settings.languageConfirm, [
    { text: copy.settings.languageConfirmNo, style: 'cancel' },
    { text: copy.settings.languageConfirmYes, onPress: () => void chooseLanguage(language) },
  ]);
}

function pickLanguage() {
  if (Platform.OS !== 'ios') {
    // ActionSheetIOS does not exist on Android: the three languages as alert buttons; tapping outside cancels.
    Alert.alert(copy.settings.language, undefined, LANGS.map((lang, i) => ({ text: copy.languageNames[lang], onPress: () => confirmLanguage(i) })), { cancelable: true });
    return;
  }
  ActionSheetIOS.showActionSheetWithOptions({
    title: copy.settings.language,
    options: [...LANGS.map((lang) => copy.languageNames[lang]), copy.settings.languageConfirmNo],
    cancelButtonIndex: LANGS.length,
    userInterfaceStyle: 'light',
  }, confirmLanguage);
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
  const { limitMinutes } = s;
  const preview = nextTaperPreview(limitMinutes);
  const limitSub = s.pendingLimit ? fill(copy.settings.fromTomorrow, { n: s.pendingLimit.minutes })
    : preview === null ? undefined : [
      ...(s.limitIsOverride ? [copy.settings.limitOverride] : []),
      fill(copy.settings.nextWeek, { n: preview }),
    ].join(' · ');

  return (
    <Screen>
      <View style={{ paddingHorizontal: 16, paddingTop: 6, gap: 14 }}>
        <ScreenHeading style={[type.display, { paddingHorizontal: 4 }]}>{copy.settings.title}</ScreenHeading>
        {Platform.OS === 'android' && <BatteryTip />}
        <Group title={copy.settings.trackingGroup} footer={copy.settings.privacy}>
          <LinkRow title={copy.settings.apps} label={copy.settings.appsChange} value={copy.settings.appsChange}
            onPress={() => router.push('/pick-apps')} />
          {limitMinutes === null ? (
            <LinkRow title={copy.settings.limit} value={copy.onboarding.limitTitle} onPress={() => router.push('/baseline')} />
          ) : (
            <Row title={copy.settings.limit} sub={limitSub} value={fill(copy.settings.limitValue, { n: limitMinutes })}>
              <LimitStepper minutes={limitMinutes} onChange={delta => void app.changeLimit(delta)} />
            </Row>
          )}
          <Row title={copy.settings.extraTaps} sub={formatHp(copy.settings.extraCost)}
            value={fill(copy.settings.extraTapsValue, { n: s.extraTapsPerDay })} last />
        </Group>
        <Group title={copy.settings.voiceGroup} footer={copy.settings.disclaimer}>
          <Row title={copy.settings.notifications}>
            <Switch style={{ alignSelf: 'flex-start' }} hitSlop={8} accessibilityLabel={copy.settings.notifications} value={s.notificationsOn}
              trackColor={{ true: colors.blue }} onValueChange={(value) => void changeNotifications(value)} />
          </Row>
          <Row title={copy.settings.nudges} sub={copy.settings.nudgesBody}>
            <Switch style={{ alignSelf: 'flex-start' }} hitSlop={8} accessibilityLabel={copy.settings.nudges} value={s.notificationsOn && s.nudgesOn}
              disabled={!s.notificationsOn} trackColor={{ true: colors.blue }} onValueChange={(value) => void app.updateSettings({ nudgesOn: value })} />
          </Row>
          <Row title={copy.settings.roast} sub={copy.settings.roastBody}>
            <Switch style={{ alignSelf: 'flex-start' }} hitSlop={8} accessibilityLabel={copy.settings.roast} value={s.roastOn}
              trackColor={{ true: colors.blue }} onValueChange={(value) => void app.updateSettings({ roastOn: value })} />
          </Row>
          <Row title={copy.settings.live} sub={Platform.OS === 'ios' ? copy.settings.liveBodyIos : copy.settings.liveBodyAndroid}
            last={Platform.OS !== 'ios'}>
            <Switch style={{ alignSelf: 'flex-start' }} hitSlop={8} accessibilityLabel={copy.settings.live} value={s.liveOn}
              trackColor={{ true: colors.blue }} onValueChange={(value) => void app.updateSettings({ liveOn: value })} />
          </Row>
          {Platform.OS === 'ios' && (
            <Row title={copy.settings.moodIcon} sub={copy.settings.moodIconBody} last>
              <Switch style={{ alignSelf: 'flex-start' }} hitSlop={8} accessibilityLabel={copy.settings.moodIcon} value={s.moodIcon}
                trackColor={{ true: colors.blue }} onValueChange={(value) => void app.updateSettings({ moodIcon: value })} />
            </Row>
          )}
        </Group>
        <Group title={copy.settings.about} footer={fill(copy.settings.version, { v: Constants.expoConfig?.version ?? '' })}>
          <LinkRow title={copy.settings.feedback} sub={copy.settings.feedbackSub} onPress={() => void openExternalLink(LINKS.feedback)} />
          <LinkRow title={copy.settings.follow} sub={copy.settings.followSub} onPress={() => void openExternalLink(LINKS.instagram)} />
          <LinkRow title={copy.settings.sources} onPress={() => router.push('/sources')} />
          <LinkRow title={copy.settings.language} value={copy.languageNames[getLanguage()]} onPress={pickLanguage} last />
        </Group>
      </View>
    </Screen>
  );
}

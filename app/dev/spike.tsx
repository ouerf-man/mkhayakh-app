import { Asset } from 'expo-asset';
import { Redirect } from 'expo-router';
import { useRef, useState } from 'react';
import { Button, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as RNDA from 'react-native-device-activity';
import { useShieldWithId as applyNamedShield } from 'react-native-device-activity';
import { ar, arSpike } from '@/src/core/copy/ar-TN';
import { platformEnv } from '@/src/platform/env';
import { SELECTION_ID } from '@/src/platform/ios/setup';
import { requestNotificationPermission } from '@/src/platform/notificationPermission';
import { colors } from '@/src/ui/theme';

const GROUP_ICON = 'spike-icon.png';
const SPIKE_MONITORS = ['spikeday', 'spikenighta', 'spikenightb', 'spikex'];
const minutes = (value: number) => ({ hour: Math.floor(value / 60), minute: value % 60 });

function savedSelection() {
  const token = RNDA.getFamilyActivitySelectionId(SELECTION_ID);
  if (!token) throw new Error('Pick apps and save the selection first.');
  return token;
}

function Spike() {
  const [log, setLog] = useState<{ id: number; line: string }[]>([]);
  const [selection, setSelection] = useState<{ token: string | null; count: number }>(() => {
    try {
      const token = RNDA.getFamilyActivitySelectionId(SELECTION_ID) ?? null;
      const metadata = token && RNDA.activitySelectionMetadata({ activitySelectionToken: token });
      return { token, count: metadata ? metadata.applicationCount + metadata.categoryCount : 0 };
    } catch { return { token: null, count: 0 }; }
  });
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  function say(message: string) {
    const line = `${new Date().toLocaleTimeString()} ${message}`;
    setLog((previous) => [{ id: (previous[0]?.id ?? 0) + 1, line }, ...previous]);
  }

  const run = (name: string, action: () => unknown) => async () => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    try {
      const result = await action();
      say(`${name}: ok${result === undefined ? '' : ` ${JSON.stringify(result, null, 2)}`}`);
    } catch (error) {
      say(`${name}: FAIL ${String(error)}`);
    } finally {
      running.current = false;
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 8 }}>
        <Text accessibilityRole="header" style={{ fontSize: 22, color: colors.ink }}>Wave 2 device spike</Text>
        <Button title="1 authorize" disabled={busy} onPress={run('auth', async () => {
          await RNDA.requestAuthorization('individual');
          const screenTime = RNDA.getAuthorizationStatus();
          const notifications = await requestNotificationPermission();
          return { screenTime, notifications: notifications ?? 'unavailable' };
        })} />
        <View style={{ height: 300, borderWidth: 1, borderColor: colors.ink2 }}>
          <RNDA.DeviceActivitySelectionView
            style={{ flex: 1 }}
            familyActivitySelection={selection.token}
            onSelectionChange={({ nativeEvent: event }) => {
              setSelection({ token: event.familyActivitySelection, count: event.applicationCount + event.categoryCount });
              say(`picked apps=${event.applicationCount} cats=${event.categoryCount}`);
            }}
          />
        </View>
        <Button title="2 save selection" disabled={busy} onPress={run('save', () => {
          if (!selection.token || !Number.isFinite(selection.count) || selection.count <= 0) throw new Error('Select at least one app.');
          const metadata = RNDA.activitySelectionMetadata({ activitySelectionToken: selection.token });
          if (!metadata) throw new Error('The saved selection could not be verified.');
          RNDA.setFamilyActivitySelectionId({ id: SELECTION_ID, familyActivitySelection: selection.token });
          return { apps: metadata.applicationCount, categories: metadata.categoryCount };
        })} />
        <Button title="3 start 120-event monitor (1-min steps)" disabled={busy} onPress={run('start', async () => {
          const token = savedSelection();
          const events = Array.from({ length: 120 }, (_, index) => ({
            eventName: `m${index + 1}`,
            familyActivitySelection: token,
            threshold: minutes(index + 1),
            includesPastActivity: true,
          }));
          RNDA.configureActions({ activityName: 'spikeday', callbackName: 'eventDidReachThreshold', eventName: 'm2',
            actions: [{ type: 'sendNotification', payload: { title: ar.appName, body: arSpike.notification } }] });
          await RNDA.startMonitoring('spikeday', { intervalStart: minutes(0), intervalEnd: minutes(1439), repeats: true }, events);
          return RNDA.getActivities();
        })} />
        <Button title="4 night windows" disabled={busy} onPress={run('night', async () => {
          const token = savedSelection();
          const events = [{ eventName: 'n5', familyActivitySelection: token, threshold: minutes(5) }];
          await RNDA.startMonitoring('spikenighta', { intervalStart: minutes(1380), intervalEnd: minutes(1439), repeats: true }, events);
          await RNDA.startMonitoring('spikenightb', { intervalStart: minutes(0), intervalEnd: minutes(299), repeats: true }, events);
          return RNDA.getActivities();
        })} />
        <Button title="5 read events" disabled={busy} onPress={run('events', () =>
          RNDA.getEvents().filter((event) => SPIKE_MONITORS.includes(event.activityName)))} />
        <Button title="6 copy icon + shield now" disabled={busy} onPress={run('shield', async () => {
          savedSelection();
          const directory = RNDA.getAppGroupFileDirectory();
          if (!directory) throw new Error('App Group container is unavailable.');
          const asset = Asset.fromModule(require('../../assets/shield/tired.png'));
          await asset.downloadAsync();
          RNDA.copyFile(asset.localUri ?? asset.uri, `${directory.replace(/\/$/, '')}/${GROUP_ICON}`, true);
          RNDA.updateShieldWithId({
            title: ar.shield.title.neutral[0], subtitle: arSpike.subtitle, iconAppGroupRelativePath: GROUP_ICON,
            backgroundColor: { red: 251, green: 246, blue: 238 }, primaryButtonLabel: ar.shield.back,
            primaryButtonBackgroundColor: { red: 29, green: 92, blue: 158 },
            primaryButtonLabelColor: { red: 255, green: 255, blue: 255 }, secondaryButtonLabel: arSpike.extra,
          }, {
            primary: { behavior: 'close' },
            secondary: { behavior: 'defer', actions: [
              { type: 'unblockSelection', familyActivitySelectionId: SELECTION_ID },
              { type: 'startMonitoring', activityName: 'spikex', deviceActivityEvents: [], intervalStartDelayMs: 5 * 60_000, intervalEndDelayMs: 20 * 60_000 },
            ] },
          }, 'spike');
          RNDA.configureActions({ activityName: 'spikex', callbackName: 'intervalDidStart',
            actions: [{ type: 'blockSelection', familyActivitySelectionId: SELECTION_ID, shieldId: 'spike' }] });
          applyNamedShield('spike');
          RNDA.blockSelection({ activitySelectionId: SELECTION_ID }, 'spike');
        })} />
        <Button title="7 unblock + stop spike monitors" disabled={busy} onPress={run('reset', () => {
          RNDA.stopMonitoring(SPIKE_MONITORS);
          if (RNDA.getFamilyActivitySelectionId(SELECTION_ID)) RNDA.unblockSelection({ activitySelectionId: SELECTION_ID }, 'spike');
        })} />
        <Button title="8 dump App Group (mk.*)" disabled={busy} onPress={run('dump', () =>
          Object.fromEntries(Object.entries(RNDA.userDefaultsAll()).filter(([key]) => /^mk\.(min|nighta|nightb|back|extra)\./.test(key))))} />
        {log.map(({ id, line }) => <Text key={id} selectable style={{ color: colors.ink }}>{line}</Text>)}
      </ScrollView>
    </SafeAreaView>
  );
}

export default function SpikeRoute() {
  const { isDev, isIosDevice } = platformEnv();
  return isDev && isIosDevice ? <Spike /> : <Redirect href="/" />;
}

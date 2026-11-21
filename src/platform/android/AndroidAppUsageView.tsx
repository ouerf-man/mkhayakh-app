import { useEffect, useState } from 'react';
import { Image, Text, View } from 'react-native';
import { mkUsage, type MkUsageNative } from '../../../modules/usage-android';
import { copy } from '../../core/copy';
import { fill } from '../../core/copy/copy';
import { useApp } from '../../state/AppProvider';
import { colors, night, type } from '../../ui/theme';
import type { AppUsageViewProps } from '../AppUsageView';

const MAX_ROWS = 5;

/** Android gives real per-app minutes to JS, so the card is drawn here (iOS uses the Screen Time report). */
export function AndroidAppUsageView({ dark, native = mkUsage }: AppUsageViewProps & { native?: () => MkUsageNative }) {
  const byApp = useApp().todayRecord?.usage.minutesByApp ?? {};
  const [icons, setIcons] = useState<Record<string, string>>({});
  const labels = Object.fromEntries(native().getPickedApps().map((a) => [a.packageName, a.label]));
  const rows = Object.entries(byApp).filter(([pkg]) => pkg in labels).sort((a, b) => b[1] - a[1]).slice(0, MAX_ROWS);
  const key = rows.map(([p]) => p).join(',');

  useEffect(() => {
    let alive = true;
    if (key) native().getApps(key.split(',')).then((list) => {
      if (alive) setIcons(Object.fromEntries(list.filter((a) => a.icon).map((a) => [a.packageName, a.icon!])));
    }).catch(() => {});
    return () => { alive = false; };
  }, [key, native]);

  if (rows.length === 0) return null;
  const palette = dark ? night : colors;
  const max = Math.max(1, ...rows.map(([, m]) => m));
  return (
    <View style={{ gap: 8 }}>
      {rows.map(([pkg, minutes]) => (
        <View key={pkg} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 32 }}>
          {icons[pkg] ? <Image source={{ uri: icons[pkg] }} style={{ width: 24, height: 24, borderRadius: 6 }} /> : <View style={{ width: 24 }} />}
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={[type.label, { color: palette.ink }]}>{fill(copy.home.appUsage, { n: minutes, app: labels[pkg]! })}</Text>
            <View style={{ height: 4, borderRadius: 2, backgroundColor: palette.blue, width: `${Math.round((minutes / max) * 100)}%` }} />
          </View>
        </View>
      ))}
    </View>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, Pressable, Text, View } from 'react-native';
import { mkUsage, type AppInfo, type MkUsageNative } from '../../../modules/usage-android';
import { copy } from '../../core/copy';
import { toDateKey } from '../../core/dates';
import { Button } from '../../ui/components/Button';
import { colors, radius, type } from '../../ui/theme';
import type { AppPickerProps } from '../AppPicker';

export const DEFAULT_PACKAGES = ['com.zhiliaoapp.musically', 'com.ss.android.ugc.trill', 'com.instagram.android'];
const rank = (a: AppInfo) => (DEFAULT_PACKAGES.includes(a.packageName) ? 0 : 1);

export function AndroidAppPicker({ onDone, native = mkUsage }: AppPickerProps & { native?: () => MkUsageNative }) {
  const [apps, setApps] = useState<AppInfo[] | null>(null);
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    native().listLauncherApps().then((list) => {
      if (!alive) return;
      const sorted = [...list].sort((a, b) => rank(a) - rank(b) || a.label.localeCompare(b.label));
      const saved = native().getPickedApps().map((a) => a.packageName);
      setApps(sorted);
      setPicked(new Set(saved.length ? saved : sorted.filter((a) => rank(a) === 0).map((a) => a.packageName)));
    }).catch(() => { if (alive) setError(copy.android.noApps); });
    return () => { alive = false; };
  }, [native]);

  const toggle = (pkg: string) => setPicked((prev) => {
    const next = new Set(prev);
    if (next.has(pkg)) next.delete(pkg); else next.add(pkg);
    return next;
  });
  const chosen = useMemo(() => (apps ?? []).filter((a) => picked.has(a.packageName)), [apps, picked]);

  // Building every launcher icon takes a few seconds on phones with many apps: show it, and keep «done» off until then.
  const loading = apps === null && error === null;

  const done = () => {
    if (chosen.length === 0) { onDone(false); return; }
    try {
      native().setPickedApps(chosen.map(({ packageName, label }) => ({ packageName, label })), toDateKey(new Date()));
      onDone(true);
    } catch { setError(copy.recovery.sync); }
  };

  return (
    <View style={{ flex: 1, gap: 16 }}>
      {error && <Text style={[type.body, { color: colors.pinkDeep }]}>{error}</Text>}
      {/* Plain rows: the screen already scrolls, and a FlatList inside a ScrollView warns and renders every row anyway. */}
      <View style={{ flex: 1, borderRadius: radius.lg, backgroundColor: colors.card, overflow: 'hidden' }}>
        {loading && (
          <View accessibilityRole="progressbar" accessibilityLabel={copy.android.loadingApps}
            style={{ alignItems: 'center', justifyContent: 'center', gap: 12, paddingVertical: 40 }}>
            <ActivityIndicator size="large" color={colors.blue} />
            <Text style={[type.body, { color: colors.ink2, textAlign: 'center' }]}>{copy.android.loadingApps}</Text>
          </View>
        )}
        {(apps ?? []).map((item) => {
          const on = picked.has(item.packageName);
          return (
            <Pressable key={item.packageName} accessibilityRole="checkbox" accessibilityLabel={item.label} accessibilityState={{ checked: on }}
              onPress={() => toggle(item.packageName)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 10, minHeight: 56 }}>
              {item.icon ? <Image source={{ uri: item.icon }} style={{ width: 36, height: 36, borderRadius: 8 }} /> : <View style={{ width: 36, height: 36 }} />}
              <Text style={[type.body, { flex: 1, color: colors.ink }]}>{item.label}</Text>
              <View style={{ width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: colors.blue,
                backgroundColor: on ? colors.blue : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                {on && <Text style={{ color: 'white', fontWeight: '700' }}>✓</Text>}
              </View>
            </Pressable>
          );
        })}
      </View>
      <Button label={copy.picker.done} onPress={done} disabled={loading} />
    </View>
  );
}

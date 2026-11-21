import * as Device from 'expo-device';
import { Text, View } from 'react-native';
import { mkUsage, type MkUsageNative } from '../../../modules/usage-android';
import { copy } from '../../core/copy';
import { Button } from '../../ui/components/Button';
import { colors, radius, type } from '../../ui/theme';

export const AGGRESSIVE = ['xiaomi', 'redmi', 'poco', 'oppo', 'realme', 'vivo', 'huawei', 'honor', 'samsung', 'oneplus'];

/** Phone makers whose battery savers stop background services (D-050, spec Errors). */
export function BatteryTip({ manufacturer = Device.manufacturer ?? '', native = mkUsage }: { manufacturer?: string; native?: () => MkUsageNative }) {
  if (!AGGRESSIVE.includes(manufacturer.toLowerCase())) return null;
  return (
    <View style={{ padding: 14, borderRadius: radius.lg, backgroundColor: colors.blueSoft, gap: 8 }}>
      <Text style={[type.cardTitle, { color: colors.blue }]}>{copy.android.batteryTitle}</Text>
      <Text style={[type.caption, { color: colors.ink }]}>{copy.android.batteryBody}</Text>
      <Button variant="ghost" size="compact" label={copy.android.batteryCta} onPress={() => native().openBatterySettings()} />
    </View>
  );
}

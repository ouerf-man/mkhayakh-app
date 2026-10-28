import { Asset } from 'expo-asset';
import { copyFile, getAppGroupFileDirectory } from 'react-native-device-activity';

const ICONS = {
  tired: require('../../../assets/shield/tired.png'),
  rotting: require('../../../assets/shield/rotting.png'),
  yogurt: require('../../../assets/shield/yogurt.png'),
} as const;

/** Copies the mascot PNGs where the shield extension can read them (iconAppGroupRelativePath). */
export async function installShieldIcons(): Promise<void> {
  const dir = getAppGroupFileDirectory();
  if (!dir) return;
  for (const [mood, mod] of Object.entries(ICONS)) {
    const asset = Asset.fromModule(mod);
    await asset.downloadAsync();
    const src = (asset.localUri ?? asset.uri);
    copyFile(src, `${dir.replace(/\/$/, '')}/shield-${mood}.png`, true);
  }
}

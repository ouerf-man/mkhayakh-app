import { Alert, Linking } from 'react-native';
import { copy } from '../core/copy';

/** HTTPS links also work through the browser when the destination app is absent. */
export async function openExternalLink(url: string): Promise<void> {
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert(copy.settings.linkErrorTitle, copy.settings.linkErrorBody);
  }
}

/** A failed Settings handoff remains recoverable like any other external link. */
export async function openSystemSettings(): Promise<void> {
  try { await Linking.openSettings(); }
  catch { Alert.alert(copy.recovery.title, copy.recovery.settings); }
}

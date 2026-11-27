import { getAppIconName, setAlternateAppIcon, supportsAlternateIcons } from 'expo-alternate-app-icons';
import type { MoodIcon } from '../core/icon/moodIcon';

/** iOS-only opt-in mood icon (D-060). iOS shows its own alert on every change, so call at most once a day. */
export async function applyMoodIcon(target: MoodIcon): Promise<void> {
  try {
    if (!supportsAlternateIcons) return;
    if ((getAppIconName() ?? null) === target) return;
    await setAlternateAppIcon(target as never);
  } catch { /* the icon is cosmetic */ }
}

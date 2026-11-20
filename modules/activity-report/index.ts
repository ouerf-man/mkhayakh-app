import { requireNativeView } from 'expo';
import type { ViewProps } from 'react-native';

export interface ActivityReportViewProps extends ViewProps {
  /** Base64 FamilyActivitySelection from react-native-device-activity. */
  familyActivitySelection: string;
  /** Report scene: `byApp-<ar|fr|en>-<light|dark>` (targets/ActivityReport). */
  context: string;
}

export const ActivityReportView = requireNativeView<ActivityReportViewProps>('MkActivityReport');

import * as RNDA from 'react-native-device-activity';
import { getLanguage } from '../../core/copy';
import type { AppUsageViewProps } from '../AppUsageView';
import { SELECTION_ID } from './setup';

const ROW = 40;
const MAX_ROWS = 5;

/**
 * Hosts Apple's DeviceActivityReport. The numbers live only inside our ActivityReport extension
 * (docs/specs/2026-11-20-per-app-usage-design.md), so this view can't size itself to the rows:
 * it reserves one row per picked app, up to five, and the report scrolls beyond that.
 */
export function IosAppUsageView({ dark }: AppUsageViewProps) {
  const selection = RNDA.getFamilyActivitySelectionId(SELECTION_ID);
  if (!selection) return null;
  const meta = RNDA.activitySelectionMetadata({ activitySelectionToken: selection });
  const rows = Math.min(MAX_ROWS, Math.max(1, (meta?.applicationCount ?? 0) + (meta?.categoryCount ?? 0) * 2));
  // Loaded here so tests and non-iOS builds never touch the native view.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { ActivityReportView } = require('../../../modules/activity-report') as typeof import('../../../modules/activity-report');
  return (
    <ActivityReportView
      familyActivitySelection={selection}
      context={`byApp-${getLanguage()}-${dark ? 'dark' : 'light'}`}
      style={{ height: rows * ROW, alignSelf: 'stretch' }}
    />
  );
}

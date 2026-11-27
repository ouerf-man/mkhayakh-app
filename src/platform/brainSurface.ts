import * as RNDA from 'react-native-device-activity';
import { mkUsage } from '../../modules/usage-android';
import type { WidgetPayload } from '../core/widget/table';

export interface BrainSurface { publish(payload: WidgetPayload): void }

/**
 * Hands the widget its HP table (D-060): iOS App Group key `mk.widget`, Android module storage.
 * The same table drives the camera bar (D-064): iOS syncs the Live Activity right after; Android's
 * GuardService reads it on its next check.
 */
export function createBrainSurface(env: { isIosDevice: boolean; isAndroid?: boolean }): BrainSurface {
  return {
    publish(payload) {
      try {
        const json = JSON.stringify(payload);
        if (env.isIosDevice) {
          RNDA.userDefaultsSet('mk.widget', json);
          // Lazy: the module also registers a native view that only exists on iOS.
          // eslint-disable-next-line @typescript-eslint/no-require-imports
          const report = require('../../modules/activity-report') as typeof import('../../modules/activity-report');
          report.reloadWidgets();
          report.syncLive().catch(() => { /* the camera bar is optional (D-064) */ });
        }
        else if (env.isAndroid) mkUsage().setWidget(json);
      } catch { /* the widget is optional */ }
    },
  };
}

import * as RNDA from 'react-native-device-activity';
import { mkUsage } from '../../modules/usage-android';
import type { WidgetPayload } from '../core/widget/table';

export interface BrainSurface {
  /** `simToday`: dev simulator only, today's mock minutes (there is no Screen Time to write `mk.min`). */
  publish(payload: WidgetPayload, simToday?: { date: string; minutes: number }): void;
}

/**
 * Hands the widget its HP table (D-060): iOS App Group key `mk.widget`, Android module storage.
 * The same table drives the camera bar (D-064): iOS syncs the Live Activity right after; Android's
 * GuardService reads it on its next check.
 */
export function createBrainSurface(env: { isIosDevice: boolean; isAndroid?: boolean; isIosSimDev?: boolean }): BrainSurface {
  return {
    publish(payload, simToday) {
      try {
        const json = JSON.stringify(payload);
        if (env.isIosDevice || env.isIosSimDev) {
          RNDA.userDefaultsSet('mk.widget', json);
          // Simulator checks of the widget and Live Activity: feed the mock minutes where MkCounters would write them.
          if (env.isIosSimDev && simToday) RNDA.userDefaultsSet(`mk.min.${simToday.date}`, simToday.minutes);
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

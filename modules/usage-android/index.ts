import { requireNativeModule } from 'expo';

/** Android-only (D-050). Loaded lazily so iOS and tests never look for the native module. */
export interface AppInfo { packageName: string; label: string; icon?: string }
export interface NativeEvent { pkg: string; cls: string; kind: 'fg' | 'bg' | 'off'; t: number }
export interface MkUsageNative {
  hasUsageAccess(): boolean;
  canDrawOverlays(): boolean;
  openUsageAccessSettings(): void;
  openOverlaySettings(): void;
  openBatterySettings(): void;
  wasAsked(): boolean;
  markAsked(): void;
  listLauncherApps(): Promise<AppInfo[]>;
  getApps(pkgs: string[]): Promise<AppInfo[]>;
  /** Picked apps still installed (uninstalled ones are dropped natively). */
  getPickedApps(): AppInfo[];
  /** Saves the picked apps; the first call also saves `today` as the first monitored day. Starts the guard. */
  setPickedApps(apps: AppInfo[], today: string): void;
  monitoringSince(): string | null;
  queryEvents(from: number, to: number): NativeEvent[];
  /** Stores the GuardPlan JSON and (re)starts the guard service. */
  setPlan(json: string): void;
  getTaps(date: string): { back: number; extra: number };
  /** Stores the brain widget JSON (D-060) and redraws the widget. */
  setWidget(json: string): void;
}

let native: MkUsageNative | null = null;
export function mkUsage(): MkUsageNative {
  native ??= requireNativeModule<MkUsageNative>('MkUsage');
  return native;
}

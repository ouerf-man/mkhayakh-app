# Family Controls Distribution entitlement

**Status: assigned to team V97T4V7LTZ on 2026-11-19** (request ID Y3D655FL5Z).

Apple's request form (https://developer.apple.com/contact/request/family-controls-distribution/) is now one team-wide "Get Entitlement" button: it shows the Account Holder's name, email and team, plus terms, and asks nothing about the app. Terms the owner accepted:

- The app's primary purpose must be parental supervision through Family Sharing, or letting individuals manage their own device usage for focus and productivity. Mkhayakh is the second kind (`.individual` authorization).
- Not for ad blocking, organizational settings or managing another adult's device.
- Device and usage data from the framework may only be used for those controls; never shared beyond the user and their device, never used for advertising or ad measurement, never given to data brokers. Mkhayakh keeps all usage on the device (no backend, no analytics).

After assignment, **Family Controls (Distribution)** must be ticked on each App ID that uses the framework:

| App ID | Role |
|---|---|
| `com.raedouerfelli.mkhayakh` | Main app: authorization, picker, limits |
| `com.raedouerfelli.mkhayakh.ActivityMonitorExtension` | DeviceActivityMonitor: usage thresholds and limit events |
| `com.raedouerfelli.mkhayakh.ShieldConfiguration` | Block screen look |
| `com.raedouerfelli.mkhayakh.ShieldAction` | Block screen buttons |

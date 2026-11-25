const getAppGroupFromExpoConfig = require("react-native-device-activity/config-plugin/getAppGroupFromExpoConfig");

// Screen Time report extension (per-app minutes, docs/specs/2026-11-20-per-app-usage-design.md).
// expo-apple-targets has no "device-activity-report" type. "app-intent" gives the same ExtensionKit
// product; our Info.plist sets Apple's report extension point instead.
/** @type {import('@kingstinct/expo-apple-targets/build/config-plugin').ConfigFunction} */
module.exports = (config) => ({
  type: "app-intent",
  deploymentTarget: "16.4", // same as the app (D-056)
  name: "ActivityReport",
  bundleIdentifier: ".ActivityReport",
  frameworks: ["DeviceActivity", "FamilyControls", "SwiftUI"],
  entitlements: {
    "com.apple.developer.family-controls": true,
    "com.apple.security.application-groups": [getAppGroupFromExpoConfig(config)],
  },
});

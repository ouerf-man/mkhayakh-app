const getAppGroupFromExpoConfig = require("react-native-device-activity/config-plugin/getAppGroupFromExpoConfig");

// Brain widget (docs/specs/2026-11-26-nudges-and-brain-widget-design.md): home screen small and
// lock screen circular/rectangular, plus مخيّخ's Live Activity (D-064, BrainLiveActivity.swift). It only reads the App Group (`mk.widget` table from the app,
// `mk.min.<date>` from MkCounters), so it needs no Family Controls entitlement.
/** @type {import('@kingstinct/expo-apple-targets/build/config-plugin').ConfigFunction} */
module.exports = (config) => ({
  type: "widget",
  deploymentTarget: "16.4", // same as the app (D-056)
  name: "BrainWidget",
  bundleIdentifier: ".BrainWidget",
  frameworks: ["WidgetKit", "SwiftUI", "ActivityKit"],
  entitlements: {
    "com.apple.security.application-groups": [getAppGroupFromExpoConfig(config)],
  },
});

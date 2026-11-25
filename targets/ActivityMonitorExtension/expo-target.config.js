const {
  createConfig,
} = require("react-native-device-activity/config-plugin/createExpoTargetConfig");

// iOS 16.4 minimum, same as the app (D-056). The tool's default is 18.0.
module.exports = (config) => ({ ...createConfig("device-activity-monitor")(config), deploymentTarget: "16.4" });

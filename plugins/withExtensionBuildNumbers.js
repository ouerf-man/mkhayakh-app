const fs = require('fs');
const path = require('path');
const { withFinalizedMod } = require('@expo/config-plugins');

/**
 * App Store wants every embedded extension to carry the app's version and build number.
 * expo-apple-targets hardcodes CURRENT_PROJECT_VERSION = 1 for ExtensionKit targets (our
 * ActivityReport, D-047) and writes the project after normal Xcode mods, so this runs at the
 * finalized step and patches every build configuration of an extension of this app.
 */
module.exports = function withExtensionBuildNumbers(config) {
  return withFinalizedMod(config, [
    'ios',
    (cfg) => {
      const bundleId = cfg.ios?.bundleIdentifier;
      const build = cfg.ios?.buildNumber;
      const version = cfg.version;
      if (!bundleId || !build || !version) return cfg;
      const iosRoot = cfg.modRequest.platformProjectRoot;
      const proj = fs.readdirSync(iosRoot).find((f) => f.endsWith('.xcodeproj'));
      if (!proj) return cfg;
      const file = path.join(iosRoot, proj, 'project.pbxproj');
      const text = fs.readFileSync(file, 'utf8');
      const prefix = `${bundleId}.`.replace(/\./g, '\\.');
      const patched = text.replace(/buildSettings = \{[\s\S]*?\n\t\t\t\};/g, (block) => {
        if (!new RegExp(`PRODUCT_BUNDLE_IDENTIFIER = "?${prefix}`).test(block)) return block;
        return block
          .replace(/CURRENT_PROJECT_VERSION = [^;]+;/, `CURRENT_PROJECT_VERSION = ${build};`)
          .replace(/MARKETING_VERSION = [^;]+;/, `MARKETING_VERSION = ${version};`);
      });
      if (patched !== text) fs.writeFileSync(file, patched);
      return cfg;
    },
  ]);
};

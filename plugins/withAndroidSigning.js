const { withAppBuildGradle } = require('@expo/config-plugins');

/**
 * Release builds are signed with the owner's upload key (Play App Signing, D-050) read from
 * ~/.gradle/gradle.properties: MKHAYAKH_UPLOAD_STORE_FILE, _STORE_PASSWORD, _KEY_ALIAS, _KEY_PASSWORD.
 * No secret lives in the repo. Without them the release stays debug-signed and Play refuses it.
 * Android only: the iOS project never sees this plugin's output.
 */
function patchBuildGradle(g) {
  if (g.includes('MKHAYAKH_UPLOAD_STORE_FILE')) return g;
  const upload = `signingConfigs {
        upload {
            if (project.hasProperty('MKHAYAKH_UPLOAD_STORE_FILE')) {
                storeFile file(MKHAYAKH_UPLOAD_STORE_FILE)
                storePassword MKHAYAKH_UPLOAD_STORE_PASSWORD
                keyAlias MKHAYAKH_UPLOAD_KEY_ALIAS
                keyPassword MKHAYAKH_UPLOAD_KEY_PASSWORD
            }
        }`;
  return g
    .replace(/signingConfigs \{/, upload)
    .replace(/(buildTypes \{[\s\S]*?release \{[\s\S]*?)signingConfig signingConfigs\.debug/,
      "$1signingConfig project.hasProperty('MKHAYAKH_UPLOAD_STORE_FILE') ? signingConfigs.upload : signingConfigs.debug");
}

module.exports = function withAndroidSigning(config) {
  return withAppBuildGradle(config, (cfg) => {
    cfg.modResults.contents = patchBuildGradle(cfg.modResults.contents);
    return cfg;
  });
};
module.exports.patchBuildGradle = patchBuildGradle;

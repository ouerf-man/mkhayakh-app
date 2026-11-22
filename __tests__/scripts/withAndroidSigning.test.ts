// eslint-disable-next-line @typescript-eslint/no-require-imports
const { patchBuildGradle } = require('../../plugins/withAndroidSigning');

const gradle = `android {
    signingConfigs {
        debug {
            storeFile file('debug.keystore')
        }
    }
    buildTypes {
        debug {
            signingConfig signingConfigs.debug
        }
        release {
            // Caution! In production, you need to generate your own keystore file.
            signingConfig signingConfigs.debug
            minifyEnabled false
        }
    }
}`;

test('adds an upload config and uses it for release only', () => {
  const out = patchBuildGradle(gradle);
  expect(out).toContain('upload {');
  expect(out).toContain('storeFile file(MKHAYAKH_UPLOAD_STORE_FILE)');
  expect(out.match(/signingConfig signingConfigs\.debug/g)).toHaveLength(1); // debug build type keeps debug
  expect(out).toContain("signingConfig project.hasProperty('MKHAYAKH_UPLOAD_STORE_FILE') ? signingConfigs.upload : signingConfigs.debug");
});

test('idempotent', () => {
  expect(patchBuildGradle(patchBuildGradle(gradle))).toBe(patchBuildGradle(gradle));
});

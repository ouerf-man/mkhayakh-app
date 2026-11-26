// Opt-in mood app icons, iOS only (D-060). Uses the iOS half of expo-alternate-app-icons' config plugin:
// its Android half moves the launcher to activity-aliases, which we don't want (an alias switch kills the
// blocking service, and Android uses the widget instead).
const { withAlternateAppIconsGenerator } = require('expo-alternate-app-icons/plugin/build/ios/withAlternateAppIconsGenerator');
const { withXcodeProjectUpdate } = require('expo-alternate-app-icons/plugin/build/ios/withXcodeProjectUpdate');

const ICONS = [
  { name: 'Tired', ios: './store/logo/app-icon-tired-1024-store.png' },
  { name: 'Rotting', ios: './store/logo/app-icon-rotting-1024-store.png' },
];

module.exports = function withMoodIcons(config) {
  config = withAlternateAppIconsGenerator(config, ICONS);
  return withXcodeProjectUpdate(config, ICONS.map((i) => i.name));
};

const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  { ignores: ['ios/**', 'android/**', 'dist/**', '.expo/**', 'design/**'] },
  {
    rules: {
      'no-restricted-syntax': [
        'error',
        { selector: 'Literal[value=/[\\u0600-\\u06FF]/]', message: 'Put user-facing text in src/core/copy/ar-TN.ts' },
        { selector: 'TemplateElement[value.raw=/[\\u0600-\\u06FF]/]', message: 'Put user-facing text in src/core/copy/ar-TN.ts' },
        { selector: 'JSXText[value=/[\\u0600-\\u06FF]/]', message: 'Put user-facing text in src/core/copy/ar-TN.ts' },
      ],
    },
  },
  { files: ['src/core/copy/ar-TN.ts'], rules: { 'no-restricted-syntax': 'off' } },
  {
    files: ['src/core/**'],
    rules: { 'no-restricted-imports': ['error', { patterns: ['react', 'react-native', 'react-native/*', 'expo', 'expo-*', '**/platform/**'] }] },
  },
]);

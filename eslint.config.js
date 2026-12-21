// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*'],
  },
  {
    // The config plugins run in Node while the app is being made, not in the app.
    files: ['plugins/**/*.js'],
    languageOptions: {
      globals: { __dirname: 'readonly' },
    },
  },
]);

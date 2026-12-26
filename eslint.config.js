// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'web-build/*', '.expo/*', 'android/*', 'ios/*'],
  },
  {
    rules: {
      // useRef(new Animated.Value(0)).current is React Native's standard Animated pattern; keep it visible as a warning.
      'react-hooks/refs': 'warn',
      // Apostrophes and quotes inside <Text> render as written in React Native; escaping them adds nothing.
      'react/no-unescaped-entities': 'off',
    },
  },
]);

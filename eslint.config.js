// The core may use only the language and Intl, so that it runs in any engine. Anything a browser or Node
// adds (window, fetch, setTimeout ...) is "not defined" here. console is allowed: hosts provide it.
import globals from 'globals';

export default [{
  files: ['src/**/*.js'],
  languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: { ...globals.es2022, Intl: 'readonly', console: 'readonly' } },
  rules: { 'no-undef': 'error' },
}];

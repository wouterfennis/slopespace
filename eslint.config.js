'use strict';
const js = require('@eslint/js');

const nodeGlobals = {
  require: 'readonly',
  module: 'writable',
  process: 'readonly',
  console: 'readonly',
  __dirname: 'readonly',
  URL: 'readonly',
  URLSearchParams: 'readonly',
  setInterval: 'readonly',
  clearInterval: 'readonly',
  TextDecoder: 'readonly',
  fetch: 'readonly',
  structuredClone: 'readonly',
};

module.exports = [
  { ignores: ['node_modules/', '/out/', 'example/', 'coverage/'] },
  js.configs.recommended,
  {
    languageOptions: { ecmaVersion: 2022, sourceType: 'commonjs', globals: nodeGlobals },
    rules: {
      'no-unused-vars': ['warn', { args: 'none' }],
      curly: ['error', 'all'],
      'one-var': ['error', 'never'],
      'prefer-template': 'error',
      'prefer-const': 'error',
      'no-nested-ternary': 'error',
    },
  },
];

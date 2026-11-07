'use strict';
const js = require('@eslint/js');

const nodeGlobals = {
  require: 'readonly',
  module: 'writable',
  process: 'readonly',
  console: 'readonly',
  __dirname: 'readonly',
};

module.exports = [
  { ignores: ['node_modules/', '/uitvoer/', 'voorbeeld/'] },
  js.configs.recommended,
  {
    languageOptions: { ecmaVersion: 2022, sourceType: 'commonjs', globals: nodeGlobals },
    rules: { 'no-unused-vars': ['warn', { args: 'none' }] },
  },
];

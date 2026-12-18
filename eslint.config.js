import js from '@eslint/js';

const nodeGlobals = {
  process: 'readonly',
  console: 'readonly',
  URL: 'readonly',
  URLSearchParams: 'readonly',
  setInterval: 'readonly',
  clearInterval: 'readonly',
  TextDecoder: 'readonly',
  fetch: 'readonly',
  structuredClone: 'readonly',
};

export default [
  { ignores: ['node_modules/', '/out/', 'example/', 'coverage/'] },
  js.configs.recommended,
  {
    languageOptions: { ecmaVersion: 2022, sourceType: 'module', globals: nodeGlobals },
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

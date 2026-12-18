import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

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

export default defineConfig([
  { ignores: ['node_modules/', '/out/', 'example/', 'coverage/'] },
  js.configs.recommended,
  {
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: nodeGlobals },
    rules: {
      'no-unused-vars': ['warn', { args: 'none' }],
      curly: ['error', 'all'],
      'one-var': ['error', 'never'],
      'prefer-template': 'error',
      'prefer-const': 'error',
      'no-nested-ternary': 'error',
    },
  },
  {
    // TypeScript files: the typescript-eslint parser and rules. Its no-unused-vars understands types.
    files: ['**/*.ts'],
    extends: [tseslint.configs.recommended],
    rules: {
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': ['warn', { args: 'none' }],
    },
  },
]);

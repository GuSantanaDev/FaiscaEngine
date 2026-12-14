import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import prettier from 'eslint-config-prettier';
import svelte from 'eslint-plugin-svelte';
import globals from 'globals';
import ts from 'typescript-eslint';

import svelteConfig from './packages/editor/svelte.config.js';

export default defineConfig(
  {
    ignores: [
      '**/dist/**',
      '**/node_modules/**',
      '**/.turbo/**',
      '**/coverage/**',
      'Construct 2/**',
    ],
  },
  js.configs.recommended,
  ts.configs.recommended,
  svelte.configs.recommended,
  svelte.configs.prettier,
  {
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
    rules: {
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
    },
  },
  {
    files: ['**/*.svelte', '**/*.svelte.ts', '**/*.svelte.js'],
    languageOptions: {
      parserOptions: {
        parser: ts.parser,
        extraFileExtensions: ['.svelte'],
        svelteConfig,
      },
    },
  },
  {
    files: ['packages/editor/**/*.svelte'],
    languageOptions: {
      globals: {
        __APP_VERSION__: 'readonly',
      },
    },
  },
  {
    files: ['packages/core/src/**/*.ts'],
    rules: {
      'no-restricted-globals': [
        'error',
        { name: 'window', message: '@faisca/core must not use the DOM.' },
        { name: 'document', message: '@faisca/core must not use the DOM.' },
        { name: 'navigator', message: '@faisca/core must not use the DOM.' },
        { name: 'localStorage', message: '@faisca/core must not use the DOM.' },
        { name: 'HTMLElement', message: '@faisca/core must not use the DOM.' },
        { name: 'WebGL2RenderingContext', message: '@faisca/core must not use the DOM.' },
      ],
    },
  },
  {
    files: ['tools/**/*.mjs', 'tools/**/*.js'],
    rules: {
      'no-console': 'off',
    },
  },
  prettier,
);

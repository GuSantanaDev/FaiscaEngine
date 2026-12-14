import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vitest/config';

const source = (name: string): string =>
  fileURLToPath(new URL(`./packages/${name}/src/index.ts`, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      '@faisca/core': source('core'),
      '@faisca/input': source('input'),
      '@faisca/project': source('project'),
      '@faisca/blocks': source('blocks'),
      '@faisca/render': source('render'),
    },
  },
  test: {
    include: ['packages/**/*.test.ts', 'tests/**/*.test.ts'],
    environment: 'node',
    reporters: ['default'],
  },
});

import { cloudflareTest } from '@cloudflare/vitest-plugin';
import { defineConfig } from 'vitest/config';

import { compatibilityDataPlugin } from './scripts/compatibility-data-plugin';

export default defineConfig({
  plugins: [
    compatibilityDataPlugin(),
    cloudflareTest({
      config: true,
    }),
  ],
  test: {
    globals: true,
    include: ['tests/**/*.test.ts'],
  },
});

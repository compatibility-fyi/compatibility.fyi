import { defineConfig } from 'cf/config';

import * as entrypoint from './src/worker/index.ts' with { type: 'cf-worker' };

export default defineConfig({
  worker: {
    name: 'compatibility-fyi',
    compatibilityDate: '2026-07-08',
    compatibilityFlags: ['nodejs_compat'],
    entrypoint,
    previewUrls: true,
    observability: {
      enabled: true,
    },
    assets: {
      notFoundHandling: '404-page',
      runWorkerFirst: ['/api/*'],
    },
    domains: ['compatibility.fyi'],
  },
});

import { defineConfig } from '@playwright/test';

/** Runs against the production build of the documentation. Run `npm run build:docs` first. To see a failure step by step, add `--trace on`. */
export default defineConfig({
  testDir: 'tests/e2e',
  testMatch: '*.e2e.ts',
  outputDir: 'artifacts/results',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  workers: 6,
  reporter: [['list'], ['json', { outputFile: 'artifacts/report.json' }]],
  use: { baseURL: 'http://127.0.0.1:4310', reducedMotion: 'reduce', trace: 'off' },
  webServer: {
    command: 'node scripts/serve-docs.mjs 4310',
    url: 'http://127.0.0.1:4310',
    reuseExistingServer: false,
  },
});

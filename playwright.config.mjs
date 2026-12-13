import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './browser',
  outputDir: '.cache/browser-results',
  use: { channel: 'chromium', locale: 'en-CA', timezoneId: 'America/Toronto' },
  workers: 1,
});

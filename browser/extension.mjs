import { chromium, test as base } from '@playwright/test';
import { resolve } from 'node:path';

export { expect } from '@playwright/test';

export const test = base.extend({
  extension: async ({}, use) => {
    const dist = resolve('dist');
    const context = await chromium.launchPersistentContext('', {
      channel: 'chromium',
      headless: true,
      args: ['--enable-unsafe-extension-debugging', '--disable-extensions-except=' + dist,
             '--load-extension=' + dist],
      locale: 'en-CA', timezoneId: 'America/Toronto',
    });
    try {
      const worker = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker');
      const id = new URL(worker.url()).hostname;
      const url = `chrome-extension://${id}/index.html`;
      await use({ context, worker, id, url });
    } finally {
      await context.close();
    }
  },

  library: async ({ extension }, use) => {
    const page = extension.context.pages()[0];
    await page.goto(extension.url);
    await use(page);
  },
});

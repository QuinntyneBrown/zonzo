import { AxeBuilder } from '@axe-core/playwright';
import { expect, test } from './extension.mjs';

function event(i) {
  const sourceUrl = 'https://www.blogto.com/events/event-' + i + '/';
  return {
    sourceUrl, sourceSite: 'blogto', scrapedAt: '2026-05-15T16:00:00Z',
    rawTitle: 'Show ' + i, rawVenue: 'Centre Stage', rawNeighborhood: i % 2 ? 'Yorkville' : 'Kensington',
    rawPriceText: i % 3 ? '$25' : 'Free', rawDateText: '2027-03-12T20:00',
    rawDescription: 'Including a local guest appearance.',
    startDateIso: '2027-03-12T20:00', isFree: i % 3 === 0, category: i % 2 ? 'Music' : 'Comedy',
    tags: ['live', 'toronto'], summary: 'A lively set opens the spring festival.',
    processingStatus: 'processed', isSaved: i === 3, savedAt: i === 3 ? '2026-05-16T12:00:00Z' : null,
  };
}

async function seed(page, items) {
  const records = Object.fromEntries(items.map(e => [e.sourceUrl, e]));
  await page.evaluate(data => chrome.storage.local.set(data), records);
  await expect(page.locator('article')).toHaveCount(items.length);
}

test('50 events filter by every facet, announce counts and reset with one click', async ({ library: page }) => {
  const items = Array.from({ length: 50 }, (_, i) => event(i));
  await seed(page, items);
  await page.locator('#category').selectOption('Music');
  await page.locator('#cost').selectOption('Free');
  const matches = items.filter(e => e.category === 'Music' && e.isFree);
  const titles = page.locator('article:visible h3');
  await expect(titles).toHaveCount(matches.length);
  expect((await titles.allTextContents()).sort()).toEqual(matches.map(e => e.rawTitle).sort());
  await expect(page.locator('#count')).toHaveText(matches.length + ' of 50 events');
  await page.locator('#area').selectOption('Yorkville');
  await page.locator('#saved').click();
  await page.locator('#query').fill('TORONTO');
  await expect(titles).toHaveText(['Show 3']);
  await page.locator('#date').selectOption('This Weekend');
  await expect(page.locator('#no-match')).toBeVisible();
  await expect(page.locator('#count')).toHaveText('0 of 50 events');
  await page.locator('#reset').click();
  await expect(titles).toHaveCount(50);
  await expect(page.locator('#query')).toBeFocused();
  await page.locator('#query').fill('kensington');
  await expect(titles).toHaveCount(25);
});

test('200 stored events render within 200 ms and search updates within 100 ms', async ({ library: page }) => {
  await seed(page, Array.from({ length: 200 }, (_, i) => event(i)));
  // Measure navigation through the first rendered frame containing the complete grid.
  await page.addInitScript(() => {
    const observer = new MutationObserver(() => {
      if (document.querySelectorAll('article').length !== 200) return;
      observer.disconnect();
      requestAnimationFrame(() => {
        const card = document.querySelector('article');
        if (card.getBoundingClientRect().height > 0) window.initialRender = performance.now();
      });
    });
    observer.observe(document, { childList: true, subtree: true });
  });
  await page.reload();
  await page.waitForFunction(() => window.initialRender > 0);
  const render = await page.evaluate(() => window.initialRender);
  const search = await page.evaluate(() => {
    const input = document.querySelector('#query');
    const start = performance.now();
    input.value = 'kensington';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    document.querySelector('#cards').getBoundingClientRect();
    return performance.now() - start;
  });
  console.log(`200 events: ${render.toFixed(1)} ms to render, ${search.toFixed(1)} ms to filter`);
  await expect(page.locator('article:visible')).toHaveCount(100);
  expect(render).toBeLessThanOrEqual(200);
  expect(search).toBeLessThanOrEqual(100);
});

test('untrusted fields remain text and only valid absolute HTTP(S) titles link out', async ({ library: page }) => {
  const attack = '<img src=x onerror=alert(1)><script>alert(2)</script>';
  const malicious = ['javascript:alert(1)', 'data:text/html,fake', 'file:///test', '//example.org', 'bogus']
    .map(sourceUrl => ({ ...event(1), sourceUrl, rawTitle: attack, summary: attack,
      rawVenue: attack, rawNeighborhood: attack, tags: [attack] }));
  await seed(page, [...malicious, event(2), { ...event(3), sourceUrl: 'http://example.org/events/' }]);
  await expect(page.locator('article img, article script')).toHaveCount(0);
  await expect(page.locator('article').getByText(attack, { exact: true }).first()).toBeVisible();
  const links = page.locator('article a');
  await expect(links).toHaveCount(2);
  for (const link of await links.all()) {
    await expect(link).toHaveAttribute('href', /^https?:\/\//);
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  }
});

async function audit(page) {
  const results = await new AxeBuilder({ page }).setLegacyMode()
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map(({ id, nodes }) => ({
    id, targets: nodes.map(n => [n.target, n.failureSummary])
  }))).toEqual([]);
}

test('responsive layout, hit targets and light and dark accessibility', async ({ library: page, extension }) => {
  await audit(page);
  const long = 'Music'.repeat(65);
  await seed(page, [{ ...event(0), rawTitle: long, rawNeighborhood: long },
    { ...event(1), processingStatus: 'raw' }, { ...event(2), processingStatus: 'ai_failed' }, event(3)]);
  for (const width of [320, 440, 575, 768, 1024, 1200, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    if (width === 320) await page.goto(extension.url + '?panel');
    if (width === 440) await page.goto(extension.url + '?popup');
    if (width === 768) await page.goto(extension.url);
    await expect(page.locator('article')).toHaveCount(4);
    const layout = await page.evaluate(() => ({
      columns: getComputedStyle(document.querySelector('#cards')).gridTemplateColumns.split(' ').length,
      overflow: document.documentElement.scrollWidth > innerWidth,
      clipped: [...document.querySelectorAll('article')].some(e => e.scrollWidth > e.clientWidth),
      smallTargets: [...document.querySelectorAll('button, select, input, a.icon')].filter(el =>
        el.offsetWidth && (el.offsetHeight < 44 || el.offsetWidth < 44)).map(el => el.outerHTML),
    }));
    expect(layout, 'Viewport ' + width).toEqual({
      columns: width >= 1200 ? 3 : width >= 768 ? 2 : 1,
      overflow: false, clipped: false, smallTargets: [],
    });
    if ([320, 1200].includes(width)) {
      if (width === 320) await page.locator('#toggle-filters').click();
      for (const colorScheme of ['light', 'dark']) {
        await page.emulateMedia({ colorScheme });
        await audit(page);
      }
    }
  }
  await page.locator('#manage').click();
  await audit(page);
});

test('keyboard order, visible focus, bookmark persistence, disclosure and dialog escape', async ({ library: page }) => {
  await page.setViewportSize({ width: 375, height: 600 });
  await seed(page, [event(0)]);
  async function move(key, selector) {
    await page.keyboard.press(key);
    await expect(page.locator(selector)).toBeFocused();
    expect(await page.locator(selector).evaluate(e => getComputedStyle(e).outlineStyle)).toBe('solid');
  }
  await move('Tab', '#panel');
  await move('Tab', '#manage');
  await move('Enter', '#close');
  await move('Escape', '#manage');
  await move('Tab', '#query');
  await move('Tab', '#saved');
  await move('Tab', '#toggle-filters');
  await page.keyboard.press('Space');
  for (const id of ['date', 'category', 'area', 'cost']) await move('Tab', '#' + id);
  await move('Escape', '#toggle-filters');
  await move('Tab', 'article .save');
  await page.keyboard.press('Space');
  await expect(page.locator('.save')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.save')).toBeFocused();
  await expect(page.locator('#status[aria-live=polite]')).toHaveText('Event saved.');
  await move('Tab', 'article a');
  await move('Tab', 'article .delete');
  await move('Shift+Tab', 'article a');
});

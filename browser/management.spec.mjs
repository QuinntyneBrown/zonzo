import { readFile } from 'node:fs/promises';
import { rawEvent } from '../build/events.js';
import { expect, test } from './extension.mjs';

function show(index, isSaved = false) {
  const event = rawEvent({
    sourceUrl: 'https://www.blogto.com/events/show-' + index + '/', sourceSite: 'blogto',
    rawTitle: 'Show ' + index, rawVenue: 'Paper Hall', rawNeighborhood: null,
    rawPriceText: 'Free', rawDateText: '2099-06-12', rawDescription: null,
    scrapedAt: '2026-12-13T12:00:00Z',
  });
  return { ...event, isSaved, savedAt: isSaved ? '2026-12-14T12:00:00Z' : null };
}

async function seed(page, records) {
  const map = Object.fromEntries(records.map(event => [event.sourceUrl, event]));
  await page.evaluate(items => chrome.storage.local.set(items), map);
  await expect(page.locator('article')).toHaveCount(records.length);
}

const stored = (page, event) => page.evaluate(async url =>
  (await chrome.storage.local.get(url))[url], event.sourceUrl);

test('bookmarks synchronize across views and persist when the popup closes', async ({ library, extension }) => {
  const event = show(1);
  await seed(library, [event]);
  const popup = await extension.context.newPage();
  await popup.goto(extension.url + '?popup');
  await popup.getByRole('button', { name: 'Save Show 1' }).click();
  await expect(library.locator('.save')).toHaveAttribute('aria-pressed', 'true');
  await popup.close();
  const previous = await stored(library, event);
  expect(previous.isSaved).toBe(true);
  expect(previous.savedAt).toBe(new Date(previous.savedAt).toISOString());

  const reopened = await extension.context.newPage();
  await reopened.goto(extension.url + '?popup');
  await expect(reopened.locator('.save')).toHaveAttribute('aria-pressed', 'true');
  expect(await stored(reopened, event)).toEqual(previous);
  await library.locator('.save').click();
  await expect(reopened.locator('.save')).toHaveAttribute('aria-pressed', 'false');
  expect(await stored(reopened, event)).toEqual(event);
});

async function download(page, format, selection) {
  await page.locator('#manage').click();
  if (selection) await page.locator('#scope').selectOption(selection);
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export ' + format.toUpperCase() }).click();
  const file = await pending;
  expect(file.suggestedFilename()).toBe('zonzo.' + format);
  return readFile(await file.path(), 'utf8');
}

test('download five saved events or current matches as JSON and formula-safe CSV', async ({ library }) => {
  const outgoing = [];
  await library.context().route(/^https?:/, route => {
    outgoing.push(route.request().url());
    return route.abort();
  });
  const saved = ['=1+2', '+3', '-4', '@SUM(B3)', 'Kafé, "Summer"'].map((rawTitle, i) =>
    ({ ...show(i, true), rawTitle }));
  const current = show(5);
  await seed(library, [...saved, current]);
  await library.locator('#query').fill(current.rawTitle);
  await expect(library.locator('article:visible')).toHaveCount(1);
  expect(JSON.parse(await download(library, 'json'))).toEqual([current]);
  const filtered = await download(library, 'csv');
  expect(filtered.trim().split('\r\n')).toHaveLength(2);
  expect(filtered).toContain(current.sourceUrl);

  const data = JSON.parse(await download(library, 'json', 'saved'));
  expect(data).toHaveLength(5);
  expect(data).toEqual(expect.arrayContaining(saved));
  const csv = await download(library, 'csv', 'saved');
  expect(csv.trim().split('\r\n')).toHaveLength(6);
  for (const item of saved) expect(csv).toContain(item.sourceUrl);
  for (const item of saved.slice(0, 4)) expect(csv).toContain(`"'${item.rawTitle}"`);
  expect(csv).toContain('"Kafé, ""Summer"""');
  expect(outgoing).toEqual([]);
});

test('delete and bulk clearing require confirmation, including outside active filters', async ({ library }) => {
  const events = Array.from({ length: 10 }, (_, i) => show(i, i < 3));
  await seed(library, events);
  const manage = library.locator('#manage');
  const cards = library.locator('article');
  const accept = library.locator('#remove');
  const confirm = library.locator('#confirm');
  const remove = library.getByRole('button', { name: 'Delete Show 1', exact: true });
  await remove.click();
  await expect(confirm).toContainText('Show 1');
  await confirm.getByText('Cancel').click();
  await expect(confirm).toBeHidden();
  expect(await stored(library, events[1])).toEqual(events[1]);

  await library.locator('#query').fill('Show 1');
  await manage.click();
  await library.locator('#unsaved').click();
  await expect(confirm).toContainText('Clear unsaved events?');
  await library.keyboard.press('Escape');
  await expect(confirm).toBeHidden();
  await expect(cards).toHaveCount(10);
  await manage.click();
  await library.locator('#unsaved').click();
  await accept.click();
  await expect(library.locator('#status')).toContainText('Cleared 7');
  await library.locator('#reset').click();
  await expect(cards).toHaveCount(3);
  for (const event of events.slice(0, 3)) expect(await stored(library, event)).toEqual(event);
  await remove.click();
  await accept.click();
  await expect(cards).toHaveCount(2);
  expect(await stored(library, events[1])).toBeUndefined();

  await manage.click();
  await expect(library.locator('#unsaved')).toBeDisabled();
  await library.locator('#all').click();
  await expect(confirm).toContainText('bookmarks');
  await accept.click();
  await expect(library.locator('#welcome')).toBeVisible();
  expect(await library.evaluate(() => chrome.storage.local.get(null))).toEqual({});
  await library.reload();
  await expect(library.locator('#welcome')).toBeVisible();
  await manage.click();
  for (const id of ['json', 'csv', 'all', 'unsaved']) await expect(library.locator('#' + id)).toBeDisabled();
});

test('real storage quota failure offers pruning and preserves old bookmarks and undated events', async ({ library }) => {
  const past = { ...show(1), rawDateText: '2000-01-01' };
  const bookmark = { ...show(2, true), rawDateText: '2000-01-02' };
  const undated = { ...show(3), rawDateText: null };
  const future = show(4);
  await seed(library, [past, bookmark, undated, future]);
  // Leave just enough space for the current data. Saving a bookmark adds an ISO timestamp.
  const remaining = await library.evaluate(async () => {
    const local = chrome.storage.local;
    const bytes = local.QUOTA_BYTES - await local.getBytesInUse(null);
    const overhead = 'padding'.length + JSON.stringify('').length;
    await local.set({ padding: 'x'.repeat(bytes - overhead - 4) });
    return local.QUOTA_BYTES - await local.getBytesInUse(null);
  });
  expect(remaining).toBeLessThan(20);
  const save = library.getByRole('button', { name: 'Save Show 4' });
  await save.click();
  await expect(library.getByRole('alert')).toContainText('Storage is full');
  expect(await stored(library, future)).toEqual(future);
  await library.locator('#prune').click();
  await library.locator('#remove').click();
  await expect(library.locator('#quota')).toBeHidden();
  await expect(library.locator('article')).toHaveCount(3);
  expect(await stored(library, past)).toBeUndefined();
  for (const event of [bookmark, undated, future]) expect(await stored(library, event)).toEqual(event);
  await save.click();
  await expect(save).toHaveAttribute('aria-pressed', 'true');
  expect((await stored(library, future)).isSaved).toBe(true);
});

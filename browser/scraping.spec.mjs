import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { BlogToEventAdapter } from '../build/scraping.js';

const listing = 'https://www.blogto.com/events/';
const fixture = name => readFileSync(new URL(`./fixtures/blogto-${name}.html`, import.meta.url), 'utf8');

async function load(page, body, url = listing) {
  await page.route('**/*', route => route.fulfill({ contentType: 'text/html', body }));
  await page.goto(url);
  // Execute the same self-contained function Chrome serializes, with only the
  // isolated-world cancellation channel emulated on the fixture page.
  await page.evaluate(() => {
    window.listeners = new Set();
    chrome.runtime = { onMessage: {
      addListener: fn => listeners.add(fn),
      removeListener: fn => listeners.delete(fn),
    } };
  });
  await page.evaluate(`window.scan = ${new BlogToEventAdapter().extractListings}`);
}

test('blogTO hub date, dedicated title, whitespace, entities and optional fields', async ({ page }) => {
  await load(page, fixture('listing'));
  const { records } = await page.evaluate(() => scan(location.href, 100, 'run'));
  expect(records).toEqual([
    {
      sourceSite: 'blogto', sourceUrl: listing + 'toronto-jazz-fest/', rawTitle: 'Jazz Night',
      rawDescription: 'Music & food by the lake.', rawVenue: 'The Hall',
      rawDateText: 'Friday, March 12, 2027 6 PM – 8 PM', rawNeighborhood: null,
      rawPriceText: null, scrapedAt: expect.stringMatching(/^\d{4}-\d\d-\d\dT.*Z$/),
    },
    {
      sourceSite: 'blogto', sourceUrl: listing + 'paint/', rawTitle: 'Paint',
      rawDescription: null, rawVenue: null, rawNeighborhood: null, rawPriceText: null,
      rawDateText: 'Friday, March 12, 2027 All day', scrapedAt: records[0].scrapedAt,
    },
  ]);
});

test('25 cards retain 23 unique records in page order with tracking keys removed', async ({ page }) => {
  const card = n => `<article class="event-card">
    <h2><a href="/events/${n}/?utm_medium=email&fbclid=4&key=5&GCLID=3">Title ${n}</a></h2>
    <span class="event-price">$5</span><span class="neighbourhood">Kensington</span>
    <time datetime="2027-03-12"></time>
  </article>`;
  const events = Array.from({ length: 23 }, (_, i) => card(i));
  events.splice(3, 0, card(1).replace('email', 'other'), card(2));
  await load(page, events.join(''));
  const result = await page.evaluate(() => scan(location.href, 100, 'run'));
  expect(result.records.map(e => e.sourceUrl)).toEqual(
    Array.from({ length: 23 }, (_, i) => listing + i + '/?key=5'),
  );
  expect(result.records[0]).toMatchObject({ rawPriceText: '$5', rawNeighborhood: 'Kensington', rawDateText: '2027-03-12' });
  expect(result).toMatchObject({ truncated: false, skippedCount: 0, warnings: [] });
});

test('detail page keeps its source, date range, description and labeled admission', async ({ page }) => {
  await load(page, fixture('detail'), listing + 'spring/?UTM_content=story');
  const { records } = await page.evaluate(() => scan(location.href, 100, 'run'));
  expect(records).toEqual([expect.objectContaining({
    sourceUrl: listing + 'spring/', rawTitle: 'Spring Market', rawVenue: 'The Arcade',
    rawDateText: 'March 12 – 13, 2027 1 PM – 5 PM', rawPriceText: 'Free',
    rawDescription: 'Local makers. Admission: Free',
  })]);
});

test('unsafe and malformed identities are counted without losing partial cards', async ({ page }) => {
  const invalid = ['javascript:alert(1)', 'data:text/plain,example', 'vbscript:x', 'http://[', '', '#'];
  const card = url => `<article class="event-card"><a href="${url}">A show</a></article>`;
  await load(page, invalid.map(card).join('') + '<article class="event-card"></article>' +
    card('/events/valid/') + card('http://example.org/show'));
  const result = await page.evaluate(() => scan(location.href, 100, 'run'));
  expect(result.skippedCount).toBe(invalid.length + 1);
  expect(result.records.map(e => e.sourceUrl)).toEqual([listing + 'valid/', 'http://example.org/show']);
  expect(result.records[0]).toMatchObject({
    rawVenue: null, rawDateText: null, rawDescription: null, rawPriceText: null,
  });
});

test('empty pages have diagnostics and plain event links survive markup changes', async ({ page }) => {
  await load(page, '<a href="/events/add/">Submit</a><a href="/events/">Events</a>');
  const result = await page.evaluate(() => scan(location.href, 100, 'run'));
  expect(result).toMatchObject({ records: [], warnings: ['NO_CARDS_FOUND'], skippedCount: 0 });
  await page.setContent('<a href="/events/film/">Film</a><a href="https://elsewhere.org/events/night/">Other site</a>');
  const { records } = await page.evaluate(() => scan(location.href, 100, 'run'));
  expect(records).toEqual([expect.objectContaining({ rawTitle: 'Film', sourceUrl: listing + 'film/' })]);
});

test('100-card budget, exact versus truncated counts and scoped cancellation', async ({ page }) => {
  const cards = Array.from({ length: 100 }, (_, i) =>
    `<div class="event-info-box"><a class="event-info-box-title-link" href="/events/${i}/">Show ${i}</a>
      <p class="event-info-box-description">Live music <b>on stage</b>.</p>
      <span class="event-info-box-venue">The Hall</span><span class="event-info-box-date">7 PM</span></div>`);
  await load(page, cards.join(''));
  const exact = await page.evaluate(() => scan(location.href, 100, 'run'));
  expect(exact.durationMs).toBeLessThanOrEqual(500);
  expect(exact.truncated).toBe(false);
  expect(exact.records).toHaveLength(100);
  await page.setContent(cards.join('') + cards[0] + cards[0].replace('/0/', '/101/'));
  const overflow = await page.evaluate(() => scan(location.href, 100, 'run'));
  expect(overflow.truncated).toBe(true);
  expect(overflow.records.map(e => e.sourceUrl)).toEqual(exact.records.map(e => e.sourceUrl));
  const partial = await page.evaluate(() => scan(location.href, 3, 'run'));
  expect(partial.records).toHaveLength(3);
  expect(partial.truncated).toBe(true);
  const cancelled = await page.evaluate(async () => {
    const result = scan(location.href, 100, 'current');
    for (const notify of listeners) notify({ cancelScrape: 'current' });
    return result;
  });
  expect(cancelled).toBeNull();
  expect(await page.evaluate(() => listeners.size)).toBe(0);
  expect(await page.evaluate(() => scan(location.href + 'changed', 100, 'run'))).toBeNull();
});

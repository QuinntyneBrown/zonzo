import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AdapterRegistry, BlogToEventAdapter, ScrapeCoordinator } from '../build/scraping.js';

const listing = 'https://www.blogto.com/events/';
const registry = new AdapterRegistry();
const coordinator = new ScrapeCoordinator(registry);

test('only registered HTTPS events pages can cause an injection', async () => {
  const { signal } = new AbortController();
  assert.ok(registry.listSupportedDomains().includes('www.blogto.com'));
  for (const url of [listing, listing + 'festival/?time=6', 'https://blogto.com/events']) {
    assert.ok(registry.resolve(url) instanceof BlogToEventAdapter);
  }
  // No chrome object is present. An attempted injection would raise ReferenceError.
  for (const url of [
    'chrome://extensions', 'edge://settings', 'about:blank', 'file:///events/', 'bad',
    'http://www.blogto.com/events/', 'https://www.blogto.com:8443/events/',
    'https://www.blogto.com/news/', 'https://www.blogto.com/eventsplus/',
    'https://www.blogto.com/events/../other/', 'https://www.blogto.com.evil.org/events/',
    'https://evil.org@www.blogto.com/events/', 'https://www.blogto.com@evil.org/events/',
  ]) {
    assert.equal(registry.resolve(url), null, url);
    await assert.rejects(coordinator.scrapeActiveTab(1, url, signal), /blogto\.com/);
  }
  await assert.rejects(coordinator.scrapeActiveTab(1, listing, AbortSignal.abort()), { name: 'AbortError' });
  await assert.rejects(coordinator.scrapeActiveTab(1, listing, signal, -1), RangeError);
});

test('the worker targets the main frame, scopes cancellation to one run and discards late results', async t => {
  t.after(() => { delete globalThis.chrome; });
  const result = { records: [], warnings: ['NO_CARDS_FOUND'] };
  const request = Promise.withResolvers();
  const injected = [];
  const messages = [];
  globalThis.chrome = {
    scripting: { executeScript(options) {
      injected.push(options);
      return request.promise;
    } },
    tabs: { async sendMessage(...args) { messages.push(args); } },
  };

  const first = new AbortController();
  const second = new AbortController();
  const cancelled = coordinator.scrapeActiveTab(42, listing, first.signal);
  const completed = coordinator.scrapeActiveTab(42, listing, second.signal, 7);
  const [one, two] = injected;
  assert.deepEqual(one.target, { tabId: 42 });
  assert.equal(one.func, registry.resolve(listing).extractListings);
  assert.deepEqual(one.args.slice(0, 2), [listing, 100]);
  assert.deepEqual(two.args.slice(0, 2), [listing, 7]);
  assert.notEqual(one.args[2], two.args[2]);
  first.abort();
  request.resolve([{ result }]);
  await assert.rejects(cancelled, { name: 'AbortError' });
  assert.deepEqual(await completed, result);
  second.abort();
  assert.deepEqual(messages, [[42, { cancelScrape: one.args[2] }, { frameId: 0 }]]);

  chrome.scripting.executeScript = async () => [{ result: null }];
  await assert.rejects(coordinator.scrapeActiveTab(42, listing, new AbortController().signal), /Page changed/);
});

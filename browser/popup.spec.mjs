import { readFile } from 'node:fs/promises';
import { expect, test } from './extension.mjs';

// The toolbar popup is a CDP page target outside Playwright's normal tab list.
// Trigger the installed action so Chrome grants activeTab to the real worker.
async function openPopup({ context, id, url }) {
  const browser = await context.browser().newBrowserCDPSession();
  const targets = async type => (await browser.send('Target.getTargets', { filter: [{ type }] })).targetInfos;
  const [{ targetId }] = await targets('tab');
  await browser.send('Extensions.triggerAction', { id, targetId });
  const popup = async () => (await targets('page')).find(t => t.url === url + '?popup');
  await expect.poll(popup).toBeTruthy();
  const { sessionId } = await browser.send('Target.attachToTarget', { targetId: (await popup()).targetId });
  let sequence = 0;
  const requests = [];
  browser.on('Target.receivedMessageFromTarget', ({ message }) => {
    const { method, params } = JSON.parse(message);
    if (method === 'Network.requestWillBeSent' && /^https?:/.test(params.request.url)) {
      requests.push(params.request.url);
    }
  });

  function command(method, params, target = sessionId) {
    const id = ++sequence;
    return new Promise((resolve, reject) => {
      function receive(event) {
        const data = JSON.parse(event.message);
        if (event.sessionId !== target || data.id !== id) return;
        browser.off('Target.receivedMessageFromTarget', receive);
        if (data.error || data.result.exceptionDetails) reject(Error(event.message));
        else resolve(data.result);
      }
      browser.on('Target.receivedMessageFromTarget', receive);
      browser.send('Target.sendMessageToTarget', { sessionId: target, message: JSON.stringify({ id, method, params }) })
        .catch(reject);
    });
  }
  await command('Network.enable', {});
  const worker = (await targets('service_worker')).find(t => t.url.startsWith('chrome-extension://' + id));
  const connection = await browser.send('Target.attachToTarget', { targetId: worker.targetId });
  await command('Network.enable', {}, connection.sessionId);
  async function run(expression) {
    const { result } = await command('Runtime.evaluate', {
      expression, returnByValue: true, awaitPromise: true, userGesture: true,
    });
    return result.value;
  }
  await expect.poll(() => run('document.body?.className')).toBe('popup');
  return { run, command, requests, targets };
}

const site = 'https://www.blogto.com/events/';
const events = worker => worker.evaluate(async () => Object.values(await chrome.storage.local.get(null)));

test('toolbar action scans, saves, re-scans, summarizes, searches and exports offline', async ({ extension }) => {
  const { context, worker } = extension;
  const tab = context.pages()[0];
  const body = await readFile(new URL('./fixtures/blogto-listing.html', import.meta.url), 'utf8');
  await tab.route('**/*', route => route.fulfill({ contentType: 'text/html', body }));
  await tab.goto(site);
  const outgoing = [];
  context.on('request', request => {
    if (/^https?:/.test(request.url())) outgoing.push(request.url());
  });
  const { run, requests, command } = await openPopup(extension);
  await expect.poll(() => run('document.querySelector("#scan").disabled')).toBe(false);
  const click = selector => run(`document.querySelector('${selector}').click()`);
  const status = () => run('document.querySelector("#status").textContent');
  await click('#scan');
  await expect.poll(status).toContain('Found 2 events');
  const records = await events(worker);
  expect(records).toHaveLength(2);
  expect(records.every(event => event.processingStatus === 'raw')).toBe(true);
  await expect.poll(() => run('document.querySelectorAll("article").length')).toBe(2);
  expect(await run('innerWidth')).toBeGreaterThanOrEqual(320);
  const titles = () => run('[...document.querySelectorAll("article h3")].map(heading => heading.textContent)');
  expect(await titles()).toEqual(['Jazz Night', 'Paint']);
  expect(await run('document.documentElement.scrollWidth <= innerWidth')).toBe(true);
  await click('.save');
  await expect.poll(status).toBe('Event saved.');
  const saved = (await events(worker)).find(e => e.isSaved);
  expect(saved.savedAt).toBeTruthy();
  await tab.evaluate(() => {
    document.querySelectorAll('.event-info-box-title-link').forEach(a => a.textContent += ' (updated)');
  });
  await click('#scan');
  await expect.poll(status).toContain('Found 2 events');
  const updated = await events(worker);
  expect(updated).toHaveLength(2);
  expect(updated.find(e => e.sourceUrl === saved.sourceUrl)).toMatchObject({
    isSaved: true, savedAt: saved.savedAt, rawTitle: saved.rawTitle + ' (updated)',
  });

  // Reload only the popup with a deterministic local model boundary.
  await command('Page.enable', {});
  await command('Page.addScriptToEvaluateOnNewDocument', { source: `
    window.LanguageModel = {
      availability: async () => 'available',
      create: async () => ({
        prompt: async () => JSON.stringify({summary:'A local gathering.', startDateIso:null,
          isFree:null, category:'Community', tags:['gathering']}),
        destroy() {}
      })
    };
  ` });
  await command('Page.reload', {});
  await expect.poll(() => run('document.querySelector("#model")?.textContent')).toContain('ready');
  await expect.poll(() => run('document.querySelector("#process")?.hidden')).toBe(false);
  await click('#process');
  await expect.poll(status).toContain('Processed 2 events');
  expect(await titles()).toEqual(['Jazz Night (updated)', 'Paint (updated)']);
  await run(`document.querySelector('#query').value = 'paint';
    document.querySelector('#query').dispatchEvent(new Event('input',{bubbles:true}))`);
  expect(await run('document.querySelectorAll("article:not([hidden])").length')).toBe(1);
  await click('#manage');
  await click('#json');
  await expect.poll(status).toContain('Exported 1');
  expect(requests).toEqual([]);
  expect(outgoing).toEqual([]);
});

test('unregistered sites are identified before any content script runs', async ({ extension }) => {
  const tab = extension.context.pages()[0];
  await tab.route('**/*', r => r.fulfill({ body: '<p>Other site</p>', contentType: 'text/html' }));
  await tab.goto('https://example.org/events/');
  const { run } = await openPopup(extension);
  await expect.poll(() => run('document.querySelector("#hint").textContent')).toContain('Unsupported');
  expect(await run('document.querySelector("#source").textContent')).toContain('blogto.com');
  expect(await run('document.querySelector("#scan").disabled')).toBe(true);
  expect(await events(extension.worker)).toHaveLength(0);
});

test('open the real side panel from the toolbar on a supported page', async ({ extension }) => {
  const tab = extension.context.pages()[0];
  await tab.route('**/*', r => r.fulfill({ body: '<p>No events today</p>', contentType: 'text/html' }));
  await tab.goto(site);
  const { run, targets } = await openPopup(extension);
  await run('document.querySelector("#panel").click()');
  await expect.poll(async () => (await targets('page')).map(t => t.url)).toContain(extension.url + '?panel');
});

test('keyboard scan, empty page notice, cancellation and 100-event limit', async ({ extension }) => {
  const tab = extension.context.pages()[0];
  await tab.route('**/*', r => r.fulfill({ body: '<main>No events today</main>', contentType: 'text/html' }));
  await tab.goto(site);
  const { run, command } = await openPopup(extension);
  const status = () => run('document.querySelector("#status").textContent');
  await expect.poll(() => run('document.querySelector("#scan").disabled')).toBe(false);
  const key = async (key, windowsVirtualKeyCode) => {
    for (const type of ['keyDown', 'keyUp']) {
      const text = key === 'Enter' && type === 'keyDown' ? '\r' : '';
      await command('Input.dispatchKeyEvent', { type, key, code: key, windowsVirtualKeyCode, text });
    }
  };
  await run('document.querySelector("#manage").focus()');
  await key('Tab', 9);
  expect(await run('document.activeElement.id')).toBe('scan');
  expect(await run('getComputedStyle(document.activeElement).outlineStyle')).toBe('solid');
  await key('Enter', 13);
  await expect.poll(status).toContain('No events found');
  const items = Array.from({ length: 101 }, (_, i) =>
    `<article class="event-card"><a href="/events/show-${i}/">Show ${i}</a></article>`);
  await tab.setContent('<article class="event-card"></article>' + items.join(''));
  await run('document.querySelector("#scan").click(); document.querySelector("#stop-scan").click()');
  await expect.poll(status).toContain('Scan cancelled');
  expect(await events(extension.worker)).toEqual([]);
  await expect.poll(() => run('document.querySelector("#scan").disabled')).toBe(false);
  await key('Enter', 13);
  await expect.poll(status).toContain('Only the first 100 were imported. Skipped 1.');
  expect(await events(extension.worker)).toHaveLength(100);
  await expect.poll(() => run('document.querySelector("article:last-child h3")?.textContent')).toBe('Show 99');
});

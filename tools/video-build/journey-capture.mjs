// Run from the project root after npm run build. Each capture drives the unpacked
// extension. All site requests terminate in this file, and all profiles are temporary.
import { chromium, expect } from '@playwright/test';
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { rawEvent } from '../../build/events.js';
import { ProcessedEventValidator } from '../../build/ai-prompt.js';

const check = expect.configure({ timeout: 15000 });
const output = resolve('docs/videos/journeys/ui');
const dist = resolve('dist');
const cache = resolve('.cache');
const site = 'https://www.blogto.com/events/';
const now = '2027-03-12T14:00:00.000Z';
const font = await readFile(resolve(dist, 'brand/inter.woff2'), 'base64');
const listings = [
  {
    name: 'Jazz Night', slug: 'jazz-night', venue: 'The Hall', area: 'Kensington',
    time: '6 PM', price: 'Free', copy: 'A local jazz trio plays by the lake. Bring a picnic blanket.',
    answer: { category: 'Music', isFree: true, startDateIso: '2027-03-13T18:00',
      summary: 'A local trio plays lakeside jazz.', tags: ['jazz', 'outdoors'] },
  }, {
    name: 'Spring Market', slug: 'spring-market', venue: 'The Arcade', area: 'Yorkville',
    time: '1 PM', price: 'Free', copy: 'Meet local makers selling handmade pottery and spring flowers.',
    answer: { category: 'Markets', isFree: true, startDateIso: '2027-03-13T13:00',
      summary: 'Shop for handmade pottery and flowers.', tags: ['pottery', 'makers'] },
  }, {
    name: 'Paint Night', slug: 'paint-night', venue: 'Paper Studio', area: 'Yorkville',
    time: '7 PM', price: '$18', copy: 'Paint a city skyline in watercolour. All supplies are included.',
    answer: { category: 'Arts & Culture', isFree: false, startDateIso: '2027-03-13T19:00',
      summary: 'Paint a skyline with supplies included.', tags: ['painting', 'workshop'] },
  },
];
const day = 'Saturday, March 13, 2027';
const raw = listings.map(({ name, slug, venue, area, time, price, copy }, listingIndex) => ({
  ...rawEvent({ sourceUrl: site + slug + '/', sourceSite: 'blogto', rawTitle: name,
    rawDateText: day + ' ' + time, rawVenue: venue, rawNeighborhood: area, rawPriceText: price,
    rawDescription: copy, scrapedAt: now }),
  listingIndex, isSaved: false, savedAt: null,
}));
const answers = Object.fromEntries(listings.map(event => [event.name, event.answer]));
const prepared = raw.map(record => {
  const value = new ProcessedEventValidator().validate(JSON.stringify(answers[record.rawTitle]), record);
  if (!value) throw Error(record.rawTitle);
  return value;
});
const bookmarked = [{ ...prepared[0], isSaved: true, savedAt: now }, ...prepared.slice(1)];
const records = events => Object.fromEntries(events.map(event => [event.sourceUrl, event]));

// The site fixture mirrors the selectors in browser/fixtures. It is deliberately
// labeled and styled as sample data. No live page assets or responses are used.
function sourcePage(type = 'listing', detail = listings[1]) {
  const slug = detail.slug;
  const card = item => `
    <article class="event-info-box">
      <div class="art ${item.slug}"></div>
      <div><a class="event-info-box-title-link" href="/events/${item.slug}/?utm_source=sample">${item.name}</a>
      <p><span class="event-info-box-venue">${item.venue}</span> · <span class="event-neighborhood">${item.area}</span></p>
      <p class="event-info-box-description">${item.copy}</p></div>
      <div><b class="event-info-box-date">${item.time}</b><p class="event-info-box-price">${item.price}</p></div>
    </article>`;
  const header = `<header><b>Toronto</b><span>Fictional listings</span></header>`;
  const content = {
    listing: header + `<h1>Weekend events</h1><h2 class="event-info-box-viewer-title-text">${day}</h2>
      ${listings.map(card).join('')}`,
    detail: header + `<section class="event-detail-body">
      <div class="art ${slug}"></div><h1 class="event-lead-title-text">${detail.name}</h1>
      <h2 class="event-badge-date-list-container">${day} · ${detail.time}</h2>
      <h3><span class="event-badge-venue-name">${detail.venue}</span> · <span class="event-neighborhood">${detail.area}</span></h3>
      <div class="event-detail-content"><p>${detail.copy}</p> <strong>Admission: ${detail.price}</strong></div></section>`,
    empty: header + `<h1>Weekend events</h1><h2>${day}</h2><h3>Loading listings…</h3><div class="empty"></div>`,
    other: `<header><b>Notes</b><span>Example page</span></header><h1>Weekend ideas</h1>
      <h2>${day}</h2><div class="art jazz-night"></div><h3>Live music by the lake</h3><p>Check event times and admission.</p>`,
  }[type];
  return `<!doctype html><html lang="en"><meta charset="utf-8"><title>Toronto · Fictional sample</title>
  <style>
    @font-face{font-family:Inter;src:url(data:font/woff2;base64,${font});font-weight:100 900}
    *{box-sizing:border-box}body{margin:0;padding:24px 36px;color:#17182f;font:16px/1.4 Inter,sans-serif;background:#fff}
    header{display:flex;align-items:center;justify-content:space-between;padding-bottom:16px;
      border-bottom:2px solid #222143;font-weight:650;color:#483780}
    header span{font-size:13px;text-transform:uppercase;letter-spacing:.08em}
    header b{font-size:21px;letter-spacing:-.04em}
    h1{margin:20px 0 0;font-size:clamp(36px,6vw,58px);letter-spacing:-.05em;line-height:1.1}
    h2{font-size:18px;color:#554885;margin:7px 0 18px;font-weight:600}
    article{display:grid;grid-template-columns:90px 1fr 50px;gap:18px;border-top:1px solid #d8d5e5;
      min-height:126px;padding:13px 0;align-items:center}
    article div:last-child{text-align:right;align-self:start;padding-top:4px}
    article div:last-child p{font-weight:650;color:#554885}
    a{font-size:21px;font-weight:740;text-decoration:none;letter-spacing:-.03em;color:inherit}
    p{margin:3px 0}article p{font-size:14px}article .event-info-box-description{color:#58586e;margin:5px 0 0}
    h3{font-size:23px;letter-spacing:-.03em;margin:20px 0 8px}
    strong{display:inline-block;padding:9px 14px;background:#efebfc;border-radius:7px;margin-top:16px}
    .art{height:clamp(170px,28vh,210px);border-radius:12px;margin:24px 0 0}
    article .art{height:90px;margin:0}
    .jazz-night{background:radial-gradient(circle closest-side at 58% 60%,#1c1c3c 8%,#fcbca5 10% 32%,
      transparent 34% 90%,#181838 91% 100%,transparent 101%),repeating-radial-gradient(circle closest-side at 58% 60%,
      #191735 1% 6%,#3a376b 7% 10%)}
    .spring-market{background:repeating-radial-gradient(circle at 0% 0%,#254f49 0 16px,#b2ded1 16px 31px,#fff9d7 31px 44px)}
    .paint-night{background:repeating-linear-gradient(130deg,#e27262 0 16px,#f8ca7d 16px 32px,#503c88 32px 48px)}
    .empty{height:366px;background:repeating-linear-gradient(#f2f1f7 0 98px,#fff 98px 120px)}
  </style><body>${content}</body></html>`;
}

async function launch(profile = '') {
  const context = await chromium.launchPersistentContext(profile, {
    channel: 'chromium', headless: true, locale: 'en-CA', timezoneId: 'America/Toronto',
    viewport: { width: 1200, height: 720 }, deviceScaleFactor: 2, colorScheme: 'light',
    args: ['--enable-unsafe-extension-debugging', '--disable-extensions-except=' + dist,
      '--load-extension=' + dist, '--force-device-scale-factor=2', '--window-size=3200,2200',
      '--screen-info={3200x2200 devicePixelRatio=2}'],
  });
  const worker = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker');
  const id = new URL(worker.url()).hostname;
  const url = `chrome-extension://${id}/index.html`;
  const page = context.pages()[0];
  await context.route(/^https?:/, route => {
    const target = route.request().url();
    if (!target.startsWith(site) && target !== 'https://example.org/') return route.abort();
    const detail = listings.find(item => target === site + item.slug + '/');
    const type = target === site ? 'listing' : detail ? 'detail' : 'other';
    return route.fulfill({ contentType: 'text/html', body: sourcePage(type, detail) });
  });
  return { context, page, worker, id, url };
}

// One independent model per document. Chrome's Prompt API is the only test double
// inside the extension. Prompt construction, validation, retries and writes are real.
function model({ mode, answers }) {
  const stalled = signal => new Promise((_, reject) =>
    signal.addEventListener('abort', () => reject(signal.reason), { once: true }));
  window.requests = [];
  window.LanguageModel = mode === 'missing' ? undefined : {
    availability: async () => mode === 'download' ? 'downloadable' : 'available',
    async create({ monitor, signal }) {
      if (mode === 'download') {
        const events = new EventTarget();
        monitor(events);
        events.dispatchEvent(Object.assign(new Event('downloadprogress'), { loaded: .45 }));
        return stalled(signal);
      }
      return {
        destroy() {},
        clone: async () => ({
          destroy() {},
          async prompt(text, options) {
            const { rawTitle } = JSON.parse(text.split('<event>\n')[1].split('\n</event>')[0]);
            window.requests.push(rawTitle);
            if (mode === 'pause' && window.requests.length === 2) return stalled(options.signal);
            if (!options.responseConstraint || !answers[rawTitle]) throw Error('Invalid request');
            return JSON.stringify(answers[rawTitle]);
          },
        }),
      };
    },
  };
}

const shots = new Set();
async function capture(page, name) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map(image => image.decode()));
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name).toBe(true);
  await page.screenshot({ path: resolve(output, name + '.png'), animations: 'disabled', caret: 'hide' });
  shots.add(name);
  console.log(name);
}

// The popup and side panel are separate CDP targets outside Playwright's tab list.
// Use the actual toolbar action to grant activeTab, just as in browser/popup.spec.mjs.
async function toolbar({ context, id, url }) {
  const browser = await context.browser().newBrowserCDPSession();
  const targets = async type => (await browser.send('Target.getTargets', { filter: [{ type }] })).targetInfos;
  let sequence = 0;
  async function attach(view) {
    const find = async () => (await targets('page')).find(target => target.url === url + '?' + view);
    await expect.poll(find).toBeTruthy();
    const { sessionId } = await browser.send('Target.attachToTarget', { targetId: (await find()).targetId });
    const send = (method, params = {}) => new Promise((resolve, reject) => {
      const id = ++sequence;
      const timeout = setTimeout(() => reject(Error(method + ' timed out')), 15000);
      function receive(event) {
        if (event.sessionId !== sessionId) return;
        const msg = JSON.parse(event.message);
        if (msg.id !== id) return;
        clearTimeout(timeout);
        browser.off('Target.receivedMessageFromTarget', receive);
        if (msg.error || msg.result.exceptionDetails) reject(Error(event.message));
        else resolve(msg.result);
      }
      browser.on('Target.receivedMessageFromTarget', receive);
      const message = JSON.stringify({ id, method, params });
      browser.send('Target.sendMessageToTarget', { sessionId, message }).catch(reject);
    });
    const read = async expression => (await send('Runtime.evaluate', {
      expression, returnByValue: true, awaitPromise: true, userGesture: true,
    })).result.value;
    await send('Page.enable');
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] });
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `(${model})(${JSON.stringify({ answers })})` });
    await send('Page.reload');
    await expect.poll(() => read('document.querySelector("#model")?.textContent')).toContain('ready');
    const status = message => expect.poll(() => read('document.querySelector("#status").textContent')).toContain(message);
    const click = selector => read(`document.querySelector("${selector}").click()`);
    const ready = () => expect.poll(() => read('document.querySelector("#scan").disabled')).toBe(false);
    return { send, read, status, ready, click };
  }
  async function open() {
    const popup = (await targets('page')).find(target => target.url === url + '?popup');
    if (popup) {
      await browser.send('Target.closeTarget', { targetId: popup.targetId });
      await expect.poll(async () => (await targets('page')).some(t => t.targetId === popup.targetId)).toBe(false);
    }
    const { targetId } = (await targets('tab')).find(target => target.embedderData?.tabActive);
    await browser.send('Extensions.triggerAction', { id, targetId });
    return attach('popup');
  }
  return { open, attach };
}

// Lay out the local page and the live Chrome surface side by side, in their own
// capture context. Keep each at its native pixel scale, including the first card.
async function beside(board, tab, view, name) {
  const { x, width, height, background, viewport } = await view.read(`(async () => {
    await document.fonts.ready;
    await document.querySelector('h1 img').decode();
    scrollTo(0, 0);
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const { x, width } = document.body.getBoundingClientRect();
    const cards = document.querySelectorAll('article:not([hidden])');
    const height = cards.length > 1 ? cards[0].getBoundingClientRect().bottom + 8 :
      Math.max(640, document.querySelector('footer').getBoundingClientRect().bottom + 12);
    const background = getComputedStyle(document.documentElement).backgroundColor;
    return { x, width, height: Math.ceil(height), background, viewport: innerWidth };
  })()`);
  // Chromium caps toolbar popups at 600 CSS pixels. Capture only real viewport
  // pixels, scrolling to the first card's bottom if it extends below that cap.
  // captureBeyondViewport can repeat the header at the bottom of a popup.
  const panes = [];
  for (const target of [0, height]) {
    const [top, bottom] = await view.read(`(async () => {
      scrollTo(0, Math.max(0, ${target} - innerHeight));
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      return [scrollY, scrollY + innerHeight];
    })()`);
    if (target && top === 0) break;
    const { data } = await view.send('Page.captureScreenshot', { format: 'png' });
    panes.push(`<img width="${viewport}" style="position:absolute;left:${-x}px;top:${top}px"
      src="data:image/png;base64,${data}">`);
    if (bottom >= height) break;
  }
  const source = await tab.content();
  const left = Math.max(630, Math.round(height * 1.69) - width);
  await board.setViewportSize({ width: left + width, height });
  await board.setContent(`<!doctype html><style>body{display:flex;margin:0}iframe{border:0}</style>
    <iframe width="${left}" height="${height}"></iframe><div
      style="position:relative;overflow:hidden;width:${width}px;background:${background}">${panes.join('')}</div>`);
  await board.locator('iframe').evaluate((frame, source) => new Promise(resolve => {
    frame.onload = resolve;
    frame.srcdoc = source;
  }), source);
  const frame = board.frames()[1];
  await frame.evaluate(() => document.fonts.ready);
  expect(await frame.evaluate(() => document.documentElement.scrollHeight <= innerHeight), name).toBe(true);
  await capture(board, name);
}

async function fromToolbar(episode, board) {
  const extension = await launch();
  const { page: tab, context, worker, url } = extension;
  const stored = () => worker.evaluate(() => chrome.storage.local.get(null));
  try {
    const { open, attach } = await toolbar(extension);
    const address = episode === '18' ? 'https://example.org/' :
      episode === '07' ? raw[1].sourceUrl : episode === '08' ? raw[0].sourceUrl : site;
    if (episode === '19') await tab.route(site, route =>
      route.fulfill({ contentType: 'text/html', body: sourcePage('empty') }));
    await tab.goto(address);
    if (episode === '11') await worker.evaluate(data => chrome.storage.local.set(data), records(prepared));
    if (episode === '18') await worker.evaluate(data => chrome.storage.local.set(data),
      records([{ ...raw[0], isSaved: true, savedAt: now }]));
    const popup = await open();
    if (episode === '18') {
      await expect.poll(() => popup.read('document.querySelector("#hint").textContent')).toContain('Unsupported');
      await expect.poll(() => popup.read('document.querySelector("#total-saved").textContent')).toBe('1');
      await beside(board, tab, popup, '18-a');
      const pending = context.waitForEvent('page');
      await popup.click('#source');
      const destination = await pending;
      await destination.waitForURL(site);
      // Reopen from the toolbar with the newly opened page as the sole active tab.
      await tab.close();
      const supported = await open();
      await supported.ready();
      await expect.poll(() => supported.read('document.querySelector("#total-saved").textContent')).toBe('1');
      await beside(board, destination, supported, '18-b');
      await supported.click('#scan');
      await supported.status('Found 3');
      return;
    }
    await popup.ready();
    if (episode === '13') {
      async function key(key, code, windowsVirtualKeyCode) {
        for (const type of ['keyDown', 'keyUp']) {
          const text = key === 'Enter' && type === 'keyDown' ? '\r' : '';
          await popup.send('Input.dispatchKeyEvent', { type, key, code, windowsVirtualKeyCode, text });
        }
      }
      async function tabTo(selector) {
        const focused = () => popup.read(`document.activeElement.matches('${selector}')`);
        for (let i = 0; i < 15 && !await focused(); i++) await key('Tab', 'Tab', 9);
        expect(await focused(), 'Focus ' + selector).toBe(true);
        expect(await popup.read('getComputedStyle(document.activeElement).outlineStyle')).toBe('solid');
      }
      await tabTo('#scan');
      await beside(board, tab, popup, '13-a');
      await key('Enter', 'Enter', 13);
      await popup.status('Found 3');
      await tabTo('#query');
      await popup.send('Input.insertText', { text: 'jazz' });
      await tabTo('.save');
      await key(' ', 'Space', 32);
      await popup.status('Event saved');
      expect(await popup.read('document.activeElement.matches(".save[aria-pressed=true]")')).toBe(true);
      await beside(board, tab, popup, '13-b');
      return;
    }
    if (episode === '20') {
      // Pause just the fixture page to photograph a short-lived, real scan in
      // progress. The extension continues to run, including its cancel handler.
      const client = await context.newCDPSession(tab);
      const source = await tab.content();
      await client.send('Debugger.enable');
      await client.send('Debugger.pause');
      try {
        await popup.click('#scan');
        await popup.status('Scanning');
        await beside(board, { content: async () => source }, popup, '20-a');
        await popup.click('#stop-scan');
        await popup.status('Scan cancelled');
      } finally {
        await client.send('Debugger.disable');
      }
      await beside(board, tab, popup, '20-b');
      expect(await stored()).toEqual({});
      return;
    }
    if (episode === '11') {
      await popup.click('#panel');
      const panel = await attach('panel');
      await expect.poll(() => panel.read('document.querySelectorAll("article").length')).toBe(3);
      await panel.click('.save');
      await panel.status('Event saved');
      await beside(board, tab, panel, '11-a');
      await context.addInitScript(model, { answers });
      const pending = context.waitForEvent('page');
      await panel.click('#expand');
      const library = await pending;
      await library.waitForURL(url);
      await library.setViewportSize({ width: 1200, height: 720 });
      await expect(library.locator('#model')).toContainText('ready');
      await expect(library.locator('article')).toHaveCount(3);
      await expect(library.locator('.save').first()).toHaveAttribute('aria-pressed', 'true');
      await capture(library, '11-b');
      return;
    }
    if (episode === '08') {
      await popup.click('#scan');
      await popup.status('Found 1');
      await popup.click('.save');
      await popup.status('Event saved');
      await popup.click('#process');
      await popup.status('Processed 1');
      const event = (await stored())[address];
      expect(event).toMatchObject({ isSaved: true, processingStatus: 'processed' });
      await tab.locator('.event-badge-date-list-container').evaluate((node, date) => {
        node.textContent = date + ' · 8 PM';
      }, day);
      await beside(board, tab, popup, '08-a');
      await popup.click('#scan');
      await popup.status('Found 1');
      const updated = await stored();
      expect(Object.keys(updated)).toEqual([address]);
      expect(updated[address]).toMatchObject({ rawDateText: day + ' · 8 PM', isSaved: true,
        savedAt: event.savedAt, processingStatus: 'raw', summary: null });
      await beside(board, tab, popup, '08-b');
      return;
    }
    if (episode === '19') {
      await popup.click('#scan');
      await popup.status('No events found');
      expect(await stored()).toEqual({});
      await beside(board, tab, popup, '19-a');
      await tab.setContent(sourcePage());
    } else {
      await beside(board, tab, popup, episode + '-a');
    }
    await popup.click('#scan');
    const total = episode === '07' ? 1 : 3;
    await popup.status('Found ' + total);
    const entries = await stored();
    expect(Object.keys(entries)).toHaveLength(total);
    expect(Object.values(entries).every(event => event.processingStatus === 'raw')).toBe(true);
    if (episode === '07') expect(entries[address]).toMatchObject({ rawTitle: 'Spring Market', rawPriceText: 'Free' });
    if (episode === '01') {
      await context.addInitScript(model, { answers });
      const pending = context.waitForEvent('page');
      await popup.click('#expand');
      const library = await pending;
      await library.waitForURL(url);
      await library.setViewportSize({ width: 1200, height: 720 });
      await expect(library.locator('#model')).toContainText('ready');
      await expect(library.locator('article .badge')).toHaveText(Array(3).fill('AI summary pending'));
      await capture(library, '01-b');
    } else {
      await beside(board, tab, popup, episode + '-b');
    }
  } finally {
    await context.close();
  }
}

// Start a fresh view for each lesson, preserving the same extension's storage.
// 09 separately closes and restarts Chromium with an isolated, reusable profile.
async function openLibrary({ worker, page, url }, events, mode = 'ready', colorScheme = 'light') {
  await page.goto('about:blank');
  if (events) await worker.evaluate(async data => {
    await chrome.storage.local.clear();
    await chrome.storage.local.set(data);
  }, records(events));
  await page.clock.setFixedTime(new Date(now));
  await page.addInitScript(model, { mode, answers });
  await page.emulateMedia({ colorScheme });
  await page.goto(url);
  await check(page.locator('article')).toHaveCount(events?.length ?? 3);
  await check(page.locator('#model')).toHaveAttribute('data-status',
    mode === 'missing' ? 'unavailable' : mode === 'download' ? 'downloadable' : 'available');
  return page;
}

async function restart() {
  await mkdir(cache, { recursive: true });
  const profile = await mkdtemp(resolve(cache, 'journey-profile-'));
  try {
    const initial = await launch(profile);
    let before;
    try {
      const page = await openLibrary(initial, prepared, 'ready', 'dark');
      await page.locator('.save').first().click();
      await check(page.locator('#status')).toContainText('Event saved');
      await page.locator('#saved').click();
      await check(page.locator('article:visible')).toHaveCount(1);
      before = await page.evaluate(() => chrome.storage.local.get(null));
      await page.setViewportSize({ width: 1060, height: 690 });
      await capture(page, '09-a');
    } finally {
      await initial.context.close();
    }
    const fresh = await launch(profile);
    try {
      const page = await openLibrary(fresh, undefined, 'ready', 'dark');
      expect(await page.evaluate(() => chrome.storage.local.get(null))).toEqual(before);
      await check(page.locator('.save').first()).toHaveAttribute('aria-pressed', 'true');
      await check(page.locator('article:visible')).toHaveCount(3);
      await capture(page, '09-b');
    } finally {
      await fresh.context.close();
    }
  } finally {
    if (dirname(profile) !== cache) throw Error('Unexpected profile location');
    await rm(profile, { recursive: true, force: true, maxRetries: 5 });
  }
}

async function libraryEpisode(extension, n) {
  const { context } = extension;
  const next = await context.newPage();
  try {
    const mode = { '10': 'missing', '14': 'download', '15': 'pause' }[n];
    const theme = ['03', '05', '12', '15', '16', '22', '24'].includes(n) ? 'dark' : 'light';
    const past = (event, date) => ({ ...event, rawDateText: date, startDateIso: date });
    const seed = {
      '03': raw, '10': raw, '12': bookmarked, '14': raw, '15': raw,
      '16': [prepared[0], { ...raw[1], processingStatus: 'ai_failed' }, raw[2]],
      '17': bookmarked,
      '21': [past(bookmarked[0], '2027-03-06'), past(prepared[1], '2027-03-07'), prepared[2]],
      '22': bookmarked, '23': bookmarked, '24': bookmarked,
    }[n] ?? prepared;
    const page = await openLibrary({ ...extension, page: next }, seed, mode, theme);
    const get = selector => page.locator(selector);
    const click = selector => get(selector).first().click();
    const select = (id, value) => get('#' + id).selectOption(value);
    const status = message => check(get('#status')).toContainText(message);
    const visible = names => check(get('article:visible h3')).toHaveText(names);
    const all = () => visible(listings.map(item => item.name));
    const stored = () => page.evaluate(() => chrome.storage.local.get(null));
    async function frame(stage, width = 1200, height = 720) {
      await page.setViewportSize({ width, height });
      const outside = await get('article:visible,dialog[open]').evaluateAll(items => items.some(item =>
        item.getBoundingClientRect().bottom > innerHeight || item.scrollWidth > item.clientWidth));
      expect(outside, n + '-' + stage + ' overflow').toBe(false);
      await capture(page, n + '-' + stage);
    }
    switch (n) {
      case '02':
        await select('date', 'This Weekend');
        await all();
        await frame('a');
        await select('category', 'Music');
        await select('area', 'Kensington');
        await select('cost', 'Free');
        await visible(['Jazz Night']);
        await frame('b', 1060, 690);
        break;
      case '03':
        await check(get('#process')).toHaveText('Summarize (3)');
        await get('#process').hover();
        await frame('a');
        await click('#process');
        await status('Processed 3');
        expect(await stored()).toEqual(records(prepared));
        await frame('b');
        break;
      case '04':
        await get('.save').first().hover();
        await frame('a');
        await click('.save');
        await status('Event saved');
        await click('#saved');
        await visible(['Jazz Night']);
        await frame('b', 1060, 690);
        await click('.save');
        await status('Bookmark removed');
        await check(get('#no-match')).toBeVisible();
        await click('#saved');
        await all();
        break;
      case '05':
      case '10':
        await get('#query').click();
        if (n === '10') {
          await check(get('#process')).toBeHidden();
          await check(get('.badge')).toHaveText(Array(3).fill('AI summary unavailable'));
        }
        await frame('a');
        await get('#query').pressSequentially('jazz');
        await visible(['Jazz Night']);
        await frame('b', 1060, 690);
        expect(await page.evaluate(() => window.requests)).toEqual([]);
        break;
      case '06': {
        const link = get('article a').first();
        await link.hover();
        await frame('a');
        const pending = context.waitForEvent('page');
        await link.click();
        const source = await pending;
        await source.waitForURL(raw[0].sourceUrl);
        await source.setViewportSize({ width: 960, height: 616 });
        await check(source.locator('h1')).toHaveText('Jazz Night');
        expect(await source.evaluate(() => [window.opener, document.referrer])).toEqual([null, '']);
        await capture(source, '06-b');
        await source.close();
        expect(await stored()).toEqual(records(seed));
        break;
      }
      case '12': {
        await select('cost', 'Free');
        await visible(['Jazz Night', 'Spring Market']);
        await click('#manage');
        await get('#csv').hover();
        await frame('a', 1080, 700);
        const pending = page.waitForEvent('download');
        await click('#csv');
        const file = await pending;
        expect(file.suggestedFilename()).toBe('zonzo.csv');
        const data = await readFile(await file.path(), 'utf8');
        expect(data.trim().split('\r\n')).toHaveLength(3);
        expect(data).toContain('Jazz Night');
        expect(data).toContain('Spring Market');
        expect(data).not.toContain('Paint Night');
        await status('Exported 2');
        await frame('b', 1080, 700);
        break;
      }
      case '14':
        await check(get('#process')).toHaveText('Download & run');
        await frame('a');
        await click('#process');
        await check(get('#model')).toHaveText('Model download 45%');
        await check(get('#progress')).toHaveJSProperty('value', 45);
        await frame('b');
        await click('#stop-ai');
        await status('cancelled');
        expect(await stored()).toEqual(records(raw));
        break;
      case '15':
        await click('#process');
        await check(get('#model')).toHaveText('Processed 1 / 3');
        await check(get('article.processed')).toHaveCount(1);
        await frame('a');
        await click('#stop-ai');
        await status('cancelled');
        await check(get('#process')).toHaveText('Summarize (2)');
        expect(await stored()).toEqual(records([prepared[0], ...raw.slice(1)]));
        await frame('b');
        break;
      case '16':
        await check(get('#process')).toHaveText('Summarize (2)');
        await frame('a');
        await click('#process');
        await status('Processed 2');
        await check(get('#process')).toBeHidden();
        expect(await page.evaluate(() => window.requests)).toEqual(['Spring Market', 'Paint Night']);
        expect(await stored()).toEqual(records(prepared));
        await frame('b');
        break;
      case '17':
        await select('category', 'Music');
        await select('cost', 'Paid');
        await check(get('#no-match')).toBeVisible();
        await check(get('#count')).toHaveText('0 of 3 events');
        await frame('a', 920, 546);
        await click('#reset');
        await check(get('#query')).toBeFocused();
        await all();
        await frame('b');
        break;
      case '21': {
        // Leave four bytes. Saving Paint Night needs room for its timestamp.
        await page.evaluate(async () => {
          const local = chrome.storage.local;
          const available = local.QUOTA_BYTES - await local.getBytesInUse(null);
          await local.set({ padding: 'x'.repeat(available - 'padding'.length - 2 - 4) });
        });
        await get('.save').last().click();
        await check(get('#quota')).toBeVisible();
        await frame('a', 1200, 784);
        await click('#prune');
        await check(get('#question')).toHaveText('Prune past events?');
        await click('#remove');
        await status('Removed 1 past events');
        await visible(['Jazz Night', 'Paint Night']);
        await frame('b', 1080, 690);
        await get('.save').last().click();
        await status('Event saved');
        break;
      }
      case '22':
      case '23':
      case '24': {
        if (n === '22') await get('.delete').last().click();
        else {
          await click('#manage');
          await click(n === '23' ? '#unsaved' : '#all');
        }
        await check(get('#confirm')).toContainText({
          '22': 'Paint Night', '23': 'Only bookmarked events will stay', '24': 'removes your bookmarks',
        }[n]);
        await frame('a');
        await click('#remove');
        await status({ '22': 'Event deleted', '23': 'Cleared 2 unsaved events', '24': 'All events cleared' }[n]);
        const remaining = seed.slice(0, 24 - Number(n));
        expect(await stored()).toEqual(records(remaining));
        if (!remaining.length) await check(get('#welcome')).toBeVisible();
        else await visible(remaining.map(event => event.rawTitle));
        await frame('b', 1080, 690);
        break;
      }
      default:
        throw Error('Unknown episode ' + n);
    }
  } finally {
    await next.close();
  }
}

await mkdir(output, { recursive: true });
const requested = process.argv.slice(2);
const selected = n => !requested.length || requested.includes(n);
const fromLibrary = ['02', '03', '04', '05', '06', '10', '12', '14', '15', '16', '17', '21', '22', '23', '24'].filter(selected);
if (fromLibrary.length) {
  const extension = await launch();
  try {
    for (const n of fromLibrary) await libraryEpisode(extension, n);
  } finally {
    await extension.context.close();
  }
}
if (selected('09')) await restart();
const fromPopup = ['01', '07', '08', '11', '13', '18', '19', '20'].filter(selected);
if (fromPopup.length) {
  const browser = await chromium.launch({ channel: 'chromium' });
  try {
    const board = await browser.newPage({ deviceScaleFactor: 2 });
    for (const n of fromPopup) await fromToolbar(n, board);
  } finally {
    await browser.close();
  }
}
expect(shots.size).toBe(requested.length ? new Set(requested).size * 2 : 48);

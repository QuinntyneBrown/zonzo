import type { RawEventRecord } from './events.js';

export interface ScrapeResult {
  siteId: string;
  records: RawEventRecord[];
  skippedCount: number;
  truncated: boolean;
  warnings: string[];
  durationMs: number;
}

interface SiteScraperAdapter {
  readonly siteId: string;
  readonly hostPatterns: readonly string[];
  matches(url: URL): boolean;
  extractListings(url: string, limit: number, runId: string): Promise<ScrapeResult | null>;
}

export class BlogToEventAdapter implements SiteScraperAdapter {
  readonly siteId = 'blogto';
  readonly hostPatterns = ['www.blogto.com', 'blogto.com'];
  readonly extractListings = extractBlogToListings;

  matches(url: URL): boolean {
    return url.protocol === 'https:' && !url.username && !url.password &&
      this.hostPatterns.includes(url.host) && /^\/events(?:\/|$)/.test(url.pathname);
  }
}

export class AdapterRegistry {
  private readonly adapters: SiteScraperAdapter[] = [new BlogToEventAdapter()];

  resolve(rawUrl: string): SiteScraperAdapter | null {
    try {
      const url = new URL(rawUrl);
      return this.adapters.find(adapter => adapter.matches(url)) ?? null;
    } catch {
      return null;
    }
  }

  listSupportedDomains(): string[] {
    return this.adapters.flatMap(adapter => adapter.hostPatterns);
  }
}

export class ScrapeCoordinator {
  constructor(private readonly registry = new AdapterRegistry()) {}

  async scrapeActiveTab(tabId: number, url: string, signal: AbortSignal, maxItems = 100): Promise<ScrapeResult> {
    signal.throwIfAborted();
    const adapter = this.registry.resolve(url);
    if (!adapter) throw new Error(`Open an events page on ${this.registry.listSupportedDomains().join(' or ')}.`);
    if (!Number.isSafeInteger(maxItems) || maxItems < 1) throw new RangeError('Invalid listing limit');

    const runId = crypto.randomUUID();
    const cancel = () => {
      // The isolated world may already be gone after navigation.
      void chrome.tabs.sendMessage(tabId, { cancelScrape: runId }, { frameId: 0 }).catch(() => {});
    };
    signal.addEventListener('abort', cancel, { once: true });
    try {
      const [frame] = await chrome.scripting.executeScript({
        target: { tabId },
        func: adapter.extractListings,
        args: [url, maxItems, runId],
      });
      signal.throwIfAborted();
      if (!frame?.result) throw new Error('Page changed or could not be read. Try scanning again.');
      return frame.result;
    } finally {
      signal.removeEventListener('abort', cancel);
    }
  }
}

// Chrome serializes this function alone into the tab's isolated world. Keep the
// DOM parser and URL/text helpers here so no imports or page scripts are needed.
async function extractBlogToListings(expectedUrl: string, limit: number, runId: string): Promise<ScrapeResult | null> {
  if (location.href !== expectedUrl) return null;
  const started = performance.now();
  const scrapedAt = new Date().toISOString();
  const siteId = 'blogto';

  function canonicalize(href: string | null): string | null {
    if (!href?.trim() || href.trim().startsWith('#')) return null;
    let url: URL;
    try {
      url = new URL(href, location.origin);
    } catch {
      return null;
    }
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return null;
    for (const key of [...url.searchParams.keys()]) {
      if (/^(utm_.*|fbclid|gclid)$/i.test(key)) url.searchParams.delete(key);
    }
    return url.href;
  }

  // DOM text already decodes entities. Preserve word breaks around <br> and
  // paragraphs without forcing layout or including inline scripts and ads.
  function plainText(element: Element | null): string | null {
    if (!element) return null;
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        return /^(SCRIPT|STYLE|NOSCRIPT|IFRAME|TEMPLATE)$/.test(node.nodeName)
          ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
      },
    });
    let text = '';
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node.nodeType === Node.TEXT_NODE) text += node.nodeValue;
      else if (/^(BR|P|DIV|LI)$/.test(node.nodeName)) text += ' ';
    }
    return text.replace(/\s+/g, ' ').trim() || null;
  }

  const day = plainText(document.querySelector('.event-info-box-viewer-title-text'));
  const detail = document.querySelector('.event-detail-body, .event-lead-title-text') ??
    document.querySelector('.event-detail:has(h1)');
  function parseCard(card: Element): RawEventRecord | null {
    const field = (selector: string) => plainText(card.querySelector(selector));
    const anchor = card.matches('a') ? card :
      card.querySelector('.event-info-box-title-link, .event-title a, [itemprop="url"], h2 a, h3 a') ??
      card.querySelector('a[href]');
    const sourceUrl = canonicalize(detail ? expectedUrl : anchor?.getAttribute('href') ?? null);
    if (!sourceUrl) return null;
    const rawTitle = field('.event-lead-title-text, .event-info-box-title, .event-info-box-title-link, .event-title') ??
      field('[itemprop="name"], h1, h2, h3, .title') ?? plainText(anchor) ??
      anchor?.getAttribute('aria-label')?.replace(/\s+/g, ' ').trim() ?? '';
    const time = field('.event-info-box-date, .event-info-box-all-day, .event-date, .date, time, [itemprop="startDate"]')
      ?? card.querySelector('time[datetime]')?.getAttribute('datetime');
    const rawDateText = detail
      ? field('.event-badge-date-list-container') ?? field('.rich-content-post-date') ?? time ?? null
      : [day, time].filter(Boolean).join(' ') || null;
    const rawDescription = field('.event-detail-content, .event-info-box-description') ??
      field('.event-description, .description, [itemprop="description"]');
    // blogTO often puts admission in the description instead of a price field.
    const rawPriceText = field('.event-info-box-price, .event-price, .price, [itemprop="price"]') ??
      rawDescription?.match(/\b(?:admission|cost|price):\s*(free|\$\d+(?:\.\d{2})?)\b/i)?.[1] ?? null;
    const rawVenue = field('.event-badge-venue-name, .event-info-box-venue') ??
      field('.event-venue, .venue, [itemprop="location"]');
    return {
      sourceUrl, sourceSite: siteId, rawTitle, rawDateText, rawDescription, rawPriceText, scrapedAt,
      rawVenue: detail && rawVenue === 'Location' ? null : rawVenue,
      rawNeighborhood: field('.event-neighborhood, .event-neighbourhood, .neighborhood, .neighbourhood'),
    };
  }

  const records: RawEventRecord[] = [];
  const seen = new Set<string>();
  let cards: Element[] | NodeListOf<Element> = detail ? [document.body] : document.querySelectorAll(
    '.event-info-box, .event-card, .event-listing, .event-item, article.event, [data-event-card], [itemtype$="/Event"]',
  );
  if (!cards.length) {
    // Keep simple event links when the hub's card wrappers change. Exclude
    // navigation, event submission links and other sites' recommendations.
    cards = [...document.querySelectorAll<HTMLAnchorElement>('a[href*="/events/"]')]
      .filter(a => a.origin === location.origin && /^\/events\/(?!add\/?$)[\w-]+\/?$/.test(a.pathname));
  }
  let skippedCount = 0;
  let truncated = false;
  let cancelled = false;
  function onMessage(message: { cancelScrape?: string }) {
    if (message?.cancelScrape === runId) cancelled = true;
  }
  chrome.runtime.onMessage.addListener(onMessage);
  try {
    for (const [index, card] of cards.entries()) {
      // Yield to the worker's cancellation message on long listings.
      if (index && index % 32 === 0) await new Promise(resolve => setTimeout(resolve, 0));
      if (cancelled || location.href !== expectedUrl) return null;
      const record = parseCard(card);
      if (!record) {
        skippedCount++;
        continue;
      }
      if (seen.has(record.sourceUrl)) continue;
      if (records.length === limit) {
        truncated = true;
        break;
      }
      seen.add(record.sourceUrl);
      records.push(record);
    }
  } finally {
    chrome.runtime.onMessage.removeListener(onMessage);
  }
  return {
    siteId, records, skippedCount, truncated,
    warnings: cards.length ? [] : ['NO_CARDS_FOUND'],
    durationMs: performance.now() - started,
  };
}

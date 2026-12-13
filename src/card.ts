import type { StoredEvent } from './events.js';
import { eventIsFree } from './query.js';
import { el } from './ui.js';

export class ExternalLinkValidator {
  static validateHref(rawUrl: string): string | null {
    try {
      const url = new URL(rawUrl);
      return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password
        ? url.href : null;
    } catch {
      return null;
    }
  }
}

function setText(root: Element, selector: string, text: string | null) {
  root.querySelector(selector)!.textContent = text;
}

const formats: Record<string, Intl.DateTimeFormat> = {};

function when(event: StoredEvent) {
  const text = event.rawDateText || event.startDateIso;
  if (!text) return 'Date to be announced';
  if (!/^\d{4}-\d\d-\d\d(?:T\d\d:\d\d.*)?$/.test(text)) return text;
  const zoned = /(?:Z|[+-]\d\d:?\d\d)$/.test(text);
  const dayOnly = text.length === 10;
  const date = Date.parse(dayOnly || zoned ? text : text + 'Z');
  if (!Number.isFinite(date)) return text;
  const key = dayOnly ? 'day' : zoned ? 'instant' : 'local';
  formats[key] ??= new Intl.DateTimeFormat('en-CA', {
    timeZone: zoned ? 'America/Toronto' : 'UTC',
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
    ...(!dayOnly && { hour: 'numeric', minute: '2-digit' }),
  });
  return formats[key].format(date);
}

export function createCard(event: StoredEvent) {
  const template = el<HTMLTemplateElement>('event');
  const card = template.content.firstElementChild!.cloneNode(true) as HTMLElement;
  card.dataset.url = event.sourceUrl;
  const title = event.rawTitle || 'Untitled event';
  const url = ExternalLinkValidator.validateHref(event.sourceUrl);
  if (url) {
    const anchor = card.querySelector('a')!;
    anchor.href = url;
    anchor.textContent = title;
  } else {
    setText(card, 'h3', title);
  }
  setText(card, '.when', when(event));
  setText(card, '.where', [event.rawVenue, event.rawNeighborhood].filter(Boolean).join(' · ') || 'Venue to be announced');
  setText(card, '.category', event.category);
  const free = eventIsFree(event);
  const cost = free === null ? 'Check price' : free ? 'Free' : 'Paid';
  const price = event.rawPriceText;
  setText(card, '.price', price && !free && price.toLowerCase() !== cost.toLowerCase()
    ? free === false ? `Paid · ${price}` : price : cost);
  const processed = event.processingStatus === 'processed';
  setText(card, '.description', processed ? event.summary : event.rawDescription);
  setText(card, '.tags', event.tags.map(tag => '#' + tag).join('  '));
  const unavailable = event.processingStatus === 'ai_failed' || el('model').dataset.status === 'unavailable';
  setText(card, '.badge', processed ? 'AI summary' :
    unavailable ? 'AI summary unavailable' : 'AI summary pending');
  card.classList.add(event.processingStatus);
  const save = card.querySelector('button.save')!;
  save.setAttribute('aria-label', 'Save ' + title);
  save.setAttribute('aria-pressed', String(event.isSaved));
  save.setAttribute('title', event.isSaved ? 'Remove bookmark' : 'Save event');
  const remove = card.querySelector('button.delete')!;
  remove.setAttribute('aria-label', 'Delete ' + title);
  remove.setAttribute('title', 'Delete event');
  return card;
}

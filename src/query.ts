import type { EventCategory, ProcessedEvent, StoredEvent } from './events.js';

export interface EventFilterState {
  readonly searchQuery: string;
  readonly dateWindow: 'All dates' | 'Today' | 'This Weekend' | 'This Week' | 'All Upcoming';
  readonly category: EventCategory | null;
  readonly neighborhood: string | null;
  readonly costFilter: 'All' | 'Free' | 'Paid';
  readonly savedOnly: boolean;
}

export const RESET_FILTERS: EventFilterState = Object.freeze({
  searchQuery: '', dateWindow: 'All dates', category: null, neighborhood: null,
  costFilter: 'All', savedOnly: false,
});

let calendar: Intl.DateTimeFormat;

export function torontoDay(now = new Date()): string {
  calendar ??= new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Toronto', year: 'numeric', month: '2-digit', day: '2-digit',
  });
  return calendar.format(now);
}

// Arithmetic on calendar days avoids local clock jumps at DST boundaries.
function shiftDay(day: string, days: number): string {
  const date = new Date(day);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

// A detail page can say "March 12 – 13, 2027", even when the model returns only the start.
const namedDate = /\b([a-z]{3,9})\.? (\d{1,2})(?:st|nd|rd|th)?(?: ?[–—-] ?(?:([a-z]{3,9})\.? )?(\d{1,2}))?,? (\d{4})\b/i;

function calendarDay(month: string, day: string, year: string): string | null {
  const parsed = new Date(month + ' ' + day + ', ' + year + ' UTC');
  return parsed.getUTCDate() === Number(day) ? parsed.toISOString().slice(0, 10) : null;
}

export function eventDay(event: ProcessedEvent): string | null {
  const text = (event.startDateIso ?? event.rawDateText)?.trim();
  if (!text) return null;

  // A date or offset-free time on blogTO is already on the Toronto calendar.
  const iso = text.match(/^\d{4}-\d\d-\d\d(?=$|T|\s)/i)?.[0];
  if (iso) {
    if (!Number.isFinite(Date.parse(iso)) || shiftDay(iso, 0) !== iso) return null;
    if (!/(Z|[+-]\d\d:?\d\d)$/i.test(text)) return iso;
    return Number.isFinite(Date.parse(text)) ? torontoDay(new Date(text)) : null;
  }

  if (/^(today|tonight|tomorrow)\b/i.test(text) && Number.isFinite(Date.parse(event.scrapedAt))) {
    return shiftDay(torontoDay(new Date(event.scrapedAt)), /^tomorrow/i.test(text) ? 1 : 0);
  }
  const [, month, day, , , year] = text.match(namedDate) ?? [];
  return month ? calendarDay(month, day, year) : null;
}

export function eventEndDay(event: ProcessedEvent, start = eventDay(event)): string | null {
  const [, month, , endMonth, endDay, year] = event.rawDateText?.match(namedDate) ?? [];
  if (!endDay || !start) return start;
  const end = calendarDay(endMonth ?? month, endDay, year);
  return end && end >= start ? end : start;
}

export function eventIsFree(event: ProcessedEvent): boolean | null {
  if (event.isFree != null) return event.isFree;
  const text = event.rawPriceText?.trim() ?? '';
  if (/^(free( admission| entry)?|no cover)$/i.test(text)) return true;
  if (/^paid$/i.test(text)) return false;
  const price = text.match(/^(?:CAD|C)?(?:\s*\$)?\s*(\d+(?:\.\d{1,2})?)(?:\s*CAD)?$/i);
  return price ? Number(price[1]) === 0 : null;
}

export class EventQueryEngine {
  filter(events: readonly StoredEvent[], state: EventFilterState, now = new Date()): StoredEvent[] {
    const query = state.searchQuery.trim().toLowerCase();
    const today = state.dateWindow === 'All dates' ? '' : torontoDay(now);
    const sunday = today && shiftDay(today, (7 - new Date(today).getUTCDay()) % 7);
    const saturday = today && shiftDay(sunday, -1);

    return events.filter(event => {
      if (state.savedOnly && !event.isSaved) return false;
      if (state.category && event.category !== state.category) return false;
      if (state.neighborhood && event.rawNeighborhood !== state.neighborhood) return false;
      if (state.costFilter !== 'All' && eventIsFree(event) !== (state.costFilter === 'Free')) return false;
      if (state.dateWindow !== 'All dates') {
        const start = eventDay(event);
        const end = eventEndDay(event, start);
        if (!start || !end || end < today) return false;
        if (state.dateWindow === 'Today' && start > today) return false;
        if (state.dateWindow === 'This Weekend' && (end < saturday || start > sunday)) return false;
        if (state.dateWindow === 'This Week' && start > sunday) return false;
      }
      if (!query) return true;
      return [
        event.rawTitle, event.summary ?? event.rawDescription, event.rawVenue, event.rawNeighborhood,
        ...event.tags,
      ].some(field => field?.toLowerCase().includes(query));
    });
  }
}

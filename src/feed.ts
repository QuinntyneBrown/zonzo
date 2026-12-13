import { createCard } from './card.js';
import { CATEGORIES, type EventCategory, type StoredEvent } from './events.js';
import { EventQueryEngine, RESET_FILTERS, type EventFilterState } from './query.js';
import { el } from './ui.js';

const query = el<HTMLInputElement>('query');
const date = el<HTMLSelectElement>('date');
const area = el<HTMLSelectElement>('area');
const category = el<HTMLSelectElement>('category');
const cost = el<HTMLSelectElement>('cost');
const saved = el('saved');
const facets = el('toggle-filters');
const filters = el<HTMLFormElement>('filters');
const reset = el('reset');
const grid = el('cards');
const engine = new EventQueryEngine();

export function setupFeed(onFilter: (matches: StoredEvent[]) => void) {
  const cards = new Map<string, HTMLElement>();
  let events: StoredEvent[] = [];
  let state = RESET_FILTERS;
  for (const name of CATEGORIES) category.add(new Option(name));

  function render() {
    const matches = engine.filter(events, state);
    const visible = new Set(matches.map(event => event.sourceUrl));
    for (const [url, card] of cards) card.hidden = !visible.has(url);
    const count = matches.length;
    const label = `${count} event${count === 1 ? '' : 's'}`;
    const active = [category.value, date.selectedIndex, cost.selectedIndex, area.value].filter(Boolean).length;
    reset.hidden = !active && !query.value && !state.savedOnly;
    el('count').textContent = reset.hidden ? label : `${count} of ${events.length} events`;
    el('filter-label').textContent = active ? `Filters (${active})` : 'Filters';
    el('no-match').hidden = count !== 0;
    el('library').hidden = events.length === 0;
    el('welcome').hidden = events.length !== 0;
    saved.setAttribute('aria-pressed', String(state.savedOnly));
    onFilter(matches);
  }

  filters.onsubmit = event => event.preventDefault();
  filters.oninput = () => {
    state = {
      ...state, searchQuery: query.value,
      dateWindow: date.value as EventFilterState['dateWindow'],
      category: category.value as EventCategory || null,
      neighborhood: area.value || null, costFilter: cost.value as EventFilterState['costFilter'],
    };
    render();
  };
  saved.onclick = () => {
    state = { ...state, savedOnly: !state.savedOnly };
    render();
  };
  facets.onclick = () => {
    facets.setAttribute('aria-expanded', String(facets.getAttribute('aria-expanded') !== 'true'));
  };
  filters.onkeydown = event => {
    if (event.key === 'Escape' && facets.offsetWidth && facets.getAttribute('aria-expanded') === 'true') {
      event.preventDefault();
      facets.click();
      facets.focus();
    }
  };
  reset.onclick = () => {
    filters.reset();
    state = RESET_FILTERS;
    render();
    query.focus();
  };

  // Keep matching card nodes across filter changes and replace only modified records.
  return (next: StoredEvent[]) => {
    const old = new Map(events.map(event => [event.sourceUrl, event]));
    // Chrome may enumerate the URL keys alphabetically. Keep each scan in page order.
    events = next.sort((a, b) => a.scrapedAt === b.scrapedAt
      ? a.listingIndex - b.listingIndex : a.scrapedAt > b.scrapedAt ? -1 : 1);
    const neighborhoods = new Set<string>();
    const added = document.createDocumentFragment();
    const target = document.activeElement;
    const focused = target?.closest('article');
    for (const event of events) {
      const url = event.sourceUrl;
      if (event.rawNeighborhood) neighborhoods.add(event.rawNeighborhood);
      if (old.get(url) !== event) {
        const card = createCard(event);
        const previous = cards.get(url);
        if (previous) previous.replaceWith(card);
        else added.append(card);
        cards.set(url, card);
      }
      old.delete(url);
    }
    for (const url of old.keys()) {
      cards.get(url)?.remove();
      cards.delete(url);
    }
    grid.append(added);
    events.forEach((event, index) => {
      const card = cards.get(event.sourceUrl)!;
      if (grid.children[index] !== card) grid.insertBefore(card, grid.children[index]);
    });
    if (state.neighborhood) neighborhoods.add(state.neighborhood);
    area.options.length = 1;
    for (const name of [...neighborhoods].sort()) area.add(new Option(name));
    area.value = state.neighborhood ?? '';
    el('total-saved').textContent = String(events.filter(event => event.isSaved).length);
    render();
    if (focused && !focused.isConnected) {
      const replacement = cards.get(focused.dataset.url!);
      if (!events.length) el('welcome').querySelector('h2')!.focus();
      else if (!replacement || replacement.hidden) el('count').focus();
      else replacement.querySelector<HTMLElement>(target!.closest('a') ? 'a' :
        target!.classList.contains('save') ? '.save' : '.delete')?.focus();
    }
  };
}

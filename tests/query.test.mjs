import assert from 'node:assert/strict';
import test from 'node:test';
import { EventQueryEngine, RESET_FILTERS, eventDay, eventIsFree, torontoDay } from '../build/query.js';
import { rawEvent } from '../build/events.js';

const base = {
  ...rawEvent({
    sourceUrl: 'https://www.blogto.com/events/print/', sourceSite: 'blogto', rawTitle: 'Print fair',
    rawVenue: 'Paper Hall', rawDescription: 'Original art', rawNeighborhood: 'Kensington',
    rawDateText: 'Saturday, June 12th, 2027', rawPriceText: 'Free',
    scrapedAt: '2027-06-12T02:00:00.000Z',
  }),
  isSaved: true, savedAt: '2027-06-12T03:00:00.000Z',
};
const engine = new EventQueryEngine();
const now = new Date('2027-06-12T03:59:59Z'); // Friday in Toronto
const filter = (events, patch) => engine.filter(events, { ...RESET_FILTERS, ...patch }, now);

test('all facets intersect, including cost, neighborhood and saved-only', () => {
  const events = Array.from({ length: 50 }, (_, index) => ({
    ...base, category: index % 2 ? 'Comedy' : 'Music', isFree: index % 3 === 0,
    rawNeighborhood: index % 4 ? 'Kensington' : 'The Annex',
    isSaved: index % 5 === 0,
  }));
  const query = { category: 'Music', costFilter: 'Free' };
  assert.deepEqual(filter(events, query), events.filter((_, i) => i % 6 === 0));
  assert.deepEqual(filter(events, { ...query, savedOnly: true, neighborhood: 'Kensington',
    dateWindow: 'This Weekend', searchQuery: ' PAPER ' }), [events[30]]);
  assert.deepEqual(filter(events, { ...query, searchQuery: 'unknown' }), []);
  assert.deepEqual(filter(events, RESET_FILTERS), events);
});

test('case-insensitive search covers all fields and raw description within 100 ms', () => {
  const jazz = { ...base, summary: 'Summer concert', tags: ['jazz'] };
  for (const term of ['print', 'hALL', 'ConCert', 'JAZZ', 'KENSINGTON']) {
    assert.deepEqual(filter([jazz], { searchQuery: term }), [jazz]);
  }
  const events = Array.from({ length: 200 }, () => ({ ...base }));
  const start = performance.now();
  const matches = filter(events, { searchQuery: 'ART', dateWindow: 'This Weekend' });
  assert.ok(performance.now() - start <= 100);
  assert.deepEqual(matches, events);
});

test('Toronto date windows start today, finish Sunday, exclude undated records', () => {
  const records = ['2027-06-10', '2027-06-11', '2027-06-12', '2027-06-13', '2027-06-14', null]
    .map(rawDateText => ({ ...base, rawDateText }));
  const dates = dateWindow => filter(records, { dateWindow });
  assert.deepEqual(dates('All dates'), records);
  assert.deepEqual(dates('Today'), records.slice(1, 2));
  assert.deepEqual(dates('This Weekend'), records.slice(2, 4));
  assert.deepEqual(dates('This Week'), records.slice(1, 4));
  assert.deepEqual(dates('All Upcoming'), records.slice(1, 5));
  const sunday = new Date('2027-06-13T18:00:00Z');
  assert.deepEqual(engine.filter(records, { ...RESET_FILTERS, dateWindow: 'This Weekend' }, sunday),
    [records[3]]);
});

test('date fallback handles timezone offsets, relative dates, leap years and DST', () => {
  assert.equal(torontoDay(now), '2027-06-11');
  assert.equal(eventDay(base), '2027-06-12');
  assert.equal(eventDay({ ...base, rawDateText: 'Tonight 8pm' }), '2027-06-11');
  assert.equal(eventDay({ ...base, rawDateText: 'Tomorrow' }), '2027-06-12');
  assert.equal(eventDay({ ...base, rawDateText: '2027-03-14T00:30' }), '2027-03-14');
  assert.equal(eventDay({ ...base, startDateIso: '2027-03-14T04:30:00Z' }), '2027-03-13');
  assert.equal(eventDay({ ...base, startDateIso: '2027-03-14T23:30:00-07:00' }), '2027-03-15');
  assert.equal(eventDay({ ...base, rawDateText: '2027-02-29' }), null);
  assert.equal(eventDay({ ...base, rawDateText: 'Feb 29, 2028' }), '2028-02-29');
  assert.equal(eventDay({ ...base, rawDateText: 'TBD' }), null);
});

test('unknown prices never match a selected cost, model classification takes priority', () => {
  const unknown = { ...base, rawPriceText: null };
  assert.deepEqual(filter([unknown], { costFilter: 'Free' }), []);
  assert.deepEqual(filter([unknown], { costFilter: 'Paid' }), []);
  assert.equal(eventIsFree({ ...base, rawPriceText: '$0.00' }), true);
  assert.equal(eventIsFree({ ...base, rawPriceText: 'CAD $0.50' }), false);
  assert.equal(eventIsFree({ ...base, rawPriceText: 'PWYC' }), null);
  assert.equal(eventIsFree({ ...base, isFree: false }), false);
});

test('multi-day events count on each day, including when AI supplied a start date', () => {
  const market = { ...base, rawDateText: 'March 12 – 13, 2027 1 PM – 5 PM' };
  const processed = { ...market, startDateIso: '2027-03-12T13:00' };
  const dates = [market, processed];
  assert.equal(eventDay(market), '2027-03-12');
  for (const [dateWindow, day] of [['Today', '13'], ['This Weekend', '12']]) {
    assert.deepEqual(engine.filter(dates, { ...RESET_FILTERS, dateWindow },
      new Date('2027-03-' + day + 'T12:00:00Z')), dates);
  }
});

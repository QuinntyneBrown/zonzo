import assert from 'node:assert/strict';
import test from 'node:test';
import { EventExporter } from '../build/exporter.js';

const exporter = new EventExporter();
const events = ['=1+2', '+3', '-1', '@SUM(B3)', 'Kafé, "Summer"\r\nShow'].map((rawTitle, index) => ({
  sourceUrl: `https://www.blogto.com/events/show-${index}/`,
  sourceSite: 'blogto', rawTitle, rawDateText: null, rawVenue: ' \t@X', rawNeighborhood: null,
  rawPriceText: null, rawDescription: 'a",=still inside text', scrapedAt: '2027-01-02T04:00:00Z',
  summary: 'Friday', startDateIso: null, category: 'Music', isFree: false, tags: ['jazz', 'summer'],
  processingStatus: 'processed', listingIndex: index, isSaved: true, savedAt: '2027-01-02T05:00:00Z',
}));

test('local JSON blob preserves all selected fields verbatim', async () => {
  const blob = exporter.serialize(events, 'json');
  assert.equal(blob.type, 'application/json');
  assert.deepEqual(JSON.parse(await blob.text()), events);
});

test('CSV quotes cells, uses CRLF, and neutralizes formulas in untrusted fields', async () => {
  const blob = exporter.serialize(events, 'csv');
  assert.equal(blob.type, 'text/csv;charset=utf-8');
  const csv = await blob.text();
  const [header] = csv.split('\r\n');
  assert.deepEqual(header.split(','), Object.keys(events[0]));
  assert.equal(csv.match(/https:\/\/www.blogto.com/g).length, 5);
  for (const event of events.slice(0, 4)) {
    assert.ok(csv.includes(`"'${event.rawTitle}"`));
  }
  assert.ok(csv.includes(`"' \t@X"`));
  assert.ok(csv.includes('"Kafé, ""Summer""\r\nShow"'));
  assert.ok(csv.includes('"a"",=still inside text"'));
  assert.ok(csv.includes('"false","jazz, summer"'));
  assert.ok(csv.endsWith('\r\n'));
  assert.equal(await exporter.serialize([], 'csv').text(), header + '\r\n');
});

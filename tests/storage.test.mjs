import assert from 'node:assert/strict';
import test from 'node:test';
import { rawEvent } from '../build/events.js';
import { EventStorageRepository, StorageQuotaError } from '../build/storage.js';

// Node 22 does not expose Web Locks. Later versions exercise the native API.
if (!navigator.locks) {
  let previous = Promise.resolve();
  navigator.locks = {
    request(name, action) {
      assert.equal(name, 'zonzo-events');
      const current = previous.then(action);
      previous = current.catch(() => {});
      return current;
    },
  };
}

class MemoryStorage {
  data = { preferences: { theme: 'dark' } };
  async get(key) {
    return structuredClone(key === null ? this.data : { [key]: this.data[key] });
  }
  async set(changes) { Object.assign(this.data, structuredClone(changes)); }
  async remove(keys) { for (const key of [keys].flat()) delete this.data[key]; }
  async getBytesInUse() { return 4242; }
}

function example(index) {
  return rawEvent({
    sourceUrl: 'https://www.blogto.com/events/show-' + index + '/', sourceSite: 'blogto',
    rawTitle: 'Concert ' + index, rawDateText: '2027-01-01', rawVenue: null, rawNeighborhood: null,
    rawPriceText: null, rawDescription: null, scrapedAt: '2026-12-12T16:00:00Z',
  });
}

test('URL upserts keep the bookmark and timestamp across views and new scrapes', async () => {
  const storage = new MemoryStorage();
  const popup = new EventStorageRepository(storage);
  const panel = new EventStorageRepository(storage);
  const event = example(1);
  const { sourceUrl } = event;
  const initial = await popup.upsertBatch([event, event]);
  assert.equal(initial.length, 1);
  assert.equal(initial[0].savedAt, null);
  const [saved] = await Promise.all([
    popup.toggleBookmark(sourceUrl),
    panel.upsertBatch([{ ...event, rawTitle: 'Updated', scrapedAt: '2026-12-13T16:00:00Z' }]),
  ]);
  assert.equal(saved.isSaved, true);
  assert.equal(saved.savedAt, new Date(saved.savedAt).toISOString());
  assert.equal(storage.data[sourceUrl].savedAt, saved.savedAt);
  const [reloaded] = await new EventStorageRepository(storage).list();
  assert.equal(reloaded.rawTitle, 'Updated');
  assert.equal(reloaded.isSaved, true);
  assert.equal((await popup.toggleBookmark(sourceUrl)).savedAt, null);
  assert.equal(storage.data[sourceUrl].isSaved, false);
});

test('AI results preserve recent bookmarks and never restore deleted or stale items', async () => {
  const repo = new EventStorageRepository(new MemoryStorage());
  const event = example(1);
  const [initial] = await repo.upsertBatch([event]);
  const bookmark = await repo.toggleBookmark(event.sourceUrl);
  const processed = { ...initial, processingStatus: 'processed', summary: 'An outdoor concert' };
  await repo.saveProcessed(processed);
  assert.deepEqual(await repo.list(), [{ ...processed, isSaved: true, savedAt: bookmark.savedAt }]);
  const updated = await repo.upsertBatch([{ ...event, scrapedAt: '2027-01-01T12:00:00Z' }]);
  await repo.saveProcessed(processed);
  assert.deepEqual(await repo.list(), updated);
  await repo.deleteEvent(event.sourceUrl);
  await repo.saveProcessed(updated[0]);
  assert.deepEqual(await repo.list(), []);
  await assert.rejects(repo.toggleBookmark(event.sourceUrl), /no longer exists/);
});

test('a late failure from a second view cannot overwrite a completed summary', async () => {
  const storage = new MemoryStorage();
  const popup = new EventStorageRepository(storage);
  const panel = new EventStorageRepository(storage);
  const [event] = await popup.upsertBatch([example(1)]);
  const processed = { ...event, processingStatus: 'processed', summary: 'Live show.' };
  await popup.saveProcessed(processed);
  await panel.saveProcessed({ ...event, processingStatus: 'ai_failed' });
  assert.deepEqual(await panel.list(), [processed]);
});

test('clear unsaved keeps exactly three of ten and clear all leaves non-event data alone', async () => {
  const storage = new MemoryStorage();
  const repo = new EventStorageRepository(storage);
  const events = await repo.upsertBatch(Array.from({ length: 10 }, (_, index) => example(index)));
  const saved = await Promise.all(events.slice(0, 3).map(event => repo.toggleBookmark(event.sourceUrl)));
  assert.equal(await repo.clearUnsaved(), 7);
  assert.deepEqual(await repo.list(), saved);
  await repo.clearAll();
  assert.deepEqual(storage.data, { preferences: { theme: 'dark' } });
});

test('quota failures keep previous writes and allow pruning only known past unsaved events', async () => {
  const storage = new MemoryStorage();
  const repo = new EventStorageRepository(storage);
  const events = await repo.upsertBatch([
    example(1), example(2), { ...example(3), rawDateText: null },
    { ...example(4), startDateIso: '2027-01-02T05:00:00Z' },
    { ...example(5), rawDateText: '2027-01-03' },
    { ...example(6), rawDateText: 'January 1 – 3, 2027', startDateIso: '2027-01-01' },
  ]);
  const saved = await repo.toggleBookmark(events[1].sourceUrl);
  storage.set = async () => { throw new Error('QUOTA_BYTES quota exceeded'); };
  await assert.rejects(repo.upsertBatch([example(7)]), error =>
    error instanceof StorageQuotaError && error.bytesInUse === 4242);
  await assert.rejects(repo.toggleBookmark(saved.sourceUrl), StorageQuotaError);
  await assert.rejects(repo.saveProcessed(events[0]), StorageQuotaError);
  assert.equal((await repo.list()).length, 6);
  assert.equal(await repo.prunePastEvents('2027-01-02T12:00:00Z'), 1);
  assert.deepEqual(await repo.list(), [saved, ...events.slice(2)]);
  assert.equal(await repo.prunePastEvents('2027-01-02'), 0);
});

test('storage errors unrelated to quota propagate to the user', async () => {
  const storage = new MemoryStorage();
  storage.set = async () => { throw new Error('Extension context invalidated'); };
  await assert.rejects(new EventStorageRepository(storage).upsertBatch([example(1)]),
    /Extension context invalidated/);
});

import type { ProcessedEvent, StoredEvent } from './events.js';
import { eventEndDay, torontoDay } from './query.js';

type EventMap = Record<string, StoredEvent>;

export class StorageQuotaError extends Error {
  constructor(readonly bytesInUse: number) {
    super('Storage is full. Prune past events to free up space.');
    this.name = 'StorageQuotaError';
  }
}

function merge(event: ProcessedEvent, current: StoredEvent | undefined, listingIndex: number): StoredEvent {
  return { ...event, listingIndex, isSaved: current?.isSaved ?? false, savedAt: current?.savedAt ?? null };
}

// Coordinate read-modify-write operations across the popup, side panel and full tab.
async function edit<T>(action: () => Promise<T>): Promise<T> {
  return await navigator.locks.request('zonzo-events', action);
}

export class EventStorageRepository {
  constructor(private readonly storage = chrome.storage.local) {}

  async list(): Promise<StoredEvent[]> {
    const stored = await this.storage.get<EventMap>(null);
    return Object.entries(stored).filter(([key, event]) => event?.sourceUrl === key)
      .map(([, event]) => event);
  }

  private async write(events: StoredEvent[]): Promise<void> {
    if (!events.length) return;
    try {
      await this.storage.set(Object.fromEntries(events.map(event => [event.sourceUrl, event])));
    } catch (error) {
      if (!/quota/i.test(String(error))) throw error;
      const bytes = await this.storage.getBytesInUse(null).catch(() => 0);
      throw new StorageQuotaError(bytes);
    }
  }

  upsertBatch(events: readonly ProcessedEvent[]): Promise<StoredEvent[]> {
    return edit(async () => {
      const all = new Map((await this.list()).map(event => [event.sourceUrl, event]));
      const updated = events.map((event, index) => merge(event, all.get(event.sourceUrl), index));
      await this.write(updated);
      for (const event of updated) all.set(event.sourceUrl, event);
      return [...all.values()];
    });
  }

  saveProcessed(event: ProcessedEvent): Promise<void> {
    return edit(async () => {
      const current = (await this.storage.get<EventMap>(event.sourceUrl))[event.sourceUrl];
      // AI runs outside the lock. Preserve deletions, newer scans and completed work in other views.
      if (current?.scrapedAt === event.scrapedAt && current.processingStatus !== 'processed') {
        await this.write([merge(event, current, current.listingIndex)]);
      }
    });
  }

  toggleBookmark(sourceUrl: string): Promise<StoredEvent> {
    return edit(async () => {
      const event = (await this.storage.get<EventMap>(sourceUrl))[sourceUrl];
      if (!event) throw new Error('Event no longer exists.');
      event.isSaved = !event.isSaved;
      event.savedAt = event.isSaved ? new Date().toISOString() : null;
      await this.write([event]);
      return event;
    });
  }

  deleteEvent(sourceUrl: string): Promise<void> {
    return edit(() => this.storage.remove(sourceUrl));
  }

  private removeMatching(matches: (event: StoredEvent) => boolean): Promise<number> {
    return edit(async () => {
      const urls = (await this.list()).filter(matches).map(event => event.sourceUrl);
      if (urls.length) await this.storage.remove(urls);
      return urls.length;
    });
  }

  clearUnsaved(): Promise<number> {
    return this.removeMatching(event => !event.isSaved);
  }

  async clearAll(): Promise<void> {
    await this.removeMatching(() => true);
  }

  prunePastEvents(cutoffIso = torontoDay()): Promise<number> {
    const cutoff = cutoffIso.length === 10 ? cutoffIso : torontoDay(new Date(cutoffIso));
    return this.removeMatching(event => {
      const day = eventEndDay(event);
      return !event.isSaved && day !== null && day < cutoff;
    });
  }
}

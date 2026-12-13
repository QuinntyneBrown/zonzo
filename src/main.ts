import { setupActions } from './actions.js';
import { rawEvent, type StoredEvent } from './events.js';
import { setupFeed } from './feed.js';
import { setupProcessing } from './processing.js';
import { setupScan } from './scan.js';
import { EventStorageRepository, StorageQuotaError } from './storage.js';
import { announce, el, view } from './ui.js';

document.body.className = view;
el('expand').hidden = view === 'tab';
el('panel').hidden = view === 'panel';
el('panel').onclick = () => {
  chrome.sidePanel.open({ windowId: chrome.windows.WINDOW_ID_CURRENT })
    .catch(() => announce('Couldn’t open the side panel. Try opening it from the Chrome toolbar.'));
};

function failure(error: unknown) {
  if (error instanceof StorageQuotaError) {
    el('quota').hidden = false;
    announce('Storage full. Prune past events and try again.');
  } else {
    announce('Couldn’t update local events. Please try again.');
  }
}

const repository = new EventStorageRepository();
const initial = repository.list();
const records = new Map<string, StoredEvent>();
const actions = setupActions(repository, failure);
const processing = setupProcessing(repository, failure);
const feed = setupFeed(matches => {
  actions([...records.values()], matches);
  processing(matches);
});

setupScan(async result => {
  await repository.upsertBatch(result.records.map(rawEvent));
}, failure);

// Apply local changes from any open extension view without re-reading the library.
let touched: Set<string> | undefined = new Set();
chrome.storage.local.onChanged.addListener(changes => {
  for (const [key, { newValue }] of Object.entries(changes)) {
    touched?.add(key);
    const event = newValue as StoredEvent | undefined;
    if (event?.sourceUrl === key) records.set(key, event);
    else records.delete(key);
  }
  feed([...records.values()]);
});

initial.then(events => {
  for (const event of events) {
    if (!touched?.has(event.sourceUrl)) records.set(event.sourceUrl, event);
  }
  feed([...records.values()]);
}).catch(failure).finally(() => { touched = undefined; });

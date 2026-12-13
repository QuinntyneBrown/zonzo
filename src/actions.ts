import type { StoredEvent } from './events.js';
import { EventExporter, type ExportFormat } from './exporter.js';
import type { EventStorageRepository } from './storage.js';
import { announce, el } from './ui.js';

const dialog = el<HTMLDialogElement>('actions');
const scope = el<HTMLSelectElement>('scope');
const exporter = new EventExporter();

function confirmRemoval(question: string, detail: string, onConfirm: () => void) {
  const confirm = el<HTMLDialogElement>('confirm');
  el('question').textContent = question;
  el('warning').textContent = detail + ' This cannot be undone.';
  confirm.returnValue = '';
  confirm.onclose = () => {
    if (confirm.returnValue === 'yes') onConfirm();
  };
  confirm.showModal();
}

export function setupActions(repository: EventStorageRepository, onError: (error: unknown) => void) {
  let all: StoredEvent[] = [];
  let matches: StoredEvent[] = [];
  const selection = () => scope.value === 'saved' ? all.filter(event => event.isSaved) : matches;

  function update() {
    const empty = selection().length === 0;
    el<HTMLButtonElement>('json').disabled = el<HTMLButtonElement>('csv').disabled = empty;
    el<HTMLButtonElement>('unsaved').disabled = all.every(event => event.isSaved);
    el<HTMLButtonElement>('all').disabled = !all.length;
    scope.options[0].text = `Current results (${matches.length})`;
    scope.options[1].text = `All saved events (${all.filter(event => event.isSaved).length})`;
  }
  scope.onchange = update;
  el('manage').onclick = () => {
    scope.selectedIndex = 0;
    update();
    dialog.showModal();
  };
  el('close').onclick = () => dialog.close();

  function download(format: ExportFormat) {
    const list = selection();
    exporter.triggerLocalDownload(exporter.serialize(list, format), 'zonzo.' + format);
    dialog.close();
    announce(`Exported ${list.length} events.`);
  }
  el('json').onclick = () => download('json');
  el('csv').onclick = () => download('csv');
  el('unsaved').onclick = () => {
    dialog.close();
    confirmRemoval('Clear unsaved events?', 'Only bookmarked events will stay.', () => {
      repository.clearUnsaved().then(count => announce(`Cleared ${count} unsaved events.`)).catch(onError);
    });
  };
  el('all').onclick = () => {
    dialog.close();
    confirmRemoval('Clear all events?', 'This also removes your bookmarks.', () => {
      repository.clearAll().then(() => announce('All events cleared.')).catch(onError);
    });
  };
  el('prune').onclick = () => {
    confirmRemoval('Prune past events?', 'Only past events without a bookmark will be removed.', () => {
      repository.prunePastEvents().then(count => {
        el('quota').hidden = count > 0;
        announce(count ? `Removed ${count} past events. Retry your last action.` :
          'No past events to prune. Use Manage to clear unsaved events.');
      }).catch(onError);
    });
  };
  el('cards').onclick = ({ target }) => {
    if (!(target instanceof Element)) return;
    const button = target.closest('button');
    const url = button?.closest('article')?.dataset.url;
    if (!button || !url) return;
    if (button.classList.contains('save')) {
      repository.toggleBookmark(url).then(event =>
        announce(event.isSaved ? 'Event saved.' : 'Bookmark removed.')).catch(onError);
    } else {
      const title = all.find(event => event.sourceUrl === url)?.rawTitle || 'this event';
      confirmRemoval('Delete event?', `Remove “${title}” from your library.`, () => {
        repository.deleteEvent(url).then(() => announce('Event deleted.')).catch(onError);
      });
    }
  };
  return (events: StoredEvent[], results: StoredEvent[]) => {
    if (events.length < all.length) el('quota').hidden = true;
    all = events;
    matches = results;
    if (dialog.open) update();
  };
}

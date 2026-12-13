import { EventAiBatchProcessor, PromptApiAvailabilityService, PromptApiUnavailableError,
  type PromptApiCapability } from './ai.js';
import type { StoredEvent } from './events.js';
import type { EventStorageRepository } from './storage.js';
import { announce, el } from './ui.js';

export function setupProcessing(repository: EventStorageRepository, onError: (e: unknown) => void) {
  const processor = new EventAiBatchProcessor(event => repository.saveProcessed(event));
  const model = el('model');
  const progress = el<HTMLProgressElement>('progress');
  const start = el<HTMLButtonElement>('process');
  const cancel = el<HTMLButtonElement>('stop-ai');
  const service = new PromptApiAvailabilityService();
  let available: PromptApiCapability | undefined;
  let pending: StoredEvent[] = [];
  let running = false;

  function refresh() {
    if (running || !available) return;
    const { status } = available;
    const count = pending.length;
    start.hidden = !count || status === 'unavailable';
    start.textContent = status === 'downloadable' ? 'Download & run' :
      status === 'downloading' ? 'Show progress' : `Summarize (${count})`;
    const message = {
      available: 'On-device AI ready',
      downloading: 'Chrome is downloading the AI model.',
      downloadable: 'Summaries need a model download from Chrome.',
      unavailable: 'AI unavailable. You can still browse original listings.',
    }[status];
    if (model.textContent !== message) model.textContent = message;
  }

  function showProgress(label: string, value: number, max: number) {
    model.textContent = label;
    progress.max = max;
    progress.value = value;
  }

  cancel.onclick = () => processor.cancel();
  start.onclick = async () => {
    const restoreFocus = () => (start.hidden ? el('manage') : start).focus();
    running = start.hidden = true;
    cancel.hidden = progress.hidden = false;
    cancel.focus();
    announce('Processing events on this device…');
    showProgress(`Processing 0 / ${pending.length}`, 0, pending.length);
    try {
      const results = await processor.processBatch(pending,
        (done, total) => showProgress(`Processed ${done} / ${total}`, done, total),
        percent => showProgress(`Model download ${percent}%`, percent, 100));
      const failed = results.filter(event => event.processingStatus === 'ai_failed').length;
      announce(`Processed ${results.length} events.` + (failed ? ` ${failed} without summaries.` : ''));
    } catch (error) {
      if (error instanceof PromptApiUnavailableError) {
        announce('On-device AI unavailable. Your original listings are still here.');
      } else if (error instanceof DOMException && error.name === 'AbortError') {
        announce('AI cancelled. Completed summaries are saved.');
      } else {
        onError(error);
      }
    } finally {
      const focused = document.activeElement === cancel;
      progress.hidden = cancel.hidden = true;
      running = false;
      refresh();
      if (focused) restoreFocus();
      void check();
    }
  };

  async function check() {
    available = await service.checkAvailability();
    if (model.dataset.status !== available.status) {
      model.dataset.status = available.status;
      const unavailable = available.status === 'unavailable';
      for (const badge of document.querySelectorAll('article.raw .badge')) {
        badge.textContent = unavailable ? 'AI summary unavailable' : 'AI summary pending';
      }
    }
    refresh();
  }
  // Loading Chrome's model service should never delay the initial event grid.
  requestIdleCallback(() => void check(), { timeout: 500 });
  return (matches: StoredEvent[]) => {
    pending = matches.filter(event => event.processingStatus !== 'processed');
    refresh();
  };
}

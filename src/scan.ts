import { AdapterRegistry, type ScrapeResult } from './scraping.js';
import { announce, el, view } from './ui.js';

const registry = new AdapterRegistry();
const scan = el<HTMLButtonElement>('scan');
const cancel = el<HTMLButtonElement>('stop-scan');
const source = el('source');
const hint = el('hint');

function describe(result: ScrapeResult) {
  const count = result.records.length;
  const messages = [count ? `Found ${count} event${count === 1 ? '' : 's'}.` :
    'No events found. Try another date or wait for the listings to load.'];
  if (result.truncated) messages.push(`Only the first ${count} were imported.`);
  if (result.skippedCount) messages.push(`Skipped ${result.skippedCount}.`);
  return messages.join(' ');
}

export function setupScan(importEvents: (result: ScrapeResult) => Promise<void>, onError: (error: unknown) => void) {
  if (view === 'tab') {
    el('scan-bar').hidden = true;
    return;
  }

  el('scan-bar').hidden = false;
  let tab: chrome.tabs.Tab | undefined;
  let busy = false;
  async function checkPage() {
    [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const supported = !!registry.resolve(tab?.url ?? '');
    scan.disabled = busy || !supported;
    source.hidden = supported;
    el('explore').hidden = supported;
    el('instructions').textContent = supported ? 'Scan this page to collect events and save your favorites.' :
      'Visit blogTO Events, then open Zonzo from the Chrome toolbar to scan the page.';
    hint.textContent = supported ? 'Ready to scan blogTO' :
      tab?.url ? 'Unsupported page. Open ' : 'Open Zonzo from the toolbar on ';
  }
  void checkPage();
  chrome.tabs.onActivated.addListener(checkPage);
  chrome.tabs.onUpdated.addListener((id, info) => {
    if (id === tab?.id && (info.url || info.status)) void checkPage();
  });
  scan.onclick = () => {
    if (busy || !tab) return;
    const port = chrome.runtime.connect({ name: 'scan' });
    busy = scan.disabled = scan.hidden = true;
    cancel.hidden = false;
    cancel.focus();
    announce('Scanning blogTO…');
    const finish = () => {
      busy = false;
      cancel.hidden = true;
      scan.hidden = false;
      void checkPage().then(() => scan.focus());
    };
    cancel.onclick = () => {
      port.disconnect();
      announce('Scan cancelled.');
      finish();
    };
    port.onDisconnect.addListener(() => {
      announce('Connection lost. Open Zonzo again to retry.');
      finish();
    });
    port.onMessage.addListener(async (result: ScrapeResult | null) => {
      port.disconnect();
      cancel.hidden = true;
      try {
        if (!result) {
          announce('Couldn’t read this page. Reopen Zonzo on blogTO Events and try again.');
          return;
        }
        if (result.records.length) await importEvents(result);
        announce(describe(result));
      } catch (error) {
        onError(error);
      } finally {
        finish();
      }
    });
    port.postMessage({ windowId: tab.windowId, tabId: tab.id });
  };
}

import { ScrapeCoordinator } from './scraping.js';

chrome.runtime.onInstalled.addListener(() => {
  void chrome.storage.local.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' });
});

const coordinator = new ScrapeCoordinator();

// One port per run. Closing the popup or pressing Cancel interrupts the same scan.
chrome.runtime.onConnect.addListener(port => {
  if (port.name !== 'scan' || port.sender?.id !== chrome.runtime.id ||
      !port.sender.url?.startsWith(chrome.runtime.getURL('index.html?'))) {
    port.disconnect();
    return;
  }
  const controller = new AbortController();
  port.onDisconnect.addListener(() => controller.abort());
  port.onMessage.addListener(async function start({ windowId, tabId }) {
    port.onMessage.removeListener(start);
    try {
      // Never accept a URL from the caller. The tab may have navigated since opening.
      const [tab] = await chrome.tabs.query({ active: true, windowId });
      if (!tab?.url || tab.id === undefined || tab.id !== tabId) throw Error('Tab changed');
      const result = await coordinator.scrapeActiveTab(tab.id, tab.url, controller.signal);
      if (!controller.signal.aborted) port.postMessage(result);
    } catch {
      if (!controller.signal.aborted) port.postMessage(null);
    }
  });
});

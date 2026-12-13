export function el<T extends HTMLElement = HTMLElement>(id: string): T {
  return document.getElementById(id) as T;
}

export function announce(message: string) {
  el('status').textContent = message;
}

export const view = location.search === '?popup' ? 'popup' :
  location.search === '?panel' ? 'panel' : 'tab';

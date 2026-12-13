import type { Action } from './actions.ts';

const keys: Record<string, Action> = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  Escape: 'back', i: 'info', I: 'info',
};

export function listenKeyboard(handle: (action: Action) => boolean, used: () => void) {
  document.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const target = event.target as HTMLElement;
    if (target.closest('input, textarea, select, [contenteditable="true"]')) return;
    if (event.key === 'Tab' || event.key === 'Enter') used();
    const action = keys[event.key];
    if (!action) return;
    used();
    if (handle(action)) event.preventDefault();
  });
}

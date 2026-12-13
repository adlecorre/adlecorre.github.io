import type { Action, Direction } from '../input/actions.ts';
import { findNext } from './spatial.ts';
import { play } from '../fx/sound.ts';

const openModal = () =>
  document.querySelector<HTMLElement>('dialog[open], [aria-modal="true"]:not([hidden])');

const targets = () =>
  [...(openModal() ?? document).querySelectorAll<HTMLElement>('[data-nav]')]
    .filter((element) => element.getClientRects().length > 0);

function select(element: HTMLElement) {
  if (element !== document.activeElement && element.dataset.nav === 'tile') void play('hover');
  element.focus({ preventScroll: true });
  element.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

function move(direction: Direction): boolean {
  const all = targets();
  const active = document.activeElement;
  const current = all.find((element) => element === active)
    ?? all.find((element) => element.dataset.nav === 'tile' && element.parentElement === active?.closest('.cell'));
  if (!current) {
    const first = all.find((element) => element.dataset.nav === 'tile') ?? all[0];
    if (!first) return false;
    select(first);
    return true;
  }
  const others = all.filter((element) => element !== current);
  const next = others[findNext(current.getBoundingClientRect(), others.map((element) => element.getBoundingClientRect()), direction)];
  if (next) select(next);
  return true;
}

export function perform(action: Action): boolean {
  switch (action) {
    case 'back': {
      const modal = openModal();
      if (!modal || modal instanceof HTMLDialogElement) return false;
      modal.querySelector<HTMLElement>('[data-close]')?.click();
      return true;
    }
    case 'info': {
      const button = document.activeElement?.closest('.cell')?.querySelector<HTMLElement>('.tile-info');
      if (!button || openModal()) return false;
      button.click();
      return true;
    }
    default:
      return move(action);
  }
}

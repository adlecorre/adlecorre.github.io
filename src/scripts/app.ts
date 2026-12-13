import type { InputKind } from './input/actions.ts';
import { listenKeyboard } from './input/keyboard.ts';
import { perform } from './nav/controller.ts';
import { followCursor, hideCursor, showCursor } from './fx/cursor.ts';
import { resetChannel } from './fx/channel-screen.ts';
import { resetBlackout } from './fx/blackout.ts';
import { play } from './fx/sound.ts';

let input: InputKind = 'pointer';

function setInput(kind: InputKind) {
  input = kind;
  document.documentElement.dataset.input = kind;
}

document.addEventListener('focusin', (event) => {
  const element = event.target as HTMLElement;
  if (element.matches('.tile') && input !== 'pointer') showCursor(element);
  else hideCursor();
});
document.addEventListener('focusout', (event) => {
  if (!(event.relatedTarget as HTMLElement | null)?.matches('.tile')) hideCursor();
});
document.addEventListener('pointermove', (event) => {
  if (event.pointerType !== 'mouse') return;
  if (input !== 'pointer') setInput('pointer');
  const tile = (event.target as Element).closest<HTMLElement>('.tile');
  if (tile && tile !== document.activeElement) {
    tile.focus({ preventScroll: true });
    void play('hover');
  } else if (!tile) hideCursor();
});
document.addEventListener('pointerdown', () => setInput('pointer'));
addEventListener('scroll', followCursor, { passive: true, capture: true });
addEventListener('resize', followCursor);

listenKeyboard(perform, () => setInput('keyboard'));

document.documentElement.classList.add('has-cursor');
document.documentElement.dataset.input = input;
document.querySelector<HTMLElement>('.tile')?.focus({ preventScroll: true });

addEventListener('pageshow', (event) => {
  if (!event.persisted) return;
  resetBlackout();
  resetChannel();
});

import { createBackgroundRenderer, CYCLE_SECONDS, STILL_TIME, type BackgroundRenderer } from './pmd-background.ts';
import { easeOut, lin, pop, runScene } from './scene.ts';

const DROP = [0.2, 0.8] as const;
const TITLE_OUT = [2.4, 2.7] as const;
const TYPE = [0.8, 2.4] as const;
const SPIN = [2.7, 4.4] as const;
const REVEAL = 4.4;
const FADE = [7.4, 8.2] as const;
const STILL_AT = 6;

function mount(host: HTMLElement) {
  const q = <T extends Element>(selector: string) => host.querySelector<T>(selector)!;
  const canvas = q<HTMLCanvasElement>('.pmd-tile__bg');
  const fxLayer = q<HTMLElement>('.pmd-tile__fx');
  const burst = q<HTMLTemplateElement>('.pmd-tile__burst');
  const stage = q<HTMLElement>('.pmd-tile__stage');
  const titlebox = q<HTMLElement>('.pmd-tile__titlebox');
  const pill = q<HTMLElement>('.pmd-tile__pill');
  const confetti = q<HTMLElement>('.pmd-tile__confetti');
  const text = q<HTMLElement>('.pmd-tile__text');
  const strip = q<HTMLElement>('.pmd-tile__strip');
  const card = q<HTMLElement>('.pmd-tile__card');
  const question = text.dataset.text ?? '';
  const loopItems = strip.children.length - 1;
  confetti.querySelectorAll('i').forEach((piece, i) => {
    piece.style.setProperty('--x', `${(i * 37) % 100}%`);
    piece.style.setProperty('--d', `${((i * 13) % 20) / 10}s`);
    piece.style.setProperty('--s', `${1.6 + ((i * 7) % 10) / 8}s`);
    piece.style.setProperty('--h', String((i * 53) % 360));
  });
  let renderer: BackgroundRenderer | null = null;
  let revealed = false;
  const paint = runScene(host, {
    period: CYCLE_SECONDS,
    still: STILL_AT,
    render(time, elapsed) {
      text.textContent = question.slice(0, Math.floor(question.length * lin(time, ...TYPE)));
      const fade = 1 - lin(time, ...FADE);
      text.style.opacity = String(fade);
      const drop = pop(lin(time, ...DROP));
      const out = lin(time, ...TITLE_OUT);
      titlebox.style.opacity = String(lin(time, DROP[0], DROP[0] + 0.15) * (1 - out));
      titlebox.style.transform = `translateY(${(1 - drop) * -40 - out * 15}cqh)`;
      const spin = easeOut(lin(time, ...SPIN));
      stage.style.opacity = String(lin(time, SPIN[0], SPIN[0] + 0.25) * fade);
      const index = (spin * (3 * loopItems - 1)) % loopItems;
      strip.style.transform = `translateY(${(-index * 100) / strip.children.length}%)`;
      card.classList.toggle('is-final', time >= REVEAL);
      const isRevealed = time >= REVEAL && time < FADE[1];
      if (isRevealed && !revealed) fxLayer.replaceChildren(burst.content.cloneNode(true));
      if (!isRevealed && revealed) fxLayer.replaceChildren();
      revealed = isRevealed;
      fxLayer.style.opacity = String(fade);
      pill.style.transform = `scale(${pop(lin(time, REVEAL + 0.1, REVEAL + 0.55))})`;
      confetti.style.opacity = String(time >= REVEAL ? fade : 0);
      renderer?.draw(STILL_TIME + elapsed);
    },
    resize: () => renderer?.resize(),
  }, canvas);
  void createBackgroundRenderer(canvas).then((created) => {
    renderer = created;
    if (created) host.dataset.ready = 'true';
    paint();
  });
}

document.querySelectorAll<HTMLElement>('.pmd-tile').forEach(mount);

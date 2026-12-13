import { draw, tileLayout, type Layout } from './stage-curtains.ts';
import { ease, lin, runScene } from './scene.ts';

const PERIOD = 9;
const STILL_AT = 5;
const IDLE_STEP = 1 / 15;

const span = (t: number, from: number, to: number) => ease(lin(t, from, to));

function mount(host: HTMLElement) {
  const emblem = host.querySelector<HTMLElement>('.theatre__emblem');
  const word = host.querySelector<HTMLElement>('.theatre__word');
  const count = host.querySelector<HTMLElement>('.theatre__count');
  const canvas = host.querySelector('canvas');
  const g = canvas?.getContext('2d');
  if (!emblem || !word || !count || !canvas || !g) return;
  const total = Number(host.dataset.count ?? 0);
  const unit = host.dataset.unit ?? '';
  let layout: Layout;
  let image: ImageData;
  let pixels: Uint32Array;
  let drawn = -Infinity;
  runScene(host, {
    period: PERIOD,
    still: STILL_AT,
    resize() {
      layout = tileLayout(host.clientWidth, host.clientHeight);
      canvas.width = layout.w;
      canvas.height = layout.h;
      image = g.createImageData(layout.w, layout.h);
      pixels = new Uint32Array(image.data.buffer);
      drawn = -Infinity;
    },
    render(t, elapsed) {
      const show = span(t, 1.4, 2.4);
      emblem.style.opacity = String(0.22 * span(t, 1.2, 2.6));
      word.style.opacity = String(show);
      word.style.transform = `translateY(${(1 - show) * 6}%) scale(${0.94 + 0.06 * show})`;
      const n = Math.round(total * span(t, 2.2, 4.4));
      count.textContent = `${n} ${unit}${n > 1 ? 's' : ''}`;
      const openness = span(t, 0.8, 2) * (1 - span(t, 7, 8.3));
      const moving = openness > 0 && openness < 1;
      if (!moving && Math.abs(elapsed - drawn) < IDLE_STEP) return;
      drawn = elapsed;
      draw(pixels, layout, elapsed, openness);
      g.putImageData(image, 0, 0);
    },
  });
}

document.querySelectorAll<HTMLElement>('.theatre').forEach(mount);

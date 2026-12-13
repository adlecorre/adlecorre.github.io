import { motionQuery, reducedMotion } from './motion.ts';

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lin = (t: number, from: number, to: number) => clamp((t - from) / (to - from));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
export const easeOut = (x: number) => 1 - (1 - x) ** 3;
export const pop = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2);

export interface Scene {
  period: number;
  still: number;
  render(t: number, elapsed: number): void;
  resize?(): void;
}

export function runScene(host: HTMLElement, scene: Scene, sized: Element = host): () => void {
  let elapsed = 0;
  let last = 0;
  let raf = 0;
  let visible = false;
  const paint = () => {
    const still = reducedMotion();
    const t = still ? scene.still : elapsed % scene.period;
    host.dataset.still = String(still);
    scene.render(t, still ? t : elapsed);
  };
  const frame = (now: number) => {
    elapsed += Math.min(0.1, (now - last) / 1000);
    last = now;
    paint();
    raf = requestAnimationFrame(frame);
  };
  const update = () => {
    const run = visible && !document.hidden && !reducedMotion();
    host.dataset.paused = String(!run);
    if (run && !raf) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    } else if (!run && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
    if (!run) paint();
  };
  scene.resize?.();
  new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? false;
    update();
  }).observe(host);
  new ResizeObserver(() => {
    scene.resize?.();
    paint();
  }).observe(sized);
  document.addEventListener('visibilitychange', update);
  motionQuery.addEventListener('change', update);
  return paint;
}

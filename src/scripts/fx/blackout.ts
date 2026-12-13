import { gsap } from 'gsap';
import { reducedMotion } from './motion.ts';

const layer = () => document.querySelector<HTMLElement>('.blackout');

export function fadeToBlack(): Promise<void> {
  const element = layer();
  if (!element) return Promise.resolve();
  return new Promise((resolve) => {
    gsap.to(element, {
      autoAlpha: 1, duration: reducedMotion() ? 0 : 0.6, ease: 'power1.in',
      overwrite: true, onComplete: () => resolve(),
    });
  });
}

export function resetBlackout() {
  const element = layer();
  if (element) gsap.set(element, { autoAlpha: 0, overwrite: true });
}

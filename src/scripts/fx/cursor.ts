import { gsap } from 'gsap';
import { reducedMotion } from './motion.ts';

const OFFSET = 8;
let target: HTMLElement | null = null;

const frame = () => document.querySelector<HTMLElement>('.cursor');

function geometry(element: HTMLElement) {
  const box = element.querySelector<HTMLElement>('[data-cursor-box]') ?? element;
  const r = box.getBoundingClientRect();
  return { x: r.left - OFFSET, y: r.top - OFFSET, width: r.width + OFFSET * 2, height: r.height + OFFSET * 2 };
}

export function showCursor(element: HTMLElement) {
  const cursor = frame();
  if (!cursor) return;
  const fresh = !target;
  target = element;
  const to = geometry(element);
  if (fresh || reducedMotion()) gsap.set(cursor, to);
  gsap.to(cursor, { ...to, autoAlpha: 1, duration: reducedMotion() ? 0 : 0.28, ease: 'back.out(1.3)', overwrite: true });
}

export function hideCursor() {
  target = null;
  const cursor = frame();
  if (cursor) { gsap.killTweensOf(cursor); gsap.set(cursor, { autoAlpha: 0 }); }
}

export function followCursor() {
  const cursor = frame();
  if (cursor && target) { gsap.killTweensOf(cursor); gsap.set(cursor, { ...geometry(target), autoAlpha: 1 }); }
}

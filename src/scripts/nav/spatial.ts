import type { Direction } from '../input/actions.ts';

export interface Box { left: number; top: number; right: number; bottom: number }

export function findNext(from: Box, candidates: Box[], direction: Direction): number {
  const horizontal = direction === 'left' || direction === 'right';
  const sign = direction === 'right' || direction === 'down' ? 1 : -1;
  const main = (b: Box) => (horizontal ? (b.left + b.right) / 2 : (b.top + b.bottom) / 2);
  const span = (b: Box): [number, number] => (horizontal ? [b.top, b.bottom] : [b.left, b.right]);
  const middle = ([a, b]: [number, number]) => (a + b) / 2;
  let best = -1;
  let bestScore = Infinity;
  candidates.forEach((box, index) => {
    const edgeGap = {
      right: box.left - from.right, left: from.left - box.right,
      down: box.top - from.bottom, up: from.top - box.bottom,
    }[direction];
    if (edgeGap < -1 || (main(box) - main(from)) * sign <= 0) return;
    const [a1, a2] = span(from);
    const [b1, b2] = span(box);
    const apart = Math.max(0, Math.max(a1, b1) - Math.min(a2, b2));
    const score = apart * 1000 + Math.max(0, edgeGap) * 10 + Math.abs(middle(span(box)) - middle(span(from)));
    if (score < bestScore) { best = index; bestScore = score; }
  });
  return best;
}

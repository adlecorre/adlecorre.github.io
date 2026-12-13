import { clamp } from './scene.ts';

const VELVET = [
  0x2e040c, 0x420712, 0x570a18, 0x6e0f20, 0x861528, 0x9e1c31, 0xb6263b, 0xcc3848, 0xdf5562,
];
const GOLD = [0x6e4512, 0xb07a24, 0xe3b04b, 0xf7dc8a];
const OUTLINE = 0x22040a;

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - 0.5);
const DITHER = 0.7;

const rgba = (c: number) => (0xff << 24) | ((c & 0xff) << 16) | (c & 0xff00) | ((c >> 16) & 0xff);
const VELVET_PX = VELVET.map(rgba);
const GOLD_PX = GOLD.map(rgba);
const OUTLINE_PX = rgba(OUTLINE);
const SHADOW_PX = (0x70 << 24) | 0x000000;

function pick(palette: number[], light: number, x: number, y: number): number {
  const d = (BAYER[(y & 3) * 4 + (x & 3)] ?? 0) * DITHER;
  const i = clamp(Math.round(light * (palette.length - 1) + d), 0, palette.length - 1);
  return palette[i] ?? 0;
}

export interface Layout {
  px: number;
  w: number;
  h: number;
  open: number;
  valance: number;
  tie: number;
  ref: number;
  spread: number;
  waist: number;
  hem: number;
  back: number;
}

export function tileLayout(width: number, height: number): Layout {
  const px = Math.max(2, Math.round(width / 150));
  const w = Math.max(1, Math.ceil(width / px));
  const h = Math.max(1, Math.ceil(height / px));
  const open = w * 0.1;
  return {
    px, w, h, open,
    valance: h * 0.17, tie: h * 0.62, ref: Math.min(h, w * 1.4),
    spread: open * 1.5, waist: open * 0.42, hem: open * 1.2, back: open * 0.75,
  };
}

function drapeWidth(L: Layout, y: number, openness: number): number {
  const closed = L.w / 2 + 2;
  const top = L.valance * 0.4;
  const { waist } = L;
  let open: number;
  if (y < L.tie) {
    const s = clamp((y - top) / (L.tie - top), 0, 1);
    open = waist + (L.spread - waist) * (1 - s) ** 1.5;
  } else {
    const s = clamp((y - L.tie) / (L.h - L.tie), 0, 1);
    open = waist + (L.hem - waist) * (1 - (1 - s) ** 2);
  }
  return closed + (open - closed) * openness;
}

export function draw(buf: Uint32Array, L: Layout, t: number, openness: number) {
  const { w, h, tie, ref } = L;
  buf.fill(0);
  const col = (side: 0 | 1, i: number) => (side === 0 ? i : w - 1 - i);
  const inside = (x: number) => x >= 0 && x < w;
  const gust = 0.65 + 0.35 * Math.sin(t * 0.23) * Math.sin(t * 0.071 + 1);
  const top = Math.floor(L.valance * 0.4);
  const tiedFolds = clamp(L.spread / 14, 2.5, 4);
  const folds = tiedFolds + (9 - tiedFolds) * (1 - openness);
  const tied = clamp((openness - 0.88) / 0.12, 0, 1);
  const back = L.back * openness;
  for (let y = top; y < h; y++) {
    for (const side of [0, 1] as const) {
      for (let i = 0; i < back; i++) {
        const fold = 0.5 + 0.5 * Math.cos((2 * Math.PI * i) / 11 + side);
        const x = col(side, i);
        if (!inside(x)) continue;
        buf[y * w + x] = pick(VELVET_PX, 0.02 + 0.24 * fold * (1 - 0.3 * (y / h)), x, y);
      }
    }
  }
  for (let y = top; y < h; y++) {
    const v = y / h;
    const vr = y / ref;
    const below = clamp((y - tie) / (h - tie), 0, 1);
    const free = openness * (0.15 + below) + (1 - openness) * v ** 1.4;
    const pinch = 1 - 0.4 * tied * Math.exp(-(((y - tie) / (ref * 0.05)) ** 2));
    const under = 1 - 0.4 * Math.max(0, 1 - (y - L.valance) / (ref * 0.12));
    const shade = pinch * under * (1 - 0.25 * v * v);
    for (const side of [0, 1] as const) {
      const ph = side * 2.1;
      const wave =
        gust *
        (0.6 + 3 * free) *
        (Math.sin(2 * Math.PI * (t * 0.31 + vr * 1.25) + ph) +
          0.45 * Math.sin(2 * Math.PI * (t * 0.17 - vr * 2.6) + ph * 1.7));
      const width = drapeWidth(L, y, openness) + wave;
      const edge = Math.round(width);
      const sway = free * 0.25 * Math.sin(2 * Math.PI * (t * 0.27 + vr * 1.1) + ph);
      for (let i = 0; i < edge && i < w; i++) {
        const u = i / width;
        const fold = 0.5 + 0.5 * Math.cos(2 * Math.PI * (u * folds + sway));
        const light = (0.08 + 0.85 * fold ** 1.4) * shade;
        const rim = 1 - 0.3 * clamp(1 - (edge - i) / 3, 0, 1);
        const x = col(side, i);
        if (!inside(x)) continue;
        let c: number;
        if (i === edge - 1) c = OUTLINE_PX;
        else if (i === edge - 2) c = pick(GOLD_PX, 0.5 + 0.4 * fold, x, y);
        else c = pick(VELVET_PX, light * rim + 0.06, x, y);
        buf[y * w + x] = c;
      }
      for (let k = 0; k < 2 && edge > 0; k++) {
        const i = edge + k;
        if (i >= w / 2) break;
        const x = col(side, i);
        if (inside(x) && buf[y * w + x] === 0) buf[y * w + x] = SHADOW_PX;
      }
    }
  }
  if (tied > 0) {
    const tassel = Math.max(9, Math.round(ref * 0.075));
    const sag = Math.max(3, Math.round(ref * 0.03));
    for (const side of [0, 1] as const) {
      const span = Math.round(drapeWidth(L, tie, openness));
      const sway = Math.round(0.8 * Math.sin(t * 1.3 + side));
      const drop = (i: number) => {
        const u = clamp(i / Math.max(1, span), 0, 1);
        return Math.round(sag * (0.55 * u + 0.45 * Math.sin(Math.PI * u)));
      };
      for (let i = 0; i <= span + 1 && i < w; i++) {
        const x = col(side, i);
        if (!inside(x)) continue;
        const base = Math.round(tie) + drop(i);
        for (let dy = -3; dy <= 1; dy++) {
          const y = base + dy;
          if (y < 0 || y >= h) continue;
          const twist = ((i + dy * 2 + 8) % 4) / 3;
          buf[y * w + x] =
            dy === -3 || dy === 1 ? OUTLINE_PX : pick(GOLD_PX, 0.35 + 0.6 * twist * tied, x, y);
        }
      }
      const knot = Math.round(tie) + drop(span);
      for (let k = 0; k < tassel; k++) {
        const y = knot + 2 + k;
        const half = k < 3 ? 1 + (k === 1 ? 1 : 0) : Math.min(4, 1 + Math.floor((k - 3) / 2));
        for (let d = -half - 1; d <= half + 1; d++) {
          const i = span + d + (k > 2 ? sway : 0);
          if (i < 0 || i >= w / 2 || y >= h) continue;
          const x = col(side, i);
          if (!inside(x)) continue;
          const edgePx = Math.abs(d) === half + 1;
          buf[y * w + x] = edgePx
            ? OUTLINE_PX
            : pick(GOLD_PX, k < 3 ? 0.95 - 0.2 * k : 0.3 + 0.55 * ((d + 8) & 1), x, y);
        }
      }
    }
  }
  const V = L.valance;
  const S = w / Math.max(2, Math.round(w / 220));
  const rows = [
    { offset: S / 2, junction: 0.45 * V, dip: 0.55 * V, dark: 0.6, front: false },
    { offset: 0, junction: 0.28 * V, dip: 0.7 * V, dark: 1, front: true },
  ];
  for (const row of rows) {
    for (let x = 0; x < w; x++) {
      const p = (x - row.offset) / S;
      const s = p - Math.floor(p);
      const arc = Math.sin(Math.PI * s);
      const bottom = row.junction + row.dip * arc + 0.5 * Math.sin(2 * Math.PI * (t * 0.4 + x / 90));
      const gather = 0.4 + 0.6 * arc ** 0.6;
      for (let y = 0; y < bottom && y < h; y++) {
        const vv = y / bottom;
        const band = 0.5 + 0.5 * Math.cos(2 * Math.PI * (vv * 2.6 - 0.1));
        let c: number;
        if (y >= bottom - 1) c = OUTLINE_PX;
        else if (row.front && y >= bottom - 3) c = pick(GOLD_PX, 0.45 + 0.45 * band, x, y);
        else c = pick(VELVET_PX, (0.1 + 0.8 * band ** 1.3) * gather * row.dark * (0.6 + 0.4 * vv) + 0.05, x, y);
        buf[y * w + x] = c;
      }
      const end = Math.ceil(bottom);
      if (row.front) {
        for (let y = Math.max(0, end); y < end + 3 && y < h; y++) {
          buf[y * w + x] = (x & 1) === 0 ? pick(GOLD_PX, 0.75 - 0.2 * (y - end), x, y) : SHADOW_PX;
        }
        for (let y = Math.max(0, end + 3); y < end + 5 && y < h; y++) {
          if (buf[y * w + x] === 0) buf[y * w + x] = SHADOW_PX;
        }
      }
    }
  }
  const r = Math.max(2, Math.round(V * 0.09));
  for (let cx = 0; cx <= w + S; cx += S) {
    const cy = Math.round(0.28 * V);
    for (let dy = -r - 1; dy <= r + 1; dy++) {
      for (let dx = -r - 1; dx <= r + 1; dx++) {
        const x = Math.round(cx) + dx;
        const y = cy + dy;
        if (x < 0 || x >= w || y < 0 || y >= h) continue;
        const d = Math.hypot(dx, dy);
        if (d > r + 0.8) continue;
        buf[y * w + x] =
          d > r - 0.2 ? OUTLINE_PX : pick(GOLD_PX, 0.95 - 0.6 * ((dx + dy + r) / (2 * r)), x, y);
      }
    }
  }
}

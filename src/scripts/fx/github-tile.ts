import { ease, lin, mix, pop, runScene } from './scene.ts';

const PERIOD = 8;
const STILL_AT = 5;
const PILL_SCALE = 1.15;
const MAIN = '#656c76';
const BLUE = '#4493f8';
const PURPLE = '#ab7df8';
const BRANCHES = [
  { from: 0.08, to: 0.52, lane: 0.2, color: PURPLE },
  { from: 0.46, to: 0.9, lane: 0.8, color: BLUE },
  { from: 0.62, to: 0.84, lane: 0.2, color: PURPLE },
];

interface Box { x: number; y: number; w: number; h: number }

const lerpBox = (a: Box, b: Box, k: number): Box =>
  ({ x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), w: mix(a.w, b.w, k), h: mix(a.h, b.h, k) });
const grow = (b: Box, k: number): Box =>
  ({ x: b.x + (b.w * (1 - k)) / 2, y: b.y + (b.h * (1 - k)) / 2, w: b.w * k, h: b.h * k });

function mount(host: HTMLElement) {
  const q = <T extends Element>(selector: string) => host.querySelector<T>(selector)!;
  const grid = q<HTMLCanvasElement>('.gh-grid');
  const g = grid.getContext('2d')!;
  const avatar = q<HTMLElement>('.gh-avatar');
  const badge = q<HTMLElement>('.gh-badge');
  const login = q<HTMLElement>('.gh-login');
  const pill = q<HTMLElement>('.gh-pill');
  const pillMark = q<SVGElement>('.gh-pill svg');
  const url = q<HTMLElement>('.gh-url');
  const hostText = q<HTMLElement>('.gh-url .host');
  const pathText = q<HTMLElement>('.gh-url .path');
  const caret = q<HTMLElement>('.gh-caret');
  const profile = q<HTMLElement>('.gh-profile');
  const fly = q<HTMLElement>('.gh-fly');
  const hostName = url.dataset.host ?? '';
  const address = hostName + (url.dataset.path ?? '');
  let W = 0;
  let H = 0;
  let icon = false;
  let pillShift = { x: 0, y: 0 };
  let flyFrom: Box = { x: 0, y: 0, w: 0, h: 0 };
  let flyTo: Box = flyFrom;
  const rectOf = (el: Element, base: DOMRect): Box => {
    const r = el.getBoundingClientRect();
    return { x: r.left - base.left, y: r.top - base.top, w: r.width, h: r.height };
  };
  const measure = () => {
    for (const el of [pill, avatar, login, badge]) el.style.transform = '';
    const base = host.getBoundingClientRect();
    W = base.width;
    H = base.height;
    icon = W / H < 1.4;
    const big = H * (icon ? 0.5 : 0.42);
    flyFrom = { x: (W - big) / 2, y: (H - big) / 2, w: big, h: big };
    if (icon) {
      flyTo = rectOf(badge.querySelector('svg')!, base);
    } else {
      const p = rectOf(pill, base);
      const m = rectOf(pillMark, base);
      const center = { x: p.x + p.w / 2, y: p.y + p.h / 2 };
      pillShift = { x: W / 2 - center.x, y: H / 2 - center.y };
      flyTo = {
        x: W / 2 + (m.x - center.x) * PILL_SCALE, y: H / 2 + (m.y - center.y) * PILL_SCALE,
        w: m.w * PILL_SCALE, h: m.h * PILL_SCALE,
      };
    }
    const dpr = Math.min(2, devicePixelRatio || 1);
    grid.width = Math.round(W * dpr);
    grid.height = Math.round(H * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  const node = (x: number, y: number, radius: number, color: string) => {
    g.beginPath();
    g.arc(x, y, radius, 0, 2 * Math.PI);
    g.fillStyle = '#0d1117';
    g.fill();
    g.strokeStyle = color;
    g.stroke();
  };
  const drawGraph = (t: number) => {
    const shift = (t / PERIOD) * W;
    const mainY = H * 0.5;
    const dot = Math.max(2.5, H * 0.028);
    const bend = H * 0.22;
    g.clearRect(0, 0, W, H);
    g.globalAlpha = 0.5;
    g.lineWidth = Math.max(1.5, H * 0.012);
    g.lineCap = 'round';
    for (const copy of [0, 1]) {
      const ox = copy * W - shift;
      for (const b of BRANCHES) {
        const x0 = ox + b.from * W;
        const x1 = ox + b.to * W;
        const y = H * b.lane;
        g.strokeStyle = b.color;
        g.beginPath();
        g.moveTo(x0, mainY);
        g.bezierCurveTo(x0 + bend * 0.6, mainY, x0 + bend * 0.4, y, x0 + bend, y);
        g.lineTo(x1 - bend, y);
        g.bezierCurveTo(x1 - bend * 0.4, y, x1 - bend * 0.6, mainY, x1, mainY);
        g.stroke();
        const n = Math.max(1, Math.round((x1 - x0 - 2 * bend) / (W * 0.12)));
        for (let k = 0; k < n; k++) node(mix(x0 + bend, x1 - bend, (k + 0.5) / n), y, dot, b.color);
      }
    }
    g.strokeStyle = MAIN;
    g.beginPath();
    g.moveTo(0, mainY);
    g.lineTo(W, mainY);
    g.stroke();
    for (const copy of [0, 1]) {
      const ox = copy * W - shift;
      for (let k = 0; k < 6; k++) node(ox + ((k + 0.25) / 6) * W, mainY, dot, MAIN);
      for (const b of BRANCHES) node(ox + b.to * W, mainY, dot, b.color);
    }
    g.globalAlpha = 1;
    const shade = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * 0.55);
    shade.addColorStop(0, 'rgb(13 17 23 / .8)');
    shade.addColorStop(1, 'rgb(13 17 23 / 0)');
    g.fillStyle = shade;
    g.fillRect(0, 0, W, H);
  };
  const place = (el: HTMLElement, b: Box, opacity: number) => {
    el.style.transform = `translate(${b.x}px, ${b.y}px)`;
    el.style.width = `${b.w}px`;
    el.style.height = `${b.h}px`;
    el.style.opacity = String(opacity);
  };
  const scene = (t: number, elapsed: number) => {
    const fade = 1 - lin(t, 7.0, 7.6);
    profile.style.opacity = String(fade);
    const appear = pop(lin(t, 0.3, 0.9));
    const avatarIn = pop(lin(t, icon ? 3.2 : 3.4, icon ? 3.8 : 4.0));
    avatar.style.opacity = String(lin(t, icon ? 3.2 : 3.4, icon ? 3.5 : 3.7));
    avatar.style.transform = `scale(${mix(0.6, 1, avatarIn)})`;
    if (icon) {
      const land = ease(lin(t, 3.2, 4.0));
      const landed = t >= 4.0;
      place(fly, land > 0 ? lerpBox(flyFrom, flyTo, land) : grow(flyFrom, appear), landed ? 0 : lin(t, 0.3, 0.5) * fade);
      badge.style.opacity = landed ? '1' : '0';
      return;
    }
    const land = ease(lin(t, 1.0, 1.6));
    const landed = t >= 1.6;
    place(fly, land > 0 ? lerpBox(flyFrom, flyTo, land) : grow(flyFrom, appear), landed ? 0 : lin(t, 0.3, 0.5) * fade);
    const move = ease(lin(t, 3.2, 4.0));
    pill.style.opacity = String(lin(t, 1.1, 1.6));
    pill.style.transform =
      `translate(${pillShift.x * (1 - move)}px, ${pillShift.y * (1 - move)}px) scale(${mix(PILL_SCALE, 1, move)})`;
    pillMark.style.opacity = landed ? '1' : '0';
    const n = Math.floor(address.length * lin(t, 1.7, 3.0));
    hostText.textContent = address.slice(0, Math.min(n, hostName.length));
    pathText.textContent = address.slice(hostName.length, Math.max(n, hostName.length));
    const typing = t >= 1.7 && t < 3.0;
    const blink = Math.floor(elapsed / 0.53) % 2 === 0;
    caret.style.opacity = t < 1.6 || t >= 3.4 ? '0' : typing || blink ? '1' : '0';
    const shown = ease(lin(t, 3.6, 4.1));
    login.style.opacity = String(shown);
    login.style.transform = `translateY(${(1 - shown) * 30}%)`;
  };
  const paint = runScene(host, {
    period: PERIOD,
    still: STILL_AT,
    resize: measure,
    render(t, elapsed) {
      scene(t, elapsed);
      drawGraph(t);
    },
  });
  void document.fonts.ready.then(() => {
    measure();
    paint();
  });
}

document.querySelectorAll<HTMLElement>('.gh-tile').forEach(mount);

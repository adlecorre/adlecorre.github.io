import { gsap } from 'gsap';
import { reducedMotion } from './motion.ts';
import { hideCursor } from './cursor.ts';
import { fadeToBlack } from './blackout.ts';
import { play } from './sound.ts';

const GROW = 0.5;
const CHROME = 0.3;
const BAR = 20;
const CRT = { x: 0.1, y: 0.085 };

interface Opened {
  tile: HTMLAnchorElement;
  face: HTMLElement;
  placeholder: HTMLElement;
  portal: HTMLElement;
  inert: HTMLElement[];
  shape: Record<'--rx' | '--ry' | '--bar' | '--title-size', string>;
  border: string;
}

let opened: Opened | null = null;
let busy = false;
let launching = false;

const screen = () => document.querySelector<HTMLElement>('.channel-screen');
const part = <T extends HTMLElement>(root: HTMLElement, selector: string) => root.querySelector<T>(selector)!;

function copyData(from: Element, to: HTMLElement) {
  for (const { name, value } of from.attributes) {
    if (name !== 'data-nav' && name.startsWith('data-')) to.setAttribute(name, value);
  }
}

function destination(link: HTMLAnchorElement) {
  const url = new URL(link.href);
  return `${url.host}${url.pathname}`.replace(/\/$/, '');
}

function fill(root: HTMLElement, tile: HTMLAnchorElement) {
  const wip = tile.hasAttribute('data-wip');
  const start = part<HTMLAnchorElement>(root, '.screen-start');
  if (wip) {
    start.removeAttribute('href');
    start.removeAttribute('data-nav');
    start.setAttribute('aria-disabled', 'true');
  } else {
    start.href = tile.href;
    start.dataset.nav = 'screen';
    start.removeAttribute('aria-disabled');
  }
  root.toggleAttribute('data-wip', wip);
  part(root, '.screen-title').textContent = tile.querySelector('.title')?.textContent ?? '';
  part(root, '.screen-dest').textContent = wip ? 'Chaîne en construction' : destination(tile);
}

const titleSize = () => Math.min(96, Math.max(40, innerWidth * 0.07));

function screenShape(panel: DOMRect) {
  const side = Math.min(panel.width, panel.height);
  return { '--rx': `${side * CRT.x}px`, '--ry': `${side * CRT.y}px`, '--bar': `${BAR}%` };
}

function tileShape(face: HTMLElement) {
  const radius = getComputedStyle(face).borderTopLeftRadius;
  return { '--rx': radius, '--ry': radius, '--bar': '0%' };
}

export async function openChannel(tile: HTMLAnchorElement) {
  const root = screen();
  const face = tile.querySelector<HTMLElement>('.face');
  if (!root || !face || opened || busy) return;
  busy = true;
  play('click');
  play('open');
  hideCursor();
  fill(root, tile);
  const from = face.getBoundingClientRect();
  const shape = { ...tileShape(face), '--title-size': getComputedStyle(face.querySelector('.title') ?? face).fontSize };
  const border = getComputedStyle(face).borderTopWidth;
  const portal = document.createElement('div');
  const cell = tile.closest('li');
  if (cell) copyData(cell, portal);
  portal.className = 'screen-portal';
  const inner = document.createElement('div');
  copyData(tile, inner);
  inner.className = 'screen-portal-tile';
  portal.append(inner);
  const placeholder = document.createElement('span');
  Object.assign(placeholder.style, { display: 'block', width: `${from.width}px`, height: `${from.height}px` });
  face.replaceWith(placeholder);
  inner.append(face);
  part(root, '.screen-media').append(portal);
  const inert = [...document.querySelectorAll<HTMLElement>('body > main, body > footer')];
  inert.forEach((element) => { element.inert = true; });
  opened = { tile, face, placeholder, portal, inert, shape, border };
  root.hidden = false;
  part(root, root.hasAttribute('data-wip') ? '.screen-menu' : '.screen-start').focus({ preventScroll: true });
  const panel = part(root, '.screen-panel');
  const to = panel.getBoundingClientRect();
  const title = { '--title-size': `${titleSize()}px` };
  if (reducedMotion()) {
    gsap.set(portal, title);
    gsap.set(face, { borderWidth: 0 });
    busy = false;
    return;
  }
  await gsap.timeline({ defaults: { duration: GROW, ease: 'power3.inOut' } })
    .fromTo(panel, {
      x: from.left - to.left, y: from.top - to.top, width: from.width, height: from.height, ...shape,
    }, {
      x: 0, y: 0, width: to.width, height: to.height, ...screenShape(to),
      clearProps: 'transform,width,height,--bar',
    }, 0)
    .fromTo(portal, { '--title-size': shape['--title-size'] }, title, 0)
    .fromTo(face, { borderWidth: border }, { borderWidth: 0 }, 0)
    .fromTo(part(root, '.screen-backdrop'), { autoAlpha: 0 }, { autoAlpha: 1, ease: 'power1.out' }, 0)
    .fromTo(part(root, '.screen-bar-content'), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: CHROME, ease: 'power2.out' }, GROW - CHROME / 2)
    .then();
  busy = false;
}

export async function closeChannel(instant = false) {
  const root = screen();
  if (!root || !opened || busy) return;
  const { tile, face, placeholder, portal, inert, shape, border } = opened;
  busy = true;
  if (!instant && !reducedMotion()) {
    const panel = part(root, '.screen-panel');
    const from = panel.getBoundingClientRect();
    const to = placeholder.getBoundingClientRect();
    await gsap.timeline({ defaults: { duration: GROW, ease: 'power3.inOut' } })
      .to(part(root, '.screen-bar-content'), { opacity: 0, duration: CHROME / 2, ease: 'power1.in' }, 0)
      .fromTo(panel, { width: from.width, height: from.height, ...screenShape(from) }, {
        x: to.left - from.left, y: to.top - from.top, width: to.width, height: to.height,
        '--rx': shape['--rx'], '--ry': shape['--ry'], '--bar': '0%',
      }, 0)
      .to(portal, { '--title-size': shape['--title-size'] }, 0)
      .to(face, { borderWidth: border }, 0)
      .to(part(root, '.screen-backdrop'), { autoAlpha: 0, ease: 'power1.in' }, 0)
      .then();
  }
  placeholder.replaceWith(face);
  portal.remove();
  root.hidden = true;
  gsap.set([part(root, '.screen-panel'), part(root, '.screen-backdrop'), part(root, '.screen-bar-content')], { clearProps: 'all' });
  gsap.set(face, { clearProps: 'borderWidth' });
  inert.forEach((element) => { element.inert = false; });
  opened = null;
  busy = false;
  tile.focus({ preventScroll: true });
}

export function resetChannel() {
  launching = false;
  void closeChannel(true);
}

const plainClick = (event: MouseEvent) =>
  !event.defaultPrevented && event.button === 0
  && !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);

document.addEventListener('click', (event) => {
  if (!plainClick(event)) return;
  const target = event.target as Element;
  const tile = target.closest<HTMLAnchorElement>('a.tile');
  if (tile && screen()) {
    event.preventDefault();
    void openChannel(tile);
    return;
  }
  if (target.closest('.screen-menu')) {
    void closeChannel();
    return;
  }
  const start = target.closest<HTMLAnchorElement>('a.screen-start[href]');
  if (start) {
    event.preventDefault();
    if (launching) return;
    launching = true;
    void Promise.all([fadeToBlack(), play('start')]).then(() => location.assign(start.href));
  }
}, { capture: true });

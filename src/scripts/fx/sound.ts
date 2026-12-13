const SOUNDS = {
  welcome: '/sounds/welcome.wav',
  hover: '/sounds/hover.wav',
  open: '/sounds/channel-open.wav',
  close: '/sounds/channel-close.wav',
  click: '/sounds/button.wav',
  start: '/sounds/start.wav',
} as const;

export type Sound = keyof typeof SOUNDS;

const STORAGE_KEY = 'sound';
const WELCOME_KEY = 'welcomed';
const VOLUME = 0.04;
const LEVELS: Partial<Record<Sound, number>> = { hover: 0.25 };
const MAX_WAIT = 3000;
const OVERRIDES_WELCOME: ReadonlySet<Sound> = new Set(['open', 'start']);

let context: AudioContext | null = null;
const buffers = new Map<Sound, Promise<AudioBuffer | null>>();
let welcomePending = false;

const isSound = (name: string | undefined): name is Sound => !!name && name in SOUNDS;

function read(storage: Storage, key: string): string | null {
  try { return storage.getItem(key); } catch { return null; }
}

function write(storage: Storage, key: string, value: string) {
  try { storage.setItem(key, value); } catch { }
}

export const soundOn = () => read(localStorage, STORAGE_KEY) !== 'off';

export function syncSound() {
  document.documentElement.dataset.sound = soundOn() ? 'on' : 'off';
}

function audio(): AudioContext {
  context ??= new AudioContext();
  if (context.state === 'suspended') void context.resume();
  return context;
}

function load(name: Sound): Promise<AudioBuffer | null> {
  let buffer = buffers.get(name);
  if (!buffer) {
    buffer = fetch(SOUNDS[name])
      .then((response) => (response.ok ? response.arrayBuffer() : Promise.reject(new Error(response.statusText))))
      .then((data) => audio().decodeAudioData(data))
      .catch(() => null);
    buffers.set(name, buffer);
  }
  return buffer;
}

function warm() {
  if (!soundOn()) return;
  audio();
  (Object.keys(SOUNDS) as Sound[]).forEach((name) => void load(name));
}

export function setSound(on: boolean) {
  write(localStorage, STORAGE_KEY, on ? 'on' : 'off');
  syncSound();
  if (on) warm();
}

export function play(name: Sound): Promise<void> {
  if (OVERRIDES_WELCOME.has(name)) welcomePending = false;
  if (!soundOn() || navigator.userActivation?.hasBeenActive === false) return Promise.resolve();
  const output = audio();
  const ended = load(name).then((buffer) => new Promise<void>((resolve) => {
    if (!buffer) return resolve();
    const source = output.createBufferSource();
    const gain = output.createGain();
    source.buffer = buffer;
    gain.gain.value = VOLUME * (LEVELS[name] ?? 1);
    source.connect(gain).connect(output.destination);
    source.onended = () => resolve();
    source.start();
  }));
  return Promise.race([ended, new Promise<void>((resolve) => setTimeout(resolve, MAX_WAIT))]);
}

function welcome() {
  if (read(sessionStorage, WELCOME_KEY)) return;
  write(sessionStorage, WELCOME_KEY, '1');
  welcomePending = true;
  setTimeout(() => {
    if (!welcomePending) return;
    welcomePending = false;
    void play('welcome');
  });
}

for (const type of ['pointerdown', 'keydown'] as const) {
  addEventListener(type, warm, { once: true, capture: true, passive: true });
}
for (const type of ['click', 'keydown'] as const) {
  addEventListener(type, welcome, { once: true, capture: true, passive: true });
}

document.addEventListener('click', (event) => {
  const name = (event.target as Element).closest<HTMLElement>('[data-sound]')?.dataset.sound;
  if (isSound(name)) void play(name);
});

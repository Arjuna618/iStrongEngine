import { isTouchScreen } from './device';
import { motionOff } from '../components/kit/presence';

export const LOAD_IN_MS = 150;
export const LOAD_OUT_MS = 120;
export const STEADY_GAP_MS = 100;
export const STEADY_FRAMES = 3;
export const READY_CAP_MS = 6000;
export const HOLD_CAP_MS = 30000;
const PAINT_CAP_MS = 600;
const PAINT_CAP_FRAMES = 5;

export interface LoadingView { title: string; tip: string }

export const LOADING_TIPS: readonly { text: string; keys?: true }[] = [
  { text: 'Tip: Kill players and polygons to get more score.' },
  { text: 'Tip: Press T to see every class in the class tree.', keys: true },
  { text: 'Tip: Press Enter to chat.', keys: true },
  { text: 'Tip: You can change the size of the interface in App Settings.' },
  { text: 'Tip: You can play the game in light or dark mode, in App Settings.' },
  { text: 'Tip: If the game runs slowly, try a lower Render Quality in App Settings.' },
];

export function loadingTips(touch: boolean): readonly string[] {
  return LOADING_TIPS.filter(t => !(touch && t.keys)).map(t => t.text);
}

let _tipAt = -1;
function nextTip(touch: boolean): string {
  const list = loadingTips(touch);
  if (_tipAt < 0) {
    let r = Date.now();
    try { const a = new Uint32Array(1); crypto.getRandomValues(a); r = a[0]; } catch { }
    _tipAt = r % list.length;
  } else _tipAt = (_tipAt + 1) % list.length;
  return list[_tipAt % list.length];
}

let _view: LoadingView | null = null;
let _leaving = false;
let _gen = 0;
let _paintAt = 0;
let _holdTimer = 0;
let _drawn = false;
let _busy: (() => boolean) | null = null;
const busyNow = (): boolean => _busy !== null && _busy();
const _subs = new Set<() => void>();
const notify = (): void => { for (const f of _subs) f(); };

export function subscribeLoading(f: () => void): () => void { _subs.add(f); return () => { _subs.delete(f); }; }
export function loadingView(): LoadingView | null { return _view; }
export function loadingLeaving(): boolean { return _leaving; }
export function loadingDrawn(): boolean { return _view !== null && !_leaving && _drawn; }

const raf = (f: (t: number) => void): void => { if (typeof requestAnimationFrame === 'function') requestAnimationFrame(f); else setTimeout(() => f(performance.now()), 16); };

export function showLoading(view?: Partial<LoadingView>, busy: (() => boolean) | null = null): Promise<void> {
  const gen = ++_gen;
  const was = loadingDrawn();
  if (_view === null) _paintAt = 0;
  else if (_leaving) _paintAt = performance.now();
  _busy = busy;
  _drawn = was;
  _view = { title: view?.title ?? 'Loading...', tip: view?.tip ?? nextTip(isTouchScreen()) };
  _leaving = false;
  if (_holdTimer) window.clearTimeout(_holdTimer);
  const hold = (): void => { _holdTimer = window.setTimeout(() => { if (gen !== _gen) return; if (busyNow()) hold(); else hideLoading(); }, HOLD_CAP_MS); };
  hold();
  notify();
  return new Promise<void>(resolve => {
    let done = false;
    const go = (): void => { if (done) return; done = true; if (gen === _gen) _drawn = true; resolve(); };
    if (was) { go(); return; }
    const fade = motionOff() ? 0 : LOAD_IN_MS;
    let seen = 0;
    const t0 = performance.now();
    const wait = (): void => {
      if (gen !== _gen) { go(); return; }
      const now = performance.now();
      seen++;
      if ((_paintAt > 0 && now - _paintAt >= fade) || (now - t0 >= PAINT_CAP_MS + fade && seen >= PAINT_CAP_FRAMES)) { go(); return; }
      raf(wait);
    };
    raf(wait);
  });
}

let _making: () => boolean = () => false;
export function loadingMakes(f: () => boolean): void { _making = f; }

export function loadingPainted(): void { _paintAt = performance.now(); }

export function coverLoading(busy: () => boolean): void { void showLoading(_view !== null && !_leaving ? _view : undefined, busy); }

export interface RespawnMatch { tripRuns(): boolean; respawnPlayer(): void; state: { playerDead: boolean } }
export const RESPAWN_ASK_MS = 5000;
export function respawnCovered(match: RespawnMatch): void {
  let over = false;
  void showLoading(undefined, () => !over || match.tripRuns()).then(() => {
    try { match.respawnPlayer(); } catch (err) { over = true; hideLoading(); throw err; }
    const t0 = performance.now();
    const look = (): void => {
      if (match.tripRuns()) { over = true; return; }
      if (!match.state.playerDead) { over = true; loadingReady(); return; }
      if (performance.now() - t0 > RESPAWN_ASK_MS) { over = true; hideLoading(); return; }
      raf(look);
    };
    look();
  });
}

export function loadingReady(): void {
  if (_view === null || _leaving || busyNow()) return;
  const gen = _gen;
  const t0 = performance.now();
  let last = 0, steady = 0, seen = 0;
  const step = (t: number): void => {
    if (gen !== _gen || _view === null || _leaving) return;
    seen++;
    if (last > 0) { if (t - last <= STEADY_GAP_MS) steady++; else steady = 0; }
    last = t;
    if ((steady >= STEADY_FRAMES && !_making()) || (performance.now() - t0 >= READY_CAP_MS && seen > STEADY_FRAMES)) { leave(gen); return; }
    raf(step);
  };
  raf(step);
}

function leave(gen: number): void {
  if (gen !== _gen || _view === null) return;
  if (_holdTimer) { window.clearTimeout(_holdTimer); _holdTimer = 0; }
  _leaving = true;
  notify();
  window.setTimeout(() => { if (gen !== _gen) return; _view = null; _leaving = false; notify(); }, motionOff() ? 0 : LOAD_OUT_MS);
}

export function hideLoading(): void {
  if (_view === null) return;
  leave(_gen);
}

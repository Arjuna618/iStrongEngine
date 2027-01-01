const STORAGE_KEY = 'istrong_view_3d_on';

function kept(key: string): string | null { try { return localStorage.getItem(key); } catch { return null; } }
const _page = typeof window !== 'undefined' && typeof document !== 'undefined' && !('WorkerGlobalScope' in globalThis);
let _on = _page && kept(STORAGE_KEY) !== '0';

const _listeners = new Set<() => void>();

export function getView3D(): boolean { return _on; }

export function setView3D(on: boolean): void {
  if (_on === on) return;
  _on = on;
  try { localStorage.setItem(STORAGE_KEY, on ? '1' : '0'); } catch { }
  for (const fn of _listeners) fn();
}

const WEAK_KEY = 'istrong_view_3d_weak';
export function weakFor3D(weak: boolean): void {
  try { if (weak) localStorage.setItem(WEAK_KEY, '1'); else localStorage.removeItem(WEAK_KEY); } catch { }
  if (weak && _on && kept(STORAGE_KEY) === null) { _on = false; for (const fn of _listeners) fn(); }
}

let _eye = 0;
export function getEye3D(): number { return _eye; }
export function nextEye3D(): void { _eye = (_eye + 1) % 3; }

const TOLD_KEY = 'istrong_view_3d_told';
let _told = !_page || kept(TOLD_KEY) === '1';
export function view3DTold(): boolean { return _told; }
export function setView3DTold(): void { if (_told) return; _told = true; try { localStorage.setItem(TOLD_KEY, '1'); } catch { } for (const fn of _listeners) fn(); }
export function view3DWordDue(): boolean { return !_told && _on && canView3D(); }

const MOUSE_KEY = 'istrong_view_3d_mouse';
export const MOUSE_3D_MIN = 25, MOUSE_3D_MAX = 400;
const _pct = (v: number): number => (v >= MOUSE_3D_MIN && v <= MOUSE_3D_MAX ? Math.round(v) : 100);
let _mouse = _page ? _pct(Number(kept(MOUSE_KEY) ?? 100)) : 100;
export function getMouse3D(): number { return _mouse; }
export function setMouse3D(v: number): void {
  v = _pct(Math.min(MOUSE_3D_MAX, Math.max(MOUSE_3D_MIN, v)));
  if (v === _mouse) return;
  _mouse = v;
  try { localStorage.setItem(MOUSE_KEY, String(v)); } catch { }
  for (const fn of _listeners) fn();
}

export function subscribeView3D(fn: () => void): () => void {
  _listeners.add(fn);
  return () => { _listeners.delete(fn); };
}

export interface Signs {
  x: number; y: number; k: number; s: number;
  readonly own: number;
  at(x: number, y: number, z: number): void;
  foot(x: number, y: number, r: number, flat: number): number;
  veil(x: number, y: number, signX: number, signY: number, half: number): number;
}
export function signLift(k: number, r: number): number { return (k - 1) * r; }
let _signs: Signs | null = null;
export function signs3D(): Signs | null { return _signs; }
export function setSigns3D(s: Signs | null): void { _signs = s; }

type Parts = Promise<[typeof import('../game/drawn3d/index'), typeof import('../game/drawn3d/walk')]>;
let _loader: (() => Parts) | null = null;
export function setView3DLoader(fn: () => Parts): void { _loader = fn; }
export function loadView3D(): Parts | null { return _loader !== null ? _loader() : null; }
export function canView3D(): boolean { return _loader !== null && typeof WebGL2RenderingContext !== 'undefined'; }
export function cameras3D(): boolean { return _on && canView3D(); }

import { SMALL_FIX } from '../game/smallFixSwitch';

export const FRAME_RATE_PRESETS: readonly number[] = [240, 165, 144, 120, 90, 60, 30];
export const FRAME_RATE_CUSTOM_MIN = 25;
export const FRAME_RATE_CUSTOM_MAX = 1000;
const CUSTOM_DEFAULT = 100;

export type FrameRateSetting = 'normal' | 'custom' | number;

const STORAGE_KEY = 'istrong_frame_rate';
const STORAGE_KEY_CUSTOM = 'istrong_frame_rate_custom';

function _isPreset(n: number): boolean {
  for (let i = 0; i < FRAME_RATE_PRESETS.length; i++) if (FRAME_RATE_PRESETS[i] === n) return true;
  return false;
}
function _clampCustom(n: number): number {
  const r = Math.round(n);
  return r < FRAME_RATE_CUSTOM_MIN ? FRAME_RATE_CUSTOM_MIN : r > FRAME_RATE_CUSTOM_MAX ? FRAME_RATE_CUSTOM_MAX : r;
}

let _setting: FrameRateSetting = 'normal';
let _custom = CUSTOM_DEFAULT;
try {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw === 'custom') _setting = 'custom';
  else if (raw !== null && raw !== 'normal') { const n = Number(raw); if (Number.isFinite(n) && _isPreset(n)) _setting = n; }
  const rc = localStorage.getItem(STORAGE_KEY_CUSTOM);
  if (rc !== null) { const n = Number(rc); if (Number.isFinite(n) && n > 0) _custom = _clampCustom(n); }
} catch { }

const _listeners = new Set<() => void>();
export function subscribeFrameRate(fn: () => void): () => void {
  _listeners.add(fn);
  return () => { _listeners.delete(fn); };
}
function _notify(): void { for (const fn of _listeners) fn(); }

export function getFrameRateSetting(): FrameRateSetting { return _setting; }
export function getFrameRateCustom(): number { return _custom; }

export function setFrameRateSetting(v: FrameRateSetting): void {
  const next: FrameRateSetting = v === 'custom' || v === 'normal' ? v : (typeof v === 'number' && _isPreset(v) ? v : 'normal');
  if (next === _setting) return;
  _setting = next;
  _next = 0;
  try { localStorage.setItem(STORAGE_KEY, String(next)); } catch { }
  _notify();
}

export function setFrameRateCustom(n: number): void {
  if (!Number.isFinite(n) || n <= 0) return;
  const c = _clampCustom(n);
  if (c === _custom) return;
  _custom = c;
  _next = 0;
  try { localStorage.setItem(STORAGE_KEY_CUSTOM, String(c)); } catch { }
  _notify();
}

export function getFrameRateLimit(): number {
  if (SMALL_FIX.RQ958 === 0) return 0;
  return _setting === 'normal' ? 0 : _setting === 'custom' ? _custom : _setting;
}

export function getFrameRateIntervalMs(): number {
  const f = getFrameRateLimit();
  return f > 0 ? 1000 / f : 0;
}

let _next = 0;
let _lastRaf = 0;
let _rafMs = 0;
export function frameDue(now: number): boolean {
  if (_lastRaf > 0) {
    const d = now - _lastRaf;
    if (d > 0 && d < 50) _rafMs = _rafMs === 0 ? d : _rafMs + (d - _rafMs) * 0.1;
  }
  _lastRaf = now;
  const f = getFrameRateLimit();
  if (f <= 0) return true;
  const iv = 1000 / f;
  const half = (_rafMs > 0 ? _rafMs : iv) * 0.5;
  const tol = half < iv * 0.5 ? half : iv * 0.5;
  if (_next > 0 && now < _next - tol) return false;
  _next = _next <= 0 || now - _next > iv ? now + iv : _next + iv;
  return true;
}

export function _resetFrameRateGate(): void { _next = 0; _lastRaf = 0; _rafMs = 0; }

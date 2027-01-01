let _lent = false;
let _el: HTMLElement | null = null, _wanted = false, _held = false, _mine = false, _key = false, _askAt = 0, _asks = 0, _escAt = -1e9;
let _nos = 0, _ever = false, _seenAt = -1e9;
function _never(): boolean { return !_ever && _nos >= 12; }
const ESC_MS = 1300;
let _dx = 0, _dy = 0, _onEscape: (() => void) | null = null, _listening = false;

export const lookStick = { on: false, x: 0, y: 0, cross: true };

function _change(): void {
  const held = _el !== null && document.pointerLockElement === _el;
  if (held === _held) return;
  _held = held; _dx = _dy = 0; _fresh = true; _pace = _odd = 0;
  if (held) { _ever = true; if (!_wanted || _key) _release(); return; }
  if (!_mine && document.hasFocus()) { _escAt = performance.now(); if (_onEscape !== null) _onEscape(); }
  _mine = false;
}
function _release(): void { if (document.pointerLockElement === _el && _el !== null) { _mine = true; document.exitPointerLock(); } }
function _ask(): void {
  if (_el === null) return;
  if (typeof _el.requestPointerLock !== 'function') { _nos = 99; return; }
  if (performance.now() - _escAt < ESC_MS) return;
  _askAt = performance.now(); _asks++;
  _lock(_el);
}
function _active(): boolean { const u = typeof navigator !== 'undefined' ? navigator.userActivation : undefined; return u !== undefined && u.isActive; }
function _no(): void { if (_active()) _nos++; }
function _out(e: MouseEvent): void { if (e.relatedTarget === null) _fresh = true; }
let _raw = true;
function _lock(el: HTMLElement): void {
  const ask = el.requestPointerLock as unknown as (this: HTMLElement, o?: { unadjustedMovement: boolean }) => Promise<void> | undefined;
  try {
    const p = _raw ? ask.call(el, { unadjustedMovement: true }) : ask.call(el);
    if (p && typeof p.catch === 'function') p.catch((e: unknown) => { if (_raw && e instanceof DOMException && e.name === 'NotSupportedError') { _raw = false; if (_wanted && !_held) _lock(el); } });
  } catch { }
}

export function lookWant(el: HTMLElement | null, want: boolean, onEscape: () => void, lent = false): void {
  _lent = lent && !want;
  if (!want) { if (_wanted) { _wanted = false; _release(); } return; }
  if (el === null || typeof document === 'undefined') return;
  _el = el; _onEscape = onEscape;
  const now = performance.now();
  lookFrame(now);
  if (!_listening) { _listening = true; document.addEventListener('pointerlockchange', _change); document.addEventListener('pointerlockerror', _no); document.addEventListener('mouseout', _out); }
  if (!_wanted) { _wanted = true; _asks = 0; _dx = _dy = 0; _fresh = true; if (!_key) _ask(); }
  else if (!_held && !_key && (_active() ? now - _askAt > 300 : _asks < 2 && now - _askAt > 1400)) _ask();
}
export function lookHeld(): boolean { return _held; }
export function lookAims(): boolean { return _held || (_wanted && (_key || !_never())) || (_lent && !_never()); }
export function lookTurns(): boolean { return _wanted && !_key && (_held || !_never()); }
export function lookPress(): void { const now = performance.now(); if (_wanted && !_held && !_key && now - _askAt > 250 && now - _seenAt < 500) _ask(); }
export function lookKey(down: boolean): void {
  if (down === _key) return;
  _key = down; _keyAt = performance.now();
  _dx = _dy = 0; _fresh = true;
  if (down) _release(); else if (_wanted && !_held) _ask();
}
let _keyAt = 0;
export function lookKeyMs(): number { return _key ? performance.now() - _keyAt : 0; }
export function lookEscaped(): boolean { return performance.now() - _escAt < 350; }

let _fresh = true, _pace = 0, _lx = 0, _ly = 0, _moveAt = -1e9, _odd = 0, _ox = 0, _oy = 0, _msgAt = -1e9, _frameMs = 0;
export function lookFrame(at: number): void { _frameMs = Math.min(at - _seenAt, 100); _seenAt = at; }
export function lookMove(dx: number, dy: number, at = performance.now()): void {
  const l = Math.sqrt(dx * dx + dy * dy) / Math.max(1, Math.min(at - _msgAt, _frameMs) / 5);
  if (!(l > 0) || l > 4000) return;
  _msgAt = at;
  const pace = at - _moveAt > 120 ? 0 : _pace, first = _fresh;
  _fresh = false;
  const odd = first ? l > 40 : (pace > 0 && dx * _lx + dy * _ly < 0 && l > 60 && l > 1.5 * pace) || (l > 160 && l > 5 * pace);
  const same = _odd > 0 && dx * _ox + dy * _oy > 0 && l < 3 * _odd;
  if (odd && !same) { _odd = l; _ox = dx; _oy = dy; return; }
  if (same && 3 * l > _odd) { _dx += _ox; _dy += _oy; }
  _odd = 0; _moveAt = at; _lx = dx; _ly = dy; _pace = Math.max(l, pace * 0.8);
  _dx += dx; _dy += dy;
}
export function lookTakeX(): number { const d = _dx; _dx = 0; return d; }
export function lookTakeY(): number { const d = _dy; _dy = 0; return d; }

import type { MapState } from '@/types';
import { TileType } from '@/types';
import { SMALL_FIX } from './smallFixSwitch';

const SLOTS = 6, KEEP_MS = 500, FAR = 0xFFFF;
export const WAY16_CELLS = 87000;
const FLOOD_CELLS = 40000, SLOTS_MAX = 128, IDLE_MS = 2000, STEP_MS = 1000 / 60;
interface Slot { ms: MapState | null; id: string; at: number; used: number; cell: number; d: Uint16Array }
const _newSlot = (): Slot => ({ ms: null, id: '', at: -1e9, used: -1e9, cell: -1, d: new Uint16Array(0) });
const _slots: Slot[] = Array.from({ length: SLOTS }, _newSlot);
let _q = new Int32Array(0);
const _pace = { left: FLOOD_CELLS, at: -1e9, live: 0 };

const shut = (ms: MapState, j: number): boolean => ms.tileGrid[j] === TileType.WALL || ms.rockGrid[j] >= 0;

function slotFor(ms: MapState, id: string, cell: number, now: number): Slot | null {
  const P = _pace, n = ms.gridCells * ms.gridCellsY;
  if (now < P.at) P.left = FLOOD_CELLS;
  else if (now > P.at) P.left = Math.min(FLOOD_CELLS, P.left + (now - P.at) * (FLOOD_CELLS / STEP_MS));
  P.at = now;
  let s: Slot | null = null, idle: Slot | null = null;
  for (let i = 0; i < _slots.length; i++) {
    const t = _slots[i];
    if (t.ms === ms && t.id === id) { s = t; break; }
    if ((now - t.used > IDLE_MS || now < t.used) && (idle === null || t.used < idle.used)) idle = t;
  }
  if (s !== null && now >= s.at) {
    s.used = now;
    const keep = Math.max(KEEP_MS, P.live * n * 1.25 / (FLOOD_CELLS / STEP_MS));
    if (now - s.at < (s.cell === cell ? Math.max(KEEP_MS * 4, keep) : keep)) return s;
    if (P.left <= 0) return s;
  } else if (P.left <= 0) return null;
  if (s === null) {
    s = idle;
    if (s === null) { if (_slots.length >= SLOTS_MAX) return null; s = _newSlot(); _slots.push(s); }
  }
  s.used = now;
  P.left -= n; P.live = 0;
  for (let i = 0; i < _slots.length; i++) if (now - _slots[i].used <= IDLE_MS && now >= _slots[i].used) P.live++;
  return flood(s, ms, id, cell, now);
}

function slotOf(ms: MapState, id: string, cell: number, now: number): Slot | null {
  if (SMALL_FIX.C129 !== 0) return slotFor(ms, id, cell, now);
  let s = _slots[0];
  for (let i = 0; i < SLOTS; i++) {
    const t = _slots[i];
    if (t.ms === ms && t.id === id) { if (t.cell === cell ? now - t.at < KEEP_MS * 4 && now >= t.at : now - t.at < KEEP_MS && now >= t.at) return t; s = t; break; }
    if (t.at < s.at) s = t;
  }
  return flood(s, ms, id, cell, now);
}

function flood(s: Slot, ms: MapState, id: string, cell: number, now: number): Slot {
  const gcY = ms.gridCellsY, gc = ms.gridCells, n = gc * gcY;
  if (s.d.length !== n) s.d = new Uint16Array(n);
  if (_q.length < n) _q = new Int32Array(n);
  s.ms = ms; s.id = id; s.at = now; s.cell = cell;
  const d = s.d;
  d.fill(FAR); d[cell] = 0; _q[0] = cell;
  for (let h = 0, t = 1; h < t; h++) {
    const i = _q[h], x = (i / gcY) | 0, y = i - x * gcY, v = d[i] + 1;
    if (x > 0 && d[i - gcY] === FAR && !shut(ms, i - gcY)) { d[i - gcY] = v; _q[t++] = i - gcY; }
    if (x < gc - 1 && d[i + gcY] === FAR && !shut(ms, i + gcY)) { d[i + gcY] = v; _q[t++] = i + gcY; }
    if (y > 0 && d[i - 1] === FAR && !shut(ms, i - 1)) { d[i - 1] = v; _q[t++] = i - 1; }
    if (y < gcY - 1 && d[i + 1] === FAR && !shut(ms, i + 1)) { d[i + 1] = v; _q[t++] = i + 1; }
  }
  return s;
}

export function crasherWay(ms: MapState, id: string, tx: number, ty: number, x: number, y: number, now: number, out: Float64Array): boolean {
  const cs = ms.cellSize, gc = ms.gridCells, gcY = ms.gridCellsY, hx = gc * cs / 2, hy = gcY * cs / 2;
  const cx = Math.floor((x + hx) / cs), cy = Math.floor((y + hy) / cs), ex = Math.floor((tx + hx) / cs), ey = Math.floor((ty + hy) / cs);
  if (cx < 0 || cy < 0 || cx >= gc || cy >= gcY || ex < 0 || ey < 0 || ex >= gc || ey >= gcY || gc * gcY >= (SMALL_FIX.C128 !== 0 ? WAY16_CELLS : FAR)) return false;
  const s = slotOf(ms, id, ex * gcY + ey, now);
  if (s === null) return false;
  const d = s.d, me = cx * gcY + cy;
  let best = d[me], bx = -1, by = -1;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const jx = cx + a, jy = cy + b;
    if ((a === 0 && b === 0) || jx < 0 || jy < 0 || jx >= gc || jy >= gcY) continue;
    const v = d[jx * gcY + jy];
    if (v >= best) continue;
    if (a !== 0 && b !== 0 && (d[jx * gcY + cy] === FAR || d[cx * gcY + jy] === FAR)) continue;
    best = v; bx = jx; by = jy;
  }
  if (bx < 0) return false;
  out[0] = (bx + 0.5) * cs - hx; out[1] = (by + 0.5) * cs - hy;
  return true;
}

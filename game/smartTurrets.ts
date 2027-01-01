import type { BodyLayer, Turret } from '../types';
import { getRealSizeFactor } from '../utils/p5Utils';

const TAU = Math.PI * 2;
export interface SmartArc { readonly mid: number; readonly half: number; readonly rest: number }
const FREE: SmartArc = { mid: 0, half: Math.PI, rest: 0 };

interface Solid { x: number; y: number; r: number; n: number; a: number; z0: number; top: number; axis: number; dome: number }

const STEPS = 72, HALVINGS = 5;
const POINTS = 14;
const SLACK = 0.05, SIDE = 0.55;

const lerp = (v: number, lo: number, hi: number, a: number, b: number): number => a + (v - lo) / (hi - lo) * (b - a);
const wrap = (a: number): number => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };

function roundOf(l: BodyLayer): number {
  const c = l.sizeRatio * getRealSizeFactor(l.sides);
  if (l.outline && l.outline.length > 2) return l.sizeRatio * 0.92;
  if (l.sides < 3) return l.sizeRatio;
  if (l.copies > 1) return c * 0.95;
  if (l.starDepth > 0) return c * (1 - 0.5 * l.starDepth);
  return c * (1 + Math.cos(Math.PI / l.sides)) / 2;
}

function heightAt(S: readonly Solid[], last: number, x: number, y: number, clear: number): number {
  let best = 0;
  for (let i = 0; i <= last; i++) {
    const s = S[i], d = Math.hypot(x - s.x, y - s.y);
    if (d >= s.r) continue;
    const q = Math.max(0, d - clear) / s.r;
    best = Math.max(best, s.dome > 0 ? s.axis + s.dome * Math.sqrt(1 - q * q) : s.top);
  }
  return best;
}

function inside(s: Solid, x: number, y: number, low: number, high: number, room: number): boolean {
  if (high < s.z0 || low > s.top) return false;
  const dx = x - s.x, dy = y - s.y, d2 = dx * dx + dy * dy;
  let r = s.r;
  if (s.dome > 0 && low > s.axis) r *= Math.sqrt(Math.max(0, 1 - ((low - s.axis) / s.dome) ** 2));
  if (d2 >= (r + room) * (r + room)) return false;
  if (s.n < 3) return true;
  const flat = r * Math.cos(Math.PI / s.n);
  for (let i = 0; i < s.n; i++) { const a = s.a + (2 * i + 1) * Math.PI / s.n; if (dx * Math.cos(a) + dy * Math.sin(a) > flat + room) return false; }
  return true;
}

function work(t: Turret, sides: number, layers: readonly BodyLayer[], host: BodyLayer | null): SmartArc {
  const subs = t.autoSubTurrets, still = (l: BodyLayer): boolean => !l.spinEnabled && !l.stationary;
  const S: Solid[] = [], order = layers.slice().sort((a, b) => a.renderOrder - b.renderOrder);
  let under = 0, over = 0, top = 0, last = 0, on = -1, axis = 0;
  for (const l of order) if (l.renderOrder < 0) over++; else under++;
  const stepLow = under > 4 ? 1 / under : 0.26, stepHigh = over > 3 ? 1.05 / over : 0.34;
  const fixed = host === null || still(host);
  const add = (l: BodyLayer | null, z0: number, z1: number, ax: number, dome: number): void => {
    const own = l === host, n = Math.floor(l !== null ? l.sides : sides);
    const flat = n >= 3 && n <= 16 && (own || (fixed && (l === null || still(l)))) && (l === null || (!(l.copies > 1) && !(l.starDepth > 0) && !(l.outline && l.outline.length > 2)));
    const r = l === null ? getRealSizeFactor(n) : flat ? l.sizeRatio * getRealSizeFactor(n) : roundOf(l);
    const a = l === null ? (n >= 4 && n % 2 === 0 ? -Math.PI / n : 0) + (sides % 1) * TAU : l.initialAngle || 0;
    S.push({ x: l !== null && l.x ? l.x : 0, y: l !== null && l.y ? l.y : 0, r, n: flat ? n : 0, a, z0, top: z1, axis: ax, dome });
    if (own) { on = S.length - 1; axis = ax; }
  };
  for (const l of order) if (l.renderOrder >= 0) {
    const half = l.sizeRatio, m = Math.min(half, 1);
    const rise = under < 2 || last === 0 ? stepLow * m : Math.max(Math.min(0.3, stepLow * m), Math.min(0.62, 0.95 * (last - half)));
    const z1 = Math.max(top + rise, 0.56 * Math.min(half, under < 2 ? 1.2 : 1.55)), hi = z1 - 0.03 * m, lo = Math.max(0.02, Math.min(top, hi - 0.4 * m));
    last = half; add(l, 0, z1, (lo + hi) / 2, 0); top = z1;
  }
  if (sides < 3) { const ax = Math.max(0.72, top + 0.16); add(null, ax - 0.78, ax + 0.78, ax, 0.78); top = ax + 0.78; }
  else { const z1 = Math.max(top + (under < 2 ? 0.74 : 0.68), 1.05); add(null, 0, z1, top > 0.1 ? (top - 0.04 + z1 - 0.05) / 2 : z1 / 2, 0); top = z1; }
  for (const l of order) if (l.renderOrder < 0) {
    const m = Math.min(l.sizeRatio, 1), at = heightAt(S, S.length - 1, l.x || 0, l.y || 0, 0), z1 = at + stepHigh * m;
    add(l, l.sizeRatio > 0.93 ? at * 0.45 : heightAt(S, S.length - 1, (l.x || 0) + 0.96 * l.sizeRatio, l.y || 0, 0), z1, (at - 0.03 * m + z1 - 0.02 * m) / 2, 0); top = Math.max(top, z1);
  }
  const k = host !== null ? host.sizeRatio : 1, hx = S[on].x, hy = S[on].y, px = hx + t.xOffset * k, py = hy + t.yOffset * k;
  const R = lerp(t.autoCircleSize ?? 25, 0, 50, 0, 1.92 * k) * 0.7, above = t.aboveTankBody === true;
  let z = axis;
  if (above) {
    z = heightAt(S, on, px, py, 0.8 * R);
    if (z === 0) for (let i = 0; i < 8; i++) z = Math.max(z, heightAt(S, on, px + 0.9 * R * Math.cos(i * Math.PI / 4), py + 0.9 * R * Math.sin(i * Math.PI / 4), 0.8 * R) - 0.9 * R);
  }
  const from = t.autoCircleHidden ? 0 : R;
  let long = 0;
  const hidden = (psi: number): number => {
    let worst = 0;
    const turn = t.angle + psi, c0 = Math.cos(turn), s0 = Math.sin(turn);
    for (const b of subs) {
      if (b.look !== undefined) continue;
      const a = turn + b.angle, c = Math.cos(a), s = Math.sin(a), len = lerp(b.length, 1, 100, 0.02, 21) * R, half = lerp(b.width, 0, 50, 0, 0.96) * R;
      const ox = px + (b.xOffset * c0 - b.yOffset * s0) * R, oy = py + (b.xOffset * s0 + b.yOffset * c0) * R;
      const back = (ox - px) * c + (oy - py) * s, off = Math.abs((oy - py) * c - (ox - px) * s), start = off < from ? Math.max(0, Math.sqrt(from * from - off * off) - back) : 0;
      const show = len - start;
      if (show <= 0.02) continue;
      if (show > long) long = show;
      const high = Math.min(half, 0.6 * R), wide = Math.max(1, Math.abs(b.aspect || 1)), mid = above ? Math.max(z + 0.12 * R, z + 0.05 * R + high * wide) : z, low = above ? mid - 0.8 * high : mid - 0.5 * high;
      let n = 0;
      for (let i = 0; i < POINTS; i++) {
        const d = start + show * (i + 0.5) / POINTS, x = ox + c * d, y = oy + s * d, room = SIDE * half * (1 + (wide - 1) * d / len);
        for (let j = 0; j < S.length; j++) if (inside(S[j], x, y, low, mid + 0.5 * high, room)) { n++; break; }
      }
      worst = Math.max(worst, show * n / POINTS);
    }
    return worst;
  };
  let least = Infinity;
  const H = new Float64Array(STEPS);
  for (let i = 0; i < STEPS; i++) { H[i] = hidden(i * TAU / STEPS); if (H[i] < least) least = H[i]; }
  if (long === 0 || least > 0.5 * long) return FREE;
  const most = least + SLACK, fov = t.fov ?? 200, own = fov > 0 && fov < 360 ? fov * Math.PI / 360 : 10;
  const ok = (psi: number): boolean => Math.abs(wrap(psi)) <= own && hidden(psi) <= most;
  const good: boolean[] = [];
  let all = true;
  for (let i = 0; i < STEPS; i++) { const g = Math.abs(wrap(i * TAU / STEPS)) <= own && H[i] <= most; good.push(g); if (!g && H[i] > most) all = false; }
  if (all) return FREE;
  let bestAt = -1, bestN = 0, rests = false;
  for (let i = 0; i < STEPS; i++) {
    if (!good[i] || good[(i + STEPS - 1) % STEPS]) continue;
    let n = 0; while (n < STEPS && good[(i + n) % STEPS]) n++;
    const has = i === 0 || i + n > STEPS;
    if (has && n * 360 / STEPS >= 30) { bestAt = i; bestN = n; rests = true; break; }
    if (n > bestN) { bestAt = i; bestN = n; rests = has; }
  }
  if (bestAt < 0) return FREE;
  const edge = (yes: number, no: number): number => { for (let i = 0; i < HALVINGS; i++) { const m = (yes + no) / 2; if (ok(m)) yes = m; else no = m; } return yes; };
  const u = TAU / STEPS, a0 = edge(bestAt * u, (bestAt - 1) * u), a1 = edge((bestAt + bestN - 1) * u, (bestAt + bestN) * u), half = Math.max(0.01, (a1 - a0) / 2), mid = wrap((a0 + a1) / 2);
  const rest = rests ? 0 : mid + (Math.abs(wrap(0 - mid)) <= half ? wrap(0 - mid) : wrap(0 - mid) > 0 ? half : -half);
  return { mid, half, rest };
}

interface Kept { arc: SmartArc; x: number; y: number; size: number; angle: number; fov: number; n: number }
const _of = new WeakMap<Turret, Kept>();
const _known = new Map<string, SmartArc>();
const KNOWN_MOST = 6000;
const num = (v: number | undefined): string => (v === undefined ? '' : String(Math.round(v * 1e4)));
function nameOf(t: Turret, sides: number, layers: readonly BodyLayer[], host: BodyLayer | null): string {
  let s = num(sides) + (host !== null ? 'h' + layers.indexOf(host) : 'm');
  for (const l of layers) s += '|' + [l.sizeRatio, l.sides, l.renderOrder, l.initialAngle, l.copies, l.starDepth, l.x, l.y].map(num).join() + (l.spinEnabled ? 's' : '') + (l.stationary ? 'w' : '') + (l.outline ? 'o' : '');
  s += '#' + [t.xOffset, t.yOffset, t.autoCircleSize, t.angle, t.fov].map(num).join() + (t.aboveTankBody ? 'a' : '') + (t.autoCircleHidden ? 'x' : '');
  for (const b of t.autoSubTurrets) s += ';' + [b.xOffset, b.yOffset, b.angle, b.length, b.width, b.aspect].map(num).join() + (b.look !== undefined ? 'l' : '');
  return s;
}

const NO_LAYERS: readonly BodyLayer[] = [];
export function smartArcOf(t: Turret, sides: number, layers: readonly BodyLayer[] | null, host: BodyLayer | null): SmartArc | null {
  const k = _of.get(t), n = t.autoSubTurrets ? t.autoSubTurrets.length : 0;
  if (k !== undefined && k.x === t.xOffset && k.y === t.yOffset && k.size === t.autoCircleSize && k.angle === t.angle && k.fov === t.fov && k.n === n) return k.arc === FREE ? null : k.arc;
  let arc = FREE;
  if (n > 0) {
    const ls = layers !== null ? layers : NO_LAYERS, name = nameOf(t, sides, ls, host), was = _known.get(name);
    if (was !== undefined) arc = was;
    else { arc = work(t, sides, ls, host); if (_known.size >= KNOWN_MOST) _known.clear(); _known.set(name, arc); }
  }
  _of.set(t, { arc, x: t.xOffset, y: t.yOffset, size: t.autoCircleSize, angle: t.angle, fov: t.fov, n });
  return arc === FREE ? null : arc;
}

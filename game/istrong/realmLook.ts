import { SMALL_FIX } from '../smallFixSwitch';
import type { PackData, PackLayer, PackPiece } from './packBuild';
import { inDrawnBody } from './realmBody';

export const LOOK_ON_GUN = 0.15;
export const LOOK_STACK = 0.15;
const N = 16;
const SAMPLE_MARGIN = 0.03;

const mapVal = (v: number, a: number, b: number, c: number, d: number): number => c + ((v - a) / (b - a)) * (d - c);
const num = (v: unknown, d: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);

interface LookPart { id: string; piece: PackPiece; auto: boolean; under: boolean; x: number; y: number; r: number; sweep: number; ux: number; uy: number; len: number; hw: number; fires: boolean; }

export function pieceFires(t: PackPiece): boolean {
  if (!t) return false;
  if (t.turretType === 'auto') return (t.autoSubTurrets || []).some((s) => s.turretType !== 'decorative' && num(s.bps, 0) > 0);
  return t.turretType !== 'decorative' && num(t.bps, 0) > 0;
}

export interface RealmEven { axis: number | null; turns: number; }
const EVEN_AT = 0.03;
const EVEN_TURN = (1.5 * Math.PI) / 180;
const EVEN_SHARE = 0.02;
const EVEN_STEP = (2.5 * Math.PI) / 180;
interface EvenPart { auto: boolean; kind: string; x: number; y: number; a: number; w: number; l: number; s: number; c: number; }
function evenParts(d: PackData): EvenPart[] {
  const layers = d.bodyLayers || [];
  const out: EvenPart[] = [];
  for (const t of d.turrets || []) {
    let L: (typeof layers)[number] | null = null;
    for (const B of layers) if (Array.isArray(B.turretIds) && B.turretIds.indexOf(t.id) >= 0) { L = B; break; }
    const z = L ? num(L.sizeRatio, 1) : 1, auto = t.turretType === 'auto';
    out.push({ auto, kind: String(t.turretType), x: (L ? num(L.x, 0) : 0) + num(t.xOffset, 0) * z, y: (L ? num(L.y, 0) : 0) + num(t.yOffset, 0) * z,
      a: auto ? 0 : num(t.angle, 0), w: auto ? 0 : num(t.width, 0) * z, l: auto ? 0 : num(t.length, 1) * z, s: auto ? 1 : num(t.aspect, 1), c: auto ? num(t.autoCircleSize, 25) * z : 0 });
  }
  return out;
}
const evenNear = (a: number, b: number): boolean => Math.abs(a - b) <= EVEN_SHARE * Math.max(Math.abs(a), Math.abs(b)) + 1e-9;
const evenGap = (a: number, b: number): number => { const x = Math.abs(a - b) % (2 * Math.PI); return x > Math.PI ? 2 * Math.PI - x : x; };
function otherEnd(p: EvenPart, q: EvenPart, x: number, y: number, a: number): boolean {
  if (p.auto || q.kind !== 'decorative' || p.kind !== q.kind || evenGap(q.a, a + Math.PI) > EVEN_TURN) return false;
  const l = mapVal(p.l, 1, 100, 0.02, 21), as = p.s > 0 ? p.s : 1;
  return Math.abs(x + Math.cos(a) * l - q.x) <= EVEN_AT && Math.abs(y + Math.sin(a) * l - q.y) <= EVEN_AT && evenNear(q.l, p.l) && evenNear(q.w, p.w * as) && evenNear(q.s, 1 / as);
}
function evenUnder(ps: readonly EvenPart[], flip: boolean, ang: number, ends = false): boolean {
  const c = Math.cos(ang), s = Math.sin(ang);
  for (const p of ps) {
    const x = flip ? p.x * c + p.y * s : p.x * c - p.y * s, y = flip ? p.x * s - p.y * c : p.x * s + p.y * c, a = flip ? ang - p.a : p.a + ang;
    let hit = false;
    for (const q of ps) {
      if (ends && otherEnd(p, q, x, y, a)) { hit = true; break; }
      if (q.kind !== p.kind || Math.abs(q.x - x) > EVEN_AT || Math.abs(q.y - y) > EVEN_AT || (!p.auto && evenGap(q.a, a) > EVEN_TURN)) continue;
      if (evenNear(q.w, p.w) && evenNear(q.l, p.l) && evenNear(q.s, p.s) && evenNear(q.c, p.c)) { hit = true; break; }
    }
    if (!hit) return false;
  }
  return true;
}
export function realmEvenOf(d: PackData): RealmEven {
  const ps = evenParts(d);
  let axis: number | null = null, turns = 1;
  if (!ps.length) return { axis, turns };
  for (let k = 0; k * EVEN_STEP < Math.PI - 1e-9 && axis === null; k++) if (evenUnder(ps, true, 2 * k * EVEN_STEP)) axis = k * EVEN_STEP;
  for (let n = 12; n >= 2; n--) if (evenUnder(ps, false, (2 * Math.PI) / n)) { turns = n; break; }
  return { axis, turns };
}
export function realmEvenKeeps(base: RealmEven, d: PackData): boolean {
  const ps = evenParts(d), ends = SMALL_FIX.R1396 !== 0;
  if (base.axis !== null) return evenUnder(ps, true, 2 * base.axis, ends);
  if (base.turns >= 2) return evenUnder(ps, false, (2 * Math.PI) / base.turns, ends);
  return true;
}

function partsOf(d: PackData): LookPart[] {
  const layers = Array.isArray(d.bodyLayers) ? d.bodyLayers : [];
  const plateOf = (t: PackPiece) => { for (const L of layers) if (Array.isArray(L.turretIds) && L.turretIds.indexOf(t.id) >= 0) return L; return null; };
  const list: { t: PackPiece; i: number }[] = [];
  const ts = d.turrets || [];
  for (let i = 0; i < ts.length; i++) if (ts[i] && !ts[i].mountedTurretId) list.push({ t: ts[i], i });
  list.sort((p, q) => ((p.t.aboveTankBody ? 1 : 0) - (q.t.aboveTankBody ? 1 : 0)) || (num(p.t.renderLayer, 0) - num(q.t.renderLayer, 0)) || (p.i - q.i));
  const out: LookPart[] = [];
  for (const { t } of list) {
    const L = plateOf(t), s = L ? num(L.sizeRatio, 1) : 1, ox = L ? num(L.x, 0) : 0, oy = L ? num(L.y, 0) : 0;
    const x = ox + num(t.xOffset, 0) * s, y = oy + num(t.yOffset, 0) * s, under = !t.aboveTankBody;
    if (t.turretType === 'auto') {
      const r = mapVal(num(t.autoCircleSize, 25), 0, 50, 0, 1.92) * 0.7 * s;
      let sweep = t.autoCircleHidden ? 0 : r;
      for (const u of t.autoSubTurrets || []) {
        const reach = Math.hypot(num(u.xOffset, 0), num(u.yOffset, 0)) * r + mapVal(num(u.length, 1), 1, 100, 0.02, 21) * r;
        const hw = mapVal(num(u.width, 0), 0, 50, 0, 1.92) * r * Math.max(1, num(u.aspect, 1)) / 2;
        sweep = Math.max(sweep, Math.hypot(reach, hw));
      }
      out.push({ id: t.id, piece: t, auto: true, under, x, y, r: t.autoCircleHidden ? 0 : r, sweep, ux: 1, uy: 0, len: 0, hw: 0, fires: pieceFires(t) });
    } else {
      const a = num(t.angle, 0), len = mapVal(num(t.length, 1), 1, 100, 0.02, 21) * s;
      const hw = mapVal(num(t.width, 0), 0, 50, 0, 1.92) * s * Math.max(1, num(t.aspect, 1)) / 2;
      out.push({ id: t.id, piece: t, auto: false, under, x, y, r: 0, sweep: 0, ux: Math.cos(a), uy: Math.sin(a), len, hw, fires: pieceFires(t) });
    }
  }
  return out;
}

export function realmFanOf(d: PackData): { fan: boolean; reach: Map<number, number> } {
  const by = new Map<number, [number, number]>();
  for (const p of partsOf(d)) {
    if (p.auto || Math.hypot(p.x, p.y) > 1 || Math.abs(p.x * p.uy - p.y * p.ux) > 0.5) continue;
    const a = (Math.atan2(p.uy, p.ux) * 180) / Math.PI;
    if (Math.abs(a) > 100) continue;
    const q = Math.round(Math.abs(a) / 4) * 4, had = by.get(q) ?? [0, 0];
    by.set(q, [Math.max(had[0], Math.hypot(p.x + p.ux * p.len, p.y + p.uy * p.len)), had[1] | (q === 0 ? 3 : a > 0 ? 1 : 2)]);
  }
  const ways = [...by].sort((x, y) => x[0] - y[0]);
  return { fan: ways.length > 3 && ways.every(([, v]) => v[1] === 3), reach: new Map(ways.map(([q, v]) => [q, v[0]])) };
}
const inDisc = (px: number, py: number, cx: number, cy: number, r: number): boolean => (px - cx) * (px - cx) + (py - cy) * (py - cy) <= r * r;
const inGun = (px: number, py: number, g: LookPart): boolean => {
  const dx = px - g.x, dy = py - g.y;
  const al = dx * g.ux + dy * g.uy, ac = Math.abs(-dx * g.uy + dy * g.ux);
  return al >= 0 && al <= g.len && ac <= g.hw;
};
type Box = [number, number, number, number];
const gunBox = (g: LookPart): Box => { const ex = g.x + g.ux * g.len, ey = g.y + g.uy * g.len, m = g.hw; return [Math.min(g.x, ex) - m, Math.min(g.y, ey) - m, Math.max(g.x, ex) + m, Math.max(g.y, ey) + m]; };
const discBox = (x: number, y: number, r: number): Box => [x - r, y - r, x + r, y + r];
const seenPart = (p: LookPart, hidden: ((x: number, y: number) => boolean) | null, M = N): Seen => (p.auto ? seenOf((x, y) => inDisc(x, y, p.x, p.y, p.r), discBox(p.x, p.y, p.r), hidden, M) : seenOf((x, y) => inGun(x, y, p), gunBox(p), hidden, M));
const boxesMeet = (a: Box, b: Box): boolean => a[0] <= b[2] && b[0] <= a[2] && a[1] <= b[3] && b[1] <= a[3];

function share(low: Seen, highIn: (x: number, y: number) => boolean, highBox: Box): number {
  if (!boxesMeet(low.box, highBox)) return 0;
  const at = low.at ?? (low.at = seenPoints(low)), n = at.length / 2;
  let hit = 0;
  for (let i = 0; i < at.length; i += 2) if (highIn(at[i], at[i + 1])) hit++;
  return n ? hit / n : 0;
}
interface Seen { in: (x: number, y: number) => boolean; box: Box; hidden: ((x: number, y: number) => boolean) | null; M: number; at: number[] | null }
const seenOf = (lowIn: (x: number, y: number) => boolean, box: Box, hidden: ((x: number, y: number) => boolean) | null, M = N): Seen => ({ in: lowIn, box, hidden, M, at: null });
function seenPoints(s: Seen): number[] {
  const [x0, y0, x1, y1] = s.box, M = s.M, at: number[] = [];
  for (let i = 0; i <= M; i++) for (let j = 0; j <= M; j++) {
    const px = x0 + (x1 - x0) * i / M, py = y0 + (y1 - y0) * j / M;
    if (s.in(px, py) && (s.hidden === null || !s.hidden(px, py))) at.push(px, py);
  }
  return at;
}

const FULL_N = 36;
export function realmBaseOverlap(d: PackData, isBase: (id: string) => boolean): string | null {
  const parts = partsOf(d);
  const hidden = (px: number, py: number) => inDrawnBody(px, py, num(d.tankSides, 0));
  const low = parts.map((L) => seenPart(L, L.under ? hidden : null)), full = parts.map((L) => seenPart(L, L.under ? hidden : null, FULL_N));
  for (let hi = 0; hi < parts.length; hi++) for (let lo = 0; lo < hi; lo++) {
    const H = parts[hi], L = parts[lo];
    if (isBase(H.id) === isBase(L.id)) continue;
    const over = (highIn: (x: number, y: number) => boolean, highBox: Box): number => (share(low[lo], highIn, highBox) > LOOK_STACK - SAMPLE_MARGIN ? share(full[lo], highIn, highBox) : 0);
    let s = 0, kind = '';
    if (H.auto && !L.auto) {
      if (H.r > 0) { s = over((px, py) => inDisc(px, py, H.x, H.y, H.r), discBox(H.x, H.y, H.r)); kind = 'ON-GUN'; }
    } else if (H.auto && L.auto && L.r > 0) {
      s = over((px, py) => inDisc(px, py, H.x, H.y, H.sweep) && !inDisc(px, py, H.x, H.y, H.r), discBox(H.x, H.y, H.sweep)); kind = 'SWEEP';
    } else if (!H.auto && L.auto && L.r > 0) {
      s = over((px, py) => inGun(px, py, H), gunBox(H)); kind = 'GUN-ON';
    }
    if (s > LOOK_STACK) return kind + ' ' + s.toFixed(2) + ': ' + H.id + ' over ' + L.id;
  }
  return null;
}

function standsInAir(d: PackData, t: PackPiece): boolean {
  if (!t || t.turretType !== 'auto' || t.mountedTurretId) return false;
  const x = num(t.xOffset, 0), y = num(t.yOffset, 0), dist = Math.hypot(x, y);
  let reach = 1;
  for (const L of d.bodyLayers || []) { const s = num(L.sizeRatio, 1) + Math.hypot(num(L.x, 0), num(L.y, 0)); if (Number.isFinite(s) && s > reach) reach = s; }
  if (dist <= reach) return false;
  const r = mapVal(num(t.autoCircleSize, 25), 0, 50, 0, 1.92) * 0.7;
  for (const b of d.turrets || []) {
    if (b.turretType === 'auto' || b.mountedTurretId) continue;
    const a = num(b.angle, 0), ux = Math.cos(a), uy = Math.sin(a);
    const len = mapVal(num(b.length, 1), 1, 100, 0.02, 21), hw = (mapVal(num(b.width, 0), 0, 50, 0, 1.92) * Math.max(1, num(b.aspect, 1))) / 2;
    const px = x - num(b.xOffset, 0), py = y - num(b.yOffset, 0);
    const along = px * ux + py * uy, across = Math.abs(-px * uy + py * ux);
    if (along >= -r / 2 && along <= len + r / 2 && across <= hw + r / 2) return false;
  }
  return true;
}

export interface LookResult { ok: boolean; why: string | null; dropped: number; pair: [string, string] | null; }

export function realmLookFix(d: PackData, groups: ReadonlyMap<string, ReadonlySet<string>>): LookResult {
  const ts = d.turrets || [];
  const added = new Set<string>();
  for (const g of groups.values()) for (const id of g) added.add(id);
  if (added.size === 0) return { ok: true, why: null, dropped: 0, pair: null };
  const isAdded = (id: string) => added.has(id);
  const groupOf = new Map<string, string>();
  for (const [slot, ids] of groups) for (const id of ids) groupOf.set(id, slot);
  let dropped = 0;
  {
    const parts = partsOf(d);
    const hidden = (px: number, py: number) => inDrawnBody(px, py, num(d.tankSides, 0));
    const off = new Set<string>();
    for (const A of parts) {
      if (!A.auto || !isAdded(A.id) || A.r <= 0) continue;
      const low = seenPart(A, A.under ? hidden : null);
      for (const G of parts) {
        if (G.auto || isAdded(G.id) || !G.fires) continue;
        const gunSeen = G.under ? (px: number, py: number) => inGun(px, py, G) && !hidden(px, py) : (px: number, py: number) => inGun(px, py, G);
        const s = share(low, gunSeen, gunBox(G));
        if (s > LOOK_ON_GUN - SAMPLE_MARGIN) { off.add(A.id); break; }
      }
    }
    if (off.size) {
      for (const A of parts) {
        if (!off.has(A.id)) continue;
        for (const B of parts) if (B.auto && isAdded(B.id) && !off.has(B.id) && Math.abs(B.x - A.x) < 0.05 && Math.abs(B.y + A.y) < 0.05) off.add(B.id);
      }
      d.turrets = ts.filter((t) => !off.has(t.id));
      dropped = off.size;
      for (const L of d.bodyLayers || []) if (Array.isArray(L.turretIds)) L.turretIds = L.turretIds.filter((id) => !off.has(id));
      if (d.primaryTurretId && off.has(d.primaryTurretId)) d.primaryTurretId = null;
    }
  }
  for (const [slot, ids] of groups) {
    const left = d.turrets.filter((t) => ids.has(t.id));
    if (left.length === 0 || !left.some(pieceFires)) return { ok: false, why: 'the ' + slot + ' add-on is left with no piece that fires', dropped, pair: null };
    if (slot === 'ring' && left.filter((t) => t.turretType === 'auto').length < 2 && ts.filter((t) => ids.has(t.id) && t.turretType === 'auto').length >= 2) return { ok: false, why: 'the ring is left with one turret', dropped, pair: null };
  }
  {
    const onLayer = new Set<string>();
    for (const L of d.bodyLayers || []) for (const id of L.turretIds || []) onLayer.add(id);
    let lowUnder = 0, lowOver = 0;
    for (const t of d.turrets) {
      if (isAdded(t.id) && t.turretType === 'auto') continue;
      if (onLayer.has(t.id)) continue;
      if (t.aboveTankBody) lowOver = Math.min(lowOver, num(t.renderLayer, 0)); else lowUnder = Math.min(lowUnder, num(t.renderLayer, 0));
    }
    for (const t of d.turrets) {
      if (!isAdded(t.id) || t.turretType !== 'auto' || t.alwaysAbove === true || onLayer.has(t.id)) continue;
      t.renderLayer = (t.aboveTankBody ? lowOver : lowUnder) - 1;
    }
  }
  {
    const parts = partsOf(d);
    const hidden = (px: number, py: number) => inDrawnBody(px, py, num(d.tankSides, 0));
    const low = parts.map((L) => seenPart(L, L.under ? hidden : null));
    for (let hi = 0; hi < parts.length; hi++) for (let lo = 0; lo < hi; lo++) {
      const H = parts[hi], L = parts[lo];
      if ((groupOf.get(H.id) ?? '') === (groupOf.get(L.id) ?? '')) continue;
      let s = 0, kind = '';
      if (H.auto && !L.auto) {
        if (H.r > 0) { s = share(low[lo], (px, py) => inDisc(px, py, H.x, H.y, H.r), discBox(H.x, H.y, H.r)); kind = 'ON-GUN'; }
        if (s <= LOOK_STACK - SAMPLE_MARGIN && H.under === L.under) { s = share(low[lo], (px, py) => inDisc(px, py, H.x, H.y, H.sweep) && !inDisc(px, py, H.x, H.y, H.r), discBox(H.x, H.y, H.sweep)); kind = 'CROSS'; }
      } else if (H.auto && L.auto && L.r > 0) {
        s = share(low[lo], (px, py) => inDisc(px, py, H.x, H.y, H.sweep) && !inDisc(px, py, H.x, H.y, H.r), discBox(H.x, H.y, H.sweep)); kind = 'SWEEP';
      } else if (!H.auto && L.auto && L.r > 0) {
        s = share(low[lo], (px, py) => inGun(px, py, H), gunBox(H)); kind = 'GUN-ON';
      }
      if (s > LOOK_STACK - SAMPLE_MARGIN) return { ok: false, why: kind + ' ' + s.toFixed(2) + ': ' + H.id + ' over ' + L.id, dropped, pair: [H.id, L.id] };
    }
    for (const t of d.turrets) if (isAdded(t.id) && standsInAir(d, t)) return { ok: false, why: 'AIR: ' + t.id, dropped, pair: null };
  }
  return { ok: true, why: null, dropped, pair: null };
}

const MIRROR_MEET = 0.03;
const MIRROR_TOL = 0.03;
const MIRROR_SIDE = 0.05;
export interface MirrorPart { at: number; cls: string; sig: string; auto: boolean; under: boolean; x: number; y: number; ux: number; uy: number; len: number; hw0: number; hw1: number; r: number; side: number; }
const mirrorSide = (ym: number): number => (ym < -MIRROR_SIDE ? -1 : ym > MIRROR_SIDE ? 1 : 0);
export function mirrorPartOf(d: PackData, t: PackPiece, at: number, seen = false): MirrorPart {
  let L: PackLayer | null = null;
  for (const B of d.bodyLayers || []) if (Array.isArray(B.turretIds) && B.turretIds.indexOf(t.id) >= 0) { L = B; break; }
  const s = L ? num(L.sizeRatio, 1) : 1, x = (L ? num(L.x, 0) : 0) + num(t.xOffset, 0) * s, y = (L ? num(L.y, 0) : 0) + num(t.yOffset, 0) * s;
  const cls = (t.aboveTankBody ? 1 : 0) + '|' + num(t.renderLayer, 0), plate = L ? String(L.id) : '', under = !t.aboveTankBody && L === null;
  if (t.turretType === 'auto') {
    const r = t.autoCircleHidden ? 0 : mapVal(num(t.autoCircleSize, 25), 0, 50, 0, 1.92) * 0.7 * s;
    return { at, cls, sig: 'A|' + num(t.autoCircleSize, 25) + '|' + plate, auto: true, under, x, y, ux: 1, uy: 0, len: 0, hw0: 0, hw1: 0, r, side: mirrorSide(y) };
  }
  const a = num(t.angle, 0), len = mapVal(num(t.length, 1), 1, 100, 0.02, 21) * s, w = mapVal(num(t.width, 0), 0, 50, 0, 1.92) * s, asp = Math.abs(num(t.aspect, 1));
  return { at, cls, sig: 'G|' + (seen && t.turretType === 'decorative' ? 'regular' : t.turretType) + '|' + num(t.length, 1).toFixed(2) + '|' + num(t.width, 0).toFixed(2) + '|' + asp.toFixed(2) + '|' + plate, auto: false, under,
    x, y, ux: Math.cos(a), uy: Math.sin(a), len, hw0: w / 2, hw1: (w * asp) / 2, r: 0, side: mirrorSide(y + (Math.sin(a) * len) / 2) };
}
function inMirrorPart(p: MirrorPart, px: number, py: number): boolean {
  if (p.auto) return inDisc(px, py, p.x, p.y, p.r);
  const dx = px - p.x, dy = py - p.y, al = dx * p.ux + dy * p.uy;
  if (al < 0 || al > p.len) return false;
  return Math.abs(-dx * p.uy + dy * p.ux) <= p.hw0 + (p.hw1 - p.hw0) * (p.len > 0 ? al / p.len : 0);
}
export function mirrorBox(p: MirrorPart): Box {
  if (p.auto) return discBox(p.x, p.y, p.r);
  const ex = p.x + p.ux * p.len, ey = p.y + p.uy * p.len, m = Math.max(p.hw0, p.hw1);
  return [Math.min(p.x, ex) - m, Math.min(p.y, ey) - m, Math.max(p.x, ex) + m, Math.max(p.y, ey) + m];
}
function mirrorMeet(P: readonly MirrorPart[], pts: readonly [Seen, Seen][], i: number, j: number): number {
  const under = P[i].under && P[j].under ? 1 : 0, a = pts[i][under], b = pts[j][under];
  return boxesMeet(a.box, b.box) ? Math.max(share(a, (x, y) => inMirrorPart(P[j], x, y), b.box), share(b, (x, y) => inMirrorPart(P[i], x, y), a.box)) : 0;
}
function mirrorPoints(d: PackData, P: readonly MirrorPart[]): [Seen, Seen][] {
  const hidden = (px: number, py: number): boolean => inDrawnBody(px, py, num(d.tankSides, 0));
  return P.map((A) => { const on = (x: number, y: number): boolean => inMirrorPart(A, x, y), box = mirrorBox(A); return [seenOf(on, box, null), seenOf(on, box, hidden)]; });
}
export function isMirrorTwin(A: MirrorPart, B: MirrorPart): boolean {
  return B.sig === A.sig && B.cls === A.cls && Math.abs(B.x - A.x) <= MIRROR_TOL && Math.abs(B.y + A.y) <= MIRROR_TOL &&
    (A.auto || Math.abs(Math.atan2(Math.sin(Math.atan2(B.uy, B.ux) + Math.atan2(A.uy, A.ux)), Math.cos(Math.atan2(B.uy, B.ux) + Math.atan2(A.uy, A.ux)))) <= MIRROR_TOL);
}
export function realmMirrorOrder(d: PackData, meets: ((A: MirrorPart, B: MirrorPart) => boolean) | null = null): boolean {
  const ts = d.turrets || [];
  if (ts.length < 3 || ts.some((t) => !t || t.mountedTurretId)) return false;
  const order = ts.map((_, i) => i);
  order.sort((p, q) => ((ts[p].aboveTankBody ? 1 : 0) - (ts[q].aboveTankBody ? 1 : 0)) || (num(ts[p].renderLayer, 0) - num(ts[q].renderLayer, 0)) || (p - q));
  const P = order.map((i) => mirrorPartOf(d, ts[i], i, meets !== null));
  const tw = P.map((A) => P.findIndex((B) => isMirrorTwin(A, B)));
  const meet: [number, number][] = [];
  const pts = meets !== null ? [] : mirrorPoints(d, P);
  let broken = false;
  for (let a = 0; a < P.length; a++) for (let b = a + 1; b < P.length; b++) {
    if (tw[a] < 0 || tw[b] < 0 || tw[a] === b || (meets !== null ? !meets(P[a], P[b]) : mirrorMeet(P, pts, a, b) <= MIRROR_MEET)) continue;
    meet.push([a, b]);
    if (!(tw[a] === a && tw[b] === b) && tw[a] > tw[b]) broken = true;
  }
  if (!broken) return false;
  const placeBy = (first: boolean): number[] => {
    const key = P.map((_, k) => (tw[k] < 0 ? k : first ? Math.min(k, tw[k]) : Math.max(k, tw[k])));
    const idx = P.map((_, k) => k);
    idx.sort((p, q) => key[p] - key[q] || p - q);
    const pos: number[] = new Array(P.length);
    idx.forEach((k, n) => { pos[k] = n; });
    return pos;
  };
  const keepsLeft = (pos: number[]): number => {
    let s = 0;
    for (const [a, b] of meet) if (Math.min(P[a].side, P[b].side) === -1 && Math.max(P[a].side, P[b].side) <= 0) s += pos[a] < pos[b] ? 1 : -1;
    return s;
  };
  const first = placeBy(true), second = placeBy(false);
  const leftOf = (k: number): number => (tw[k] >= 0 && tw[k] !== k && P[k].side === 1 && P[tw[k]].side === -1 ? tw[k] : tw[k] >= 0 && tw[k] !== k && P[k].side !== -1 && P[tw[k]].side !== -1 ? Math.min(k, tw[k]) : k);
  const anchored = ((): number[] => {
    const idx = P.map((_, k) => k);
    idx.sort((p, q) => leftOf(p) - leftOf(q) || (leftOf(p) !== p ? 1 : 0) - (leftOf(q) !== q ? 1 : 0) || p - q);
    const at: number[] = new Array(P.length);
    idx.forEach((k, n) => { at[k] = n; });
    return at;
  })();
  const sF = keepsLeft(first), sS = keepsLeft(second), sA = keepsLeft(anchored);
  const pos = sA > sF && sA > sS ? anchored : sS > sF ? second : first;
  const slots = new Map<string, number[]>(), inOrder = new Map<string, number[]>();
  const byPos = P.map((_, k) => k);
  byPos.sort((p, q) => pos[p] - pos[q]);
  for (const k of byPos) { const c = P[k].cls; if (!inOrder.has(c)) { inOrder.set(c, []); slots.set(c, []); } (inOrder.get(c) as number[]).push(P[k].at); }
  for (const p of P) (slots.get(p.cls) as number[]).push(p.at);
  const out = ts.slice();
  for (const [c, at] of slots) { at.sort((p, q) => p - q); const list = inOrder.get(c) as number[]; at.forEach((i, n) => { out[i] = ts[list[n]]; }); }
  if (out.every((t, i) => t === ts[i])) return false;
  d.turrets = out;
  return true;
}

const PUSH_RATIO = 2;
const FRONT_ARC = Math.PI / 3;
const PUSH_BACK = Math.PI / 2;
const turnOf = (t: PackPiece): number => { const a = num(t.angle, 0); return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); };
const TURN_EPS = 1e-6;
const firesBarrel = (t: PackPiece): boolean => t.turretType === 'regular' && num(t.bps, 0) > 0;
export function realmPushersOf(d: PackData): boolean[] | null {
  const ts = d.turrets || [];
  let front = 0;
  for (const t of ts) if (t && firesBarrel(t) && turnOf(t) <= FRONT_ARC + TURN_EPS) front = Math.max(front, num(t.knockback, 0));
  if (!(front > 0)) return null;
  const out = ts.map((t) => !!t && firesBarrel(t) && turnOf(t) > PUSH_BACK + TURN_EPS && num(t.knockback, 0) >= PUSH_RATIO * front);
  if (!out.some((p) => p)) return null;
  if (ts.every((t) => !!t)) {
    const P = ts.map((t, i) => mirrorPartOf(d, t, i)), was = out.slice();
    for (let i = 0; i < ts.length; i++) if (was[i]) { const j = P.findIndex((B) => isMirrorTwin(P[i], B)); if (j >= 0 && j !== i && !was[j]) out[i] = false; }
  }
  return out.some((p) => p) ? out : null;
}
const partMark = (t: PackPiece): string => /__[bscr]-/.exec(String(t.id))?.[0] ?? '';
const ownPlate = (plate: PackPiece, gun: PackPiece): boolean => SMALL_FIX.R1335 !== 0 && !pieceFires(plate) && partMark(plate) === partMark(gun);
function platesOver(d: PackData, ts: readonly PackPiece[], push: readonly boolean[]): boolean[] {
  const ride = ts.map(() => false);
  if (SMALL_FIX.R1335 === 0 || ts.every((t, i) => push[i] || pieceFires(t))) return ride;
  const P = ts.map((t, i) => mirrorPartOf(d, t, i)), pts = mirrorPoints(d, P);
  for (let more = true; more;) {
    more = false;
    for (let b = 1; b < ts.length; b++) {
      if (push[b] || ride[b]) continue;
      for (let a = 0; a < b && !ride[b]; a++) ride[b] = (push[a] || ride[a]) && P[a].cls === P[b].cls && ownPlate(ts[b], ts[a]) && mirrorMeet(P, pts, a, b) > MIRROR_MEET;
      if (ride[b]) more = true;
    }
  }
  return ride;
}
export function realmPushersUnder(d: PackData): number {
  const ts = d.turrets || [], push = realmPushersOf(d);
  if (push === null || ts.some((t) => !t || t.mountedTurretId)) return 0;
  const order = ts.map((_, i) => i);
  order.sort((p, q) => ((ts[p].aboveTankBody ? 1 : 0) - (ts[q].aboveTankBody ? 1 : 0)) || (num(ts[p].renderLayer, 0) - num(ts[q].renderLayer, 0)) || (p - q));
  const P = order.map((i) => mirrorPartOf(d, ts[i], i)), pts = mirrorPoints(d, P);
  let n = 0;
  for (let a = 0; a < P.length; a++) {
    if (!push[P[a].at]) continue;
    for (let b = a + 1; b < P.length; b++) if (!push[P[b].at] && P[b].cls === P[a].cls && !ownPlate(ts[P[b].at], ts[P[a].at]) && mirrorMeet(P, pts, a, b) > MIRROR_MEET) n++;
  }
  return n;
}
export function realmCrossOff(d: PackData, own: (id: string) => boolean): number {
  let n = 0;
  const off = (o: unknown): void => {
    if (Array.isArray(o)) { for (const v of o) off(v); return; }
    if (!o || typeof o !== 'object') return;
    const p = o as Record<string, unknown>;
    if (p.autoCircleHealer === true && p.healer !== true) { p.autoCircleHealer = false; n++; }
    for (const v of Object.values(p)) off(v);
  };
  for (const t of d.turrets || []) {
    if (!t || t.healer === true || own(String(t.id))) continue;
    off(t.projectileType);
    for (const u of t.autoSubTurrets || []) if (u && u.healer !== true) off(u.projectileType);
  }
  return n;
}
export function realmThrustOrder(d: PackData, ids: ReadonlySet<string> | null = null): boolean {
  const ts = d.turrets || [];
  if (ts.length < 2 || ts.some((t) => !t || t.mountedTurretId)) return false;
  const push = ids !== null ? ts.map((t) => ids.has(String(t.id))) : realmPushersOf(d);
  if (push === null || !push.some((p) => p)) return false;
  const clsOf = (t: PackPiece): string => (t.aboveTankBody ? 1 : 0) + '|' + num(t.renderLayer, 0);
  const slots = new Map<string, number[]>();
  ts.forEach((t, i) => { const c = clsOf(t); if (!slots.has(c)) slots.set(c, []); (slots.get(c) as number[]).push(i); });
  const out = ts.slice(), ride = platesOver(d, ts, push);
  for (const at of slots.values()) {
    const list = at.filter((i) => !push[i] && !ride[i]).concat(at.filter((i) => push[i] || ride[i]));
    at.forEach((i, n) => { out[i] = ts[list[n]]; });
  }
  if (out.every((t, i) => t === ts[i])) return false;
  d.turrets = out;
  return true;
}

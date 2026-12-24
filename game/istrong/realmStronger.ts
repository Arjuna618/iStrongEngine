import type { PackData, PackPiece, StrongerResult } from './realmTypes';
import { bodyAcross, bodyN, inDrawnBody, rootOut as rootOutAt, tuckIn, ROOT_TOL, TUCK_LEAST } from './realmBody';
import { SMALL_FIX } from '../smallFixSwitch';
import { realmUnevenRing, realmUnevenRound } from './realmDrawn';
import { isProp, propOn } from './realmProps';
export const STRONGER_NUMBERS = {
  power: 1.155,
  wideSmall: 1.111,
  longSmall: 1.077,
  wideMax: 1.375,
  longMax: 1.175,
  reachMax: 4.7,
  muzzleMax: 3.12,
  kindMax: { bullet: [4.7, 2.5], drone: [1.8, 2.633], trap: [3.4, 3.12], swarm: [1.5, 0.92], minion: [1.9, 2] } as Record<string, number[]>,
  show: { row: 0.178, fan: 0.136, stack: 0.1 },
  ringBase: 0.923,
  ringGap: 0.015,
  overBar: 0.15,
  viewLong: 0.62,
  viewFloor: 1.19,
};
const N = STRONGER_NUMBERS;

const DEG = Math.PI / 180;
const TAU = 2 * Math.PI;
const num = (v: unknown, d: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const clone = <T>(o: T): T => JSON.parse(JSON.stringify(o)) as T;
const r3 = (v: number): number => Math.round(v * 1000) / 1000;
const wrapDeg = (a: number): number => { let x = a % 360; if (x > 180) x -= 360; if (x <= -180) x += 360; return x; };
const wrapRad = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const mapVal = (v: number, a: number, b: number, c: number, d: number): number => c + ((v - a) / (b - a)) * (d - c);
const lenR = (L: number): number => mapVal(L, 1, 100, 0.02, 21);
const widR = (W: number): number => mapVal(W, 0, 50, 0, 1.92);
const baseR = (acs: number): number => mapVal(acs, 0, 50, 0, 1.92) * 0.7;

const fires = (t: PackPiece): boolean => t.turretType === 'regular' && num(t.bps, 0) > 0 && Math.abs(num(t.bulletDamage, 0)) > 0 && !t.healer;
function fireOf(t: PackPiece): number {
  let s = fires(t) ? Math.abs(num(t.bulletDamage, 0)) * num(t.bps, 0) * num(t.bulletPenetration, 0) : 0;
  for (const u of t.autoSubTurrets || []) if (fires(u)) s += Math.abs(num(u.bulletDamage, 0)) * num(u.bps, 0) * num(u.bulletPenetration, 0);
  return s;
}
export function strongerFire(d: PackData, keep: (t: PackPiece) => boolean = () => true): number {
  return d.turrets.reduce((s, t) => s + (keep(t) ? fireOf(t) : 0), 0);
}
function scaleDamage(o: unknown, f: number): void {
  if (Array.isArray(o)) { for (const v of o) scaleDamage(v, f); return; }
  if (!o || typeof o !== 'object') return;
  const p = o as PackPiece;
  if ('bulletDamage' in p && 'bps' in p && !p.healer && Math.abs(num(p.bulletDamage, 0)) > 0) p.bulletDamage = num(p.bulletDamage, 0) * f;
  for (const v of Object.values(p)) scaleDamage(v, f);
}

interface Info {
  t: PackPiece;
  i: number;
  auto: boolean;
  key: string;
  geo: string;
  x: number;
  y: number;
  a: number;
  plate: boolean;
  fire: number;
}
const visOf = (t: PackPiece): string => String(((t.projectileType || {}) as { visual?: unknown }).visual ?? '');
let _infoD: PackData | null = null, _infoI: Info[] | null = null;
function infosOf(d: PackData): Info[] {
  if (_infoI !== null && d === _infoD) return _infoI;
  const onPlate = new Set<string>();
  for (const L of d.bodyLayers || []) for (const id of L.turretIds || []) onPlate.add(id);
  return d.turrets.map((t, i) => {
    const auto = t.turretType === 'auto';
    const key = auto ? 'auto' : t.turretType === 'regular' ? 'gun/' + visOf(t) : 'deco';
    const sub = (t.autoSubTurrets || []).map((u) => [u.turretType, visOf(u), r3(num(u.length, 1)), r3(num(u.width, 0)), r3(num(u.aspect, 1)),
      r3(num(u.xOffset, 0)), r3(num(u.yOffset, 0)), r3(num(u.angle, 0))]);
    const pt = (t.projectileType || {}) as { shape?: unknown };
    const geo = JSON.stringify([t.turretType, visOf(t), pt.shape ?? null, r3(num(t.length, 1)), r3(num(t.width, 0)), r3(num(t.aspect, 1)),
      r3(num(t.autoCircleSize, 25)), !!t.autoCircleHidden, !!t.aboveTankBody, num(t.renderLayer, 0), sub]);
    return { t, i, auto, key, geo, x: num(t.xOffset, 0), y: num(t.yOffset, 0), a: num(t.angle, 0), plate: onPlate.has(t.id), fire: fireOf(t) };
  });
}
function firesAlike(p: PackPiece, q: PackPiece): boolean {
  const near = (a: number, b: number) => (a === 0 && b === 0) || Math.abs(a - b) <= 0.1 * Math.max(Math.abs(a), Math.abs(b));
  const f = (t: PackPiece, k: string) => num(t[k], 0);
  const sp = (t: PackPiece) => (t.autoSubTurrets || []).reduce((s, u) => s + num(u.bulletDamage, 0) * num(u.bps, 0), 0);
  return near(f(p, 'bulletDamage'), f(q, 'bulletDamage')) && near(f(p, 'bps'), f(q, 'bps')) && near(f(p, 'bulletPenetration'), f(q, 'bulletPenetration')) && near(sp(p), sp(q));
}

interface Part { id: string; auto: boolean; under: boolean; x: number; y: number; ux: number; uy: number; len: number; hw: number; r: number; sweep: number; }
function partsOf(d: PackData): Part[] {
  const layers = Array.isArray(d.bodyLayers) ? d.bodyLayers : [];
  const plateOf = (id: string) => { for (const L of layers) if (Array.isArray(L.turretIds) && L.turretIds.includes(id)) return L; return null; };
  const list = d.turrets.map((t, i) => ({ t, i })).filter(({ t }) => t && !t.mountedTurretId);
  list.sort((p, q) => ((p.t.aboveTankBody ? 1 : 0) - (q.t.aboveTankBody ? 1 : 0)) || (num(p.t.renderLayer, 0) - num(q.t.renderLayer, 0)) || (p.i - q.i));
  return list.map(({ t }) => {
    const L = plateOf(t.id), s = L ? num(L.sizeRatio, 1) : 1, ox = L ? num(L.x, 0) : 0, oy = L ? num(L.y, 0) : 0;
    const x = ox + num(t.xOffset, 0) * s, y = oy + num(t.yOffset, 0) * s, under = !t.aboveTankBody;
    if (t.turretType === 'auto') {
      const r = baseR(num(t.autoCircleSize, 25)) * s;
      let sweep = t.autoCircleHidden ? 0 : r;
      for (const u of t.autoSubTurrets || []) {
        const reach = Math.hypot(num(u.xOffset, 0), num(u.yOffset, 0)) * r + lenR(num(u.length, 1)) * r;
        const hw = widR(num(u.width, 0)) * r * Math.max(1, num(u.aspect, 1)) / 2;
        sweep = Math.max(sweep, Math.hypot(reach, hw));
      }
      return { id: t.id, auto: true, under, x, y, ux: 0, uy: 0, len: 0, hw: 0, r: t.autoCircleHidden ? 0 : r, sweep };
    }
    const a = num(t.angle, 0);
    return { id: t.id, auto: false, under, x, y, ux: Math.cos(a), uy: Math.sin(a), len: lenR(num(t.length, 1)) * s,
      hw: widR(num(t.width, 0)) * s * Math.max(1, num(t.aspect, 1)) / 2, r: 0, sweep: 0 };
  });
}
const inDisc = (px: number, py: number, cx: number, cy: number, r: number): boolean => (px - cx) * (px - cx) + (py - cy) * (py - cy) <= r * r;
const inGun = (px: number, py: number, g: Part): boolean => {
  const dx = px - g.x, dy = py - g.y, al = dx * g.ux + dy * g.uy, ac = Math.abs(-dx * g.uy + dy * g.ux);
  return al >= 0 && al <= g.len && ac <= g.hw;
};
const inShape = (px: number, py: number, p: Part): boolean => (p.auto ? p.r > 0 && inDisc(px, py, p.x, p.y, p.r) : inGun(px, py, p));
const boxOf = (p: Part): number[] => {
  if (p.auto) return [p.x - p.r, p.y - p.r, p.x + p.r, p.y + p.r];
  const ex = p.x + p.ux * p.len, ey = p.y + p.uy * p.len;
  return [Math.min(p.x, ex) - p.hw, Math.min(p.y, ey) - p.hw, Math.max(p.x, ex) + p.hw, Math.max(p.y, ey) + p.hw];
};
const GRID = 36;
function coverShare(low: Part, highIn: (px: number, py: number) => boolean, hidden: (px: number, py: number) => boolean): number {
  const [x0, y0, x1, y1] = boxOf(low);
  let n = 0, hit = 0;
  for (let i = 0; i <= GRID; i++) for (let j = 0; j <= GRID; j++) {
    const px = x0 + (x1 - x0) * i / GRID, py = y0 + (y1 - y0) * j / GRID;
    if (!inShape(px, py, low) || hidden(px, py)) continue;
    n++;
    if (highIn(px, py)) hit++;
  }
  return n ? hit / n : 0;
}
function overShare(H: Part, L: Part, sides: number): number {
  const hidden = H.under && L.under ? (px: number, py: number) => inDrawnBody(px, py, sides) : () => false;
  const ring = (px: number, py: number) => inDisc(px, py, H.x, H.y, H.sweep) && !inDisc(px, py, H.x, H.y, H.r);
  let s = 0;
  if (H.auto && !L.auto) {
    if (H.r > 0) s = Math.max(s, coverShare(L, (px, py) => inDisc(px, py, H.x, H.y, H.r), hidden));
    s = Math.max(s, coverShare(L, ring, hidden));
  } else if (H.auto && L.auto && L.r > 0) {
    s = Math.max(s, coverShare(L, ring, hidden));
    if (H.r > 0) s = Math.max(s, coverShare(L, (px, py) => inDisc(px, py, H.x, H.y, H.r), hidden));
  } else if (!H.auto && (!L.auto || L.r > 0)) {
    s = coverShare(L, (px, py) => inGun(px, py, H), hidden);
  }
  return s;
}
function showOf(parts: Part[], k: number, sides: number): number {
  const p = parts[k];
  const later = parts.slice(k + 1);
  const hidden = p.under ? (px: number, py: number) => inDrawnBody(px, py, sides) : () => false;
  let n = 0, hit = 0;
  const one = (px: number, py: number): void => { if (hidden(px, py)) return; n++; if (later.some((q) => inShape(px, py, q))) hit++; };
  if (p.auto) {
    const [x0, y0, x1, y1] = boxOf(p);
    for (let i = 0; i <= GRID; i++) for (let j = 0; j <= GRID; j++) {
      const px = x0 + (x1 - x0) * i / GRID, py = y0 + (y1 - y0) * j / GRID;
      if (inShape(px, py, p)) one(px, py);
    }
  } else {
    for (let i = 0; i <= SHOW_ALONG; i++) for (let j = 0; j <= SHOW_ACROSS; j++) {
      const al = p.len * i / SHOW_ALONG, ac = p.hw * (2 * j / SHOW_ACROSS - 1);
      one(p.x + p.ux * al - p.uy * ac, p.y + p.uy * al + p.ux * ac);
    }
  }
  return n ? 1 - hit / n : 0;
}
const SHOW_ALONG = 96, SHOW_ACROSS = 12;
const SIDE_TOL = 0.02;
function sideOut(t: PackPiece, sides: number): number {
  const a = num(t.angle, 0), p = -num(t.xOffset, 0) * Math.sin(a) + num(t.yOffset, 0) * Math.cos(a);
  const hw = widR(num(t.width, 0)) * Math.max(1, num(t.aspect, 1)) / 2;
  const [lo, hi] = bodyAcross(a, sides);
  return Math.max(p + hw - hi, lo - (p - hw));
}
const rootOutOf = (t: PackPiece, sides: number): number => rootOutAt(num(t.xOffset, 0), num(t.yOffset, 0), num(t.angle, 0), widR(num(t.width, 0)) / 2, sides);
function muzzleGap(p: PackPiece, q: PackPiece): number {
  const end = (t: PackPiece) => { const a = num(t.angle, 0), L = lenR(num(t.length, 1)); return [num(t.xOffset, 0) + L * Math.cos(a), num(t.yOffset, 0) + L * Math.sin(a)]; };
  const hw = (t: PackPiece) => widR(num(t.width, 0)) * Math.max(1, num(t.aspect, 1)) / 2;
  const [x0, y0] = end(p), [x1, y1] = end(q);
  return Math.hypot(x1 - x0, y1 - y0) - hw(p) - hw(q);
}

interface Ring { m: Info[]; rho: number; off: number; per: number; key: string; centre: boolean; }
const phiOf = (n: Info): number => Math.atan2(n.y, n.x);
const angOf = (n: Info, centre: boolean): number => (centre ? wrapRad(n.a) : phiOf(n));
const delayKey = (t: PackPiece): string => r3(num(t.delay, 0)) + ':' + (t.autoSubTurrets || []).map((u) => r3(num(u.delay, 0))).join(',');
function ringsOf(I: Info[], primary: unknown): Ring[] {
  const groups = new Map<string, Info[]>();
  for (const n of I) {
    if (n.plate || n.key === 'deco' || (SMALL_FIX.R1218 !== 0 && n.auto && isProp(n.t))) continue;
    const g = n.geo + '@' + Math.round(Math.hypot(n.x, n.y) * 20);
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g)!.push(n);
  }
  const out: Ring[] = [];
  for (const g of groups.values()) {
    const n = g.length;
    if (n < 3 || !g.every((m) => firesAlike(m.t, g[0].t))) continue;
    const rhos = g.map((m) => Math.hypot(m.x, m.y)), rho = rhos.reduce((s, v) => s + v, 0) / n;
    const centre = rho < 0.05;
    if (centre ? g[0].auto || rhos.some((v) => v >= 0.05) : rhos.some((v) => Math.abs(v - rho) > 0.02 + 0.02 * rho)) continue;
    const sorted = [...g].sort((p, q) => angOf(p, centre) - angOf(q, centre));
    let even = true;
    for (let k = 0; k < n; k++) {
      const gap = wrapDeg((angOf(sorted[(k + 1) % n], centre) - angOf(sorted[k], centre)) / DEG);
      if (Math.abs((gap <= 0 ? gap + 360 : gap) - 360 / n) > 3) even = false;
    }
    const off = centre ? 0 : wrapDeg((sorted[0].a - phiOf(sorted[0])) / DEG);
    if (!even || (!centre && sorted.some((m) => Math.abs(wrapDeg((m.a - phiOf(m)) / DEG - off)) > 3))) continue;
    let s0 = sorted.findIndex((m) => m.t.id === primary);
    if (s0 < 0) { s0 = 0; for (let k = 1; k < n; k++) if (Math.abs(angOf(sorted[k], centre)) < Math.abs(angOf(sorted[s0], centre)) - 1e-9) s0 = k; }
    const m = sorted.slice(s0).concat(sorted.slice(0, s0));
    let per = n;
    for (let p = 1; p <= n; p++) {
      if (n % p) continue;
      if (m.every((x, k) => delayKey(x.t) === delayKey(m[(k + p) % n].t))) { per = p; break; }
    }
    out.push({ m, rho: centre ? 0 : rho, off, per, key: m[0].key, centre });
  }
  return out;
}
const ringAdd = (r: Ring, sides: number, even = false): number => {
  const n = r.m.length, a = r.per < n ? r.per : 1, c = bodyN(sides), add = c ? Math.ceil((n + a) / c) * c - n : a;
  return even && (n + add) % 2 !== 0 ? add + (c || a) : add;
};

interface Fld { a: number; p: number; q: number; len: number; wid: number; asp: number; acs: number; }
const FLD: (keyof Fld)[] = ['a', 'p', 'q', 'len', 'wid', 'asp', 'acs'];
const TOL: Fld = { a: 1.5, p: 0.03, q: 0.03, len: 0.15, wid: 0.3, asp: 0.02, acs: 0.3 };
type Rep = 'L' | 'G';
function fldOf(n: Info, rep: Rep): Fld {
  const c = Math.cos(n.a), s = Math.sin(n.a);
  return { a: n.a / DEG, p: rep === 'L' ? n.x * c + n.y * s : n.x, q: rep === 'L' ? -n.x * s + n.y * c : n.y,
    len: num(n.t.length, 1), wid: num(n.t.width, 0), asp: num(n.t.aspect, 1), acs: num(n.t.autoCircleSize, 25) };
}
const fldDelta = (f: Fld, g: Fld): Fld => ({ a: wrapDeg(g.a - f.a), p: g.p - f.p, q: g.q - f.q, len: g.len - f.len, wid: g.wid - f.wid, asp: g.asp - f.asp, acs: g.acs - f.acs });
const fldPlus = (f: Fld, d: Fld, k: number): Fld => ({ a: f.a + k * d.a, p: f.p + k * d.p, q: f.q + k * d.q, len: f.len + k * d.len, wid: f.wid + k * d.wid, asp: f.asp + k * d.asp, acs: f.acs + k * d.acs });
const fldNear = (f: Fld, g: Fld): boolean => FLD.every((k) => Math.abs(k === 'a' ? wrapDeg(f.a - g.a) : f[k] - g[k]) <= TOL[k]);
const fldZero = (d: Fld): boolean => FLD.every((k) => Math.abs(d[k]) <= TOL[k]);
interface Row { m: Info[]; rep: Rep; d: Fld; twin: Info[] | null; self: boolean; axis: boolean; shape: 'fan' | 'row' | 'stack'; key: string; }
function mirrorOf(n: Info, I: Info[]): Info | null {
  for (const m of I) {
    if (m.plate || m.key !== n.key || m.geo !== n.geo) continue;
    if (Math.abs(m.x - n.x) <= 0.03 && Math.abs(m.y + n.y) <= 0.03 && Math.abs(wrapDeg((m.a + n.a) / DEG)) <= 1.5) return m;
  }
  return null;
}
function rowsOf(I: Info[], rings: Ring[]): Row[] {
  const inRing = new Set<Info>();
  for (const r of rings) for (const m of r.m) inRing.add(m);
  const byKey = new Map<string, Info[]>();
  for (const n of I) {
    if (n.plate || n.key === 'deco' || inRing.has(n) || (SMALL_FIX.R1218 !== 0 && n.auto && isProp(n.t))) continue;
    if (!byKey.has(n.key)) byKey.set(n.key, []);
    byKey.get(n.key)!.push(n);
  }
  const found: Row[] = [];
  for (const C of byKey.values()) {
    if (C.length < 2) continue;
    const seen = new Set<string>();
    for (const rep of ['L', 'G'] as Rep[]) for (const A of C) for (const B of C) {
      if (A === B) continue;
      const d = fldDelta(fldOf(A, rep), fldOf(B, rep));
      if (fldZero(d)) continue;
      const m = [A, B];
      const next = (f: Fld) => C.find((x) => !m.includes(x) && fldNear(fldOf(x, rep), f));
      for (let x = next(fldPlus(fldOf(B, rep), d, 1)); x; x = next(fldPlus(fldOf(m[m.length - 1], rep), d, 1))) m.push(x);
      for (let x = next(fldPlus(fldOf(A, rep), d, -1)); x; x = next(fldPlus(fldOf(m[0], rep), d, -1))) m.unshift(x);
      const id = m.map((x) => x.i).join(','), rid = [...m].reverse().map((x) => x.i).join(',');
      if (seen.has(id) || seen.has(rid)) continue;
      seen.add(id);
      const step = fldDelta(fldOf(m[0], rep), fldOf(m[1], rep));
      const mm = m.map((x) => mirrorOf(x, I));
      const axis = mm.every((x, k) => x === m[k]);
      const self = !axis && mm.every((x, k) => x === m[m.length - 1 - k]);
      const twin = !axis && !self && mm.every((x) => x && !m.includes(x)) ? (mm as Info[]) : null;
      const shape = Math.abs(step.a) > TOL.a ? 'fan' : Math.abs(step.p) > TOL.p || Math.abs(step.q) > TOL.q ? 'row' : 'stack';
      if (m.length < 3 && !self && !twin && !(axis && shape === 'stack')) continue;
      found.push({ m, rep, d: step, twin, self, axis, shape, key: m[0].key });
    }
  }
  const size = (r: Row) => r.m.length * (r.twin ? 2 : 1);
  found.sort((p, q) => size(q) - size(p) || p.m[0].i - q.m[0].i);
  const used = new Set<Info>(), out: Row[] = [];
  for (const r of found) {
    const all = r.twin ? r.m.concat(r.twin) : r.m;
    if (all.some((x) => used.has(x))) continue;
    for (const x of all) used.add(x);
    out.push(r);
  }
  const order = { fan: 0, row: 1, stack: 2 };
  return out.sort((p, q) => order[p.shape] - order[q.shape] || size(q) - size(p));
}

export function strongerStructures(d: PackData): { shape: 'ring' | 'fan' | 'row' | 'stack'; ids: string[]; show: number[] }[] {
  const I = infosOf(d), rings = ringsOf(I, d.primaryTurretId), rows = rowsOf(I, rings);
  const parts = partsOf(d), at = new Map(parts.map((p, k) => [p.id, k])), sides = num(d.tankSides, 0);
  const shows = (m: Info[]) => m.map((n) => { const k = at.get(n.t.id); return k === undefined ? 1 : r3(showOf(parts, k, sides)); });
  return [
    ...rings.map((r) => ({ shape: 'ring' as const, ids: r.m.map((n) => n.t.id), show: shows(r.m) })),
    ...rows.map((r) => { const m = r.twin ? r.m.concat(r.twin) : r.m; return { shape: r.shape, ids: m.map((n) => n.t.id), show: shows(m) }; }),
  ];
}

interface Pose { x: number; y: number; a: number; len: number; wid: number; asp: number; acs: number; }
interface Add { model: Info; pose: Pose; next: Info; before: boolean; delay: number | null; chain: Info[] | null; stack?: boolean; }
interface Plan { what: string; key: string; struct: Info[]; moved: Map<Info, Pose>; adds: Add[]; floor: number; stretch?: boolean; narrow?: number; ring?: boolean; }
const NARROW = [0.9, 0.8, 0.75];
const NARROW_FLOOR = NARROW[NARROW.length - 1];
function narrowSoFar(struct: readonly Info[], first: PackData | null): number {
  if (!first || !Array.isArray(first.turrets)) return 1;
  let now = 0, was = 0;
  for (const n of struct) {
    if (n.t.turretType === 'auto') continue;
    now = Math.max(now, num(n.t.width, 0));
    const b = first.turrets.find((t) => !!t && t.id === n.t.id);
    if (b) was = Math.max(was, num(b.width, 0));
  }
  return was > 0 && now > 0 ? now / was : 1;
}
const poseOf = (n: Info): Pose => ({ x: n.x, y: n.y, a: n.a, len: num(n.t.length, 1), wid: num(n.t.width, 0), asp: num(n.t.aspect, 1), acs: num(n.t.autoCircleSize, 25) });
function poseFrom(f: Fld, rep: Rep): Pose {
  const a = f.a * DEG, c = Math.cos(a), s = Math.sin(a);
  return { x: rep === 'L' ? f.p * c - f.q * s : f.p, y: rep === 'L' ? f.p * s + f.q * c : f.q, a: wrapRad(a), len: f.len, wid: f.wid, asp: f.asp, acs: f.acs };
}
const poseOk = (p: Pose, auto: boolean): boolean => (auto ? p.acs > 0 : p.len >= 1 && p.wid > 0 && p.asp > 0);
function setPose(t: PackPiece, p: Pose): void {
  t.xOffset = p.x; t.yOffset = p.y; t.angle = p.a;
  if (t.turretType === 'auto') t.autoCircleSize = p.acs; else { t.length = p.len; t.width = p.wid; t.aspect = p.asp; }
}
function delayInPause(ds: number[]): number {
  const s = [...new Set(ds.map((v) => ((v % 1) + 1) % 1))].sort((p, q) => p - q);
  if (s.length < 2) return s.length ? s[0] : 0;
  let best = 0, at = 0;
  for (let k = 0; k < s.length; k++) {
    const gap = (k + 1 < s.length ? s[k + 1] : s[0] + 1) - s[k];
    if (gap > best + 1e-9) { best = gap; at = s[k] + gap / 2; }
  }
  return r3(at % 1);
}

function ringPlan(ring: Ring, sides: number, even = false): Plan {
  const n = ring.m.length, add = ringAdd(ring, sides, even), n2 = n + add, a0 = angOf(ring.m[0], ring.centre);
  const positive = ring.m.every((m) => m.a >= 0);
  const turn = (a: number) => (positive ? ((a % TAU) + TAU) % TAU : wrapRad(a));
  const poseAt = (k: number, like: Info): Pose => {
    const phi = a0 + k * TAU / n2;
    if (ring.centre) return { ...poseOf(like), a: turn(phi) };
    return { ...poseOf(like), x: ring.rho * Math.cos(phi), y: ring.rho * Math.sin(phi), a: turn(phi + ring.off * DEG) };
  };
  const moved = new Map<Info, Pose>();
  ring.m.forEach((m, k) => moved.set(m, poseAt(k, m)));
  const last = ring.m.reduce((p, q) => (q.i > p.i ? q : p));
  const ds = ring.m.map((m) => num(m.t.delay, 0)), own = add < ring.per;
  const adds: Add[] = [];
  for (let k = n; k < n2; k++) {
    const delay = own ? delayInPause(ds) : null;
    if (delay !== null && SMALL_FIX.R1313F !== 0) ds.push(delay);
    adds.push({ model: ring.m[(k - n) % n], pose: poseAt(k, ring.m[(k - n) % n]), next: last, before: false, delay, chain: null });
  }
  return { what: ring.m[0].auto ? 'more turrets' : 'more barrels', key: ring.key, struct: ring.m, moved, adds, floor: 0, ring: true };
}
function ringRoomOk(ring: Ring, sides: number, even = false): boolean {
  const n2 = ring.m.length + ringAdd(ring, sides, even), t = ring.m[0].t;
  if (ring.m[0].auto) return 2 * ring.rho * Math.sin(Math.PI / n2) >= N.ringBase * baseR(num(t.autoCircleSize, 25));
  const L = lenR(num(t.length, 1)), w = widR(num(t.width, 0)) * Math.max(1, num(t.aspect, 1)), off = ring.off * DEG;
  const mx = (phi: number) => [ring.rho * Math.cos(phi) + L * Math.cos(phi + off), ring.rho * Math.sin(phi) + L * Math.sin(phi + off)];
  const [x0, y0] = mx(0), [x1, y1] = mx(TAU / n2);
  return Math.hypot(x1 - x0, y1 - y0) - w >= N.ringGap * w;
}

function rowDelayNext(m: Info[], atEnd: boolean): number | null {
  if (m.length < 3) return null;
  const ds = m.map((x) => num(x.t.delay, 0));
  const step = wrapDeg((ds[1] - ds[0]) * 360) / 360;
  for (let k = 2; k < ds.length; k++) if (Math.abs(wrapDeg((ds[k] - ds[k - 1] - step) * 360) / 360) > 0.02) return null;
  const v = atEnd ? ds[ds.length - 1] + step : ds[0] - step;
  return r3(((v % 1) + 1) % 1);
}
function outerLast(m: Info[]): boolean {
  const A = m[0], B = m[m.length - 1];
  const dA = Math.hypot(A.x, A.y), dB = Math.hypot(B.x, B.y);
  if (Math.abs(dA - dB) > 0.01) return dB > dA;
  const aA = Math.abs(wrapDeg(A.a / DEG)), aB = Math.abs(wrapDeg(B.a / DEG));
  if (Math.abs(aA - aB) > 0.5) return aB > aA;
  return num(B.t.width, 0) >= num(A.t.width, 0);
}
const rowWhat = (r: Row): string => (r.shape === 'stack' ? 'one more layer' : r.m[0].auto ? 'more turrets' : 'more barrels');
function extendOne(r: Row, m: Info[], d: Fld, end: 1 | -1, chain: Info[]): Add | null {
  const E = end > 0 ? m[m.length - 1] : m[0], N2 = end > 0 ? m[m.length - 2] : m[1];
  const pose = poseFrom(fldPlus(fldOf(E, r.rep), d, end), r.rep);
  if (!poseOk(pose, E.auto)) return null;
  return { model: E, pose, next: E, before: E.i < N2.i, delay: rowDelayNext(m, end > 0), chain, stack: r.shape === 'stack' };
}
function extendPlans(r: Row): Plan[] {
  if (r.self && r.m.length < 3) return [];
  const struct = r.twin ? r.m.concat(r.twin) : r.m;
  const plan = (adds: (Add | null)[]): Plan | null => (adds.every((a) => a) ? { what: rowWhat(r), key: r.key, struct, moved: new Map(), adds: adds as Add[], floor: N.show[r.shape] } : null);
  const out: (Plan | null)[] = [];
  const toEnd = (m: Info[], end: 1 | -1): Info[] => (end > 0 ? m : [...m].reverse());
  if (r.self) {
    out.push(plan([extendOne(r, r.m, r.d, 1, r.m.slice(Math.floor(r.m.length / 2))), extendOne(r, r.m, r.d, -1, r.m.slice(0, Math.ceil(r.m.length / 2)).reverse())]));
    return out.filter((p): p is Plan => !!p);
  }
  let e: 1 | -1 = outerLast(r.m) ? 1 : -1;
  const oneWidth = r.shape === 'stack' && Math.abs(r.d.wid) <= TOL.wid && Math.abs(r.d.len) > TOL.len;
  if (oneWidth) e = num(r.m[r.m.length - 1].t.length, 1) >= num(r.m[0].t.length, 1) ? 1 : -1;
  const other: 1 | -1 = e > 0 ? -1 : 1;
  for (const end of r.shape === 'stack' && !oneWidth ? [e, other] : [e]) {
    if (r.twin) out.push(plan([extendOne(r, r.m, r.d, end, toEnd(r.m, end)), extendOne(r, r.twin, fldDelta(fldOf(r.twin[0], r.rep), fldOf(r.twin[1], r.rep)), end, toEnd(r.twin, end))]));
    else out.push(plan([extendOne(r, r.m, r.d, end, toEnd(r.m, end))]));
  }
  if (oneWidth) for (const p of out) if (p) p.stretch = true;
  return out.filter((p): p is Plan => !!p);
}
function insertOne(rep: Rep, mIn: Info[], moved: Map<Info, Pose>): Add | null {
  const m = outerLast(mIn) ? mIn : [...mIn].reverse();
  const n = m.length, f0 = fldOf(m[0], rep), d = fldDelta(f0, fldOf(m[n - 1], rep));
  for (let k = 0; k < n; k++) {
    const pose = poseFrom(fldPlus(f0, d, k / n), rep);
    if (!poseOk(pose, m[k].auto)) return null;
    moved.set(m[k], pose);
  }
  const E = m[n - 1];
  return { model: E, pose: poseOf(E), next: E, before: E.i < m[n - 2].i, delay: rowDelayNext(m, true) ?? delayInPause(m.map((x) => num(x.t.delay, 0))), chain: m };
}
function insertPlan(r: Row): Plan | null {
  const moved = new Map<Info, Pose>();
  const adds = [insertOne(r.rep, r.m, moved)];
  if (r.twin) adds.push(insertOne(r.rep, r.twin, moved));
  if (adds.some((a) => !a)) return null;
  return { what: rowWhat(r), key: r.key, struct: r.twin ? r.m.concat(r.twin) : r.m, moved, adds: adds as Add[], floor: N.show[r.shape] };
}

function idsInto(x: unknown, out: Set<string>): void {
  if (Array.isArray(x)) { for (const v of x) idsInto(v, out); return; }
  if (!x || typeof x !== 'object') return;
  const id = (x as { id?: unknown }).id;
  if (typeof id === 'string') out.add(id);
  for (const v of Object.values(x as Record<string, unknown>)) idsInto(v, out);
}
function renameIn(x: unknown, map: Map<string, string>): unknown {
  if (typeof x === 'string') return map.get(x) ?? x;
  if (Array.isArray(x)) return x.map((v) => renameIn(v, map));
  if (!x || typeof x !== 'object') return x;
  const o = x as Record<string, unknown>;
  for (const k of Object.keys(o)) o[k] = renameIn(o[k], map);
  return o;
}
const baseId = (id: string): string => id.replace(/~s\d+$/, '');
function copyPiece(model: PackPiece, used: Set<string>): PackPiece {
  const ids = new Set<string>();
  idsInto(model, ids);
  let n = 1;
  while ([...ids].some((id) => used.has(baseId(id) + '~s' + n))) n++;
  const map = new Map<string, string>();
  for (const id of ids) { map.set(id, baseId(id) + '~s' + n); used.add(baseId(id) + '~s' + n); }
  return renameIn(clone(model), map) as PackPiece;
}
interface Built {
  d: PackData; touched: Set<string>; struct: Set<string>; modelOf: Map<string, string>; chains?: PackPiece[][]; tucked?: Set<string>;
  unit?: ReadonlyMap<string, string>;
}
const EVEN_TURN = 0.06;
function evenTurns(pcs: PackPiece[]): void {
  if (pcs.length < 3 || !pcs.every((t) => t.turretType === 'regular')) return;
  const old = pcs.slice(0, -1).map((t) => num(t.delay, 0));
  const steps: number[] = [];
  for (let k = 1; k < old.length; k++) steps.push(((((old[k] - old[k - 1] + 0.5) % 1) + 1) % 1) - 0.5);
  const mean = steps.reduce((s, v) => s + v, 0) / steps.length;
  if (steps.some((s) => Math.abs(s - mean) > EVEN_TURN)) return;
  const st = Math.sign(mean) * Math.min(Math.abs(mean), 1 / pcs.length);
  pcs.forEach((t, k) => { t.delay = r3((((old[0] + k * st) % 1) + 1) % 1); });
}
const STACK_TOGETHER = 0.05;
function stackTurns(pcs: PackPiece[]): void {
  if (pcs.length < 2 || !pcs.every((t) => t.turretType === 'regular' && num(t.bps, 0) > 0)) return;
  const I = (t: PackPiece): number => 1000 / num(t.bps, 0);
  const I0 = I(pcs[0]), at = pcs.map((t) => num(t.delay, 0) * I(t));
  let together = false;
  for (let i = 0; i < at.length && !together; i++) for (let j = i + 1; j < at.length; j++) {
    let d = Math.abs(at[i] - at[j]) % I0;
    d = Math.min(d, I0 - d);
    if (d <= STACK_TOGETHER * I0) { together = true; break; }
  }
  if (!together) return;
  const lens = pcs.map((t) => num(t.length, 1));
  for (let i = 0; i < lens.length; i++) for (let j = i + 1; j < lens.length; j++) if (Math.abs(lens[i] - lens[j]) <= TOL.len) return;
  const order = pcs.slice().sort((p, q) => num(q.length, 1) - num(p.length, 1));
  const If = I(order[0]), n = order.length;
  const at0 = SMALL_FIX.G1458 !== 0 ? (num(order[0].delay, 0) * If) % (If / n) : num(order[0].delay, 0) * If;
  order.forEach((t, k) => { t.delay = r3(((((at0 + k * If / n) / I(t)) % 1) + 1) % 1); });
}
function countLight(d: PackData, key: string): number {
  const onPlate = new Set<string>();
  for (const L of d.bodyLayers || []) for (const id of L.turretIds || []) onPlate.add(id);
  let n = 0;
  for (const t of d.turrets) {
    if (onPlate.has(t.id)) continue;
    const k = t.turretType === 'auto' ? 'auto' : t.turretType === 'regular' ? 'gun/' + visOf(t) : 'deco';
    if (k === key) n++;
  }
  return n;
}
const countOf = (d: PackData, key: string): number => (SMALL_FIX.G1537 !== 0 ? countLight(d, key) : infosOf(d).filter((n) => !n.plate && n.key === key).length);
function build(cur: PackData, plan: Plan): Built {
  const d = clone(cur);
  const byId = new Map(d.turrets.map((t) => [t.id, t]));
  const touched = new Set<string>(), struct = new Set(plan.struct.map((n) => n.t.id)), modelOf = new Map<string, string>();
  for (const [n, p] of plan.moved) { setPose(byId.get(n.t.id)!, p); touched.add(n.t.id); }
  const used = new Set<string>();
  idsInto(d, used);
  const made: [Add, PackPiece][] = [];
  for (const ad of plan.adds) {
    const c = copyPiece(byId.get(ad.model.t.id)!, used);
    setPose(c, ad.pose);
    if (ad.delay !== null) c.delay = ad.delay;
    const at = d.turrets.findIndex((t) => t.id === ad.next.t.id);
    d.turrets.splice(ad.before ? at : at + 1, 0, c);
    touched.add(c.id); struct.add(c.id); modelOf.set(c.id, ad.model.t.id);
    made.push([ad, c]);
  }
  if (plan.narrow !== undefined && plan.narrow < 1) for (const t of d.turrets) if (struct.has(t.id) && t.turretType !== 'auto') { t.width = num(t.width, 0) * plan.narrow; touched.add(t.id); }
  const chains: PackPiece[][] = [];
  for (const [ad, c] of made) if (ad.chain) { const ch = ad.chain.map((n) => byId.get(n.t.id)!).concat([c]); evenTurns(ch); if (ad.stack) stackTurns(ch); chains.push(ch); }
  if (d.globalMaxAliveEnabled && num(d.globalMaxAlive, 0) > 0 && (plan.key === 'gun/drone' || plan.key === 'gun/minion')) {
    const before = countOf(cur, plan.key);
    if (before > 0) d.globalMaxAlive = Math.round(num(d.globalMaxAlive, 0) * countOf(d, plan.key) / before);
  }
  if ('recorded' in d) d.recorded = null;
  return { d, touched, struct, modelOf, chains };
}
const STRETCH = [1, 1.25, 1.5, 1.75, 2, 2.5, 3];
function stretched(cur: PackData, b: Built, floor: number): boolean {
  const chains = (b.chains || []).filter((c) => c.length >= 3);
  if (!chains.length) return roomOk(cur, b, floor, true);
  const from = chains.map((c) => c.map((t) => num(t.length, 1)));
  for (const s of STRETCH) {
    chains.forEach((c, ci) => {
      const L = from[ci], n = c.length - 1, step = L[n] - L[n - 1], front = L[n - 1] + s * step;
      c.forEach((t, k) => { t.length = L[0] + (front - L[0]) * k / n; if (s > 1) b.touched.add(t.id); });
    });
    if (roomOk(cur, b, floor, true)) return true;
  }
  return false;
}
function roomOk(cur: PackData, b: Built, floor: number, ofKind: boolean): boolean {
  const sides = num(cur.tankSides, 0);
  const pc = partsOf(cur), pn = partsOf(b.d);
  const at = new Map(pn.map((p, k) => [p.id, k])), atC = new Map(pc.map((p, k) => [p.id, k]));
  const model = (id: string) => b.modelOf.get(id) ?? id;
  for (const t of b.d.turrets) {
    if (!b.touched.has(t.id) || t.turretType === 'auto') continue;
    const m = cur.turrets.find((u) => u.id === model(t.id));
    if (m && m.turretType !== 'auto' && sideOut(m, sides) <= SIDE_TOL && sideOut(t, sides) > SIDE_TOL) return false;
  }
  for (const t of b.d.turrets) {
    if (!b.touched.has(t.id) || t.turretType === 'auto') continue;
    const m = cur.turrets.find((u) => u.id === model(t.id));
    if (m && m.turretType !== 'auto' && rootOutOf(m, sides) <= ROOT_TOL && rootOutOf(t, sides) > ROOT_TOL) return false;
  }
  for (const t of b.d.turrets) {
    if (!b.touched.has(t.id) || t.turretType === 'auto') continue;
    const cap = (ofKind && N.kindMax[visOf(t)]) || [N.reachMax, N.muzzleMax];
    const a = num(t.angle, 0), reach = num(t.xOffset, 0) * Math.cos(a) + num(t.yOffset, 0) * Math.sin(a) + lenR(num(t.length, 1));
    if (reach > cap[0] + 1e-9 || widR(num(t.width, 0)) * Math.max(1, num(t.aspect, 1)) > cap[1] + 1e-9) return false;
  }
  for (const id of b.touched) {
    const p = pn[at.get(id)!], m = pc[atC.get(model(id))!];
    if (!p || !m || (Math.abs(p.x - m.x) < 1e-6 && Math.abs(p.y - m.y) < 1e-6) || inDrawnBody(p.x, p.y, sides, 1.02)) continue;
    if (inDrawnBody(m.x, m.y, sides, 1.02)) return false;
    if (!pn.some((q) => (!b.struct.has(q.id) || ownTurret(b, id, q.id)) && inShape(p.x, p.y, q))) return false;
  }
  const curOver = (u: string, v: string): number => {
    const i = atC.get(u), j = atC.get(v);
    if (i === undefined || j === undefined || i === j) return 0;
    return i > j ? overShare(pc[i], pc[j], sides) : overShare(pc[j], pc[i], sides);
  };
  const geoOf = new Map(infosOf(b.d).map((n) => [n.t.id, n.geo]));
  let own = 0, ownAll = 0;
  const tuck = b.tucked && b.tucked.size ? b.tucked : null;
  for (let h = 0; h < pc.length; h++) for (let l = 0; l < h; l++) {
    if (!b.struct.has(pc[h].id) || !b.struct.has(pc[l].id)) continue;
    if (pc[h].auto || pc[l].auto) own = Math.max(own, overShare(pc[h], pc[l], sides));
    if (tuck) ownAll = Math.max(ownAll, overShare(pc[h], pc[l], sides));
  }
  for (let h = 0; h < pn.length; h++) for (let l = 0; l < h; l++) {
    const H = pn[h], L = pn[l];
    if (!b.touched.has(H.id) && !b.touched.has(L.id)) continue;
    if (b.struct.has(H.id) && b.struct.has(L.id)) {
      if ((H.auto || L.auto) && overShare(H, L, sides) > Math.max(N.overBar, own)) return false;
      if (tuck && (tuck.has(H.id) || tuck.has(L.id)) && overShare(H, L, sides) > ownAll + N.overBar) return false;
      continue;
    }
    const sh = overShare(H, L, sides);
    if (sh > N.overBar) { const was = curOver(model(H.id), model(L.id)); if (was <= N.overBar || (sh > was + N.overBar && geoOf.get(H.id) === geoOf.get(L.id))) return false; }
  }
  if (floor > 0) for (const id of b.struct) {
    const k = at.get(id);
    if (k === undefined) continue;
    const s = showOf(pn, k, sides);
    if (s >= floor) continue;
    const kc = b.modelOf.has(id) ? undefined : atC.get(id);
    if (kc === undefined || s < showOf(pc, kc, sides) - 0.02) return false;
  }
  return true;
}
function landDamage(cur: PackData, b: Built): boolean {
  const before = strongerFire(cur), mine = strongerFire(b.d, (t) => b.struct.has(t.id)), rest = strongerFire(b.d, (t) => !b.struct.has(t.id));
  if (!(before > 0) || !(mine > 0)) return false;
  const want = (N.power * before - rest) / mine;
  const low = SMALL_FIX.R1250 !== 0 && want > 0 ? COPY_LEAST : 1 / (N.power * N.power);
  const k = Math.min(N.power * N.power, Math.max(low, want));
  for (const t of b.d.turrets) if (b.struct.has(t.id)) scaleDamage(t, k);
  landRest(b.d, b.struct, before);
  return true;
}
const COPY_LEAST = 0.25;
function landRest(d: PackData, grown: { has(id: string): boolean }, before: number): void {
  if (SMALL_FIX.R1250 === 0) return;
  const mine = strongerFire(d, (t) => grown.has(t.id)), rest = strongerFire(d, (t) => !grown.has(t.id)), want = N.power * before;
  if (!(rest > 0) || mine + rest >= want * 0.99) return;
  const k = Math.min(N.power * N.power, (want - mine) / rest);
  for (const t of d.turrets) if (!grown.has(t.id)) scaleDamage(t, k);
}
function tucked(cur: PackData, b: Built, ring: boolean): boolean {
  const sides = num(cur.tankSides, 0);
  const was = new Map(cur.turrets.map((t) => [t.id, t]));
  const within = (t: PackPiece): boolean => { const m = was.get(b.modelOf.get(t.id) ?? t.id); return !!m && m.turretType !== 'auto' && rootOutOf(m, sides) <= ROOT_TOL; };
  const out = b.d.turrets.filter((t) => b.touched.has(t.id) && t.turretType !== 'auto' && within(t) && rootOutOf(t, sides) > ROOT_TOL);
  if (!out.length) return true;
  if (out.some((t) => !inDrawnBody(num(t.xOffset, 0), num(t.yOffset, 0), sides, 1.02))) return false;
  const move = b.d.turrets.filter((t) => (ring ? b.struct.has(t.id) : b.modelOf.has(t.id) || out.includes(t)));
  const at = new Map(move.map((t) => [t, [num(t.xOffset, 0), num(t.yOffset, 0)]]));
  const k = tuckIn((f) => Math.max(...out.map((t) => { const [x, y] = at.get(t)!; return rootOutAt(x * f, y * f, num(t.angle, 0), widR(num(t.width, 0)) / 2, sides); })), TUCK_LEAST);
  if (!(k > 0)) return false;
  for (const t of move) { const [x, y] = at.get(t)!; t.xOffset = x * k; t.yOffset = y * k; b.touched.add(t.id); }
  b.tucked = new Set(move.map((t) => t.id));
  return true;
}
function countStep(cur: PackData, plan: Plan | null): StrongerResult | null {
  if (!plan) return null;
  if (SMALL_FIX.R1187RW !== 0 && leavesTurret(cur, plan)) return null;
  const b = build(cur, plan);
  if (!tucked(cur, b, plan.ring === true)) return null;
  if (!(plan.stretch ? stretched(cur, b, plan.floor) : roomOk(cur, b, plan.floor, true)) || !landDamage(cur, b)) return null;
  return { data: b.d, what: plan.what, count: { from: countOf(cur, plan.key), to: countOf(b.d, plan.key) } };
}

interface Main { m: Info; group: Info[]; }
function mainOf(I: Info[], d: PackData): Main | null {
  const m = I.find((n) => n.t.id === d.primaryTurretId);
  if (!m || m.auto || m.plate || m.key === 'deco' || !(m.fire > 0)) return null;
  return { m, group: I.filter((n) => !n.plate && n.geo === m.geo && firesAlike(n.t, m.t)) };
}
function mainBefore(main: Main, P: Info[]): Info | null {
  const L = num(main.m.t.length, 1), W = Math.max(1e-9, num(main.m.t.width, 0));
  let best: Info | null = null, bd = Infinity;
  for (const n of P) {
    if (n.key !== main.m.key || Math.hypot(n.x - main.m.x, n.y - main.m.y) > 0.1 || Math.abs(wrapDeg((n.a - main.m.a) / DEG)) > 3) continue;
    const dd = Math.abs(Math.log(num(n.t.length, 1) / L)) + Math.abs(Math.log(Math.max(1e-9, num(n.t.width, 0)) / W));
    if (dd < bd) { best = n; bd = dd; }
  }
  return best;
}
const reachOf = (n: Info, len: number): number => n.x * Math.cos(n.a) + n.y * Math.sin(n.a) + lenR(len);
const muzzleOf = (n: Info, wid: number): number => widR(wid) * Math.max(1, num(n.t.aspect, 1));
function grow(k: number, size: (k: number) => number, max: number): number {
  if (k <= 1) return 1;
  if (size(k) <= max) return k;
  let lo = 1, hi = k;
  for (let it = 0; it < 40; it++) { const mid = (lo + hi) / 2; if (size(mid) <= max) lo = mid; else hi = mid; }
  return Math.log(lo) >= 0.5 * Math.log(k) ? lo : 0;
}
const UNIT_TOL = 0.05;
function unitPiecesOf(cur: PackData, main: Main, skip: ReadonlySet<string>): Map<string, string> | null {
  const out = new Map<string, string>();
  const ids = new Set(main.group.map((g) => g.t.id));
  for (const n of infosOf(cur)) {
    if (n.plate || n.auto || ids.has(n.t.id) || skip.has(n.t.id) || n.t.mountedTurretId) continue;
    const hw = widR(num(n.t.width, 0)) * Math.max(1, num(n.t.aspect, 1)) / 2, len = lenR(num(n.t.length, 1));
    let of: string | null = null;
    for (const g of main.group) {
      if (Math.abs(wrapDeg((n.a - g.a) / DEG)) > 3) continue;
      const ux = Math.cos(g.a), uy = Math.sin(g.a), dx = n.x - g.x, dy = n.y - g.y;
      const along = dx * ux + dy * uy, across = Math.abs(-dx * uy + dy * ux);
      const hwG = widR(num(g.t.width, 0)) * Math.max(1, num(g.t.aspect, 1)) / 2;
      if (along > lenR(num(g.t.length, 1)) + UNIT_TOL || along + len < -UNIT_TOL) continue;
      const casing = SMALL_FIX.R1220 !== 0 && across <= UNIT_TOL && Math.abs(along) <= UNIT_TOL && Math.abs(along + len - lenR(num(g.t.length, 1))) <= UNIT_TOL;
      const barrel = SMALL_FIX.G1540 !== 0 && fires(n.t) && Math.abs(along) <= UNIT_TOL && across <= hwG + hw + UNIT_TOL;
      if (!(across + hw <= hwG + UNIT_TOL) && !(across <= UNIT_TOL && Math.abs(hw - hwG) <= 0.15 * hwG) && !casing && !barrel) continue;
      if (of !== null && of !== g.t.id) return null;
      of = g.t.id;
    }
    if (of !== null) out.set(n.t.id, of);
  }
  if (SMALL_FIX.G1540 !== 0) {
    const I = infosOf(cur);
    for (let grew = true; grew;) {
      grew = false;
      const held = I.filter((u) => !u.plate && !u.auto && fires(u.t) && (ids.has(u.t.id) || out.has(u.t.id)));
      for (const n of I) {
        if (n.plate || n.auto || !fires(n.t) || ids.has(n.t.id) || skip.has(n.t.id) || n.t.mountedTurretId || out.has(n.t.id)) continue;
        const hw = widR(num(n.t.width, 0)) * Math.max(1, num(n.t.aspect, 1)) / 2;
        let of: string | null = null;
        for (const u of held) {
          if (Math.abs(wrapDeg((n.a - u.a) / DEG)) > 3) continue;
          const ux = Math.cos(u.a), uy = Math.sin(u.a), dx = n.x - u.x, dy = n.y - u.y;
          const hwU = widR(num(u.t.width, 0)) * Math.max(1, num(u.t.aspect, 1)) / 2;
          if (Math.abs(dx * ux + dy * uy) > UNIT_TOL || Math.abs(-dx * uy + dy * ux) > hwU + hw + UNIT_TOL) continue;
          const G = ids.has(u.t.id) ? u.t.id : (out.get(u.t.id) as string);
          if (of !== null && of !== G) return null;
          of = G;
        }
        if (of !== null) { out.set(n.t.id, of); grew = true; }
      }
    }
  }
  if (SMALL_FIX.R1220 !== 0) {
    const I = infosOf(cur), barrels = I.filter((u) => out.has(u.t.id) && fires(u.t));
    if (barrels.length) for (const n of I) {
      if (n.plate || n.auto || ids.has(n.t.id) || skip.has(n.t.id) || n.t.mountedTurretId || out.has(n.t.id)) continue;
      const len = lenR(num(n.t.length, 1));
      let of: string | null = null;
      for (const u of barrels) {
        if (Math.abs(wrapDeg((n.a - u.a) / DEG)) > 3) continue;
        const ux = Math.cos(u.a), uy = Math.sin(u.a), dx = n.x - u.x, dy = n.y - u.y;
        const along = dx * ux + dy * uy, across = Math.abs(-dx * uy + dy * ux);
        if (across > UNIT_TOL || Math.abs(along) > UNIT_TOL || Math.abs(along + len - lenR(num(u.t.length, 1))) > UNIT_TOL) continue;
        const G = out.get(u.t.id) as string;
        if (of !== null && of !== G) return null;
        of = G;
      }
      if (of !== null) out.set(n.t.id, of);
    }
  }
  if (SMALL_FIX.R1218 !== 0) {
    const I = infosOf(cur), hosts = I.filter((u) => !u.plate && !u.auto && (ids.has(u.t.id) || out.has(u.t.id) || skip.has(u.t.id)));
    for (const n of I) {
      if (n.plate || !n.auto || !isProp(n.t)) continue;
      let of: string | null = null;
      for (const u of hosts) {
        if (!propOn(n.t, u.t)) continue;
        const G = ids.has(u.t.id) ? u.t.id : (out.get(u.t.id) ?? u.t.id);
        if (of !== null && of !== G) return null;
        of = G;
      }
      if (of !== null) out.set(n.t.id, of);
    }
  }
  return out;
}
function leavesTurret(cur: PackData, plan: Plan): boolean {
  if (SMALL_FIX.R1218 !== 0 && plan.adds.length) {
    const props = infosOf(cur).filter((n) => !n.plate && n.auto && isProp(n.t));
    if (props.some((p) => plan.adds.some((ad) => !ad.model.auto && propOn(p.t, ad.model.t)))) return true;
  }
  const moved: Info[] = [];
  for (const [n, p] of plan.moved) {
    if (n.auto) continue;
    const ux = Math.cos(n.a), uy = Math.sin(n.a);
    if (Math.abs(wrapRad(p.a - n.a)) > DEG || Math.abs(-(p.x - n.x) * uy + (p.y - n.y) * ux) > UNIT_TOL) moved.push(n);
  }
  if (!moved.length) return false;
  const own = new Set(plan.struct.map((n) => n.t.id));
  type Gun = { x: number; y: number; a: number; len: number; hw: number };
  const gunOf = (x: number, y: number, a: number, len: number, wid: number, asp: number): Gun => ({ x, y, a, len: lenR(len), hw: (widR(wid) * Math.max(1, asp)) / 2 });
  const rides = (n: Info, g: Gun): boolean => {
    if (Math.abs(wrapDeg((n.a - g.a) / DEG)) > 3) return false;
    const len = lenR(num(n.t.length, 1)), ux = Math.cos(g.a), uy = Math.sin(g.a), dx = n.x - g.x, dy = n.y - g.y;
    const along = dx * ux + dy * uy, across = Math.abs(-dx * uy + dy * ux);
    if (across > g.hw + UNIT_TOL || along > g.len + UNIT_TOL || along + len < -UNIT_TOL) return false;
    return !(along < -UNIT_TOL && along + len > g.len / 2);
  };
  const I = infosOf(cur), was = moved.map((n) => gunOf(n.x, n.y, n.a, num(n.t.length, 1), num(n.t.width, 0), num(n.t.aspect, 1)));
  const propRides = (n: Info, g: Gun): boolean => {
    const ux = Math.cos(g.a), uy = Math.sin(g.a), dx = n.x - g.x, dy = n.y - g.y, along = dx * ux + dy * uy;
    return Math.abs(-dx * uy + dy * ux) <= g.hw + UNIT_TOL && along >= -UNIT_TOL && along <= g.len + UNIT_TOL;
  };
  const rideOf = (n: Info, g: Gun): boolean => (n.auto ? propRides(n, g) : rides(n, g));
  const riders = I.filter((n) => !n.plate && (!n.auto || (SMALL_FIX.R1218 !== 0 && isProp(n.t))) && !n.t.mountedTurretId && !own.has(n.t.id) && was.some((g) => rideOf(n, g)));
  if (!riders.length) return false;
  const after: Gun[] = [];
  for (const n of plan.struct) {
    if (n.auto) continue;
    const p = plan.moved.get(n);
    after.push(p ? gunOf(p.x, p.y, p.a, p.len, p.wid, p.asp) : gunOf(n.x, n.y, n.a, num(n.t.length, 1), num(n.t.width, 0), num(n.t.aspect, 1)));
  }
  for (const ad of plan.adds) if (!ad.model.auto) after.push(gunOf(ad.pose.x, ad.pose.y, ad.pose.a, ad.pose.len, ad.pose.wid, ad.pose.asp));
  return riders.some((n) => !after.some((g) => rideOf(n, g)));
}
function growUnit(d: PackData, cur: PackData, unit: ReadonlyMap<string, string>): void {
  const sides = num(cur.tankSides, 0);
  const was = new Map(cur.turrets.map((t) => [t.id, t])), now = new Map(d.turrets.map((t) => [t.id, t]));
  for (const t of d.turrets) {
    const gid = unit.get(t.id), G0 = gid ? was.get(gid) : undefined, G1 = gid ? now.get(gid) : undefined, P0 = was.get(t.id);
    if (!G0 || !G1 || !P0) continue;
    const a = num(G0.angle, 0), ux = Math.cos(a), uy = Math.sin(a);
    const sA = lenR(num(G1.length, 1)) / lenR(num(G0.length, 1)), sW = num(G1.width, 0) / Math.max(1e-9, num(G0.width, 0));
    const dx = num(P0.xOffset, 0) - num(G0.xOffset, 0), dy = num(P0.yOffset, 0) - num(G0.yOffset, 0);
    const across = (-dx * uy + dy * ux) * sW, end = (dx * ux + dy * uy + lenR(num(P0.length, 1))) * sA;
    let along = (dx * ux + dy * uy) * sA;
    const at = (al: number): [number, number] => [num(G1.xOffset, 0) + al * ux - across * uy, num(G1.yOffset, 0) + al * uy + across * ux];
    const pa = num(P0.angle, 0), hw1 = widR(num(P0.width, 0) * sW) / 2;
    if (t.turretType !== 'auto' && rootOutOf(P0, sides) <= ROOT_TOL && rootOutAt(...at(along), pa, hw1, sides) > ROOT_TOL) {
      const kept = (num(P0.xOffset, 0) - num(G1.xOffset, 0)) * ux + (num(P0.yOffset, 0) - num(G1.yOffset, 0)) * uy;
      if (kept < end) along = kept;
    }
    [t.xOffset, t.yOffset] = at(along);
    if (t.turretType === 'auto') { t.autoCircleSize = num(P0.autoCircleSize, 25) * sW; continue; }
    t.length = Math.max(1, mapVal(end - along, 0.02, 21, 1, 100));
    t.width = num(P0.width, 0) * sW;
  }
}
const ownTurret = (b: Built, id: string, q: string): boolean => !!b.unit && b.unit.has(id) && q !== id && (q === b.unit.get(id) || b.unit.get(q) === b.unit.get(id));
function joinedOf(cur: PackData, main: Main): PackPiece[] {
  const out: PackPiece[] = [];
  const I = infosOf(cur);
  for (const g of main.group) {
    const ux = Math.cos(g.a), uy = Math.sin(g.a);
    const root = g.x * ux + g.y * uy, perp = -g.x * uy + g.y * ux, half = widR(num(g.t.width, 0)) / 2;
    for (const n of I) {
      if (n.plate || n.auto || main.group.includes(n) || out.includes(n.t)) continue;
      if (Math.abs(wrapDeg((n.a - g.a) / DEG)) > 3 || Math.abs(-n.x * uy + n.y * ux - perp) > 0.05) continue;
      if (Math.abs(n.x * ux + n.y * uy + lenR(num(n.t.length, 1)) - root) > 0.1) continue;
      if (Math.abs(widR(num(n.t.width, 0)) * Math.max(1, num(n.t.aspect, 1)) / 2 - half) > 0.15 * half) continue;
      out.push(n.t);
    }
  }
  return out;
}
function viewOfLonger(cur: PackData, d: PackData): number | null {
  const v = num(cur.fovMultiplier, 1);
  if (SMALL_FIX.R1187FV === 0 || !(v > N.viewFloor) || cur.cameraZoomEnabled === true) return null;
  const a = cur.turrets.find((t) => !!t && t.id === cur.primaryTurretId), b = d.turrets.find((t) => !!t && t.id === d.primaryTurretId);
  if (!a || !b || a.id !== b.id || !fires(b) || visOf(b) !== 'bullet') return null;
  const La = num(a.length, 1), Lb = num(b.length, 1);
  if (Lb < La * N.longSmall - 1e-9 || num(b.width, 0) > num(a.width, 0) * 1.01) return null;
  return v * Math.pow(lenR(Lb) / lenR(La), N.viewLong);
}
function mainStep(cur: PackData, main: Main, kl0: number, kw0: number, rate: { b: number; p: number } | null): StrongerResult | null {
  const L = num(main.m.t.length, 1), W = num(main.m.t.width, 0);
  const kl = grow(kl0, (k) => Math.max(...main.group.map((n) => reachOf(n, L * k))), N.reachMax) || (rate ? 0 : 1);
  let kw = grow(kw0, (k) => Math.max(...main.group.map((n) => muzzleOf(n, W * k))), N.muzzleMax);
  const sides = num(cur.tankSides, 0), joined = joinedOf(cur, main);
  if (kw > 1) {
    if (main.group.every((n) => sideOut(n.t, sides) <= SIDE_TOL)) kw = Math.min(kw, grow(kw, (k) => Math.max(...main.group.map((n) => sideOut({ ...n.t, width: W * k }, sides))), SIDE_TOL) || 1);
    else if (!joined.length) kw = 1;
  }
  const grp = new Set(main.group.map((n) => n.t));
  const tight = [...grp, ...joined].filter((t) => rootOutOf(t, sides) <= ROOT_TOL);
  const backOf = (t: PackPiece, sh: number): number => { const a = num(t.angle, 0); return (1 - sh) * Math.max(0, num(t.xOffset, 0) * Math.cos(a) + num(t.yOffset, 0) * Math.sin(a)); };
  const outAt = (t: PackPiece, sh: number, k: number): number => {
    const a = num(t.angle, 0), b = grp.has(t) ? backOf(t, sh) : 0;
    return rootOutAt(num(t.xOffset, 0) - b * Math.cos(a), num(t.yOffset, 0) - b * Math.sin(a), a, widR((grp.has(t) ? W : num(t.width, 0)) * k) / 2, sides);
  };
  const shareAt = (k: number): number => (tight.length ? tuckIn((sh) => Math.max(...tight.map((t) => outAt(t, sh, k))), joined.length ? 1 : TUCK_LEAST) : 1);
  if (kw > 1 && !(shareAt(kw) > 0)) {
    let lo = 1, hi = kw;
    for (let it = 0; it < 40; it++) { const mid = (lo + hi) / 2; if (shareAt(mid) > 0) lo = mid; else hi = mid; }
    kw = Math.log(lo) >= 0.5 * Math.log(kw) ? lo : 1;
  }
  const back = kw > 1 ? shareAt(kw) : 1;
  if (!kl || !kw || (rate ? kl === 1 : kw === 1)) return null;
  const d = clone(cur), ids = new Set(main.group.map((n) => n.t.id));
  const g = d.turrets.filter((t) => ids.has(t.id)), g0 = cur.turrets.filter((t) => ids.has(t.id));
  for (const t of g) { t.length = L * kl; t.width = W * kw; }
  if (back < 1) for (const t of g) {
    const a = num(t.angle, 0), b = backOf(t, back);
    t.xOffset = num(t.xOffset, 0) - b * Math.cos(a); t.yOffset = num(t.yOffset, 0) - b * Math.sin(a); t.length = num(t.length, 1) + b / (lenR(2) - lenR(1));
  }
  const jids = new Set(joined.map((t) => t.id));
  if (kw > 1) for (const t of d.turrets) if (jids.has(t.id)) t.width = num(t.width, 0) * kw;
  const unit = SMALL_FIX.R1187WS !== 0 ? unitPiecesOf(cur, main, jids) : new Map<string, string>();
  if (!unit) return null;
  growUnit(d, cur, unit);
  const both = new Set<string>([...ids, ...jids, ...unit.keys()]);
  for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) {
    const after = muzzleGap(g[i], g[j]);
    if (after < 0 && after < muzzleGap(g0[i], g0[j]) - 1e-9) return null;
  }
  if ('recorded' in d) d.recorded = null;
  if (!roomOk(cur, { d, touched: both, struct: both, modelOf: new Map(), unit }, 0, false)) return null;
  const before = strongerFire(cur), rest = strongerFire(d, (t) => !ids.has(t.id)), mine = strongerFire(d, (t) => ids.has(t.id));
  if (!(before > 0) || !(mine > 0)) return null;
  const k = Math.min(N.power * N.power, (N.power * before - rest) / mine);
  if (!rate) for (const t of g) scaleDamage(t, k);
  else {
    const kb = Math.pow(k, rate.b / (rate.b + rate.p)), kp = Math.pow(k, rate.p / (rate.b + rate.p));
    for (const t of g) { t.bps = num(t.bps, 0) * kb; t.bulletPenetration = num(t.bulletPenetration, 0) * kp; }
  }
  landRest(d, ids, before);
  const what = kw > 1 ? (kl > 1 ? 'bigger main gun' : 'wider main gun') : g.length > 1 ? 'longer barrels' : 'longer barrel';
  return { data: d, what, count: null };
}

function ringStep(cur: PackData, r: Ring, sides: number): StrongerResult | null {
  if (!ringRoomOk(r, sides)) return null;
  const s = countStep(cur, ringPlan(r, sides));
  if (SMALL_FIX.R1313F === 0 || s === null || (r.m.length + ringAdd(r, sides)) % 2 === 0) return s;
  const was = new Set(cur.turrets.map((t) => t.id)), mine = new Set(r.m.map((m) => m.t.id));
  if (!realmUnevenRing(s.data, new Set(s.data.turrets.filter((t) => mine.has(t.id) || !was.has(t.id)).map((t) => String(t.id))))) return s;
  return ringRoomOk(r, sides, true) ? countStep(cur, ringPlan(r, sides, true)) : null;
}

export function strongerStep(cur: PackData, prev: PackData | null, step: number, first: PackData | null = null): StrongerResult | null {
  if (SMALL_FIX.G1537 === 0 || !cur || !Array.isArray(cur.turrets)) return strongerStepOf(cur, prev, step, first);
  _infoD = null; _infoI = null;
  try { const I = infosOf(cur); _infoD = cur; _infoI = I; return strongerStepOf(cur, prev, step, first); } finally { _infoD = null; _infoI = null; }
}
function strongerStepOf(cur: PackData, prev: PackData | null, step: number, first: PackData | null): StrongerResult | null {
  if (!cur || !Array.isArray(cur.turrets)) return null;
  const I = infosOf(cur);
  const rings = ringsOf(I, cur.primaryTurretId), rows = rowsOf(I, rings), main = mainOf(I, cur);
  const tries: (() => StrongerResult | null)[] = [];
  const tried = new Set<Ring | Row>();
  const sides = num(cur.tankSides, 0);
  const ringTry = (r: Ring) => { if (tried.has(r)) return; tried.add(r); tries.push(() => ringStep(cur, r, sides)); };
  const rowTry = (r: Row) => {
    if (tried.has(r)) return;
    tried.add(r);
    for (const p of extendPlans(r)) tries.push(() => countStep(cur, p));
    if (r.shape === 'row') {
      tries.push(() => countStep(cur, insertPlan(r)));
      for (const k of NARROW) tries.push(() => { const p = insertPlan(r); return p && narrowSoFar(p.struct, first) * k >= NARROW_FLOOR - 1e-9 ? countStep(cur, { ...p, narrow: k }) : null; });
    }
  };
  if (prev && Array.isArray(prev.turrets)) {
    const P = infosOf(prev);
    const tally = (L: Info[]): Map<string, number> => { const m = new Map<string, number>(); for (const n of L) if (!n.plate) m.set(n.key, (m.get(n.key) ?? 0) + 1); return m; };
    const cI = SMALL_FIX.G1537 !== 0 ? tally(I) : null, cP = SMALL_FIX.G1537 !== 0 ? tally(P) : null;
    const grew = (key: string) => (cI !== null && cP !== null ? (cI.get(key) ?? 0) > (cP.get(key) ?? 0) : I.filter((n) => !n.plate && n.key === key).length > P.filter((n) => !n.plate && n.key === key).length);
    for (const r of rings) if (grew(r.key)) ringTry(r);
    for (const r of rows) if (grew(r.key)) rowTry(r);
    const was = main ? mainBefore(main, P) : null;
    if (main && was) {
      const rl = num(main.m.t.length, 1) / num(was.t.length, 1), rw = num(main.m.t.width, 0) / Math.max(1e-9, num(was.t.width, 0));
      const lg = (x: number) => (x > 1.01 ? Math.log(x) : 0);
      if (rw > 1.01) {
        if (step === 0) tries.push(() => mainStep(cur, main, rl > 1.01 ? Math.min(Math.max(rl, N.longSmall), N.longMax) : N.longSmall, Math.min(Math.max(rw, N.wideSmall), N.wideMax), null));
      } else if (rl > 1.01) {
        const sb = lg(num(main.m.t.bps, 0) / Math.max(1e-9, num(was.t.bps, 0)));
        const sp = lg(num(main.m.t.bulletPenetration, 0) / Math.max(1e-9, num(was.t.bulletPenetration, 0)));
        tries.push(() => mainStep(cur, main, Math.min(Math.max(rl, N.longSmall), N.longMax), 1, sb + sp > 0 ? { b: sb, p: sp } : { b: 1, p: 1 }));
      }
    }
  }
  if (step === 0 || !prev) {
    for (const r of rings) ringTry(r);
    for (const r of rows) rowTry(r);
    if (step === 0 && main && main.group.length === 1 && main.m.fire >= 0.5 * strongerFire(cur)) {
      tries.push(() => mainStep(cur, main, N.longSmall, N.wideSmall, null));
    }
  }
  for (const f of tries) {
    const r = f();
    if (!r) continue;
    if (SMALL_FIX.R1313F !== 0) { const n = realmUnevenRound(r.data); if (n !== 0 && n !== realmUnevenRound(cur)) continue; }
    const view = viewOfLonger(cur, r.data);
    if (view !== null) r.data.fovMultiplier = view;
    return r;
  }
  return null;
}

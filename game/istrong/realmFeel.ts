import type { PackData, PackPiece } from './realmTypes';
import { SMALL_FIX } from '../smallFixSwitch';

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);
const num = (v: unknown, d = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);

const PLACE_TOL = 0.05;
const TURN_TOL = 3;
const LOOK_TOL = 0.05;
const PLAY_TOL = 0.25;

interface Part { k: string; x: number; y: number; a: number; len: number; wid: number; n: number[]; }
export interface RealmFeel { sides: number; size: number; layers: number[][]; parts: Part[]; }

const degOf = (rad: unknown): number => { const d = (num(rad) * 180) / Math.PI; return ((d % 360) + 360) % 360; };
const turnGap = (a: number, b: number): number => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
function within(a: number, b: number, tol: number): boolean {
  const x = Math.abs(a), y = Math.abs(b);
  if (x < 1e-9 || y < 1e-9) return x < 1e-9 && y < 1e-9;
  return Math.abs(Math.log(x / y)) <= Math.log(1 + tol) + 1e-9;
}
function behOn(t: PackPiece): string {
  const out: string[] = [];
  for (const b of Array.isArray(t.projectileBehaviors) ? t.projectileBehaviors : []) if (isObj(b) && b.enabled !== false && typeof b.type === 'string') out.push(b.type);
  return out.sort().join(',');
}
function roundKind(t: PackPiece): string {
  const p = isObj(t.projectileType) ? t.projectileType : {};
  const fs = isObj(p.foodShape) ? p.foodShape : null;
  let carried = '';
  const D = isObj(p.customProjectileDesign) ? p.customProjectileDesign : null;
  if (D && Array.isArray(D.turrets)) carried += 'D[' + (D.turrets as PackPiece[]).map((u) => pieceKind(u)).sort().join(';') + ']';
  if (Array.isArray(p.subTurrets) && p.subTurrets.length) carried += 'S[' + (p.subTurrets as Obj[]).map((s) => String(s.childVisual) + (s.shootOnDeath ? '!' : '')).sort().join(';') + ']';
  return [p.visual ?? 'bullet', num(p.shape), p.motionType ?? '', fs ? String(fs.id ?? '') + '/' + num(fs.nested) : '', behOn(t), t.necro ? 'n' : '', t.healer ? 'h' : '', carried].join('|');
}
function pieceKind(t: PackPiece): string {
  const fires = num(t.bps) > 0;
  if (t.turretType === 'auto') {
    const subs = (Array.isArray(t.autoSubTurrets) ? t.autoSubTurrets : []).map((u) => pieceKind(u) + '@' + Math.round(degOf(u.angle) / 5) * 5 + ':' + Math.round(num(u.length)) + 'x' + Math.round(num(u.width)));
    return 'A|' + Math.round(num(t.autoCircleSize, 25)) + '|' + (t.autoCircleHidden ? 'h' : '') + '|' + subs.sort().join(';');
  }
  if (t.turretType === 'regular') return 'G|' + (fires ? 'f' : 'd') + '|' + roundKind(t);
  return 'P|' + String(t.turretType);
}
function playOf(t: PackPiece): number[] {
  if (t.turretType === 'auto') {
    let bps = 0, fire = 0;
    for (const u of Array.isArray(t.autoSubTurrets) ? t.autoSubTurrets : []) if (num(u.bps) > 0) { bps += num(u.bps); fire += Math.abs(num(u.bulletDamage)) * num(u.bps) * num(u.bulletPenetration); }
    return [bps, fire];
  }
  if (!(num(t.bps) > 0)) return [];
  const p = isObj(t.projectileType) ? t.projectileType : {};
  return [num(t.bps), Math.abs(num(t.bulletDamage)), num(t.bulletPenetration), num(t.speed), num(t.bulletLifetime), num(p.size, 1), num(p.maxAlive)];
}

export function feelOf(d: PackData): RealmFeel {
  const parts: Part[] = (d.turrets || []).map((t) => ({
    k: pieceKind(t), x: num(t.xOffset), y: num(t.yOffset), a: degOf(t.angle), len: num(t.length, 1), wid: num(t.width), n: playOf(t),
  }));
  const layers = (Array.isArray(d.bodyLayers) ? d.bodyLayers : []).map((L) => {
    const o = L as unknown as Obj;
    return [num(o.sides, -1), num(o.sizeRatio, 1), num(o.x), num(o.y), o.spinEnabled === true ? 1 : 0, o.stationary === true ? 1 : 0];
  });
  return { sides: num(d.tankSides), size: num((d as unknown as Obj).tankSize ?? (d as unknown as Obj).size, 1), layers, parts };
}

export function feelPlays(f: RealmFeel): RealmFeel {
  const parts: Part[] = [];
  for (const p of f.parts) {
    if (p.k.startsWith('G|d|') || p.k.startsWith('P|')) continue;
    parts.push(p.n.length === 7 ? { ...p, n: [p.n[0], p.n[1], p.n[2], p.n[3], p.n[5], p.n[6]] } : p);
  }
  return { sides: f.sides, size: f.size, layers: f.layers, parts };
}

const TURRET_WIDE = 0.2, TURRET_WIDE_X = 1.75;
const TURRET_LONG = 0.15, TURRET_MOUTH = 0.1;
const TURRET_PLACE = 0.1;
const TURRET_SPEED = 1, TURRET_LIFE = 0.4;
const EXACT_KEYS = ['length', 'width', 'aspect', 'bps', 'speed', 'bulletDamage', 'bulletPenetration', 'bulletLifetime'] as const;
const turretBarrelKind = (t: PackPiece): string => pieceKind(t).replace(/waitToCycle,|,?waitToCycle/g, '');
export function turretsAlike(A: PackPiece, B: PackPiece, look = false): 0 | 1 | 2 {
  const as = Array.isArray(A.autoSubTurrets) ? A.autoSubTurrets : [], bs = Array.isArray(B.autoSubTurrets) ? B.autoSubTurrets : [];
  if (as.length === 0 || as.length !== bs.length) return 0;
  let exact = true;
  const base = 2 * num(A.autoCircleSize, 25), used = new Uint8Array(bs.length);
  for (const p of as) {
    const kp = turretBarrelKind(p), fires = num(p.bps) > 0, sp = num(isObj(p.projectileType) ? p.projectileType.size : 1, 1);
    let hit = -1;
    for (let j = 0; j < bs.length && hit < 0; j++) {
      const q = bs[j];
      if (used[j] || turretBarrelKind(q) !== kp || turnGap(degOf(p.angle), degOf(q.angle)) > TURN_TOL || Math.abs(num(p.xOffset) - num(q.xOffset)) > TURRET_PLACE || Math.abs(num(p.yOffset) - num(q.yOffset)) > TURRET_PLACE) continue;
      if (!within(num(p.length, 1), num(q.length, 1), TURRET_LONG) || !within(num(p.aspect, 1), num(q.aspect, 1), TURRET_MOUTH)) continue;
      if (!within(num(p.width), num(q.width), TURRET_WIDE_X - 1) || Math.abs(num(p.width) - num(q.width)) > TURRET_WIDE * base) continue;
      if (fires) {
        const sq = num(isObj(q.projectileType) ? q.projectileType.size : 1, 1);
        if (!within(num(p.width) * sp, num(q.width) * sq, TURRET_WIDE_X - 1)) continue;
        if (look) { hit = j; continue; }
        if (SMALL_FIX.R1410 !== 0 && num(isObj(p.projectileType) ? p.projectileType.maxAlive : 0) !== num(isObj(q.projectileType) ? q.projectileType.maxAlive : 0)) continue;
        if (!within(num(p.bps), num(q.bps), PLAY_TOL) || !within(num(p.bulletDamage), num(q.bulletDamage), PLAY_TOL) || !within(num(p.bulletPenetration), num(q.bulletPenetration), PLAY_TOL)) continue;
        if (!within(num(p.speed), num(q.speed), TURRET_SPEED) || !within(num(p.bulletLifetime), num(q.bulletLifetime), TURRET_LIFE)) continue;
      }
      hit = j;
    }
    if (hit < 0) return 0;
    used[hit] = 1;
    const q = bs[hit];
    for (const k of EXACT_KEYS) if (!within(num(p[k]), num(q[k]), 1e-6)) exact = false;
  }
  return exact ? 2 : 1;
}

export function lookOf(d: PackData): RealmFeel {
  const f = feelOf(d), ts = d.turrets || [];
  f.parts = f.parts.map((p, i) => ({ ...p, n: [], k: lookKind(ts[i]) }));
  return f;
}
function lookKind(t: PackPiece): string {
  const glass = String(t.opacity ?? 1), over = t.aboveTankBody === true ? 'o' : '';
  if (t.turretType === 'auto') {
    const subs = (Array.isArray(t.autoSubTurrets) ? t.autoSubTurrets : []).map((u) => String(u.turretType) + '@' + Math.round(degOf(u.angle) / 5) * 5 + ':' + Math.round(num(u.length)) + 'x' + Math.round(num(u.width)) + 'x' + num(u.aspect, 1).toFixed(1) + ',' + num(u.xOffset).toFixed(1) + ',' + num(u.yOffset).toFixed(1));
    return 'A|' + Math.round(num(t.autoCircleSize, 25)) + '|' + (t.autoCircleHidden ? 'h' : '') + '|' + glass + '|' + subs.sort().join(';');
  }
  return String(t.turretType) + '|' + over + '|' + glass + '|' + num(t.aspect, 1).toFixed(1);
}

function roundForm(t: PackPiece): string {
  const p = isObj(t.projectileType) ? t.projectileType : {}, fs = isObj(p.foodShape) ? p.foodShape : null;
  return [p.visual ?? 'bullet', num(p.shape), fs ? String(fs.id ?? '') + '/' + num(fs.nested) : '', ridesOf(t).map((u) => String(u.turretType)).sort().join(',')].join('|');
}
function ridesOf(t: PackPiece): PackPiece[] {
  const p = isObj(t.projectileType) ? t.projectileType : {}, D = isObj(p.customProjectileDesign) ? p.customProjectileDesign : null;
  return D && Array.isArray(D.turrets) ? (D.turrets as PackPiece[]) : [];
}
const gunsFiring = (ts: readonly PackPiece[] | undefined, out: PackPiece[] = []): PackPiece[] => {
  for (const t of ts || []) { if (t.turretType === 'auto') gunsFiring(t.autoSubTurrets as PackPiece[] | undefined, out); else if (t.turretType === 'regular' && num(t.bps) > 0) out.push(t); }
  return out;
};
function ridesAlike(p: PackPiece, q: PackPiece, look: boolean): boolean {
  const as = ridesOf(p), bs = ridesOf(q), A = as.filter((u) => u.turretType === 'auto'), B = bs.filter((u) => u.turretType === 'auto');
  if (A.length !== B.length || !A.every((a, i) => within(num(a.autoCircleSize, 25), num(B[i].autoCircleSize, 25), TURRET_WIDE) && (turretsAlike(a, B[i], look) !== 0 || (!(a.autoSubTurrets as PackPiece[] | undefined)?.length && !(B[i].autoSubTurrets as PackPiece[] | undefined)?.length)))) return false;
  const x = as.filter((u) => u.turretType === 'regular'), y = bs.filter((u) => u.turretType === 'regular');
  return x.length === y.length && (x.length === 0 || turretsAlike({ autoSubTurrets: x } as unknown as PackPiece, { autoSubTurrets: y } as unknown as PackPiece, look) !== 0);
}
export function roundsAlike(a: PackData, b: PackData, look: boolean): boolean {
  const x = gunsFiring(a.turrets), y = gunsFiring(b.turrets), used = new Uint8Array(y.length);
  if (x.length !== y.length) return false;
  const wide = (t: PackPiece): number => num(t.width) * num(isObj(t.projectileType) ? t.projectileType.size : 1, 1);
  return x.every((p) => {
    const f = roundForm(p), w = wide(p), j = y.findIndex((q, i) => used[i] === 0 && turnGap(degOf(q.angle), degOf(p.angle)) <= TURN_TOL && Math.abs(num(q.xOffset) - num(p.xOffset)) <= TURRET_PLACE && Math.abs(num(q.yOffset) - num(p.yOffset)) <= TURRET_PLACE && roundForm(q) === f && within(wide(q), w, PLAY_TOL) && ridesAlike(p, q, look));
    if (j >= 0) used[j] = 1;
    return j >= 0;
  });
}

const HAIR = 0.02;
interface Bit { k: string; n: number[]; a: number; }
function bitsOf(d: PackData): { bits: Bit[]; body: number } {
  const bits: Bit[] = [], box = [-0.5, 0.5, -0.5, 0.5];
  const reach = (x: number, y: number): void => { box[0] = Math.min(box[0], x); box[1] = Math.max(box[1], x); box[2] = Math.min(box[2], y); box[3] = Math.max(box[3], y); };
  const glass = (t: PackPiece): string => String((t as Obj).opacity ?? 1);
  const barrel = (t: PackPiece, x: number, y: number, turn: number, sz: number, k: string): void => {
    const a = turn + num(t.angle), len = sz * (0.01 + ((num(t.length, 1) - 1) / 99) * 10.49), w = sz * num(t.width) * 0.0192;
    reach(x, y); reach(x + Math.cos(a) * len, y + Math.sin(a) * len);
    bits.push({ k: k + String(t.turretType) + '|' + glass(t) + (isObj((t as Obj).look) ? JSON.stringify((t as Obj).look) : ''), n: [x, y, len, w, w * num(t.aspect, 1)], a: degOf(a) });
  };
  for (const t of d.turrets || []) {
    const over = t.aboveTankBody === true ? 'o' : '', x = num(t.xOffset) / 2, y = num(t.yOffset) / 2;
    if (t.turretType !== 'auto') { barrel(t, x, y, 0, 1, over); continue; }
    const a = num(t.angle), r = num(t.autoCircleSize, 25) * 0.01344, c = Math.cos(a), s = Math.sin(a), o = t as Obj;
    bits.push({ k: 'A' + over + (t.autoCircleHidden ? 'h' : '') + '|' + glass(t) + '|' + num(o.autoCircleBaseSides) + '/' + num(o.autoCircleBaseDepth) + (o.autoCircleHealer ? 'x' : ''), n: [x, y, r], a: 0 });
    for (const u of (Array.isArray(t.autoSubTurrets) ? t.autoSubTurrets : []) as PackPiece[]) {
      const ux = num(u.xOffset) * r, uy = num(u.yOffset) * r;
      barrel(u, x + ux * c - uy * s, y + ux * s + uy * c, a, 2 * r, over + ((u as Obj).aboveBase === true ? 'b' : ''));
    }
  }
  const wide = Math.max(box[1] - box[0], box[3] - box[2]);
  for (const b of bits) b.n = b.n.map((z) => z / wide);
  return { bits, body: 0.5 / wide };
}
export function picSame(a: PackData, b: PackData, A: RealmFeel = lookOf(a), B: RealmFeel = lookOf(b), hair = HAIR): boolean {
  if (A.parts.length !== B.parts.length || !feelSame({ ...A, parts: [] }, { ...B, parts: [] })) return false;
  const p = bitsOf(a), q = bitsOf(b), used = new Uint8Array(q.bits.length);
  if (p.bits.length !== q.bits.length || Math.abs(p.body - q.body) > hair) return false;
  return p.bits.every((x) => {
    const j = q.bits.findIndex((y, i) => used[i] === 0 && y.k === x.k && turnGap(y.a, x.a) <= TURN_TOL && y.n.every((z, m) => Math.abs(z - x.n[m]) <= hair));
    if (j >= 0) used[j] = 1;
    return j >= 0;
  });
}

export function feelSame(A: RealmFeel, B: RealmFeel): boolean {
  if (Math.abs(A.sides - B.sides) > 1e-6 || !within(A.size, B.size, LOOK_TOL)) return false;
  if (A.layers.length !== B.layers.length || A.parts.length !== B.parts.length) return false;
  for (let i = 0; i < A.layers.length; i++) {
    const p = A.layers[i], q = B.layers[i];
    if (p[0] !== q[0] || p[4] !== q[4] || p[5] !== q[5] || !within(p[1], q[1], LOOK_TOL) || Math.abs(p[2] - q[2]) > PLACE_TOL || Math.abs(p[3] - q[3]) > PLACE_TOL) return false;
  }
  const used = new Uint8Array(B.parts.length);
  for (const p of A.parts) {
    let hit = -1;
    for (let j = 0; j < B.parts.length && hit < 0; j++) {
      const q = B.parts[j];
      if (used[j] || q.k !== p.k || Math.abs(q.x - p.x) > PLACE_TOL || Math.abs(q.y - p.y) > PLACE_TOL || turnGap(q.a, p.a) > TURN_TOL) continue;
      if (!within(q.len, p.len, LOOK_TOL) || !within(q.wid, p.wid, LOOK_TOL) || q.n.length !== p.n.length) continue;
      let ok = true;
      for (let m = 0; m < p.n.length && ok; m++) ok = within(p.n[m], q.n[m], PLAY_TOL);
      if (ok) hit = j;
    }
    if (hit < 0) return false;
    used[hit] = 1;
  }
  return true;
}

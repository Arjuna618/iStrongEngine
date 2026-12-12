import type { PackData, PackPiece } from './realmTypes';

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

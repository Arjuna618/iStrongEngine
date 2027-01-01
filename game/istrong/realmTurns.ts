import type { PackData, PackPiece } from './packBuild';
import { dummyGun } from './realmRounds';
import { SMALL_FIX } from '../smallFixSwitch';

const num = (v: unknown, d = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const TOGETHER = 0.05;
const AT_ONCE = 0.01;
const ONE_RELOAD = 0.05;
const SHOWS = 2;
const APART = 0.87;
const MAX_DEEP = 5;

type Gun = { t: PackPiece; a: number; side: number; len: number; plate: number; i: number; at: number; mount: string | null };
type Round = { subTurrets?: PackPiece[]; customProjectileDesign?: PackData | null; visual?: string; statCalculatorType?: string; motionType?: string };
type Turn = [PackPiece, number];
const roundOf = (t: PackPiece): Round => ((t as { projectileType?: unknown }).projectileType || {}) as Round;
const turnOf = (v: number): number => ((v % 1) + 1) % 1;
const gap = (a: number, b: number): number => { const v = turnOf(a - b); return Math.min(v, 1 - v); };
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const r3 = (v: number): number => Math.round(v * 1000) / 1000;
const waits = (t: PackPiece): boolean => ((t as { projectileBehaviors?: { type?: string; enabled?: boolean }[] }).projectileBehaviors || []).some((b) => !!b && b.type === 'waitToCycle' && b.enabled === true);
const takesTurn = (t: PackPiece, rides: boolean): boolean => !!t && t.turretType !== 'auto' && t.turretType !== 'decorative' && num(t.bps) > 0 && num(t.width) > 0 && num(t.length) >= SHOWS && !dummyGun(t) && (rides || !waits(t));
const mountOf = (id: string): string | null => (/~s\d/.test(id) ? null : id.replace(/__[a-z]+\d+/i, '__').replace(/~a\d+$/, '~a').replace(/^(d\d+)_\d+$/, '$1'));
function like(p: PackPiece, q: PackPiece): boolean {
  const a = roundOf(p), b = roundOf(q);
  return (p.altFire === true) === (q.altFire === true) && (p.alwaysShoot === true) === (q.alwaysShoot === true) && Math.abs(num(p.bps) / num(q.bps) - 1) < ONE_RELOAD
    && a.visual === b.visual && a.statCalculatorType === b.statCalculatorType && a.motionType === b.motionType;
}
const oneSpot = (p: Gun, q: Gun): boolean => p.plate === q.plate && Math.abs(wrap(p.a - q.a)) < 0.01 && Math.abs(p.side - q.side) < 0.03;
const near = (p: Gun, q: Gun): boolean => p.plate === q.plate && Math.abs(wrap(p.a - q.a)) <= APART;
function partners(p: Gun, q: Gun, set: readonly Gun[]): boolean {
  if (oneSpot(p, q)) return false;
  if (!near(p, q)) return true;
  if (Math.abs(p.side + q.side) > 0.05 || Math.abs(p.len - q.len) > 0.2) return false;
  const axis = p.a + wrap(q.a - p.a) / 2;
  return set.every((g) => Math.abs(wrap(g.a - axis)) > APART || set.some((h) => Math.abs(wrap(h.a + g.a - 2 * axis)) < 0.05 && Math.abs(h.side + g.side) < 0.05 && Math.abs(h.len - g.len) < 0.2));
}
const mayMeet = (p: Gun, q: Gun, set: readonly Gun[]): boolean => partners(p, q, set) || (p.mount !== null && p.mount === q.mount && !(oneSpot(p, q) && gap(p.at, q.at) < AT_ONCE));

function parted(set: readonly Gun[], out: Turn[]): void {
  const row = set.slice().sort((p, q) => (Math.abs(p.at - q.at) >= AT_ONCE ? p.at - q.at : q.len - p.len || p.i - q.i));
  const volleys: Gun[][] = [];
  for (const g of row) { const L = volleys[volleys.length - 1]; if (L && g.at - L[0].at <= TOGETHER) L.push(g); else volleys.push([g]); }
  const own = set.filter((g) => g.mount !== null), grown = own.length < set.length && !own.some((p, i) => own.some((q, j) => j > i && !partners(p, q, set)));
  const n = volleys.length, turnsTaken = n > 1 || grown, round = n > 1 && gap(volleys[n - 1][0].at, volleys[0][0].at) <= TOGETHER;
  const meet = (p: Gun, q: Gun): boolean => (turnsTaken ? mayMeet(p, q, set) : !oneSpot(p, q) || mayMeet(p, q, set));
  const clash = volleys.some((V) => V.some((p, i) => V.some((q, j) => j > i && !meet(p, q)))) || (round && volleys[n - 1].some((p) => volleys[0].some((q) => gap(p.at, q.at) <= TOGETHER && !meet(p, q))));
  if (!clash) return;
  const shots: Gun[][] = [];
  const part = (V: readonly Gun[]): void => {
    const S: Gun[][] = [];
    for (const g of V) { const s = S.find((m) => m.every((h) => (turnsTaken ? partners(g, h, set) : !oneSpot(g, h)))); if (s) s.push(g); else S.push([g]); }
    shots.push(...S);
  };
  let last: readonly Gun[] = [];
  if (round) {
    const back = volleys[n - 1].filter((g) => volleys[0].every((h) => partners(g, h, set)));
    volleys[0] = volleys[0].concat(back);
    last = volleys[n - 1].filter((g) => !back.includes(g));
    volleys.pop();
  }
  for (const V of volleys) part(V);
  if (last.length) part(last);
  const k = shots.length, from = row[0].at % (1 / k);
  shots.forEach((s, j) => { for (const g of s) out.push([g.t, r3(turnOf(from + j / k))]); });
}
function setTurns(ts: readonly PackPiece[], plateOf: (t: PackPiece) => number, out: Turn[], rides = false): void {
  const guns: Gun[] = [];
  ts.forEach((t, i) => {
    if (!t || !(num(t.bps) > 0)) return;
    const own = num(t.delay), at = own < 0 || own > 1 ? r3(turnOf(own)) : own;
    if (at !== own) out.push([t, at]);
    if (!takesTurn(t, rides)) return;
    const a = num(t.angle);
    guns.push({ t, a, side: -num(t.xOffset) * Math.sin(a) + num(t.yOffset) * Math.cos(a), len: num(t.length), plate: plateOf(t), i, at: turnOf(at), mount: mountOf(String(t.id)) });
  });
  const done = new Set<Gun>();
  for (const g of guns) {
    if (done.has(g)) continue;
    done.add(g);
    const set = [g];
    for (let k = 0; k < set.length; k++) for (const q of guns) if (!done.has(q) && like(g.t, q.t) && near(set[k], q)) { done.add(q); set.push(q); }
    if (set.length > 1) parted(set, out);
  }
}
function turnsIn(d: PackData, deep: number, out: Turn[]): Turn[] {
  if (!d || deep > MAX_DEEP) return out;
  const plate = new Map<string, number>();
  (d.bodyLayers || []).forEach((L, i) => { for (const id of L.turretIds || []) plate.set(id, i + 1); });
  setTurns(d.turrets || [], (t) => plate.get(t.id) || 0, out, deep > 0 && SMALL_FIX.C164 !== 0);
  const rounds = (t: PackPiece): void => {
    const p = roundOf(t);
    if (p.customProjectileDesign) turnsIn(p.customProjectileDesign, deep + 1, out);
    if (p.subTurrets && p.subTurrets.length) turnsIn({ turrets: p.subTurrets } as unknown as PackData, deep + 1, out);
  };
  for (const t of d.turrets || []) {
    if (!t) continue;
    if (t.turretType !== 'auto') { rounds(t); continue; }
    const subs = (t.autoSubTurrets || []) as PackPiece[];
    setTurns(subs, () => 0, out, deep > 0 && SMALL_FIX.G1567 !== 0);
    for (const u of subs) if (u) rounds(u);
  }
  return out;
}
export function realmTurns(d: PackData, shared = false): boolean {
  let L = turnsIn(d, 0, []);
  if (!L.length) return false;
  if (shared) { d.turrets = JSON.parse(JSON.stringify(d.turrets)) as PackPiece[]; L = turnsIn(d, 0, []); }
  for (const [t, at] of L) t.delay = at;
  return true;
}

const NOTHING = { size: 0.000015, damage: 0.00001, health: 0.00092, through: 0.8, life: 0.1, speed: -5, dense: 1.2 };
const WHEN = new Set(['waitToCycle', 'startsLoaded']);
const lenOf = (t: PackPiece): number => 0.02 + (num(t.length, 1) - 1) * 20.98 / 99;
const wideOf = (t: PackPiece): number => 0.0192 * num(t.width) * Math.max(1, num(t.aspect, 1));
export function realmKicks(d: PackData): void {
  const row = (list: PackPiece[]): void => {
    for (let i = 0; i < list.length; i++) {
      const u = list[i] as PackPiece & { kicks?: boolean };
      if (!u) continue;
      const marked = u.kicks === true;
      if ('kicks' in u) delete u.kicks;
      if (u.turretType !== 'decorative' || !(num(u.width) > 0) || (!marked && !dummyGun(u))) continue;
      const a = num(u.angle), c = Math.cos(a), s = Math.sin(a), on = num(u.xOffset) * c + num(u.yOffset) * s, side = num(u.yOffset) * c - num(u.xOffset) * s;
      let gun: PackPiece | null = null, best = Infinity;
      for (const g of list) {
        if (!g || g === u || g.turretType !== 'regular' || !(num(g.bps) > 0) || !(num(g.width) > 0) || (g.mountedTurretId || null) !== (u.mountedTurretId || null) || Math.abs(wrap(num(g.angle) - a)) > 0.05) continue;
        const go = num(g.xOffset) * c + num(g.yOffset) * s, gs = num(g.yOffset) * c - num(g.xOffset) * s, off = Math.abs(gs - side);
        if (go > on + lenOf(u) + 0.1 || go + lenOf(g) < on - 0.1 || off > Math.max(wideOf(g), wideOf(u))) continue;
        const far = off + (marked ? Math.abs(go - on - lenOf(u)) : 0) - 0.01 * wideOf(g);
        if (far < best) { best = far; gun = g; }
      }
      if (gun === null || num((roundOf(gun) as { maxAlive?: number }).maxAlive) > 0) continue;
      const n = structuredClone(gun) as PackPiece & Record<string, unknown>, own = u as PackPiece & Record<string, unknown>;
      for (const k of ['id', 'xOffset', 'yOffset', 'angle', 'width', 'aspect', 'length', 'renderLayer', 'aboveTankBody', 'alwaysAbove', 'color', 'colorMap', 'mountedTurretId', 'visualLayers', 'look']) { if (k in own) n[k] = own[k]; else delete n[k]; }
      const plain = (n.projectileBehaviors as { type?: string }[] | undefined) || [], r = n.projectileType as Record<string, unknown>;
      n.projectileBehaviors = plain.filter((b) => !!b && (b.type === 'motionGlide' || WHEN.has(String(b.type)))) as never;
      Object.assign(n, { speed: NOTHING.speed, knockback: 0, spread: 0, shudder: 0, bulletDamage: NOTHING.damage, bulletHealthBase: NOTHING.health, bulletPenetration: NOTHING.through, bulletLifetime: NOTHING.life, shootResist: 1, shootDensity: NOTHING.dense, fightResist: 1, healer: false, necro: false });
      Object.assign(r, { visual: 'bullet', shape: 0, size: NOTHING.size, useMuzzleSize: true, maxAlive: 0, lifetime: NOTHING.life, dieAtRange: false, motionType: 'glide', facingType: 'smoothWithMotion', subTurrets: [], customProjectileDesign: null, persistsAfterDeath: false, necroInfect: false });
      list[i] = n;
    }
  };
  row(d.turrets as PackPiece[]);
  for (const t of d.turrets) if (t && t.turretType === 'auto' && Array.isArray(t.autoSubTurrets)) row(t.autoSubTurrets as PackPiece[]);
}

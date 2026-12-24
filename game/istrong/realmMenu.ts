import type { PackData, PackLayer, PackPiece } from './packBuild';
import { bodyRadius, outOfBody } from './realmBody';
import { gapOf, outlineOf, type Drawn } from './realmDrawn';
import { mirrorPartOf } from './realmLook';
import { turretPieces } from './realmReview';
import { REALM_IS_HEAD, realmDesignGen, realmIsKey, realmStepKind, realmStrengthGen, type RealmEnv, type RealmStrength } from './realm';

export const PURPOSES = ['front', 'around', 'far', 'turret', 'away', 'shots'] as const;
export type Purpose = (typeof PURPOSES)[number];
export const MENU_FIRST = 6;
const STRONG = 0.97;
const APART = 0.08;
const AHEAD = 30, MORE = 1.02;

const n0 = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
type Round = { motionType?: string; lifetime?: number; visual?: string };
export function factsOf(d: PackData): [number, number, number] {
  let ahead = 0, all = 0, far = 0, flies = 0;
  const one = (t: PackPiece, aims: boolean): void => {
    if (t.turretType !== 'regular' || !(n0(t.bps) > 0) || !(n0(t.width) > 0)) return;
    const p = ((t as { projectileType?: unknown }).projectileType || {}) as Round, v = n0(t.bps) * Math.abs(n0(t.bulletDamage)), m = String(p.motionType || '');
    const finds = m === 'chase' || m === 'swarm' || m === 'motor', a = Math.abs((((n0(t.angle) * 180) / Math.PI + 540) % 360 + 360) % 360 - 180);
    all += v;
    if (aims || finds || a <= AHEAD) ahead += v;
    if (!finds) { flies += v; far += v * Math.abs(n0(t.speed)) * (p.visual === 'trap' ? 1 : n0(p.lifetime) > 0 ? n0(p.lifetime) : n0(t.bulletLifetime) || 1); }
  };
  for (const t of d.turrets || []) { if (!t) continue; if (t.turretType === 'auto') { for (const u of (t.autoSubTurrets || []) as PackPiece[]) if (u) one(u, true); } else one(t, false); }
  return [ahead, all, (flies > 0 ? far / flies : 0) * (n0((d as { fovMultiplier?: unknown }).fovMultiplier) || 1)];
}
export function purposeOf(cur: string, k: string, mine: readonly number[], its: readonly number[]): Purpose | '' {
  const s = realmStepKind(cur, k);
  if (s !== '') return s;
  if (!(mine[1] > 0) && !(its[1] > 0)) return '';
  const grows = (i: number): number => { const soft = 0.02 * (mine[1] + its[1]) + 1e-6; return i === 2 ? (mine[2] > 0 && its[2] > 0 ? its[2] / mine[2] : 1) : (its[i] + soft) / (mine[i] + soft); };
  const front = grows(0), around = grows(1), far = grows(2);
  if (far > MORE * Math.max(front, around)) return 'far';
  if (around > MORE * front) return 'around';
  return front > MORE * around || 2 * its[0] >= its[1] ? 'front' : 'around';
}

export interface TankPicture { n: number; at: Uint8Array }
const STEP = 0.07;
type Plate = { sides: number; x: number; y: number; size: number; c: number; s: number };
export function tankPicture(d: PackData): TankPicture { const g = tankPictureGen(d); let r = g.next(); while (!r.done) r = g.next(); return r.value; }
export function* tankPictureGen(d: PackData): Generator<void, TankPicture, void> {
  const ts = (d.turrets || []).map((t, i) => ({ t, i })).filter((q) => q.t && !q.t.look).sort((a, b) => n0(a.t.renderLayer) - n0(b.t.renderLayer) || a.i - b.i), on = new Map<string, PackLayer>(), P: (Drawn | Plate)[] = [];
  for (const L of d.bodyLayers || []) for (const id of L.turretIds || []) on.set(id, L);
  const put = (L: PackLayer | undefined, over: boolean): void => {
    for (const { t } of ts) if (on.get(t.id) === L && (t.aboveTankBody === true) === over) { if (t.turretType === 'auto') P.push(...turretPieces(d, t)); else if (n0(t.width) > 0) P.push(mirrorPartOf(d, t, 0)); }
  };
  const layer = (L: PackLayer): void => { const a = n0(L.initialAngle); put(L, false); P.push({ sides: n0(L.sides), x: n0(L.x), y: n0(L.y), size: n0(L.sizeRatio) || 1, c: Math.cos(a), s: Math.sin(a) }); put(L, true); };
  for (const L of d.bodyLayers || []) if (!(n0(L.renderOrder) < 0)) layer(L);
  put(undefined, false); P.push({ sides: n0(d.tankSides), x: 0, y: 0, size: 1, c: 1, s: 0 }); put(undefined, true);
  for (const L of d.bodyLayers || []) if (n0(L.renderOrder) < 0) layer(L);
  const e = outlineOf(d), wide = (p: Drawn | Plate): number => ('sides' in p ? p.size * bodyRadius(p.sides) : p.auto ? p.r : p.len + Math.max(p.hw0, p.hw1)) + e;
  let far = 1;
  for (const p of P) far = Math.max(far, Math.hypot(p.x, p.y) + wide(p));
  const n = Math.ceil(far / STEP), w = 2 * n + 1, at = new Uint8Array(w * w);
  let work = 0;
  for (const p of P) {
    if (work > 4000) { work = 0; yield; }
    const r = wide(p), i0 = Math.max(-n, Math.floor((p.x - r) / STEP)), i1 = Math.min(n, Math.ceil((p.x + r) / STEP)), j0 = Math.max(-n, Math.floor((p.y - r) / STEP)), j1 = Math.min(n, Math.ceil((p.y + r) / STEP));
    work += (i1 - i0 + 1) * (j1 - j0 + 1);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = i * STEP, y = j * STEP, u = x - p.x, v = y - p.y, g = 'sides' in p ? outOfBody((u * p.c + v * p.s) / p.size, (v * p.c - u * p.s) / p.size, p.sides) * p.size : gapOf(p, x, y);
      if (g <= e) at[(j + n) * w + i + n] = g > 0 ? 1 : 'sides' in p ? 3 : 2;
    }
  }
  return { n, at };
}
export function picturesDiffer(a: TankPicture, b: TankPicture): number {
  const n = Math.max(a.n, b.n), wa = 2 * a.n + 1, wb = 2 * b.n + 1;
  let all = 0, off = 0;
  for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
    const p = Math.abs(i) <= a.n && Math.abs(j) <= a.n ? a.at[(j + a.n) * wa + i + a.n] : 0, q = Math.abs(i) <= b.n && Math.abs(j) <= b.n ? b.at[(j + b.n) * wb + i + b.n] : 0;
    if (p !== 0 || q !== 0) { all++; if (p !== q) off++; }
  }
  return all > 0 ? off / all : 0;
}

function* rawOf(k: string, env: RealmEnv): Generator<void, PackData | null, void> {
  if (realmIsKey(k)) return env.fileOf(k.slice(REALM_IS_HEAD.length))?.data ?? null;
  return (yield* realmDesignGen(k, env)).file?.data ?? null;
}
const strongEnough = (mine: RealmStrength | null, its: RealmStrength | null, least: number): boolean => mine !== null && its !== null && its.worth >= least * mine.worth && its.heal >= least * mine.heal;

export function unsaidOf(d: PackData): string {
  const b = d as { statNamesType?: unknown; tankHP?: unknown; tankShieldCapacity?: unknown; tankBodyDamage?: unknown; tankMovementSpeed?: unknown; tankSize?: unknown }, near = (v: unknown): string => n0(v).toPrecision(3);
  const body = b.statNamesType === 'smasher' ? [b.tankHP, b.tankShieldCapacity, b.tankBodyDamage, b.tankMovementSpeed, b.tankSize].map(near).join(' ') : '', takes: string[] = [];
  const one = (t: PackPiece): void => { const p = (t as { projectileType?: { necroInfect?: unknown; statCalculatorType?: unknown } }).projectileType; if ((t as { necro?: unknown }).necro === true || p?.necroInfect === true || p?.statCalculatorType === 'necro') takes.push([t.bps, t.bulletDamage, t.speed, t.width].map(near).join(' ')); };
  for (const t of d.turrets || []) { if (!t) continue; if (t.turretType === 'auto') { for (const u of (t.autoSubTurrets || []) as PackPiece[]) if (u) one(u); } else one(t); }
  return body + '|' + takes.sort().join(',');
}

export function* menuOrderGen(cur: string, own: readonly string[], kids: readonly string[], env: RealmEnv): Generator<void, readonly string[], void> {
  const all = MENU_FIRST - own.length;
  if (all <= 0 || kids.length < 2) return kids;
  let places = all;
  const D = yield* rawOf(cur, env);
  const mine = D ? yield* realmStrengthGen(cur, env) : null;
  if (!D || mine === null) return kids;
  const facts = factsOf(D), unsaid = unsaidOf(D), seen: TankPicture[] = [yield* tankPictureGen(D)];
  yield;
  for (const k of own) { const O = yield* rawOf(k, env); if (O) seen.push(yield* tankPictureGen(O)); yield; }
  const cards: { k: string; is: Purpose | ''; look: TankPicture }[] = [], held: string[] = [], first: string[] = [], had = new Set<string>();
  for (let i = 0; i < kids.length; i++) {
    const k = kids[i], d = yield* rawOf(k, env);
    if (!d || unsaidOf(d) !== unsaid) { if (i < all) { held[i] = k; had.add(k); places--; } } else cards.push({ k, is: purposeOf(cur, k, facts, factsOf(d)), look: yield* tankPictureGen(d) });
    yield;
  }
  for (let round = 0; round < 2; round++) for (const p of PURPOSES) {
    if (first.length >= places) break;
    for (const c of cards) {
      if (c.is !== p || had.has(c.k)) continue;
      let like = false;
      if (p !== 'shots') for (const x of seen) { like = picturesDiffer(x, c.look) < APART; yield; if (like) break; }
      if (like) continue;
      if (!strongEnough(mine, yield* realmStrengthGen(c.k, env), STRONG)) continue;
      had.add(c.k); first.push(c.k); seen.push(c.look);
      break;
    }
  }
  for (const p of PURPOSES) if (first.length < places && !cards.some((c) => c.is === p && had.has(c.k))) for (const c of cards) if (c.is === p && strongEnough(mine, yield* realmStrengthGen(c.k, env), STRONG)) { had.add(c.k); first.push(c.k); break; }
  for (const c of cards) { if (first.length >= places) break; if (!had.has(c.k) && strongEnough(mine, yield* realmStrengthGen(c.k, env), STRONG)) { had.add(c.k); first.push(c.k); } }
  if (first.length === 0) return kids;
  const out: string[] = [], rest = kids.filter((k) => !had.has(k));
  for (let i = 0, f = 0, r = 0; out.length < kids.length; i++) out.push(held[i] ?? (f < first.length ? first[f++] : rest[r++]));
  return out;
}

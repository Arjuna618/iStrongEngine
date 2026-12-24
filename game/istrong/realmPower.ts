import type { PackData, PackPiece } from './packBuild';
import { POWER_BITE, POWER_FIT, POWER_SEEN, POWER_TOP } from './realmPower.generated';

export const POWER_SAFE = 0.85;
const MAX_DEEP = 5, SOFT = 3, PLAIN = 'bullet|glide';
type Round = { subTurrets?: PackPiece[]; customProjectileDesign?: { turrets?: PackPiece[] } | null; lifetime?: number; maxAlive?: number; size?: number; motionType?: string; statCalculatorType?: string; visual?: string };
const n0 = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const cl = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
const roundOf = (t: PackPiece): Round => ((t as { projectileType?: unknown }).projectileType || {}) as Round;
const fires = (t: PackPiece): boolean => t.turretType !== 'decorative' && n0(t.bps) > 0 && n0(t.width) > 0;

function gunsOf(ts: readonly PackPiece[] | undefined, auto: 0 | 1, out: [PackPiece, 0 | 1][]): [PackPiece, 0 | 1][] {
  for (const t of ts || []) {
    if (!t) continue;
    if (t.turretType === 'auto') gunsOf(t.autoSubTurrets as PackPiece[] | undefined, 1, out);
    else if (fires(t)) out.push([t, auto]);
  }
  return out;
}
function carriedBy(t: PackPiece): [PackPiece, 0 | 1][] {
  const p = roundOf(t);
  return gunsOf(p.customProjectileDesign ? p.customProjectileDesign.turrets : undefined, 1, gunsOf(p.subTurrets, 1, []));
}
const kindOf = (p: Round): string => String(p.statCalculatorType || p.visual || 'bullet');

function gunPower(t: PackPiece, auto: 0 | 1, many: number, deep: number, kinds: Map<string, number>, by?: (t: PackPiece, cls: string, v: number) => number, heals = false): number {
  if (deep > MAX_DEEP) return 0;
  const p = roundOf(t), bps = n0(t.bps), most = n0(p.maxAlive), life = n0(p.lifetime) > 0 ? n0(p.lifetime) : n0(t.bulletLifetime), dmg = n0(t.bulletDamage);
  let v = 0;
  if (dmg > 0 && (heals || t.healer !== true)) {
    const kind = kindOf(p), motion = String(p.motionType || ''), cls = kind + '|' + motion;
    const F = POWER_FIT[cls === PLAIN && deep > 0 ? PLAIN + '|carried' : cls] || POWER_FIT[PLAIN];
    const atOnce = (most > 0 ? Math.min(most, bps * (life > 0 ? life : 99)) : bps * (life || 1)) * many;
    const a = F[1] + Math.log(bps * many) + F[2] * Math.log(Math.max(0.02, n0(t.bulletHealthBase) || dmg)) + F[3] * Math.log(Math.max(0.05, n0(t.bulletPenetration) || 1)) + F[8] * Math.log(cl(n0(t.shootResist) || 1, 0.1, 20));
    const b = Math.log(Math.max(1e-3, atOnce)) + F[4] * Math.log(cl(Math.abs(n0(t.speed)) || 1, 0.5, 20)) + F[5] * Math.log(n0(t.width) / 20) + F[10] * Math.log(cl(n0(p.size) || 1, 0.2, 5));
    const m = Math.max(-a, -b), low = -(m + Math.log(Math.exp(SOFT * (-a - m)) + Math.exp(SOFT * (-b - m))) / SOFT);
    v = dmg * Math.exp(F[0] + F[6] * Math.log(1 + Math.max(0, n0(t.spread)) / 10) + F[7] * auto + F[9] * Math.log(cl(n0(t.shootDensity) || 1, 0.02, 50)) + low);
    if (by) v = by(t, cls, v);
    kinds.set(kind, (kinds.get(kind) || 0) + v);
  }
  const alive = most > 0 ? Math.min(most, bps * (life || 1)) : bps * (life || 1);
  for (const [u, au] of carriedBy(t)) v += gunPower(u, au, many * alive, deep + 1, kinds, by, heals);
  return v;
}
export function gunPowers(d: PackData, by: (t: PackPiece, top: PackPiece, cls: string, v: number) => number): { power: number; guns: [PackPiece, number][] } {
  const kinds = new Map<string, number>(), guns: [PackPiece, number][] = [];
  let power = 0;
  for (const top of d.turrets || []) for (const [t, au] of gunsOf([top], 0, [])) {
    const v = gunPower(t, au, 1, 0, kinds, (g, cls, w) => by(g, top, cls, w));
    guns.push([t, v]); power += v;
  }
  return { power, guns };
}
export function tankPower(d: PackData): { power: number; top: number; guns: [PackPiece, number][] } {
  const kinds = new Map<string, number>(), guns: [PackPiece, number][] = [];
  let power = 0, top = 0;
  for (const [t, au] of gunsOf(d.turrets, 0, [])) { const v = gunPower(t, au, 1, 0, kinds); guns.push([t, v]); power += v; }
  if (power > 0) for (const [k, v] of kinds) top += (v / power) * (POWER_TOP[k] ?? POWER_TOP.most);
  return { power, top, guns };
}
export function tankHits(d: PackData): { power: number; minions: number } {
  const kinds = new Map<string, number>();
  let power = 0, minions = 0;
  for (const [t, au] of gunsOf(d.turrets, 0, [])) { const v = gunPower(t, au, 1, 0, kinds, undefined, true); power += v; if (n0(roundOf(t).maxAlive) > 0 && carriedBy(t).length > 0) minions += v; }
  return { power, minions };
}
export function powerSeen(key: string): number {
  const w = key.slice(key.indexOf('~') + 1).split('~'), l = POWER_SEEN[w[0]];
  if (!l) return 1;
  let best = 1, n = 0;
  for (const [steps, c] of l) { const s = steps.split('~'); if (s.length >= n && s.every((x) => w.indexOf(x, 1) > 0)) { best = c; n = s.length; } }
  return best;
}
export function weaken(t: PackPiece, f: number, deep: number): void {
  if (deep > MAX_DEEP) return;
  for (const [u] of carriedBy(t)) weaken(u, f, deep + 1);
  if (t.healer !== true && n0(t.bulletDamage) > 0) t.bulletDamage = n0(t.bulletDamage) * f;
}
function bite(guns: readonly [PackPiece, 0 | 1][], deep: number): void {
  if (deep > MAX_DEEP) return;
  for (const [t] of guns) {
    if (t.healer !== true && n0(t.bulletDamage) > POWER_BITE) t.bulletDamage = POWER_BITE;
    bite(carriedBy(t), deep + 1);
  }
}
export function realmBite(d: PackData): void { bite(gunsOf(d.turrets, 0, []), 0); }
export function lowerGuns(guns: readonly [PackPiece, number][], want: number, slow: ((t: PackPiece) => number | null) | null = null): void {
  let left = want, n = guns.length, level = 0;
  for (const v of guns.map((g) => g[1]).sort((a, b) => a - b)) {
    level = left / n;
    if (v >= level) break;
    left -= v; n--;
  }
  for (const [t, v] of guns) if (v > level) {
    const f = level / v, fl = slow !== null ? slow(t) : null, b = n0(t.bps);
    if (fl === null || !(b > 0)) { weaken(t, f, 0); continue; }
    const nb = Math.min(b, Math.max(fl, b * f));
    t.bps = nb;
    const rest = f * b / nb;
    if (rest < 1 - 1e-12) weaken(t, rest, 0);
  }
}
export function realmPower(key: string, d: PackData, base: PackData | null, yard: { bps: number; dmg: number; slowest: ReadonlyMap<string, number> } | null = null): number {
  realmBite(d);
  const me = tankPower(d), k = powerSeen(key), power = me.power * k;
  let most = me.top * POWER_SAFE;
  if (!(power > most)) return 1;
  if (base) { const b = tankPower(base); most = Math.max(most, Math.min(b.power, b.top)); }
  if (!(power > most)) return 1;
  const want = most / k;
  const own = new Set<PackPiece>(d.turrets || []);
  const slow = yard && yard.bps > 0 && yard.dmg > 0 ? (t: PackPiece): number | null => {
    if (!own.has(t) || t.turretType !== 'regular' || t.healer === true || n0(roundOf(t).maxAlive) > 0 || !(n0(t.bps) / yard.bps < Math.abs(n0(t.bulletDamage)) / yard.dmg)) return null;
    const fl = yard.slowest.get(kindOf(roundOf(t)));
    return fl === undefined ? null : fl;
  } : null;
  lowerGuns(me.guns, want, slow);
  return want / me.power;
}

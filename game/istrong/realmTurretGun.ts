import type { PackPiece } from './packBuild';

export interface TurretGun { word: string; was: string; next: readonly string[]; }
export const TURRET_GUNS: Readonly<Record<string, TurretGun>> = {
  '39908d9dce63a990': { word: 'Hunter', was: 'hunter', next: ['predator'] },
  '12dd115f875046b9': { word: 'Rifle', was: 'rifle', next: ['musket'] },
  '1c89f54b1ffba0ca': { word: 'Queller', was: '8305ce66f5c8f5d7', next: ['f6234da2068683d7', '24d4440548f936c4'] },
  'a052e59644bd7f16': { word: 'Hurler', was: '64e92bbb7b06a132', next: ['17523d3b35f4e663', 'c656d9a6f951631c', 'd8734114ea4c3ca7'] },
};
export const TURRET_PICKS: readonly (readonly [string, string])[] = [
  ['39908d9dce63a990', 'predator'],
  ['39908d9dce63a990', '8e8e39eb69ebe619'],
  ['39908d9dce63a990', '4cd72f6bde531865'],
  ['39908d9dce63a990', 'f26818300410114f'],
  ['12dd115f875046b9', 'musket'],
  ['12dd115f875046b9', 'fa3ea18be885ed83'],
  ['12dd115f875046b9', '7e3e5f08bda4416f'],
  ['1c89f54b1ffba0ca', 'f6234da2068683d7'],
  ['1c89f54b1ffba0ca', '24d4440548f936c4'],
  ['a052e59644bd7f16', '17523d3b35f4e663'],
  ['a052e59644bd7f16', 'c656d9a6f951631c'],
  ['a052e59644bd7f16', 'd8734114ea4c3ca7'],
];
export function turretCards(base: string, arm: string | null, upgrades: (f: string) => readonly string[]): string[] {
  const next = TURRET_GUNS[base].next;
  return TURRET_PICKS.filter(([b, f]) => b === base && (next.indexOf(f) >= 0 ? arm === null : arm !== null && upgrades(arm).indexOf(f) >= 0)).map(([, f]) => f);
}
export const gunsAllNew = (key: string): boolean => key.indexOf('~W') > 0;

const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const same = (a: number, b: number): boolean => Math.abs(a - b) < 0.01;
const fires = (u: PackPiece): boolean => u.turretType === 'regular' && num(u.bps) > 0;
const lenOf = (u: PackPiece): number => 0.02 + ((num(u.length) || 1) - 1) * 20.98 / 99;
const wideOf = (u: PackPiece): number => num(u.width) * 1.92 / 50;
const written = (l: number): number => Math.max(1, 1 + (l - 0.02) * 99 / 20.98);
const outOf = (u: PackPiece): number => num(u.xOffset) * Math.cos(num(u.angle)) + num(u.yOffset) * Math.sin(num(u.angle));
const ON_BARREL = 0.5;

const plainPiece = (u: PackPiece): boolean => (u.turretType === 'regular' || u.turretType === 'decorative') && !u.mountedTurretId && !(u.autoSubTurrets && u.autoSubTurrets.length);
export const wholeTurret = (t: PackPiece): boolean => t.turretType === 'auto' && !t.mountedTurretId && (t.autoSubTurrets || []).some(fires) && (t.autoSubTurrets as PackPiece[]).every(plainPiece);
export const wholeGun = (ps: readonly PackPiece[]): boolean => ps.length > 0 && ps.length <= 10 && ps.some(fires) && ps.every((u) => {
  const v = (u.projectileType as { visual?: unknown } | undefined)?.visual;
  return plainPiece(u) && Math.cos(num(u.angle)) > 0.08 && (!fires(u) || v === undefined || v === 'bullet' || v === 'trap');
});

const ROUND_BODY = ['shootResist', 'shootDensity', 'fightResist', 'shudder'] as const;
const GUN = ['bps', 'bulletDamage', 'bulletPenetration', 'bulletHealthBase'] as const, FLIGHT = ['speed', 'bulletLifetime', 'spread', 'knockback'] as const, FLIGHT_MOST = 2;
interface Pair { s: PackPiece; w: PackPiece; }

function like(u: PackPiece, pairs: readonly Pair[]): Pair | null {
  let best: Pair | null = null;
  for (const p of pairs) if (best === null || Math.abs(wideOf(p.w) - wideOf(u)) < Math.abs(wideOf(best.w) - wideOf(u))) best = p;
  return best;
}
function shootAs(c: PackPiece, p: Pair): void {
  const s = p.s as Record<string, unknown>, w = p.w as Record<string, unknown>, o = c as Record<string, unknown>;
  for (const k of GUN) if (num(s[k]) > 0 && num(w[k]) > 0 && num(o[k]) > 0) o[k] = num(s[k]) * num(o[k]) / num(w[k]);
  for (const k of ROUND_BODY) if (typeof s[k] === 'number') o[k] = s[k];
  const flies = (a: unknown, b: unknown, v: unknown): number => { const r = num(b) > 0 ? num(v) / num(b) : 0; return num(a) * (r > 1 / FLIGHT_MOST && r < FLIGHT_MOST ? r : 1); };
  for (const k of FLIGHT) if (num(s[k]) > 0) o[k] = flies(s[k], w[k], o[k]);
  interface Round { size?: number; lifetime?: number; topSpeedRatio?: number; statCalculatorType?: string; customProjectileDesign?: { turrets?: PackPiece[] } | null; }
  const a = s.projectileType as Round | undefined, b = w.projectileType as Round | undefined, r = o.projectileType as Round | undefined;
  if (!a || !b || !r) return;
  if (num(a.size) > 0 && num(b.size) > 0 && num(r.size) > 0) r.size = num(a.size) * num(r.size) / num(b.size);
  for (const k of ['lifetime', 'topSpeedRatio'] as const) if (num(a[k]) > 0) r[k] = flies(a[k], b[k], r[k]);
  const da = a.customProjectileDesign, db = b.customProjectileDesign, dr = r.customProjectileDesign;
  if (dr && num(r.size) > 0) (dr as { size?: number }).size = r.size;
  if (dr && da && Array.isArray(s.projectileBehaviors)) o.projectileBehaviors = structuredClone(s.projectileBehaviors);
  const ga = (da?.turrets || []).find(fires), gb = (db?.turrets || []).find(fires);
  if (ga && gb) for (const g of dr?.turrets || []) if (fires(g)) shootAs(g, { s: ga, w: gb });
}

export function copyFor(g: PackPiece, id: string): PackPiece {
  const at = g.id.indexOf('__'), c = JSON.parse(at < 0 ? JSON.stringify(g) : JSON.stringify(g).split('"' + g.id.slice(0, at + 2)).join('"' + id + '_')) as PackPiece;
  c.id = id;
  return c;
}
export function layWholeGun(t: PackPiece, was: readonly PackPiece[], gun: readonly PackPiece[]): PackPiece[] | null {
  const sub = t.autoSubTurrets as PackPiece[], pairs: Pair[] = [];
  for (const w of was) {
    const s = sub.find((u) => fires(u) === fires(w) && same(num(u.angle), num(w.angle)) && same(wideOf(u), wideOf(w)) && same(num(u.xOffset), num(w.xOffset)) && same(num(u.yOffset), num(w.yOffset)) && !pairs.some((p) => p.s === u));
    if (s === undefined) return null;
    pairs.push({ s, w });
  }
  const shot = pairs.filter((p) => fires(p.w)), out: PackPiece[] = [];
  gun.forEach((g, j) => {
    const c = copyFor(g, t.id + '~a' + j), p = like(g, pairs) as Pair, more = lenOf(p.s) - lenOf(p.w);
    if (outOf(g) > ON_BARREL) { const a = num(g.angle); c.xOffset = num(g.xOffset) + more * Math.cos(a); c.yOffset = num(g.yOffset) + more * Math.sin(a); } else c.length = written(lenOf(g) + more);
    if (fires(g)) { const q = like(g, shot); if (q) shootAs(c, q); }
    out.push(c);
  });
  let mid = 0;
  for (const c of out) if (fires(c) && same(num(c.angle), 0) && same(num(c.yOffset), 0)) mid = Math.max(mid, wideOf(c));
  for (const s of sub) {
    if (pairs.some((p) => p.s === s) || s.turretType !== 'decorative' || mid <= 0 || mid >= wideOf(s)) continue;
    if (out.some((c) => c.turretType === 'decorative' && num(c.aspect) < 1 && outOf(c) <= ON_BARREL && lenOf(c) <= lenOf(s) + 0.4)) continue;
    const c = copyFor(s, t.id + '~a' + out.length);
    c.aspect = mid / wideOf(s);
    out.push(c);
  }
  return out;
}

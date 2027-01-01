import type { PackData, PackPiece } from './packBuild';
import { gunPowers, lowerGuns, tankPower } from './realmPower';
import { BOSS_FORM, BOSS_GUN, BOSS_SEAT } from './bossPower.generated';
import { SENTRY_SEEN, SENTRY_TOP } from './sentryPower.generated';
import { SMALL_FIX } from '../smallFixSwitch';
export const BOSS_SAFE = 0.85;
const _left = new Map<string, number>();
const LEFT_MAX = 6000;
function leave(key: string, most: number): void {
  _left.delete(key); _left.set(key, most);
  if (_left.size > LEFT_MAX) _left.delete(_left.keys().next().value as string);
}
const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

export function bossKind(key: string): string {
  const [, f, , a, b] = key.split('~');
  if (f === 'E') return a === 'own' ? 'g' : a;
  if (f === 'M') return 'M' + b;
  if (f === 'N') return 'N';
  if (f === 'R') return /^rogue/.test(a) ? 'R' : 'J';
  if (f === 'C') return /^(ares|gersemi|ezekiel|eris|selene)$/.test(a) ? 'T' : /^(ragnarok|kronos|amun)$/.test(a) ? 'O' : 'C';
  return '';
}
const seatOf = (p: PackPiece): string => {
  const t = p as PackPiece & { fov?: unknown; fireWithTank?: unknown; autoCircleFixed?: unknown; independent?: unknown };
  if (t.turretType !== 'auto') return 'f';
  if (num(t.fov) >= 300 || Math.hypot(num(t.xOffset), num(t.yOffset)) <= 0.15) return 'A';
  return t.fireWithTank === true || t.autoCircleFixed === true ? 'w' : t.independent === false ? 't' : 'a';
};
const r3 = (v: number): string => String(+v.toPrecision(3));
const AIM_TOP: Record<string, number> = { 'bullet|glide': 3.7, 'sustained|glide': 3.7, 'trap|glide': 5.1 };
const aimsNow = (p: PackPiece): boolean => { const t = p as PackPiece & { autoCircleSpin?: unknown; autoCircleSpinDirection?: unknown }; return t.turretType === 'auto' && t.autoCircleSpin === false && t.autoCircleSpinDirection === -1; };
export function bossGuns(d: PackData, by: (seat: string, gun: string, v: number) => number): { power: number; guns: [PackPiece, number][] } {
  return gunPowers(d, (t, top, cls, v) => {
    if (SMALL_FIX.R1380 !== 0 && AIM_TOP[cls] !== undefined && aimsNow(top)) v *= AIM_TOP[cls];
    const seat = cls + '|' + seatOf(top), p = (t as { projectileType?: { lifetime?: unknown } }).projectileType;
    return by(seat, seat + '|' + r3(num(t.bulletDamage)) + '|' + r3(num(t.bulletHealthBase)) + '|' + r3(num(p && p.lifetime) || num(t.bulletLifetime)), v);
  });
}
export function bossStrength(kind: string, d: PackData): { power: number; guns: [PackPiece, number][] } {
  const f = BOSS_FORM[kind] ? BOSS_FORM[kind][0] : 1;
  return bossGuns(d, (seat, gun, v) => v * f * (BOSS_SEAT[seat] ?? 0.5) * (BOSS_GUN[gun] ?? 1));
}
export function sentinelPower(d: PackData, own: readonly (PackData | undefined)[]): number {
  let most = 0;
  for (const o of own) if (o) most = Math.max(most, tankPower(o).power);
  const me = tankPower(d);
  if (!(most > 0) || !(me.power > most)) return 1;
  lowerGuns(me.guns, most);
  return most / me.power;
}
const ETERNAL_MOST = 1.5;
const AMUN = { own: 378, reads: { 'bullet|glide': 0.62, 'trap|glide': 0.58, 'trap|motor': 1.12, 'swarm|swarm': 1.16 } as Record<string, number> };
function eternalStrength(key: string, d: PackData): { power: number; guns: [PackPiece, number][] } {
  if (key.split('~')[3] !== 'amun') return bossStrength('O', d);
  const f = BOSS_FORM.O[0];
  return bossGuns(d, (seat, gun, v) => v * f * (BOSS_SEAT[seat] ?? 0.5) * (BOSS_GUN[gun] ?? 1) * (AMUN.reads[seat.slice(0, seat.lastIndexOf('|'))] ?? 1));
}
function sentryStrength(key: string, d: PackData): { power: number; guns: [PackPiece, number][] } {
  const me = bossStrength('s', d), k = SENTRY_SEEN.get(key.split('~')[4]) ?? 1;
  return { power: me.power * k, guns: me.guns.map(([t, v]): [PackPiece, number] => [t, v * k]) };
}
function sentryPower(key: string, d: PackData): number {
  if (key.startsWith('rb~E~0~')) return 1;
  const was = sentryStrength(key, d).power;
  if (!(was > SENTRY_TOP)) return 1;
  d.turrets = JSON.parse(JSON.stringify(d.turrets)) as PackPiece[];
  leave(key, SENTRY_TOP);
  lowerGuns(sentryStrength(key, d).guns, SENTRY_TOP);
  return SENTRY_TOP / was;
}
const RAM_HIT = 48;
export function bossTotal(key: string, d: PackData, healthK = 1): number {
  const b = d as PackData & { tankHP?: unknown; tankShieldCapacity?: unknown; tankBodyDamage?: unknown };
  let hit = bossHit(key, d);
  if (SMALL_FIX.R1287 !== 0 && key.startsWith('rb~X~')) hit += RAM_HIT * num(b.tankBodyDamage);
  return Math.sqrt(Math.max(0, hit) * Math.max(0, num(b.tankHP) / healthK + num(b.tankShieldCapacity)));
}
export function bossHeld(key: string, hit: number): void { if (SMALL_FIX.R1288 !== 0) leave(key, hit); }
export function bossHit(key: string, d: PackData): number {
  const left = SMALL_FIX.R1288 !== 0 ? _left.get(key) : undefined;
  return left !== undefined ? left : gunsHit(key, d);
}
export function bossBuffed(key: string, d: PackData, buff: (d: PackData) => boolean): void {
  const left = SMALL_FIX.R1398 !== 0 && SMALL_FIX.R1288 !== 0 ? _left.get(key) : undefined, was = left !== undefined ? gunsHit(key, d) : 0;
  if (buff(d) && left !== undefined && was > 0) leave(key, left + gunsHit(key, d) - was);
}
function gunsHit(key: string, d: PackData): number {
  const kind = bossKind(key);
  return key.startsWith('rb~S~') ? tankPower(d).power : kind === 's' && SMALL_FIX.G1555 !== 0 ? sentryStrength(key, d).power : kind === 'O' && SMALL_FIX.R1295 !== 0 ? eternalStrength(key, d).power : bossStrength(kind, d).power;
}
export function bossPower(key: string, d: PackData, base: PackData | null): number {
  const kind = bossKind(key), form = BOSS_FORM[kind];
  _left.delete(key);
  if (kind === 's' && SMALL_FIX.G1555 !== 0) return sentryPower(key, d);
  if (!form) return 1;
  const top = form[1];
  const O = kind === 'O' && SMALL_FIX.R1295 !== 0;
  let most = top * BOSS_SAFE, me = O ? eternalStrength(key, d) : bossStrength(kind, d);
  if (O && base) most = Math.min(most, ETERNAL_MOST * (key.split('~')[3] === 'amun' ? AMUN.own : bossStrength('O', base).power));
  if (!(me.power > most)) return 1;
  if (base) { const b = O ? eternalStrength(key, base).power : bossStrength(kind, base).power; if (b === me.power) return 1; most = Math.max(most, Math.min(b, top)); }
  if (!(me.power > most)) return 1;
  d.turrets = JSON.parse(JSON.stringify(d.turrets)) as PackPiece[];
  me = O ? eternalStrength(key, d) : bossStrength(kind, d);
  leave(key, most);
  lowerGuns(me.guns, most);
  return most / me.power;
}

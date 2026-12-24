import type { PackData, PackPiece } from './packBuild';
import { SMALL_FIX } from '../smallFixSwitch';
import { realmPushersOf } from './realmLook';

const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const fires = (t: PackPiece): boolean => !!t && t.turretType === 'regular' && num(t.bps) > 0;
const onRight = (t: PackPiece): boolean => t.altFire === true;
const pushOf = (ts: readonly PackPiece[], way: 1 | -1): number => {
  let s = 0;
  for (const t of ts) { const c = Math.cos(num(t.angle)) * way; if (c > 0.01) s += c * num(t.knockback) * num(t.bps); }
  return s;
};
const flies = (d: PackData, ts: readonly PackPiece[]): boolean => pushOf(ts, -1) > 1.5 * pushOf(ts, 1) || realmPushersOf(d) !== null;
const ahead = (ts: readonly PackPiece[], way: 1 | -1): boolean => ts.some((t) => Math.cos(num(t.angle)) * way > 0.01);
const scalePush = (ts: readonly PackPiece[], way: 1 | -1, k: number): void => { for (const t of ts) if (Math.cos(num(t.angle)) * way > 0.01) t.knockback = num(t.knockback) * k; };

export function realmPushNoted(d: PackData): Map<string, number> | null {
  const ts = (d.turrets || []).filter(fires);
  return SMALL_FIX.R1303 !== 0 && flies(d, ts) ? new Map(ts.map((t) => [t.id, num(t.bps)])) : null;
}
export function realmPushAgain(d: PackData, had: ReadonlyMap<string, number> | null): void {
  if (had === null) return;
  for (const t of d.turrets || []) {
    const b = had.get(t.id);
    if (b === undefined || !fires(t)) continue;
    const k = b / num(t.bps);
    if (k < 1 || Math.cos(num(t.angle)) < -0.01) t.knockback = num(t.knockback) * Math.min(2, k);
  }
}

export function realmKeepGuns(d: PackData, out: PackData, group: ReadonlySet<string>): void {
  if (SMALL_FIX.R1282 === 0 && SMALL_FIX.R1303 === 0) return;
  const same = new Set<PackPiece>(d.turrets || []);
  const before = (d.turrets || []).filter(fires), after = (out.turrets || []).filter(fires);
  const had = new Set<string>(before.map((t) => t.id)), left = new Set<string>(after.map((t) => t.id));
  const was = before.filter((t) => !left.has(t.id) || group.has(t.id)), now = after.filter((t) => !same.has(t) && (!had.has(t.id) || group.has(t.id)));
  if (was.length === 0 || now.length === 0) return;
  if (SMALL_FIX.R1282 !== 0) {
    if (was.every(onRight)) { for (const t of now) t.altFire = true; }
    else if (!was.some(onRight) && now.every(onRight)) for (const t of now) t.altFire = false;
  }
  if (SMALL_FIX.R1303 !== 0 && flies(d, before)) {
    const f0 = pushOf(was, 1), f1 = pushOf(now, 1), b0 = pushOf(was, -1), b1 = pushOf(now, -1);
    if (ahead(was, 1) && f1 > f0) scalePush(now, 1, f0 / f1);
    if (b1 > 0 && b1 < b0) scalePush(now, -1, b0 / b1);
  }
}

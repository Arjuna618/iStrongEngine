import { SMALL_FIX } from './smallFixSwitch';

type Gun = { partPool?: string; partPoolMax?: number; projectileType?: { maxAlive?: number } | null };

export function apartGun(t: Gun): boolean {
  return SMALL_FIX.R1353 !== 0 && typeof t.partPool === 'string' && t.partPool !== '';
}
export function partMostOf(t: Gun): number {
  return apartGun(t) ? t.partPoolMax ?? 0 : 0;
}
export function unitsOfGun(turrets: readonly Gun[], t: Gun): number {
  const pt = t.projectileType, most = partMostOf(t), own = pt && (pt.maxAlive || 0) > 0 ? pt.maxAlive || 0 : 4;
  if (most <= 0) return own;
  for (let i = 0; i < turrets.length; i++) if (turrets[i].partPool === t.partPool && partMostOf(turrets[i]) > 0) return turrets[i] === t ? most : 0;
  return own;
}
export function unitsApart(turrets: readonly Gun[]): number {
  let n = 0;
  if (SMALL_FIX.R1353 !== 0) for (let i = 0; i < turrets.length; i++) if (apartGun(turrets[i])) n += unitsOfGun(turrets, turrets[i]);
  return n;
}

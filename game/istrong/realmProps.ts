import type { PackPiece } from './realmTypes';

const num = (v: unknown, d: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const lenR = (L: number): number => 0.02 + ((L - 1) / 99) * 20.98;
const widR = (W: number): number => (W / 50) * 1.92;

export const PROP_MIDDLE = 0.05;
export const PROP_TOL = 0.05;

export function autoFires(t: PackPiece): boolean {
  return Array.isArray(t.autoSubTurrets) && t.autoSubTurrets.some((u) => !!u && u.turretType === 'regular' && num(u.bps, 0) > 0 && num(u.width, 0) > 0);
}
export function isProp(t: PackPiece): boolean {
  if (!t || t.turretType !== 'auto' || t.mountedTurretId || t.autoCircleHidden === true) return false;
  if (Math.hypot(num(t.xOffset, 0), num(t.yOffset, 0)) < PROP_MIDDLE) return false;
  return !autoFires(t);
}
export function propOn(p: PackPiece, b: PackPiece): boolean {
  if (!b || b === p || b.turretType === 'auto' || b.mountedTurretId || !(num(b.width, 0) > 0)) return false;
  const a = num(b.angle, 0), dx = num(p.xOffset, 0) - num(b.xOffset, 0), dy = num(p.yOffset, 0) - num(b.yOffset, 0);
  const along = dx * Math.cos(a) + dy * Math.sin(a), across = Math.abs(-dx * Math.sin(a) + dy * Math.cos(a));
  const hw = (widR(num(b.width, 0)) * Math.max(1, num(b.aspect, 1))) / 2;
  return across <= hw + PROP_TOL && along >= -PROP_TOL && along <= lenR(num(b.length, 1)) + PROP_TOL;
}
export function propsOn(list: readonly PackPiece[], on: readonly PackPiece[]): PackPiece[] {
  return list.filter((t) => isProp(t) && on.some((b) => propOn(t, b)));
}

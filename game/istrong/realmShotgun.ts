import type { PackData, PackPiece } from './realmTypes';
import { SMALL_FIX } from '../smallFixSwitch';
import { dummyGun, missileOf, standsIn } from './realmRounds';
import { packCopy as clone } from './realmCopy';

export const SHOT_BUFF = 1.2;
const PELLETS = 5;
const num = (v: unknown, d = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const shoots = (t: PackPiece): boolean => t.turretType === 'regular' && num(t.bps) > 0 && num(t.bulletDamage) > 0 && !dummyGun(t);
export function pelletGuns(list: readonly PackPiece[]): PackPiece[] {
  const out: PackPiece[] = [];
  for (const t of list) {
    if (!t || t.turretType !== 'regular' || !dummyGun(t)) continue;
    const mine = list.filter((u) => u !== t && shoots(u) && num(u.width) < 0.6 * num(t.width) && standsIn(u, t));
    if (mine.length >= PELLETS) for (const u of mine) if (out.indexOf(u) < 0) out.push(u);
  }
  return out;
}
export const missileOnShotgun = (d: PackData): boolean => pelletGuns(d.turrets || []).some(missileOf);
export function missilesKept(d: PackData): (() => void) | null {
  const was = new Map<string, [PackPiece, number, number][]>();
  const walk = (t: PackPiece, out: [PackPiece, number, number][]): void => { out.push([t, num(t.bps), num(t.bulletDamage)]); const c = (t.projectileType as { customProjectileDesign?: { turrets?: PackPiece[] } } | null | undefined)?.customProjectileDesign; for (const u of c?.turrets || []) if (u) walk(u, out); };
  for (const t of pelletGuns(d.turrets || [])) if (missileOf(t)) { const l: [PackPiece, number, number][] = []; walk(t, l); was.set(t.id, l); }
  if (!was.size) return null;
  return () => { for (const t of d.turrets) { const l = was.get(t.id); if (!l) continue; const now: [PackPiece, number, number][] = []; walk(t, now); now.forEach(([u], i) => { if (!l[i]) return; u.bps = l[i][1]; u.bulletDamage = l[i][2]; }); } };
}
export const hasShotgun = (d: PackData): boolean => (d.turrets || []).length > 0 && (pelletGuns(d.turrets).length > 0 || d.turrets.some((t) => !!t && t.turretType === 'auto' && Array.isArray(t.autoSubTurrets) && pelletGuns(t.autoSubTurrets as PackPiece[]).length > 0));
export function shotgunBuff(d: PackData): boolean {
  if (SMALL_FIX.R1384S === 0) return false;
  let had = false;
  const on = (list: readonly PackPiece[]): void => { for (const u of pelletGuns(list)) { had = true; u.bulletDamage = num(u.bulletDamage) * SHOT_BUFF; u.bulletPenetration = num(u.bulletPenetration) * SHOT_BUFF; } };
  on(d.turrets || []);
  for (const t of d.turrets || []) if (t && t.turretType === 'auto' && Array.isArray(t.autoSubTurrets)) on(t.autoSubTurrets as PackPiece[]);
  return had;
}
const _items = new WeakMap<object, unknown>();
export function shotgunStandIns<T extends { fileData: { data?: unknown } }>(map: Map<string, T>): number {
  if (SMALL_FIX.R1384S === 0) return 0;
  let n = 0;
  for (const [key, item] of map) {
    if (!key.startsWith('is-')) continue;
    const d = item.fileData?.data as PackData | undefined;
    if (!d || !Array.isArray(d.turrets) || pelletGuns(d.turrets).length === 0) continue;
    let mine = _items.get(item) as T | undefined;
    if (!mine) { const data = clone(d); shotgunBuff(data); mine = { ...item, fileData: { ...item.fileData, data } }; _items.set(item, mine); }
    map.set(key, mine); n++;
  }
  return n;
}

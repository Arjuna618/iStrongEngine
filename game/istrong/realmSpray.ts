import type { PackData, PackPiece } from './packBuild';
import { standsWith } from './realmRounds';
import { SMALL_FIX } from '../smallFixSwitch';
export const SPRAY_MOST = 38.5;
export const BOSS_SPRAY_MOST = 103.9;
export const STAND_MOST = 59.85;
const MAX_DEEP = 6;
type Round = { subTurrets?: PackPiece[]; customProjectileDesign?: { turrets?: PackPiece[] } | null; lifetime?: number; maxAlive?: number };
const n0 = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const roundOf = (t: PackPiece): Round => ((t as { projectileType?: unknown }).projectileType || {}) as Round;
const fires = (t: PackPiece): boolean => t.turretType !== 'decorative' && n0(t.bps) > 0 && n0(t.width) > 0;

function gunsOf(ts: readonly PackPiece[] | undefined, out: PackPiece[]): PackPiece[] {
  for (const t of ts || []) {
    if (!t) continue;
    if (t.turretType === 'auto') gunsOf(t.autoSubTurrets as PackPiece[] | undefined, out);
    else if (fires(t) && !(SMALL_FIX.G1572 !== 0 && (t as { pushOnly?: boolean }).pushOnly === true)) out.push(t);
  }
  return out;
}
function carriedBy(t: PackPiece): PackPiece[] {
  const p = roundOf(t);
  return gunsOf(p.customProjectileDesign ? p.customProjectileDesign.turrets : undefined, gunsOf(p.subTurrets, []));
}
function sharesOf(guns: readonly PackPiece[]): number[] {
  const poolOf = (t: PackPiece): string => { const q = t as { partPool?: unknown; partPoolMax?: unknown }; return SMALL_FIX.G1584 !== 0 && typeof q.partPool === 'string' && n0(q.partPoolMax) > 0 && n0(roundOf(t).maxAlive) > 0 ? q.partPool : ''; };
  return guns.map((t) => {
    const pool = poolOf(t);
    if (pool === '') return 1;
    let all = 0;
    for (const u of guns) if (poolOf(u) === pool) all += n0(roundOf(u).maxAlive);
    return Math.min(1, n0((t as { partPoolMax?: unknown }).partPoolMax) / all);
  });
}
function gunRate(t: PackPiece, f: number, deep: number, home: PackData | null = null, share = 1): number {
  if (deep > MAX_DEEP) return 0;
  const stand = home !== null ? standsWith(home, t) * share : 0;
  if (stand > 0) {
    const on = (roundOf(t).customProjectileDesign ?? home) as PackData;
    let m = 0;
    for (const u of carriedBy(t)) m += stand * gunRate(u, f, deep + 1, on);
    return m;
  }
  const p = roundOf(t), bps = n0(t.bps) * f, most = n0(p.maxAlive) * share;
  const life = n0(p.lifetime) > 0 ? n0(p.lifetime) : n0(t.bulletLifetime) > 0 ? n0(t.bulletLifetime) : 1;
  const alive = most > 0 ? Math.min(most, bps * life) : bps * life;
  let n = most > 0 ? Math.min(bps, alive / Math.max(0.25, life)) : bps;
  for (const u of carriedBy(t)) n += alive * gunRate(u, f, deep + 1, home === null ? null : (p.customProjectileDesign ?? home) as PackData);
  return n;
}
export function roundsASecond(d: PackData, stand = false): number {
  const guns = gunsOf(d.turrets, []), share = sharesOf(guns);
  let n = 0;
  for (let i = 0; i < guns.length; i++) n += gunRate(guns[i], 1, 0, stand ? d : null, share[i]);
  return n;
}
function slow(t: PackPiece, f: number, deep: number): void {
  if (deep > MAX_DEEP) return;
  for (const u of carriedBy(t)) slow(u, f, deep + 1);
  t.bps = n0(t.bps) * f;
}
export function bossSpray(d: PackData, stand = false): boolean {
  if (roundsASecond(d, stand) <= BOSS_SPRAY_MOST + 1e-6) return false;
  d.turrets = JSON.parse(JSON.stringify(d.turrets)) as PackPiece[];
  return realmSpray(d, BOSS_SPRAY_MOST, stand);
}
export function realmSpray(d: PackData, top: number = SPRAY_MOST, stand = false): boolean {
  const guns = gunsOf(d.turrets, []), home = stand ? d : null, share = sharesOf(guns);
  const rates = guns.map((t, i) => gunRate(t, 1, 0, home, share[i]));
  let sum = 0;
  for (const r of rates) sum += r;
  if (sum <= top + 1e-6) return false;
  let left = top, n = rates.length, level = 0;
  for (const r of rates.slice().sort((a, b) => a - b)) {
    level = left / n;
    if (r >= level) break;
    left -= r; n--;
  }
  for (let i = 0; i < guns.length; i++) {
    if (rates[i] <= level) continue;
    let lo = 0, hi = 1;
    for (let k = 0; k < 40; k++) { const mid = (lo + hi) / 2; if (gunRate(guns[i], mid, 0, home, share[i]) > level) hi = mid; else lo = mid; }
    slow(guns[i], lo, 0);
  }
  return true;
}

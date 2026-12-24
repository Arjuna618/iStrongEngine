import type { PackData, PackPiece } from './realmTypes';
import type { RealmEnv } from './realm';
import { SMALL_FIX } from '../smallFixSwitch';

export type WholeReach = 'wide' | 'same' | 'minionWide' | 'minion';
export const WHOLE_REACH: WholeReach = 'minionWide';
const _g = globalThis as { __ISTRONG_WHOLE_REACH?: unknown; process?: { env?: Record<string, string | undefined> } };
const _asked = typeof _g.__ISTRONG_WHOLE_REACH === 'string' ? _g.__ISTRONG_WHOLE_REACH : (_g.process?.env?.ISTRONG_WHOLE_REACH ?? '');
const REACH: WholeReach = _asked === 'wide' || _asked === 'same' || _asked === 'minionWide' || _asked === 'minion' ? _asked : WHOLE_REACH;
export const wholeReachNow = (): WholeReach => REACH;

const BULLET = 1, SWARM = 2, TRAP = 4, DRONE = 8, MINION = 16, NECRO = 32;
const bitsIn = (m: number): number => { let n = 0; for (let x = m; x !== 0; x &= x - 1) n++; return n; };
const typesOf = (t: PackPiece): string[] => (Array.isArray(t.projectileBehaviors) ? (t.projectileBehaviors as unknown[]) : [])
  .filter((b) => SMALL_FIX.R1187SW === 0 || (!!b && typeof b === 'object' && !!(b as { enabled?: unknown }).enabled))
  .map((b) => (b && typeof b === 'object' ? String((b as { type?: unknown }).type) : ''));
function familyOf(t: PackPiece): number {
  const pt = (t.projectileType && typeof t.projectileType === 'object' ? t.projectileType : {}) as { visual?: unknown; foodShape?: unknown };
  const beh = typesOf(t);
  if (beh.indexOf('minionControl') >= 0) return MINION;
  if (beh.indexOf('motionSwarm') >= 0) return SWARM;
  if (pt.visual === 'trap' || pt.visual === 'block') return TRAP;
  if (pt.visual === 'drone' || beh.indexOf('droneControl') >= 0 || (beh.indexOf('followMouse') >= 0 && beh.indexOf('mapAltToFire') >= 0)) return DRONE;
  if (pt.foodShape) return NECRO;
  return BULLET;
}
const SMALL_WIDTH = 0.5, SMALL_FIRE = 0.5;
interface Families { all: number; main: number; one: boolean; }
const _families = new WeakMap<PackData, Families>();
function familiesOf(d: PackData): Families {
  const had = _families.get(d);
  if (had) return had;
  const way = [0, 0, 0, 0, 0, 0, 0, 0];
  const wide = [0, 0, 0, 0, 0, 0], fire = [0, 0, 0, 0, 0, 0];
  let all = 0, widest = 0, fired = 0;
  for (const t of Array.isArray(d.turrets) ? d.turrets : []) {
    if (!t || t.turretType === 'auto' || t.turretType === 'decorative' || !(Number(t.bps) > 0)) continue;
    const f = familyOf(t);
    const deg = ((Math.round((Number(t.angle) || 0) * 180 / Math.PI) % 360) + 360) % 360;
    all |= f;
    way[Math.round(deg / 45) % 8] |= f;
    const i = 31 - Math.clz32(f), w = Number(t.width) || 0, s = Number(t.bps) * Math.abs(Number(t.bulletDamage) || 0);
    if (w > wide[i]) wide[i] = w;
    if (w > widest) widest = w;
    fire[i] += s;
    fired += s;
  }
  let main = 0;
  for (let i = 0; i < wide.length; i++) if ((all & (1 << i)) !== 0 && !(wide[i] < SMALL_WIDTH * widest && fire[i] < SMALL_FIRE * fired)) main |= 1 << i;
  const out: Families = { all, main, one: way.some((m) => bitsIn(m) >= 2) };
  _families.set(d, out);
  return out;
}
function wholeAt(D: Families, reach: WholeReach): boolean {
  if (reach === 'wide') return bitsIn(D.all) >= 2;
  if (reach === 'same') return D.one;
  if (reach === 'minionWide') return bitsIn(D.all) >= 2 && (D.all & MINION) !== 0;
  return D.one && (D.all & MINION) !== 0;
}
export function partOfWhole(d: PackData, donor: PackData | null | undefined): boolean {
  if (!donor) return false;
  const D = familiesOf(donor);
  if (SMALL_FIX.R1187SW !== 0) return bitsIn(D.main) >= 2 && (D.main & ~familiesOf(d).all) !== 0;
  return wholeAt(D, REACH) && (D.all & ~familiesOf(d).all) !== 0;
}
export function wholeOnly(segs: string[], d: PackData, env: RealmEnv): string[] {
  if (SMALL_FIX.R1187WH === 0 || segs.length === 0) return segs;
  let out: string[] | null = null;
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    if (partOfWhole(d, env.fileOf(s.slice(s.indexOf('-') + 1))?.data)) { if (out === null) out = segs.slice(0, i); }
    else if (out !== null) out.push(s);
  }
  return out ?? segs;
}

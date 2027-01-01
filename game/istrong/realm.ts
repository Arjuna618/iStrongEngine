import { REALM_TABLE, OLD_TANKS, OLD_IDENTS, OLD_PARTS, OLD_PARKED, oldPlays } from './realmTableNow';
import { BOOK_TREES } from '../evolutionTrees.generated';
import { underTheGuns, roundKind, PACK_TANK_CATEGORY } from './packBuild';
import type { PackData, PackFile, PackPiece } from './packBuild';
import type { StrongerResult } from './realmTypes';
import { realmLookFix, pieceFires, realmMirrorOrder, realmThrustOrder, realmPushersOf, realmCrossOff } from './realmLook';
import { missileOnShotgun, missilesKept, shotgunBuff } from './realmShotgun';
import { MISSILE_SHARE } from './missileShare.generated';
import { feelOf, feelSame, turretsAlike, lookOf, picSame, roundsAlike } from './realmFeel';
import type { RealmFeel } from './realmFeel';
import { REALM_DISLIKES, dislikeHits } from './realmDislikes';
import { reviewSteps, reviewGuns, reviewTop, reviewTurretNot, reviewHorns, reviewMouths, reviewDark, reviewBuried, reviewHeap } from './realmReview';
import { realmEvenOf, realmEvenKeeps, realmFanOf } from './realmLook';
import { realmBaseOverlap } from './realmLook';
import { dummyGun, layPart } from './realmRounds';
import type { RealmEven } from './realmLook';
import { realmSpray, STAND_MOST, roundsASecond, SPRAY_MOST } from './realmSpray';
import { realmPower, tankPower, tankHits, realmBite, weaken } from './realmPower';
import { realmWorth, worthFelt, worthOf, worthRead, feltAlike, type WorthFelt } from './realmWorth';
import { realmTrade } from './realmTrade';
import { realmPushNoted, realmPushAgain } from './realmKeep';
import { TURRET_GUNS, turretCards, wholeTurret, wholeGun, layWholeGun } from './realmTurretGun';
import type { TurretGun } from './realmTurretGun';
import { traitsOf, traitFits, traitCards, traitName, traitBody } from './realmTraits';
import { dronesFit, realmFitLook, realmPaintOrder, realmRowRoom, ringCrowded } from './realmDrawn';
import { realmTurns, realmKicks } from './realmTurns';
import { SMALL_FIX } from '../smallFixSwitch';
import { packCopy as clone } from './realmCopy';
export const REALM_KEY_HEAD = 'ir~';
export const REALM_IS_HEAD = 'is-';
export const REALM_MAX_UPGRADES = 36;
export const REALM_SOURCE = 'istrong-realm';
const TOP_FIT: readonly number[] = [0.95, 0.9, 0.85, 0.8, 0.75, 0.7];
const TOP_WORD = 'Topped';

export interface RealmEnv {
  fileOf(key: string): PackFile | null;
  nameTaken(name: string): boolean;
}

export interface RealmHooks {
  stronger: ((cur: PackData, prev: PackData | null, step: number, first?: PackData | null, line?: PackData | null, no?: ((d: PackData) => boolean) | null) => StrongerResult | null) | null;
  roundSteps: ((d: PackData, mods: readonly string[], env: RealmEnv, row: number, base: string) => string[]) | null;
  roundStepsGen: ((d: PackData, mods: readonly string[], env: RealmEnv, row: number, base: string) => Generator<void, string[], void>) | null;
  roundPrep: ((env: RealmEnv) => Generator<void, unknown, void>) | null;
  roundApply: ((d: PackData, seg: string, env: RealmEnv) => PackData | null) | null;
  roundApplyGen: ((d: PackData, seg: string, env: RealmEnv) => Generator<void, PackData | null, void>) | null;
  roundWords: ((mods: readonly string[], env: RealmEnv, ctx?: RoundWordsCtx) => string[]) | null;
  roundInsert: ((mods: readonly string[], seg: string) => string[]) | null;
  roundCarryGen?: ((from: PackData, to: PackData, mods: readonly string[], env: RealmEnv, row0: number, base: string, check: boolean, keep?: (mods: readonly string[], d: PackData) => void) => Generator<void, string[] | null, void>) | null;
  roundInfo?: ((d: PackData, segs: readonly string[], env: RealmEnv) => RoundGroupInfo[]) | null;
  strongerShows?: ((d: PackData) => number) | null;
  roundBack?: ((mods: readonly string[]) => string[] | null) | null;
  roundName?: ((mods: readonly string[], name: string) => string) | null;
  roundFeelFree?: ((from: readonly string[], to: readonly string[]) => boolean) | null;
  roundDrive?: ((mods: readonly string[], base: string, env: RealmEnv) => { how: 'glue' | 'kind' | 'swap'; glue: string; word: string } | null) | null;
  roundDriveWords?: ((ws: readonly string[], how: 'glue' | 'kind' | 'swap', word: string) => string[]) | null;
  bothTurrets?: ((d: PackData) => boolean) | null;
  roundStepsLate?: ((d: PackData, mods: readonly string[], env: RealmEnv, row: number, base: string) => Generator<void, string[], void>) | null;
  roundStepsMore?: ((d: PackData, mods: readonly string[], env: RealmEnv, row: number, base: string, skip: (gi: number) => boolean, mainToo?: boolean) => Generator<void, string[][], void>) | null;
}
export interface RoundGroupInfo { kind: string; pos: string; firsts: string[]; free?: boolean; }
export interface RoundWordsCtx { info: readonly RoundGroupInfo[] | null; name: string; mark?: boolean; own?: string[]; }
export const REALM_HOOKS: RealmHooks = { stronger: null, roundSteps: null, roundStepsGen: null, roundPrep: null, roundApply: null, roundApplyGen: null, roundWords: null, roundInsert: null, roundCarryGen: null, roundInfo: null, roundBack: null, roundName: null, roundFeelFree: null, roundDrive: null, roundDriveWords: null };

const _arKids = new Map<string, string[]>();
const _arParent = new Map<string, string>();
const _arRow = new Map<string, number>();
const _inTable: ReadonlySet<string> = new Set(REALM_TABLE.tanks.map((t) => t[0]));
const _late: ReadonlySet<string> = new Set(REALM_TABLE.tanks.slice(OLD_TANKS).map((t) => t[0]));
const WAYS_KEPT: readonly (readonly [string, string, number])[] = [
  ['trapper', 'barricade', 3], ['gunner', 'e0f655a92f000253', 4], ['8a5addeb847bc991', '8a1a8c1f1040e00a', 4], ['triTrapper', '05521d7b7945dc3d', 4], ['60da7aabbb75d363', '3f474f812fd9249b', 4],
];
const WAYS_CLOSER: readonly (readonly [string, string])[] = [['overtrapper', '58234c31d48b2b84'], ['935e07d4d0c1e251', '0d9d3590c893a38f'], ['trapGuard', '0d9d3590c893a38f']];
export const realmArCounts = (p: string, c: string): boolean => SMALL_FIX.T1361 === 0 || !WAYS_CLOSER.some((w) => w[0] === p && w[1] === c);
const _arGone = new Map<string, string[]>();
let AR_ROOT = 'basic';
{
  const ar = BOOK_TREES.find((t) => t.page === 'arms-race');
  if (ar) {
    const fileOfKey = new Map<string, string>();
    for (const [i, f] of ar.files) fileOfKey.set(ar.keys[i], f);
    const fk = (k: string) => fileOfKey.get(k) ?? k;
    AR_ROOT = fk(ar.keys[ar.root]);
    _arRow.set(AR_ROOT, 1);
    const rows = ar.lists.map((l): [string, number, string[]] => [fk(ar.keys[l[0]]), l[1], l.slice(2).map((j) => fk(ar.keys[j]))]);
    if (SMALL_FIX.T1361 !== 0) for (const [p, c, tier] of WAYS_KEPT) {
      if (rows.some((r) => r[0] === p && r[2].indexOf(c) >= 0)) continue;
      const own = rows.find((r) => r[0] === p && r[1] === tier);
      if (own) own[2].unshift(c);
      else { let i = rows.length; while (i > 0 && rows[i - 1][0] !== p) i--; if (i > 0) rows.splice(i, 0, [p, tier, [c]]); else continue; }
      _arGone.set(p, [...(_arGone.get(p) ?? []), c]);
    }
    for (const [p, tier, list] of rows) {
      if (!_inTable.has(p)) continue;
      let kids = _arKids.get(p);
      if (!kids) { kids = []; _arKids.set(p, kids); }
      for (const c of list) {
        if (!_inTable.has(c)) continue;
        if (kids.indexOf(c) < 0) kids.push(c);
        if (!_arParent.has(c) || (!_late.has(c) && !_late.has(p) && _late.has(_arParent.get(c) as string))) _arParent.set(c, p);
        const row = tier + 1;
        if (!_arRow.has(c) || (_arRow.get(c) as number) > row) _arRow.set(c, row);
      }
    }
  }
}
const NONE: readonly string[] = [];
export const realmArChildren = (file: string): readonly string[] => _arKids.get(file) ?? NONE;
const arShown = (file: string): readonly string[] => { const gone = _arGone.get(file), kids = realmArChildren(file); return gone === undefined ? kids : kids.filter((c) => gone.indexOf(c) < 0); };
export const realmArParent = (file: string): string | null => _arParent.get(file) ?? null;
export const realmPageParent = (file: string): string | null => {
  const up = realmArParent(file);
  if (up === null || SMALL_FIX.G1590 === 0 || (_arGone.get(up)?.indexOf(file) ?? -1) < 0) return up;
  let best: string | null = null, at = Infinity;
  for (const [p, kids] of _arKids) if (kids.indexOf(file) >= 0 && arShown(p).indexOf(file) >= 0) { const far = realmArRow(p) + (realmStems(up, p) ? 0 : 100); if (far < at) { at = far; best = p; } }
  return best ?? up;
};
const leftRow = (file: string): number => { const m = SMALL_FIX.C154 !== 0 ? _tankRow.get(file) : undefined; return m === undefined ? 0 : T.tanks[m][4] + 1; };
export const realmArRow = (file: string): number => _arRow.get(file) ?? leftRow(file);
export const realmArListed = (file: string): boolean => _arRow.has(file);
export const realmArRoot = (): string => AR_ROOT;
function realmPowerYard(env: RealmEnv): { bps: number; dmg: number; slowest: ReadonlyMap<string, number> } | null {
  const y = SMALL_FIX.R1271 !== 0 ? realmMainYard(env) : null;
  return y ? { bps: y.bps, dmg: y.dmg, slowest: realmSlowest(env) } : null;
}
export function realmMainYard(env: RealmEnv): { bps: number; dmg: number } | null {
  const f = env.fileOf(AR_ROOT), n = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
  const t = f && Array.isArray(f.data.turrets) ? (f.data.turrets as PackPiece[]).find((u) => u && u.turretType === 'regular' && n(u.bps) > 0) : undefined;
  return t && n(t.bulletDamage) !== 0 ? { bps: n(t.bps), dmg: Math.abs(n(t.bulletDamage)) } : null;
}
const _slowest = new Map<string, number>();
export function realmSlowest(env: RealmEnv): ReadonlyMap<string, number> {
  if (_slowest.size > 0) return _slowest;
  const y = realmMainYard(env), n = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
  if (!y) return _slowest;
  const ar: string[] = [AR_ROOT], seen = new Set<string>(ar);
  for (let i = 0; i < ar.length; i++) for (const c of realmArChildren(ar[i])) if (!seen.has(c)) { seen.add(c); ar.push(c); }
  for (const a of ar) {
    const F = env.fileOf(a);
    let main: PackPiece | null = null;
    for (const t of (F ? F.data.turrets : null) || []) if (t && t.turretType === 'regular' && n(t.bps) > 0 && t.healer !== true && (!main || Math.abs(n(t.bulletDamage)) * n(t.bps) > Math.abs(n(main.bulletDamage)) * n(main.bps))) main = t;
    if (!main) continue;
    const p = (main.projectileType || {}) as { maxAlive?: unknown; statCalculatorType?: unknown; visual?: unknown };
    if (n(p.maxAlive) > 0 || !(n(main.bps) / y.bps < Math.abs(n(main.bulletDamage)) / y.dmg)) continue;
    const kind = String(p.statCalculatorType || p.visual || 'bullet'), was = _slowest.get(kind);
    if (was === undefined || n(main.bps) < was) _slowest.set(kind, n(main.bps));
  }
  return _slowest;
}

const T = REALM_TABLE;
const SLOT_LETTER = ['b', 's', 'c', 'r'];
const SLOT_NAME = ['back', 'side', 'centre', 'ring'];
const INNER_FIRST = [0, 1, 3, 2];
const _tankRow = new Map<string, number>();
for (let n = 0; n < T.tanks.length; n++) if (!_tankRow.has(T.tanks[n][0])) _tankRow.set(T.tanks[n][0], n);
const _parked = new Set(T.parked);
const identKind = (ident: number): string => T.kinds[T.tanks[T.idents[ident][3][0]][2]];
const _evo: number[][] = T.atoms.map((a, n) => (n < OLD_PARTS ? a[2].filter((b) => b < OLD_PARTS) : []));
const _pred: number[] = new Array(T.atoms.length).fill(0);
for (let n = 0; n < T.tanks.length && n < OLD_TANKS; n++) {
  const [file, , , atoms] = T.tanks[n];
  for (const c of realmArChildren(file)) {
    const m = _tankRow.get(c);
    if (m === undefined || m >= OLD_TANKS) continue;
    const catoms = T.tanks[m][3];
    for (let k = 0; k < 4; k++) {
      const a = atoms[k], b = catoms[k];
      if (a >= 0 && b >= 0 && a !== b && _evo[a].indexOf(b) < 0) _evo[a].push(b);
    }
  }
}
let _evoRings = 0;
const _evoDropped: [number, number][] = [];
{
  const color = new Uint8Array(_evo.length);
  for (let s0 = 0; s0 < _evo.length; s0++) {
    if (color[s0] !== 0) continue;
    const stack: [number, number][] = [[s0, 0]];
    color[s0] = 1;
    while (stack.length) {
      const top = stack[stack.length - 1];
      const a = top[0];
      if (top[1] >= _evo[a].length) { color[a] = 2; stack.pop(); continue; }
      const b = _evo[a][top[1]];
      if (color[b] === 1) { _evo[a].splice(top[1], 1); _evoRings++; _evoDropped.push([a, b]); continue; }
      top[1]++;
      if (color[b] === 0) { color[b] = 1; stack.push([b, 0]); }
    }
  }
}
export const REALM_LINE_RINGS_DROPPED = _evoRings;
for (const list of _evo) for (const b of list) _pred[b]++;
const _rootsOfSlot: number[][] = [[], [], [], []];
for (let a = 0; a < T.atoms.length && a < OLD_PARTS; a++) if (_pred[a] === 0 && T.atoms[a][3] !== null) _rootsOfSlot[T.atoms[a][0]].push(a);
const LATE_NO_STEM: readonly (readonly [string, string])[] = [
  ['trapGuard', '85929f45970a475e'], ['surfer', 'e796502c23da9314'],
  ['acf2402fe384f667', 'b652378020256800'], ['2c2a62c4b24fb56d', 'b652378020256800'], ['2c2a62c4b24fb56d', 'cf1dcc5437c2016a'], ['8b79083ef8a77e64', 'cf1dcc5437c2016a'],
  ['a4ddb7c324e05890', '541bd2e39cb323b4'],
];
if (T.atoms.length > OLD_PARTS) {
  const late: number[][] = T.atoms.map(() => []);
  const step = (a: number, b: number): void => {
    if (b < OLD_PARTS || a < 0 || a === b || late[a].indexOf(b) >= 0 || LATE_NO_STEM.some(([x, y]) => T.atoms[a][3] === x && T.atoms[b][3] === y)) return;
    const seen = new Uint8Array(T.atoms.length), st = [b];
    while (st.length) { const x = st.pop() as number; if (x === a) return; if (seen[x] === 1) continue; seen[x] = 1; for (const y of late[x]) st.push(y); }
    late[a].push(b);
  };
  for (let a = 0; a < T.atoms.length; a++) for (const b of T.atoms[a][2]) step(a, b);
  for (const t of T.tanks) for (const c of realmArChildren(t[0])) { const m = _tankRow.get(c); if (m !== undefined) for (let k = 0; k < 4; k++) step(t[3][k], T.tanks[m][3][k]); }
  for (let a = 0; a < T.atoms.length; a++) for (const b of late[a]) { _evo[a].push(b); _pred[b]++; }
  for (let a = OLD_PARTS; a < T.atoms.length; a++) if (_pred[a] === 0 && T.atoms[a][3] !== null) _rootsOfSlot[T.atoms[a][0]].push(a);
}
const _ownBack = (file: string): number => { const n = _tankRow.get(file); return n === undefined ? -1 : T.tanks[n][3][0]; };
const COMBO_BACK = _ownBack('flankGuard'), DRONER_BACK = _ownBack('hybrid');
const TRAP_BACK = _ownBack('trapGuard');
const _firstBacks: readonly number[] = _rootsOfSlot[0].flatMap((a) => (a === COMBO_BACK && TRAP_BACK >= 0 && _rootsOfSlot[0].indexOf(TRAP_BACK) < 0 ? [a, TRAP_BACK] : [a]));
const _evoAdd: number[][] = T.atoms.map(() => []);
if (COMBO_BACK >= 0 && DRONER_BACK >= 0 && COMBO_BACK !== DRONER_BACK && _pred[COMBO_BACK] === 0 && _evo[COMBO_BACK].indexOf(DRONER_BACK) < 0) _evoAdd[COMBO_BACK].push(DRONER_BACK);
const _lineFrom = (a0: number, add: boolean): Uint8Array => {
  const m = new Uint8Array(T.atoms.length);
  const st = a0 >= 0 ? [a0] : [];
  while (st.length) { const a = st.pop() as number; if (m[a] === 1) continue; m[a] = 1; for (const b of _evo[a]) st.push(b); if (add) for (const b of _evoAdd[a]) st.push(b); }
  return m;
};
const _comboA = _lineFrom(COMBO_BACK, false), _comboC = _lineFrom(COMBO_BACK, true);
const NO_STEM: readonly (readonly [string, string])[] = [
  ['trapGuard', 'conqueror'], ['overtrapper', 'bentHybrid'], ['overtrapper', 'trapGuard'], ['conqueror', 'bb8c5f50df385dec'], ['surfer', 'ead5981c90c76731'],
  ['69a136ae56e67faa', 'conqueror'], ['69a136ae56e67faa', 'bb8c5f50df385dec'], ['9af8a5b53ff8718c', 'conqueror'], ['ebc8ff3431cc4cf2', 'conqueror'],
];
const _evoOwn: readonly (readonly number[])[] = _evo.map((list, a) => list.filter((b) => !NO_STEM.some(([x, y]) => T.atoms[a][3] === x && T.atoms[b][3] === y)));
const _evoBack: number[][] = _evoOwn.map((l) => l.slice());
const _moreOf: number[] = T.atoms.map(() => -1);
for (const [a, b] of _evoDropped) {
  const seen = new Uint8Array(T.atoms.length), st = [b];
  while (st.length) { const x = st.pop() as number; if (seen[x] === 1) continue; seen[x] = 1; for (const y of _evoBack[x]) st.push(y); }
  if (seen[a] === 1) continue;
  if (!_evoBack.some((l) => l.indexOf(b) >= 0)) _moreOf[b] = a;
  _evoBack[a].push(b);
}
const nextForms = (a: number): readonly number[] => (SMALL_FIX.R1343 === 0 ? _evo : SMALL_FIX.R1373 !== 0 ? _evoBack : _evoOwn)[a];
const CANNON_BACK = _ownBack('conqueror');
const _firstBacksOwn: readonly number[] = _firstBacks.flatMap((a) => (a === TRAP_BACK ? [a, DRONER_BACK, CANNON_BACK].filter((b, i, l) => b >= 0 && l.indexOf(b) === i && (b === a || _rootsOfSlot[0].indexOf(b) < 0)) : [a]));
const firstBacks = (): readonly number[] => (SMALL_FIX.R1345 === 0 ? _rootsOfSlot[0] : SMALL_FIX.R1343 !== 0 ? _firstBacksOwn : _firstBacks);
const firstBeside = (a: number): boolean => a >= 0 && SMALL_FIX.R1345 !== 0 && (a === TRAP_BACK || (SMALL_FIX.R1343 !== 0 && (a === DRONER_BACK || a === CANNON_BACK)));
const _ringBack: number[] = T.atoms.map(() => -1);
const _partsTank = new Map<string, string>();
for (let n = 0; n < T.tanks.length; n++) {
  const pa = T.tanks[n][3];
  if (pa[0] < 0 || pa[2] >= 0 || pa[3] >= 0) continue;
  for (const c of realmArChildren(T.tanks[n][0])) {
    const m = _tankRow.get(c);
    if (m === undefined) continue;
    const ca = T.tanks[m][3], r = ca[3], late = n >= OLD_TANKS || m >= OLD_TANKS;
    if (r < 0 || ca[0] >= 0 || ca[1] >= 0 || ca[2] >= 0) continue;
    if ((!late || r >= OLD_PARTS) && pa[1] < 0 && _ringBack[r] < 0 && T.atoms[r][3] === c && _rootsOfSlot[3].indexOf(r) >= 0) _ringBack[r] = pa[0];
    const pk = pa[0] + '|' + pa[1] + '|' + r;
    if (!_partsTank.has(pk) && (!late || Math.max(pa[0], pa[1], r) >= OLD_PARTS)) _partsTank.set(pk, c);
  }
}
const _ringMids: number[][] = T.atoms.map(() => []);
{
  const alone = new Set<number>();
  for (let n = 0; n < T.tanks.length; n++) {
    const pa = T.tanks[n][3];
    if (pa[3] >= 0) continue;
    for (const c of realmArChildren(T.tanks[n][0])) {
      const m = _tankRow.get(c), ca = m === undefined ? null : T.tanks[m][3];
      if (ca === null || ca[3] < 0 || (ca[3] < OLD_PARTS && (n >= OLD_TANKS || (m as number) >= OLD_TANKS))) continue;
      if (pa[2] < 0 || ca[2] >= 0) alone.add(ca[3]); else if (_ringMids[ca[3]].indexOf(pa[2]) < 0) _ringMids[ca[3]].push(pa[2]);
    }
  }
  for (const r of alone) _ringMids[r] = [];
}
const backLifts = (kind: string, a: number): boolean => SMALL_FIX.R1219A !== 0 && !/^(body|healer)/.test(kind) && (SMALL_FIX.R1219C !== 0 ? _comboC : _comboA)[a] === 1;

interface Genome { ident: number; atoms: number[]; strong: number; arm: string | null; whole?: boolean; top: string | null; mods: string[]; twin?: number; trait?: string; }
interface Parsed { g: Genome; base: string; }

const isRealmKey = (k: string): boolean => k.startsWith(REALM_KEY_HEAD);
export const realmIsKey = (k: string): boolean => k.startsWith(REALM_IS_HEAD) && _tankRow.has(k.slice(REALM_IS_HEAD.length));
export const realmOwns = (k: string): boolean => isRealmKey(k) || realmIsKey(k);

const oldShape = (ident: number, atoms: readonly number[]): boolean => ident < OLD_IDENTS && atoms[0] < OLD_PARTS && atoms[1] < OLD_PARTS && atoms[2] < OLD_PARTS && atoms[3] < OLD_PARTS;
function baseOf(ident: number, atoms: readonly number[]): number {
  const list = T.idents[ident][3], old = oldShape(ident, atoms);
  let best = -1, bestN = -1;
  for (const n of list) {
    if (old && n >= OLD_TANKS) continue;
    const a = T.tanks[n][3];
    let ok = true, cnt = 0;
    for (let k = 0; k < 4; k++) { if (a[k] < 0) continue; if (a[k] !== atoms[k]) { ok = false; break; } cnt++; }
    if (ok && cnt > bestN) { best = n; bestN = cnt; }
  }
  return best >= 0 ? best : list[0];
}

const shapeTwin = (n: number): number | undefined => SMALL_FIX.R1236 !== 0 && T.shapes[T.tanks[n][1] + '|' + T.tanks[n][3].join('|')] !== n ? n : undefined;
const twinOf = (n: number): number | undefined => (n >= OLD_TANKS && oldShape(T.tanks[n][1], T.tanks[n][3]) ? n : shapeTwin(n));
const lateReal = (ident: number, atoms: readonly number[]): number | undefined => { const n = SMALL_FIX.R1371N !== 0 && oldShape(ident, atoms) ? T.shapes[ident + '|' + atoms.join('|')] : undefined; return n !== undefined && n >= OLD_TANKS ? n : undefined; };
function twinBase(twin: number, atoms: readonly number[]): number {
  const fits = (n: number): boolean => T.tanks[n][3].every((a, k) => a < 0 || a === atoms[k]);
  if (fits(twin)) return twin;
  for (const n of T.idents[T.tanks[twin][1]][3]) if (twinOf(n) !== undefined && fits(n) && realmArChildren(T.tanks[n][0]).indexOf(T.tanks[twin][0]) >= 0) return n;
  return twin;
}
function twinReal(twin: number, atoms: readonly number[]): number {
  const is = (n: number | undefined): boolean => n !== undefined && T.tanks[n][1] === T.tanks[twin][1] && T.tanks[n][3].every((a, k) => a === atoms[k]);
  if (is(twin)) return twin;
  for (const c of realmArChildren(T.tanks[twin][0])) { const n = _tankRow.get(c); if (is(n)) return n as number; }
  return -1;
}
const _core = new Map<number, number>();
function coreOf(n: number, env: RealmEnv): number {
  let v = _core.get(n);
  if (v === undefined) {
    const F = env.fileOf(T.tanks[n][0]), parts = new Set<string>();
    for (let k = 0; k < 4; k++) for (const id of (T.tanks[n][5][k] || []) as readonly string[]) parts.add(id);
    v = F ? tankPower({ turrets: F.data.turrets.filter((t) => t.turretType === 'regular' && !parts.has(t.id)) } as unknown as PackData).power : 0;
    _core.set(n, v);
  }
  return v;
}
const CORE_LEAST = 0.95;
function coreRow(from: number, ident: number, atoms: readonly number[], env: RealmEnv): number | undefined {
  if (SMALL_FIX.R1301 === 0 || T.tanks[from][1] !== ident || T.shapes[ident + '|' + atoms.join('|')] !== undefined) return undefined;
  const b = baseOf(ident, atoms);
  return b !== from && coreOf(b, env) < CORE_LEAST * coreOf(from, env) ? from : undefined;
}
function keyOf(g: Genome, was = false): string {
  const noMods = g.strong === 0 && g.arm === null && g.top === null && g.mods.length === 0 && g.trait === undefined;
  const twin = g.twin !== undefined && g.twin >= 0 && T.tanks[g.twin][1] === g.ident ? g.twin : -1;
  if (noMods && twin >= 0) {
    const n = twinReal(twin, g.atoms);
    if (n >= 0) return REALM_IS_HEAD + T.tanks[n][0];
  } else if (noMods) {
    const n = T.shapes[g.ident + '|' + g.atoms.join('|')];
    if (n !== undefined && !(was && n >= OLD_TANKS)) return REALM_IS_HEAD + T.tanks[n][0];
  }
  const b = twin >= 0 ? twinBase(twin, g.atoms) : baseOf(g.ident, g.atoms);
  const ba = T.tanks[b][3];
  let key = REALM_KEY_HEAD + T.tanks[b][0];
  for (let k = 0; k < 4; k++) {
    if (g.atoms[k] === ba[k]) continue;
    key += '~' + SLOT_LETTER[k] + (g.atoms[k] < 0 ? '-' : T.atoms[g.atoms[k]][3]);
  }
  if (g.trait !== undefined) key += '~X' + g.trait;
  if (g.strong > 0) key += '~S' + g.strong;
  if (g.arm !== null) key += (g.whole === true ? '~W' : '~A') + g.arm;
  if (g.top !== null) key += '~T' + g.top;
  for (const m of g.mods) key += '~' + m;
  return key;
}

const _parseMemo = new Map<string, Parsed | null>();
const PARSE_MEMO_MAX = 50000;
function parse(key: string): Parsed | null {
  const had = _parseMemo.get(key);
  if (had !== undefined) return had;
  let out: Parsed | null = null;
  if (realmIsKey(key)) {
    const file = key.slice(REALM_IS_HEAD.length), n = _tankRow.get(file) as number;
    out = { base: file, g: { ident: T.tanks[n][1], atoms: T.tanks[n][3].slice(), strong: 0, arm: null, top: null, mods: [], twin: twinOf(n) } };
  } else if (isRealmKey(key)) {
    const segs = key.slice(REALM_KEY_HEAD.length).split('~');
    const n = _tankRow.get(segs[0]);
    if (n !== undefined) {
      const g: Genome = { ident: T.tanks[n][1], atoms: T.tanks[n][3].slice(), strong: 0, arm: null, top: null, mods: [], twin: twinOf(n) };
      let ok = true;
      for (let i = 1; i < segs.length && ok; i++) {
        const s = segs[i], k = SLOT_LETTER.indexOf(s[0]);
        if (k >= 0 && g.strong === 0 && g.arm === null && g.top === null && g.mods.length === 0 && g.trait === undefined) {
          const d = s.slice(1);
          if (d === '-') { g.atoms[k] = -1; continue; }
          const m = _tankRow.get(d);
          if (m === undefined || T.tanks[m][3][k] < 0) { ok = false; break; }
          g.atoms[k] = T.tanks[m][3][k];
        } else if (s[0] === 'S' && g.arm === null && g.top === null && g.mods.length === 0) {
          const v = Number(s.slice(1));
          if (!(v >= 1 && v <= 9 && Math.floor(v) === v)) ok = false; else g.strong = v;
        } else if (s[0] === 'A' && g.top === null && g.mods.length === 0) {
          const f = s.slice(1);
          if (!/^[A-Za-z0-9]+$/.test(f) || realmArRow(f) === 0) ok = false; else g.arm = f;
        } else if (s[0] === 'W' && SMALL_FIX.R1329 !== 0) {
          if (g.arm !== null || g.top !== null || g.mods.length > 0 || !wholeFits(segs[0], g.atoms[2], s.slice(1))) ok = false; else { g.arm = s.slice(1); g.whole = true; }
        } else if (s[0] === 'T' && g.top === null && g.mods.length === 0) {
          const f = s.slice(1);
          if (!/^[A-Za-z0-9]+$/.test(f) || realmArRow(f) === 0) ok = false; else g.top = f;
        } else if (s[0] === 'X' && SMALL_FIX.R1330 !== 0) {
          if (g.trait !== undefined || g.strong > 0 || g.arm !== null || g.top !== null || g.mods.length > 0 || !traitFits(segs[0], s.slice(1))) ok = false; else g.trait = s.slice(1);
        } else if (/^[A-Z]/.test(s) && s.length > 1) {
          g.mods.push(s);
        } else ok = false;
      }
      if (ok && SMALL_FIX.R1301 !== 0 && g.twin === undefined && T.shapes[g.ident + '|' + g.atoms.join('|')] === undefined && baseOf(g.ident, g.atoms) !== n) g.twin = n;
      if (ok) out = { base: segs[0], g };
    }
  }
  if (SMALL_FIX.R1187K !== 0 && _parseMemo.size >= PARSE_MEMO_MAX) _parseMemo.clear();
  _parseMemo.set(key, out);
  return out;
}

const near = (A: readonly number[], B: readonly number[]): number => {
  let m = 999;
  for (const a of A) for (const b of B) { const x = Math.abs((((a - b) % 360) + 360) % 360); m = Math.min(m, x, 360 - x); }
  return m;
};
const FRONT_ARC = 89, BACK_ARC = 70, BACK_HALF = 0.05;
function turnsOf(degs: readonly number[]): number {
  if (!degs.length) return 0;
  let best = 1;
  for (let m = 2; m <= 12; m++) {
    const st = 360 / m;
    let all = true;
    for (const d of degs) { let hit = false; for (const e of degs) if (near([d + st], [e]) < 3) { hit = true; break; } if (!hit) { all = false; break; } }
    if (all) best = m;
  }
  return best;
}
function backFits(ident: number, a: number, side: number): boolean {
  if (side >= 0) return false;
  for (const d of T.idents[ident][1]) if (near([d], [0]) > FRONT_ARC) return false;
  for (const d of T.atoms[a][5]) if (near([d], [180]) > BACK_ARC) return false;
  return T.atoms[a][10] <= BACK_HALF;
}
const _kBullet = T.kinds.indexOf('bullet'), _kHeal = T.kinds.indexOf('healer:bullet');
const playedOn = (a: number, kind: number, was: boolean): boolean => { const i = T.atoms[a][6].indexOf(kind); return i >= 0 && (!was || i < oldPlays(a)); };
const healPart = (ident: number, k: number, a: number, was = false): boolean => SMALL_FIX.R1236 !== 0 && identKind(ident).startsWith('healer')
  && ((k === 0 && T.idents[ident][1].length > 0 && playedOn(a, _kHeal, was)) || (k === 2 && playedOn(a, _kBullet, was)));
const healLast = (ident: number, a: number): boolean => healPart(ident, 2, a) && T.atoms[a][0] === 2 && T.atoms[a][6].indexOf(T.kinds.indexOf(identKind(ident))) < 0;
const RAM_RING = T.atoms.findIndex((a) => a[3] === 'fdebeca722b5be61');
const ramRing = (ident: number, atoms: readonly number[]): boolean => SMALL_FIX.R1324 !== 0 && RAM_RING >= 0 && atoms[3] === RAM_RING && atoms[2] < 0 && identKind(ident) === 'body';
const RAM_MID = ((n) => (n === undefined ? -1 : T.tanks[n][3][2]))(_tankRow.get('autoSmasher'));
const _ramMids: readonly number[] = RAM_RING < 0 ? [] : (RAM_MID < 0 ? [] : [RAM_MID]).concat(_ringMids[RAM_RING]);
const NO_MIDS: readonly number[] = [];
const OVER_MID = T.atoms.findIndex((a) => a[0] === 2 && a[3] === '484fd02729fe5278');
const SIDE_RING = T.atoms.findIndex((a) => a[0] === 3 && a[3] === '8b79083ef8a77e64');
const autoMid = (a: number): boolean => a >= 0 && (T.atoms[a][8] & 4) !== 0;
function sideWaits(ident: number, atoms: readonly number[], r: number): boolean {
  if (SMALL_FIX.R1375 === 0 || r < 0 || r !== SIDE_RING || atoms[2] >= 0) return false;
  const at = atoms.slice();
  return _rootsOfSlot[2].some((m) => { if (!autoMid(m)) return false; at[2] = m; at[3] = -1; if (!shapeOk(ident, at, true)) return false; at[3] = r; return shapeOk(ident, at, true); });
}
const ringMids = (ident: number, r: number): readonly number[] => (SMALL_FIX.R1342 === 0 || r < 0 ? NO_MIDS : r === RAM_RING && identKind(ident) === 'body' ? _ramMids : _ringMids[r]);
function ringMidOf(ident: number, atoms: readonly number[], r: number, was = false): number {
  const at = atoms.slice();
  at[3] = -1;
  for (const m of ringMids(ident, r)) { at[2] = m; if (shapeOk(ident, at, true, was)) return m; }
  return -1;
}
function shapeOk(ident: number, atoms: readonly number[], lift = false, was = false): boolean {
  if (_parked.has(ident + '|' + atoms.join('|')) || (was && OLD_PARKED.has(ident + '|' + atoms.join('|')))) return false;
  const kind = identKind(ident), ki = T.kinds.indexOf(kind);
  const own = new Set<number>();
  for (const n of T.idents[ident][3]) if (!was || n < OLD_TANKS) for (const a of T.tanks[n][3]) if (a >= 0) own.add(a);
  for (let k = 0; k < 4; k++) {
    const a = atoms[k];
    if (a < 0 || own.has(a)) continue;
    if (T.atoms[a][3] === null) return false;
    if (!playedOn(a, ki, was) && !(lift && k === 0 && backLifts(kind, a)) && !healPart(ident, k, a, was) && !(k === 3 && ramRing(ident, atoms))) return false;
  }
  const coreDirs = T.idents[ident][1];
  const back = atoms[0] >= 0 ? T.atoms[atoms[0]][5] : [], side = atoms[1] >= 0 ? T.atoms[atoms[1]][5] : [];
  if (near(coreDirs, back.concat(side)) < 20) return false;
  if (atoms[2] >= 0 && (T.atoms[atoms[2]][8] & 1) !== 0) {
    const droney = /drone|swarm|minion/.test(kind) || (atoms[0] >= 0 && (T.atoms[atoms[0]][8] & 2) !== 0) || (atoms[1] >= 0 && (T.atoms[atoms[1]][8] & 2) !== 0) || T.idents[ident][2] === 1;
    if (!droney) return false;
  }
  if (atoms[1] >= 0 && !own.has(atoms[1])) return false;
  if (atoms[0] >= 0 && !own.has(atoms[0]) && !backFits(ident, atoms[0], atoms[1])) return false;
  let drive = false, autos = false;
  for (const a of atoms) {
    if (a < 0) continue;
    if ((T.atoms[a][8] & 1) !== 0) drive = true;
    if ((T.atoms[a][8] & 4) !== 0) autos = true;
  }
  if (drive && autos) return false;
  if (atoms[3] >= 0 && !own.has(atoms[3])) {
    const m = turnsOf(coreDirs), s = T.atoms[atoms[3]][11];
    if (m >= 2 && s > 0 && s % m !== 0) return false;
  }
  const list: [number, number][] = [];
  for (let k = 0; k < 4; k++) if (atoms[k] >= 0) list.push([T.atoms[atoms[k]][7], T.atoms[atoms[k]][1]]);
  list.sort((a, b) => a[0] - b[0]);
  let t = T.idents[ident][0];
  for (const [mb, d] of list) { if (t < mb) return false; t += d; }
  return true;
}

const wayOfBefore = (ident: number, atoms: readonly number[], base: string): boolean => T.tanks.length > OLD_TANKS && !_late.has(base) && oldShape(ident, atoms) && (shapeOk(ident, atoms, true, true) || !shapeOk(ident, atoms, true));
const SLANT = 10;
const _slants: readonly boolean[] = T.atoms.map((a) => a[0] === 0 && a[5].some((x) => x < 180 - SLANT) && a[5].some((x) => x > 180 + SLANT));
const COMBO_SINGLES: readonly number[] = COMBO_BACK < 0 ? [] : _evo[COMBO_BACK].concat(_evoAdd[COMBO_BACK]).filter((a) => a < OLD_PARTS && !_slants[a]);
function squareSlant(ident: number, atoms: readonly number[], env: RealmEnv | null): boolean {
  if (SMALL_FIX.R1313B === 0 || env === null || atoms[0] < 0 || !_slants[atoms[0]]) return false;
  const B = T.tanks[baseOf(ident, atoms)];
  return B[3][0] !== atoms[0] && Math.floor(Number(env.fileOf(B[0])?.data.tankSides) || 0) === 4;
}

const _lineOf = new Map<number, Uint8Array>();
function ringWaits(ident: number, atoms: readonly number[], r: number, whole = false): boolean {
  const b = SMALL_FIX.R1227 !== 0 ? _ringBack[r] : -1;
  const line = (a: number): Uint8Array => { let L = _lineOf.get(a); if (!L) { L = _lineFrom(a, SMALL_FIX.R1219C !== 0); _lineOf.set(a, L); } return L; };
  if (!whole && (atoms[2] < 0 ? ringMidOf(ident, atoms, r) >= 0 : ringMids(ident, r).some((m) => line(m)[atoms[2]] === 1))) return true;
  if (b < 0) return false;
  const a0 = atoms[0];
  if (a0 >= 0 && line(b)[a0] === 1) return false;
  const at = atoms.slice();
  at[3] = -1;
  if (!(a0 >= 0 ? line(a0)[b] === 1 : _rootsOfSlot[0].some((x) => { if (line(x)[b] !== 1) return false; at[0] = x; return shapeOk(ident, at, true); }))) return false;
  at[0] = b;
  if (!shapeOk(ident, at, true)) return false;
  at[3] = r;
  return shapeOk(ident, at, true);
}

function drain<X>(gen: Generator<void, X, void>): X { let r = gen.next(); while (!r.done) r = gen.next(); return r.value; }
const replaceAllText = (text: string, from: string, to: string): string => text.split(from).join(to);
function idHead(key: string): string {
  let h1 = 0x811c9dc5, h2 = 0x01000193 ^ 0x5bd1e995;
  for (let i = 0; i < key.length; i++) { const c = key.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619); h2 = Math.imul(h2 ^ c, 0x01000193) ^ (h2 >>> 13); }
  return 'rk' + (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36);
}
function idsIn(x: unknown, out: string[]): void {
  if (Array.isArray(x)) { for (const v of x) idsIn(v, out); return; }
  if (!x || typeof x !== 'object') return;
  const id = (x as { id?: unknown }).id;
  if (typeof id === 'string') out.push(id);
  for (const [k, v] of Object.entries(x as Record<string, unknown>)) if (k !== 'foodShape') idsIn(v, out);
}
const visualOf = (p: PackPiece): string => {
  const pt = p.projectileType as { visual?: unknown } | undefined;
  return pt && typeof pt.visual === 'string' ? pt.visual : 'bullet';
};
const plainAuto = (t: PackPiece): boolean => t.turretType === 'auto' && !t.mountedTurretId && Array.isArray(t.autoSubTurrets) && t.autoSubTurrets.length > 0
  && t.autoSubTurrets.every((u) => u.turretType !== 'auto' && !(u.autoSubTurrets && u.autoSubTurrets.length) && visualOf(u) === 'bullet' && Number(u.bps) > 0);
const _armable = new Map<string, 0 | 1 | 2 | 3>();
function armKind(file: string, env: RealmEnv): 0 | 1 | 2 | 3 {
  const had = _armable.get(file);
  if (had !== undefined) return had;
  const F = env.fileOf(file);
  const ts = F ? F.data.turrets || [] : [];
  const few = ts.length > 0 && ts.length <= 8 && ts.some(pieceFires);
  const ok = !few ? 0 : ts.every((t) => t.turretType === 'regular' && !t.mountedTurretId && (visualOf(t) === 'bullet' || visualOf(t) === 'trap')) ? 1 : laysTraps(ts) ? 2 : (file === DRONER_ROOT || realmStems(DRONER_ROOT, file)) && makesDrones(ts) ? 3 : 0;
  _armable.set(file, ok);
  return ok;
}
const armable = (file: string, env: RealmEnv): boolean => { const k = armKind(file, env); return k !== 0 && (k !== 3 || SMALL_FIX.R1410 !== 0); };
const DRONER_ROOT = 'director';
const flies = (t: PackPiece): boolean => { const v = visualOf(t); return pieceFires(t) && (v === 'drone' || v === 'minion' || v === 'swarm'); };
function makesDrones(ts: readonly PackPiece[]): boolean {
  const auto = (l: unknown): boolean => Array.isArray(l) && l.some((u) => !!u && (u as PackPiece).turretType === 'auto');
  return ts.some(flies) && ts.every((t) => {
    const p = t.projectileType as { subTurrets?: unknown; customProjectileDesign?: { turrets?: unknown } | null } | undefined;
    return (t.turretType === 'regular' || t.turretType === 'decorative') && !t.mountedTurretId && t.healer !== true && !auto(p?.subTurrets) && !auto(p?.customProjectileDesign?.turrets);
  });
}
const droneArmed = (t: PackPiece): boolean => SMALL_FIX.R1410 !== 0 && t.turretType === 'auto' && Array.isArray(t.autoSubTurrets) && t.autoSubTurrets.length > 0 && t.autoSubTurrets[0].id.endsWith('~a0') && makesDrones(t.autoSubTurrets);
const DRONES_MOST = 30;
const DRONES_JOIN = 0.65;
const BEES_READ = 2;
function droneGuns(t: PackPiece, gun: PackData, was: PackPiece[], now: PackPiece[], k: number, turrets: number): void {
  type Beh = { type: string; enabled?: boolean };
  const n = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0), ptOf = (u: PackPiece): Record<string, unknown> => u.projectileType as Record<string, unknown>;
  const stay = now.filter((u) => flies(u) && visualOf(u) !== 'swarm' && !(n(ptOf(u).lifetime) > 0)), own = stay.filter((u) => !(n(ptOf(u).maxAlive) > 0));
  const most = (typeof gun.globalMaxAliveEnabled === 'boolean' ? gun.globalMaxAliveEnabled : n(gun.globalMaxAlive) > 0) ? n(gun.globalMaxAlive) : 0;
  own.forEach((u, i) => { ptOf(u).maxAlive = Math.max(1, Math.floor(most / own.length) + (i < most % own.length ? 1 : 0)); });
  const all = turrets * stay.reduce((a, u) => a + n(ptOf(u).maxAlive), 0);
  if (all > DRONES_MOST) {
    let left = Math.floor(DRONES_MOST / turrets);
    for (const u of stay) { ptOf(u).maxAlive = Math.max(1, Math.floor(n(ptOf(u).maxAlive) * DRONES_MOST / all)); left -= n(ptOf(u).maxAlive); }
    for (const u of stay) if (left > 0) { ptOf(u).maxAlive = n(ptOf(u).maxAlive) + 1; left--; }
  }
  for (const u of now) if (flies(u)) {
    const l = (Array.isArray(u.projectileBehaviors) ? u.projectileBehaviors : []) as Beh[], need = stay.indexOf(u) >= 0 ? ['autoTargetEnemy', 'independentProjectile', 'hangNearOwner'] : ['autoTargetEnemy', 'independentProjectile'];
    for (const w of need) { const b = l.find((x) => x.type === w); if (b) b.enabled = true; else l.splice(Math.max(0, l.findIndex((x) => x.type.startsWith('motion'))), 0, { type: w, enabled: true }); }
    (u as { projectileBehaviors?: unknown }).projectileBehaviors = l;
  }
  if (now.some((u) => u.alwaysShoot === true && n(ptOf(u)?.maxAlive) > 0)) (t as { dronesReady?: boolean }).dronesReady = true;
  const power = (ps: PackPiece[]): number => tankPower({ turrets: [{ ...t, autoSubTurrets: ps }] } as unknown as PackData).power, bees = now.some((u) => flies(u) && visualOf(u) === 'swarm'), p1 = power(now) * (bees ? BEES_READ : 1);
  const f = p1 > 0 ? Math.min(Math.max(1, power(was) / p1), Math.max(1, 1 / k)) : 1;
  for (const u of now) { const v = turrets > 1 && flies(u) ? f * DRONES_JOIN : f; if (v !== 1) weaken(u, v, 0); }
}
function dronesInAll(d: PackData, isTop: (t: PackPiece) => boolean): void {
  const n = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0), ptOf = (u: PackPiece): Record<string, unknown> => u.projectileType as Record<string, unknown>;
  const guns = (t: PackPiece): PackPiece[] => (t.autoSubTurrets as PackPiece[]).filter((u) => flies(u) && visualOf(u) !== 'swarm' && !(n(ptOf(u).lifetime) > 0) && n(ptOf(u).maxAlive) > 0);
  const armed = d.turrets.filter((t) => droneArmed(t) && guns(t).length > 0), sets = [armed.filter(isTop), armed.filter((t) => !isTop(t))];
  if (sets.some((s) => s.length === 0)) return;
  const own = sets.map((s) => guns(s[0]).reduce((a, u) => a + n(ptOf(u).maxAlive), 0)), all = own[0] * sets[0].length + own[1] * sets[1].length;
  if (all <= DRONES_MOST) return;
  const share = own.map((m, i) => Math.max(guns(sets[i][0]).length, Math.floor(m * DRONES_MOST / all)));
  let left = DRONES_MOST - share[0] * sets[0].length - share[1] * sets[1].length;
  for (let more = true; more;) { more = false; for (let i = 0; i < 2; i++) if (left >= sets[i].length && share[i] < own[i]) { share[i]++; left -= sets[i].length; more = true; } }
  sets.forEach((s, i) => { for (const t of s) guns(t).forEach((u, j, l) => { ptOf(u).maxAlive = Math.floor(share[i] / l.length) + (j < share[i] % l.length ? 1 : 0); }); });
}
function laysTraps(ts: readonly PackPiece[]): boolean {
  const bare = (t: PackPiece): boolean => { const p = t.projectileType as { subTurrets?: unknown[]; customProjectileDesign?: { turrets?: unknown[] } | null } | undefined; return !(p?.subTurrets || []).length && !(p?.customProjectileDesign?.turrets || []).length; };
  return ts.some(pieceFires) && ts.every((t) => !t.mountedTurretId && (pieceFires(t) ? t.turretType === 'regular' && visualOf(t) === 'trap' && bare(t) : t.turretType === 'decorative'));
}
const trapArmed = (t: PackPiece): boolean => t.turretType === 'auto' && Array.isArray(t.autoSubTurrets) && t.autoSubTurrets.length > 0 && t.autoSubTurrets[0].id.endsWith('~a0') && laysTraps(t.autoSubTurrets);
const gunAuto = (t: PackPiece): boolean => plainAuto(t) || trapArmed(t) || droneArmed(t);
const TRAP_WIDE = 1.6, TRAP_BIG = 1.95, TRAP_FAR = 2.19, EDGE = 1.12, NECK_IN = 0.85;
function trapMouth(t: PackPiece): void {
  const r = 1.92 * (typeof t.autoCircleSize === 'number' ? t.autoCircleSize : 25) / 50 * 0.7, ps = t.autoSubTurrets as PackPiece[];
  const n = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0), lenOf = (u: PackPiece): number => 0.02 + ((n(u.length) || 1) - 1) * 20.98 / 99;
  const at = ps.map((u) => { const a = n(u.angle), c = Math.cos(a), s = Math.sin(a), x = n(u.xOffset), y = n(u.yOffset); return { u, c, s, out: x * c + y * s, side: y * c - x * s, half: 1.92 * n(u.width) / 50 * Math.max(1, n(u.aspect)) / 2 }; });
  let far = 0, wide = 0, one = 0;
  for (const p of at) {
    far = Math.max(far, p.out + lenOf(p.u));
    if (!pieceFires(p.u)) continue;
    const same = at.filter((q) => pieceFires(q.u) && q.c * p.c + q.s * p.s > 0.9);
    wide = Math.max(wide, Math.max(...same.map((q) => q.side + q.half)) - Math.min(...same.map((q) => q.side - q.half)));
    one = Math.max(one, 2 * p.half);
  }
  if (!(far > 0) || !(wide > 0) || !(r > 0)) return;
  const kw = (wide - one < 0.01 ? Math.min(TRAP_BIG, Math.max(TRAP_WIDE, wide)) : Math.max(TRAP_WIDE, wide)) / wide;
  const kl = Math.max(far, TRAP_FAR, (EDGE - Math.hypot(n(t.xOffset), n(t.yOffset))) / r) / far;
  const necks = SMALL_FIX.R1411 === 0 ? [] : at.filter((p) => !pieceFires(p.u) && at.some((q) => pieceFires(q.u) && q.c * p.c + q.s * p.s > 0.999 && Math.abs(q.side - p.side) < 0.02 && Math.abs(p.out + lenOf(p.u) - q.out) < 0.06));
  for (const p of at) {
    let out = p.out * kl, more = 0; const side = p.side * kw, w = 1.92 * n(p.u.width) / 100, neck = necks.includes(p), wide1 = Math.abs(side) + w * kw;
    if (neck && wide1 < NECK_IN) { const from = Math.min(out, Math.sqrt(NECK_IN * NECK_IN - wide1 * wide1)); more = out - from; out = from; }
    const under = !neck && !pieceFires(p.u) && Math.hypot(p.out, Math.abs(p.side) + w) <= 1 && Math.hypot(out, Math.abs(side) + w * kw) > 1 && Math.abs(out) < 1;
    p.u.width = under ? Math.max(0, Math.sqrt(1 - out * out) - Math.abs(side)) * 100 / 1.92 : n(p.u.width) * kw;
    p.u.length = 1 + (lenOf(p.u) * kl + more - 0.02) * 99 / 20.98;
    p.u.xOffset = out * p.c - side * p.s;
    p.u.yOffset = out * p.s + side * p.c;
  }
}
const _oneBarrel = new Map<number, boolean>();
function oneBarrelTop(a: number, env: RealmEnv): boolean {
  const had = _oneBarrel.get(a);
  if (had !== undefined) return had;
  const D = env.fileOf(T.atoms[a][3] as string), ids = new Set<string>(T.atoms[a][4] as readonly string[]);
  const ps = D ? (D.data.turrets || []).filter((t) => ids.has(t.id)) : [];
  const ok = ps.length === 1 && plainAuto(ps[0]) && (ps[0].autoSubTurrets || []).length === 1;
  _oneBarrel.set(a, ok);
  return ok;
}
const _baseAutos = new Map<string, boolean>();
function besideAutos(p: Parsed, env: RealmEnv): boolean {
  let b = _baseAutos.get(p.base);
  if (b === undefined) { const B = env.fileOf(p.base); b = !!B && (B.data.turrets || []).some(plainAuto); _baseAutos.set(p.base, b); }
  if (b) return true;
  const ba = T.tanks[_tankRow.get(p.base) as number][3];
  for (let k = 0; k < 4; k++) if (k !== 2 && p.g.atoms[k] >= 0 && p.g.atoms[k] !== ba[k] && (T.atoms[p.g.atoms[k]][8] & 4) !== 0) return true;
  return false;
}
const OFF_TOP_ARC = 85;
const _forward = new Map<string, boolean>();
function forwardGun(file: string, env: RealmEnv): boolean {
  const had = _forward.get(file);
  if (had !== undefined) return had;
  const F = env.fileOf(file);
  const ok = !!F && (F.data.turrets || []).every((t) => !pieceFires(t) || near([(Number(t.angle) || 0) * 180 / Math.PI], [0]) <= OFF_TOP_ARC);
  _forward.set(file, ok);
  return ok;
}
function gunsFiring(d: PackData): number {
  let n = 0;
  const one = (t: PackPiece): void => { if (t && t.turretType === 'regular' && Number(t.bps) > 0 && Number(t.width) > 0 && !dummyGun(t)) n++; };
  for (const t of d.turrets || []) if (t && t.turretType === 'auto') (t.autoSubTurrets as PackPiece[] | undefined || []).forEach(one); else one(t);
  return n;
}
const offTopAuto = (t: PackPiece): boolean => gunAuto(t) && Math.hypot(Number(t.xOffset) || 0, Number(t.yOffset) || 0) >= 0.1;
function shotsOf(ps: readonly PackPiece[]): number {
  let s = 0;
  for (const u of ps) if (Number(u.bps) > 0 && Math.abs(Number(u.bulletDamage) || 0) > 0) s += Number(u.bps);
  return s;
}
function fireOfSubs(ps: readonly PackPiece[]): number {
  let s = 0;
  for (const u of ps) if (Number(u.bps) > 0) s += Math.abs(Number(u.bulletDamage) || 0) * Number(u.bps) * (Number(u.bulletPenetration) || 0);
  return s;
}
function strongAs(t: PackPiece, was: PackPiece[], now: PackPiece[]): void {
  const power = (ps: PackPiece[]): number => tankPower({ turrets: [{ ...t, autoSubTurrets: ps }] } as unknown as PackData).power;
  const want = power(was), p1 = power(now);
  if (!(p1 > 0) || !(p1 < want)) return;
  const own = now.map((u) => Number(u.bulletDamage) || 0);
  const at = (f: number): number => { now.forEach((u, i) => { if (own[i] > 0) u.bulletDamage = own[i] * f; }); return power(now); };
  let lo = 1, hi = want / p1;
  for (let i = 0; i < 4 && at(hi) < want * 0.999; i++) { lo = hi; hi *= want / p1; }
  for (let i = 0; i < 14 && hi / lo > 1.001; i++) { const m = Math.sqrt(lo * hi); if (at(m) < want) lo = m; else hi = m; }
  at(hi);
}
function armWith(d: PackData, gun: PackFile, env: RealmEnv, only: ((t: PackPiece) => boolean) | null = null): boolean {
  const traps = laysTraps(gun.data.turrets || []), drones = !traps && SMALL_FIX.R1410 !== 0 && makesDrones(gun.data.turrets || []);
  const gs = (gun.data.turrets || []).filter((t) => t.turretType === 'regular' || traps || drones);
  if (!gs.length) return false;
  const gp = gs.find((t) => t.id === gun.data.primaryTurretId && (!(traps || drones) || pieceFires(t))) ?? (traps || drones ? gs.find(pieceFires) as PackPiece : gs[0]);
  const many = drones ? d.turrets.filter((t) => plainAuto(t) && (only === null || only(t))).length : 0;
  let n = 0;
  for (const t of d.turrets) {
    if (!plainAuto(t) || (only !== null && !only(t))) continue;
    const sub = t.autoSubTurrets as PackPiece[];
    const own = sub.find((u) => u.id === t.primarySubTurretId) ?? sub[0];
    const from = drones ? env.fileOf(homeOfGun(t)?.f ?? AR_ROOT)?.data.turrets.find(pieceFires) ?? own : gp;
    const kd = Number(from.bulletDamage) > 0 ? Number(own.bulletDamage) / Number(from.bulletDamage) : 1;
    const kr = Number(from.bps) > 0 ? Number(own.bps) / Number(from.bps) : 1;
    const shots0 = shotsOf(sub), fire0 = fireOfSubs(sub);
    t.autoSubTurrets = gs.map((g, j) => {
      const c = clone(g);
      c.id = t.id + '~a' + j;
      if (drones) weaken(c, kd, 0);
      else if (Number.isFinite(kd) && Number(c.bulletDamage) !== 0) c.bulletDamage = Number(c.bulletDamage) * kd;
      if (Number.isFinite(kr) && Number(c.bps) > 0) c.bps = Number(c.bps) * kr;
      delete c.mountedTurretId;
      return c;
    });
    const ns = t.autoSubTurrets as PackPiece[];
    if (ns.every((u) => visualOf(u) === 'bullet')) {
      const s1 = shotsOf(ns);
      if (s1 > 0 && s1 < shots0) for (const u of ns) if (Number(u.bps) > 0) u.bps = Number(u.bps) * shots0 / s1;
      const f1 = fireOfSubs(ns);
      if (f1 > 0 && f1 < fire0) for (const u of ns) if (Number(u.bulletDamage) > 0) u.bulletDamage = Number(u.bulletDamage) * fire0 / f1;
      if (SMALL_FIX.R1302 !== 0) strongAs(t, sub, ns);
    } else if (drones) droneGuns(t, gun.data, sub, ns, kd, many);
    else if (traps) trapMouth(t);
    t.primarySubTurretId = t.id + '~a' + gs.indexOf(gp);
    n++;
  }
  return n > 0;
}

function armWhole(d: PackData, gun: PackFile, was: PackFile): boolean {
  const gs = gun.data.turrets || [];
  if (!wholeGun(gs)) return false;
  let n = 0;
  for (const t of d.turrets) {
    if (!wholeTurret(t)) continue;
    const sub = t.autoSubTurrets as PackPiece[], ns = layWholeGun(t, was.data.turrets || [], gs);
    if (ns === null) return false;
    t.autoSubTurrets = ns;
    if (ns.every((u) => visualOf(u) === 'bullet')) strongAs(t, sub, ns);
    const main = gs.findIndex((u) => u.id === gun.data.primaryTurretId && pieceFires(u));
    t.primarySubTurretId = ns[main >= 0 ? main : gs.findIndex(pieceFires)].id;
    n++;
  }
  return n > 0;
}
function barrelsAt(t: PackPiece, f: number): void {
  if (f === 1) return;
  for (const u of (t.autoSubTurrets || []) as PackPiece[]) {
    const len = 0.02 + ((Number(u.length) || 1) - 1) * 20.98 / 99;
    u.length = Math.max(1, 1 + (len * f - 0.02) * 99 / 20.98);
    for (const k of ['width', 'xOffset', 'yOffset'] as const) if (typeof u[k] === 'number') u[k] = (u[k] as number) * f;
  }
}

export function realmGunNext(cur: string, ok: (f: string) => boolean, same: (a: string, b: string) => 0 | 1 | 2): string[] {
  if (SMALL_FIX.R1228 === 0 || cur === AR_ROOT) return realmArChildren(cur).filter(ok);
  const out: string[] = [], seen = new Set<string>([cur]), walk = [cur];
  for (let i = 0, all = _late.size === 0; i < walk.length || !all; i++) {
    if (i >= walk.length) { all = true; i = 0; walk.length = 1; seen.clear(); seen.add(cur); }
    for (const f of realmArChildren(walk[i])) {
      if ((!all && _late.has(f)) || seen.has(f) || (i > 0 && realmArParent(f) !== walk[i])) continue;
      seen.add(f);
      if (realmGunStops(walk[i], f) || !ok(f)) continue;
      const s = same(cur, f);
      if (s === 1) walk.push(f); else if (s === 0 && !out.some((o) => same(o, f) !== 0)) out.push(f);
    }
  }
  return out;
}
const _gunTop = new Map<string, PackPiece | null>();
function gunTop(f: string, env: RealmEnv): PackPiece | null {
  const had = _gunTop.get(f);
  if (had !== undefined) return had;
  let out: PackPiece | null = null;
  const a = _rootsOfSlot[2].find((x) => oneBarrelTop(x, env)), F = env.fileOf(f);
  if (a !== undefined && F) {
    const ids = new Set<string>(T.atoms[a][4] as readonly string[]), D = env.fileOf(T.atoms[a][3] as string);
    const d = { turrets: (D ? D.data.turrets : []).filter((t) => ids.has(t.id)).map((t) => clone(t)) } as unknown as PackData;
    if (armWith(d, F, env)) out = d.turrets.find(plainAuto) ?? d.turrets[0] ?? null;
  }
  _gunTop.set(f, out);
  return out;
}
const _gunsAlike = new Map<string, 0 | 1 | 2>();
function gunsAlike(a: string, b: string, env: RealmEnv): 0 | 1 | 2 {
  const k = a < b ? a + '|' + b : b + '|' + a;
  let r = _gunsAlike.get(k);
  if (r === undefined) { const A = gunTop(a, env), B = gunTop(b, env); r = A && B ? turretsAlike(A, B) : 0; _gunsAlike.set(k, r); }
  return r;
}
const armNext = (cur: string | null, front: boolean, env: RealmEnv): string[] => realmGunNext(cur ?? AR_ROOT, (f) => (armKind(f, env) === 1 || (armKind(f, env) === 2 && SMALL_FIX.R1293 !== 0) || (armKind(f, env) === 3 && SMALL_FIX.R1410 !== 0)) && (!front || forwardGun(f, env)), (a, b) => gunsAlike(a, b, env));
const _topForms = new Map<string, { n: number; w: number; r: number } | null>();
function topForm(f: string, env: RealmEnv): { n: number; w: number; r: number } | null {
  let r = _topForms.get(f);
  if (r === undefined) {
    const t = gunTop(f, env), on = t ? ((t.autoSubTurrets || []) as PackPiece[]).filter(pieceFires) : [];
    r = on.length ? { n: on.length, w: Math.max(...on.map((u) => (Number(u.width) || 0) * Math.max(1, Number(u.aspect) || 1))), r: Math.max(...on.map((u) => Number(u.length) || 0)) } : null;
    _topForms.set(f, r);
  }
  return r;
}
const _stems = new Map<string, Set<string>>();
export function realmStems(from: string, f: string): boolean {
  let S = _stems.get(from);
  if (!S) {
    S = new Set<string>();
    const q = [from];
    for (let i = 0; i < q.length; i++) for (const c of realmArChildren(q[i])) if (!S.has(c)) { S.add(c); q.push(c); }
    _stems.set(from, S);
  }
  return S.has(f);
}
const LAST_GUN = 'annihilator', OWN_BODY_GUN = '1e4058713623992e';
export function realmGunStops(from: string | null, f: string): boolean { return SMALL_FIX.R1384B !== 0 && (f === OWN_BODY_GUN || from === LAST_GUN); }
function armHeavier(cur: string | null, front: boolean, row: number, env: RealmEnv): string[] {
  const from = cur ?? AR_ROOT, a = topForm(from, env), out: [number, string][] = [];
  if (!a) return [];
  for (const f of _arRow.keys()) {
    if (f === from || realmGunStops(from, f) || realmArRow(f) > row || realmArRow(f) < realmArRow(from) || !armable(f, env) || (armKind(f, env) === 3 && armKind(from, env) !== 3) || (front && !forwardGun(f, env)) || (SMALL_FIX.R1343 !== 0 && !realmStems(from, f))) continue;
    const b = topForm(f, env);
    if (!b || b.n < a.n || b.r < 0.8 * a.r || (b.n > a.n ? b.w < 0.7 * a.w || b.n * b.w < 1.3 * a.n * a.w : b.w < 0.97 * a.w || (b.w < 1.12 * a.w && b.r < 1.12 * a.r)) || gunsAlike(from, f, env) !== 0) continue;
    out.push([Math.log((b.n * b.w) / (a.n * a.w)) + Math.abs(Math.log(b.r / a.r)), f]);
  }
  return out.sort((x, y) => Number(_late.has(x[1])) - Number(_late.has(y[1])) || x[0] - y[0] || realmArRow(x[1]) - realmArRow(y[1])).map((x) => x[1]);
}
const OWN_GUN: Readonly<Record<string, readonly [string, readonly string[]]>> = {
  '1d0d41f774774df8': ['Double ', ['tripleTwin', 'hewnDouble', 'bentDouble', '1af19914e66e78bc', 'fd6dd3afbd9dbf47']],
  'bb2c415bc2ab05ac': ['Gunner ', ['machineGunner', '214523dba6cf22b1', 'fd6dd3afbd9dbf47', '3010f4af3a868f3c']],
  '036108177750cc82': ['Hexa ', ['octoTank']],
};
const OWN_GUN_NOT: readonly string[] = ['5e8a065e15bd1870', 'badcb2ca0474a831', '337a4494cb7d543f'];
const uglyTop = (f: string): boolean => reviewTurretNot(f) || (SMALL_FIX.R1260 !== 0 && OWN_GUN_NOT.indexOf(f) >= 0);
const uglyGun = (f: string, base: string): boolean => reviewTurretNot(f) || OWN_GUN_NOT.indexOf(f) >= 0 && (SMALL_FIX.R1260 !== 0 || ownGunOf(base) !== null || (SMALL_FIX.R1229D !== 0 && (base === 'autoSmasher' || realmArChildren('autoSmasher').indexOf(base) >= 0)) || (SMALL_FIX.R1236 !== 0 && newLine(base)));
const newLine = (base: string): boolean => { const n = _tankRow.get(base); return n !== undefined && (shapeTwin(n) !== undefined || T.kinds[T.tanks[n][2]].startsWith('healer')); };
const ownGunOf = (base: string): readonly [string, readonly string[]] | null => (SMALL_FIX.R1229C !== 0 && Object.prototype.hasOwnProperty.call(OWN_GUN, base) ? OWN_GUN[base] : null);
const sawGun = (q: Parsed): boolean => q.g.arm !== null && ownGunOf(q.base) !== null && q.g.atoms[2] === T.tanks[_tankRow.get(q.base) as number][3][2];
const GUNNER_TOP = 'bb2c415bc2ab05ac';
const ownGunAt = (p: Parsed): readonly [string, readonly string[]] | null => {
  const og = ownGunOf(p.base), c = p.g.atoms[2];
  if (og !== null || SMALL_FIX.R1290 === 0 || c < 0 || T.atoms[c][3] !== GUNNER_TOP || c === T.tanks[_tankRow.get(p.base) as number][3][2]) return og;
  return ownGunOf(GUNNER_TOP);
};
const turretLine = (p: Parsed): TurretGun | null => (SMALL_FIX.R1329 !== 0 && (p.g.arm === null || p.g.whole === true) && ownMiddle(p.base, p.g.atoms[2]) ? TURRET_GUNS[p.base] : null);
const ownMiddle = (base: string, middle: number): boolean => Object.prototype.hasOwnProperty.call(TURRET_GUNS, base) && middle === T.tanks[_tankRow.get(base) as number][3][2];
const turretStep = (tl: TurretGun, f: string): string | null => tl.next.find((n) => realmArChildren(n).indexOf(f) >= 0) ?? null;
const wholeFits = (base: string, middle: number, f: string): boolean => ownMiddle(base, middle) && (TURRET_GUNS[base].next.indexOf(f) >= 0 || turretStep(TURRET_GUNS[base], f) !== null);
const wholeBack = (p: Parsed): Genome => { const tl = TURRET_GUNS[p.base], f = p.g.arm as string, up = tl.next.indexOf(f) >= 0 ? null : turretStep(tl, f); return { ...p.g, atoms: p.g.atoms.slice(), arm: up, whole: up !== null }; };
function gunBack(f: string, env: RealmEnv): string | null {
  const line: string[] = [];
  for (let x: string | null = f; x !== null && x !== AR_ROOT && line.indexOf(x) < 0; x = realmArParent(x)) line.unshift(x);
  let at: string | null = null;
  if (SMALL_FIX.R1228 === 0) return line.length > 1 ? line[line.length - 2] : null;
  for (let i = 0; i < line.length - 1; i++) if (at === null || gunsAlike(at, line[i], env) === 0) at = line[i];
  return at;
}

interface TurretHome { f: string; n: number; w: number; }
function homeOfGun(t: PackPiece): TurretHome | null {
  const n = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0), us = ((t.autoSubTurrets || []) as PackPiece[]).filter(pieceFires);
  if (us.length === 0) return null;
  const thin = (u: PackPiece): number => n(u.aspect) || 1, turn = (u: PackPiece): number => Math.cos(n(u.angle));
  const w = Math.max(...us.map((u) => n(u.width) * Math.max(1, thin(u)))), far = Math.max(...us.map((u) => n(u.xOffset) + 0.02 + ((n(u.length) || 1) - 1) * 20.98 / 99));
  const f = us.length === 1 ? (thin(us[0]) < 0.7 ? 'stalker' : thin(us[0]) < 0.95 ? 'f127f2f089a7cc46' : w >= 48 ? 'annihilator' : w >= 32 ? 'destroyer' : AR_ROOT)
    : us.length === 2 ? (w < 13 ? 'gunner' : far >= 1.8 ? 'twin' : '6e8e6b78fd9885cf')
    : us.length === 3 ? (us.some((u) => turn(u) < 0.9998) ? 'tripleShot' : '214523dba6cf22b1')
    : us.length === 4 ? (us.some((u) => turn(u) < -0.9) ? 'doubleTwin' : 'gunner')
    : us.length === 6 ? 'hexaTank' : null;
  return f === null ? null : { f, n: us.length, w };
}
const _homes = new Map<string, TurretHome | null>();
function turretHome(p: Parsed, top: boolean, env: RealmEnv): TurretHome | null {
  const ck = p.base + '|' + p.g.atoms.join('.') + (top ? '|t' : ''), had = _homes.get(ck);
  if (had !== undefined) return had;
  const n = _tankRow.get(p.base) as number, ba = T.tanks[n][3], own = T.tanks[n][5], off = new Set<string>(), ts: [TurretHome | null, boolean][] = [];
  const kept = Object.prototype.hasOwnProperty.call(TURRET_GUNS, p.base) ? TURRET_GUNS[p.base].was : null;
  for (let k = 0; k < 4; k++) if (p.g.atoms[k] !== ba[k]) for (const id of own[k] || []) off.add(id);
  for (const t of env.fileOf(p.base)?.data.turrets || []) if (!off.has(t.id) && plainAuto(t)) { const h = homeOfGun(t); ts.push([h !== null && kept !== null ? { ...h, f: kept } : h, false]); }
  for (let k = 0; k < 4; k++) {
    const a = p.g.atoms[k];
    if (a < 0 || a === ba[k] || T.atoms[a][3] === null) continue;
    const ids = new Set<string>(T.atoms[a][4] as readonly string[]);
    for (const t of env.fileOf(T.atoms[a][3] as string)?.data.turrets || []) if (ids.has(t.id) && plainAuto(t)) ts.push([homeOfGun(t), k === 2 && ba[2] < 0]);
  }
  const beside = ts.some((x) => x[1]) && ts.some((x) => !x[1]);
  let out: TurretHome | null = null;
  for (const [h, mid] of ts) {
    if (beside ? mid !== top : top) continue;
    if (h === null) { out = null; break; }
    if (out === null || (h.f !== out.f && realmStems(out.f, h.f))) out = h;
    else if (h.f !== out.f && !realmStems(h.f, out.f)) { out = null; break; }
  }
  _homes.set(ck, out);
  return out;
}
function homeFirst(p: Parsed, h: TurretHome, front: boolean, env: RealmEnv): boolean {
  if (h.f === AR_ROOT || !armable(h.f, env) || (front && !forwardGun(h.f, env))) return false;
  const b = topForm(h.f, env), name = (f: string): string => (env.fileOf(f)?.name || f).toLowerCase();
  return b !== null && (b.n > h.n || b.w >= 1.12 * h.w) && name(p.base).indexOf(name(h.f)) < 0;
}
function firstGuns(p: Parsed, top: boolean, front: boolean, env: RealmEnv): string[] {
  if (!top && turretLine(p) !== null) return [];
  const og = top ? null : ownGunAt(p);
  if (og !== null) return og[1].filter((f) => !reviewTurretNot(f) && armable(f, env) && (!front || forwardGun(f, env)));
  const h = turretHome(p, top, env);
  return h === null ? [] : homeFirst(p, h, front, env) ? [h.f] : armNext(h.f === AR_ROOT ? null : h.f, front, env);
}
const gunsNext = (p: Parsed, top: boolean, cur: string | null, front: boolean, env: RealmEnv): string[] => (SMALL_FIX.R1343 !== 0 && cur === null ? firstGuns(p, top, front, env) : armNext(cur, front, env));
function gunsFurther(p: Parsed, top: boolean, cur: string | null, front: boolean, row: number, env: RealmEnv): string[] {
  if (SMALL_FIX.R1343 === 0 || cur !== null) return [...armNext(cur, front, env), ...armHeavier(cur, front, row, env)];
  const h = !top && turretLine(p) !== null ? null : turretHome(p, top, env);
  return h === null ? [] : [...firstGuns(p, top, front, env), ...armHeavier(h.f, front, row, env)];
}
function gunFrom(p: Parsed, top: boolean, f: string, env: RealmEnv): string | null | undefined {
  const h = turretHome(p, top, env);
  if (h === null) return undefined;
  if (firstGuns(p, top, false, env).indexOf(f) >= 0) return null;
  if (h.f === AR_ROOT) return gunBack(f, env);
  const up = new Map<string, string>(), q = [h.f];
  for (let i = 0; i < q.length && !up.has(f); i++) for (const c of realmArChildren(q[i])) if (c !== h.f && !up.has(c)) { up.set(c, q[i]); q.push(c); }
  if (!up.has(f)) return undefined;
  const line = [f];
  while (up.get(line[0]) !== h.f) line.unshift(up.get(line[0]) as string);
  if (homeFirst(p, h, false, env)) line.unshift(h.f);
  let at: string | null = null;
  for (let i = 0; i < line.length - 1; i++) if (at === null || gunsAlike(at, line[i], env) === 0) at = line[i];
  return at;
}
function gunWayBack(p: Parsed, env: RealmEnv, was = false): string | null {
  const back = (h: Genome): string => keyOf(h, was);
  const g = p.g, top = g.top !== null, up = gunFrom(p, top, (top ? g.top : g.arm) as string, env), to = up === undefined || up === AR_ROOT ? null : up;
  if (up !== undefined) return back({ ...g, atoms: g.atoms.slice(), ...(top ? { top: to } : { arm: to }) });
  let at: string | null = back({ ...g, atoms: g.atoms.slice(), arm: null, top: null, mods: [] }), first: string | null = null;
  for (let n = 0; n < 12; n++) {
    const b: string | null = realmIsKey(at) ? realmArParent(at.slice(REALM_IS_HEAD.length)) : null;
    at = realmIsKey(at) ? (b === null ? null : REALM_IS_HEAD + b) : realmParent(at, env);
    const q = at === null ? null : parse(at);
    if (at === null || q === null || (g.arm !== null && turretHome(q, false, env) === null) || (top && turretHome(q, true, env) === null)) return null;
    if (first === null) first = back({ ...q.g, atoms: q.g.atoms.slice(), arm: g.arm, top: g.top, mods: [] });
    if ((g.arm === null || gunFrom(q, false, g.arm, env) !== undefined) && (g.top === null || gunFrom(q, true, g.top, env) !== undefined)) return first;
  }
  return null;
}

export function leadGun(d: PackData, base: ReadonlySet<string>): string | null {
  const turns = (id: string) => (d.bodyLayers || []).some((l) => (l.turretIds || []).indexOf(id) >= 0 && (l.stationary === true || l.spinEnabled === true));
  let ok = d.turrets.filter((t) => !turns(t.id));
  if (SMALL_FIX.G1511 !== 0 && !d.useCustomAimDirection) { const front = ok.filter((t) => Math.cos(typeof t.angle === 'number' && t.angle === t.angle ? t.angle : 0) > 1e-6); if (front.length) ok = front; }
  const b = ok.find((t) => base.has(t.id));
  return (b ?? ok[0] ?? { id: null }).id ?? null;
}

export interface RealmBuilt { file: PackFile | null; error: string | null; }

interface StrongStep { data: PackData; count: { from: number; to: number } | null; }
let _strongMemo = new Map<string, (StrongStep | null)[]>();
const STRONG_MEMO_MAX = 256;
const _strongOldMemo = new Map<string, (StrongStep | null)[]>();
function strongSteps(base: string, n: number, env: RealmEnv, memo: Map<string, (StrongStep | null)[]> = _strongMemo): readonly (StrongStep | null)[] | null {
  const hook = REALM_HOOKS.stronger, B = env.fileOf(base);
  if (!hook || !B) return null;
  let L = memo.get(base);
  if (!L) { if (memo.size >= STRONG_MEMO_MAX) memo.clear(); L = []; memo.set(base, L); }
  while (L.length < n) {
    const s = L.length;
    if (s > 0 && L[s - 1] === null) { L.push(null); continue; }
    const cur = s === 0 ? B.data : (L[s - 1] as StrongStep).data;
    const par = realmArParent(base);
    const prev = s === 0 ? (par ? (env.fileOf(par)?.data ?? null) : null) : s === 1 ? B.data : (L[s - 2] as StrongStep).data;
    let clean = false, shown: PackData | null = null;
    const no = SMALL_FIX.R1384D !== 0 ? (d: PackData): boolean => { const bad = picSame(cur, d) || !realmEvenKeeps(evenOfBase(base, B.data), d) || crowdedStep(base, s + 1, d, B.data) || (_painted !== null && picSame(shown ?? (shown = s === 0 ? cur : fitted(base, s, cur, B.data)), _painted)); clean = !bad; return bad; } : null;
    const r = hook(clone(cur), prev ? (SMALL_FIX.G1491 !== 0 ? prev : clone(prev)) : null, s, SMALL_FIX.R1187V !== 0 ? B.data : null, SMALL_FIX.R1354 !== 0 && par ? (env.fileOf(par)?.data ?? null) : null, no);
    const st = r ? { data: r.data, count: r.count ?? null } : null;
    if (st && clean) _crowded.set(st, false);
    L.push(st);
  }
  return L;
}

const CROWD_TOL = 0.005;
const _crowded = new WeakMap<object, boolean>();
const _crowdBase = new WeakMap<PackData, number>();
function* strongCrowdedGen(base: string, n: number, env: RealmEnv): Generator<void, boolean, void> {
  const shows = REALM_HOOKS.strongerShows;
  if (SMALL_FIX.R1216 === 0 || !shows) return false;
  for (let s = 1; s < n; s++) { strongSteps(base, s, env); yield; }
  const B = env.fileOf(base), L = strongSteps(base, n, env), S = L ? L[n - 1] : null;
  if (!B || !S) return false;
  const had = _crowded.get(S);
  if (had !== undefined) return had;
  yield;
  const out = crowdedStep(base, n, S.data, B.data);
  _crowded.set(S, out);
  return out;
}
function fitted(base: string, n: number, d: PackData, bd: PackData): PackData { const c = clone(d); realmPaintOrder(c, '', null, realmFitLook('ir~' + base + '~S' + n, c, bd)); return c; }
let _painted: PackData | null = null;
function crowdedStep(base: string, n: number, sd: PackData, bd: PackData): boolean {
  const shows = REALM_HOOKS.strongerShows;
  _painted = null;
  if (SMALL_FIX.R1216 === 0 || !shows) return false;
  let painted: PackData = sd;
  const drawn = (d: PackData): number => { const c = clone(d), laid = d === sd ? realmFitLook('ir~' + base + '~S' + n, c, bd) : null; realmPaintOrder(c, '', null, laid); if (d === sd) painted = _painted = c; return SMALL_FIX.R1313C !== 0 ? Math.min(shows(c), realmRowRoom(c, laid)) : shows(c); };
  let out: boolean;
  if (SMALL_FIX.G1467 !== 0) {
    const s = drawn(sd);
    out = false;
    if (s < -CROWD_TOL) { let s0 = _crowdBase.get(bd); if (s0 === undefined) { s0 = drawn(bd); _crowdBase.set(bd, s0); } out = s < s0 - CROWD_TOL; }
  } else {
    const s = drawn(sd), s0 = drawn(bd);
    out = s < -CROWD_TOL && s < s0 - CROWD_TOL;
  }
  if (!out && SMALL_FIX.R1384D !== 0) { const r = outlineRun(painted); out = (r > 2 && r > outlineRun(bd)) || (hiddenGuns(painted) > 0 && hiddenGuns(bd) === 0); }
  return out;
}
const STRIP = 0.13;
function hiddenGuns(d: PackData): number {
  const v = (x: unknown, z = 0): number => (typeof x === 'number' && x === x ? x : z);
  const L = d.turrets.map((t, i) => ({ t, i })).filter(({ t }) => t.turretType !== 'auto' && !t.mountedTurretId && !t.aboveTankBody && v(t.width) > 0).map(({ t, i }) => {
    const a = v(t.angle), c = Math.cos(a), s = Math.sin(a), x = v(t.xOffset), y = v(t.yOffset), h = v(t.width) * 0.0192 * Math.max(1, v(t.aspect, 1)), side = -x * s + y * c;
    return { a, at: v(t.renderLayer) * 1000 + i, end: x * c + y * s + (v(t.length, 1) - 1) * 20.98 / 99, lo: side - h, hi: side + h, fires: v(t.bps) > 0 };
  });
  return L.filter((u) => u.fires && L.some((o) => o.at > u.at && Math.cos(o.a - u.a) > 0.9995 && o.lo < u.hi && o.hi > u.lo && o.lo - u.lo < 0.1 && u.hi - o.hi < 0.1 && u.end - o.end < 0.1)).length;
}
function outlineRun(d: PackData): number {
  const v = (x: unknown, z = 0): number => (typeof x === 'number' && x === x ? x : z);
  const L = d.turrets.map((t, i) => { const a = v(t.angle), h = v(t.width) * 0.0192 * Math.max(1, v(t.aspect, 1)), side = -v(t.xOffset) * Math.sin(a) + v(t.yOffset) * Math.cos(a); return { t, a, side, lo: side - h, hi: side + h, at: v(t.renderLayer) * 1000 + i }; })
    .filter((u) => u.t.turretType !== 'auto' && !u.t.mountedTurretId && v(u.t.width) > 0);
  let best = 1;
  for (const g of L) {
    let run = 1, last = g;
    for (const n of L.filter((u) => u.side > g.side + 0.004 && Math.cos(u.a - g.a) > 0.9995).sort((p, q) => p.side - q.side)) {
      if (n.side - last.side <= 0.004) continue;
      if (n.lo >= last.hi || (n.at < last.at ? n.hi - last.hi : n.lo - last.lo) >= STRIP) break;
      run++; last = n;
    }
    if (run > best) best = run;
  }
  return best;
}

const _designMemo = new Map<string, RealmBuilt>();
const DESIGN_MEMO_MAX = 500;
function design(key: string, env: RealmEnv): RealmBuilt { return drain(designGen(key, env)); }
const _oldLook = new WeakSet<object>();
export function realmOldLook(d: unknown): boolean { return !!d && typeof d === 'object' && _oldLook.has(d as object); }
const _partLook = new WeakSet<object>();
export function realmMarkPart(d: PackData): void { _partLook.add(d); }
export function realmPartLook(d: unknown): boolean { return !!d && typeof d === 'object' && _partLook.has(d as object); }
let _oldEnvs = new WeakMap<RealmEnv, RealmEnv>();
function oldEnvOf(env: RealmEnv): RealmEnv {
  let o = _oldEnvs.get(env);
  if (!o) { o = Object.create(env) as RealmEnv; _oldEnvs.set(env, o); }
  return o;
}
const SK_RULES = ['R1187Q', 'R1187S', 'R1187OS', 'R1187LY', 'R1187EV', 'R1187SW', 'R1187WS', 'R1187FV', 'R1187RW', 'R1220', 'R1218', 'R1197', 'G1540', 'R1257', 'R1313F', 'R1338', 'R1338B', 'R1384C', 'R1384D', 'R1396'] as const;
function byRulesOfBefore<T>(f: () => T): T {
  const F = SMALL_FIX as unknown as Record<string, number>;
  const was = SK_RULES.map((k) => F[k]);
  try { for (const k of SK_RULES) F[k] = 0; return f(); } finally { SK_RULES.forEach((k, i) => { F[k] = was[i]; }); }
}
const skRulesOn = (): boolean => SK_RULES.some((k) => (SMALL_FIX as unknown as Record<string, number>)[k] !== 0);
function roundStep(dd: PackData, m: string, env: RealmEnv, old = true): PackData | null {
  const hook = REALM_HOOKS.roundApply;
  if (!hook) return null;
  return stepMarked(dd, hook(dd, m, env)) ?? stepOfBefore(dd, m, env, old);
}
function* roundStepGen(dd: PackData, m: string, env: RealmEnv, old = true): Generator<void, PackData | null, void> {
  const gen = REALM_HOOKS.roundApplyGen;
  if (SMALL_FIX.R1365 === 0 || !gen) return roundStep(dd, m, env, old);
  return stepMarked(dd, yield* gen(dd, m, env)) ?? stepOfBefore(dd, m, env, old);
}
function stepMarked(dd: PackData, r: PackData | null): PackData | null {
  if (r) { if (_oldLook.has(dd)) _oldLook.add(r); if (_partLook.has(dd)) _partLook.add(r); }
  return r;
}
function stepOfBefore(dd: PackData, m: string, env: RealmEnv, old: boolean): PackData | null {
  const hook = REALM_HOOKS.roundApply;
  if (!hook || !old || SMALL_FIX.R1187SK === 0 || !skRulesOn()) return null;
  if (SMALL_FIX.R1257 !== 0) {
    const F = SMALL_FIX as unknown as Record<string, number>, was = F.R1257;
    let day: PackData | null;
    try { F.R1257 = 0; day = hook(structuredClone(dd), m, env); } finally { F.R1257 = was; }
    if (day) { _oldLook.add(day); if (_partLook.has(dd)) _partLook.add(day); return day; }
  }
  const made = byRulesOfBefore(() => {
    const oe = oldEnvOf(env);
    if (REALM_HOOKS.roundPrep) { const it = REALM_HOOKS.roundPrep(oe); while (!it.next().done) { } }
    return hook(structuredClone(dd), m, oe);
  });
  if (made) { _oldLook.add(made); if (_partLook.has(dd)) _partLook.add(made); }
  return made;
}
const DAY_RULES = ['R1384C', 'R1384D', 'R1396'] as const;
let _dayStrong: typeof _strongMemo = new Map(), _dayPre: typeof _preMemo = new Map(), _dayEnvs = new WeakMap<RealmEnv, RealmEnv>();
function inDayBefore<T>(f: () => T): T {
  const F = SMALL_FIX as unknown as Record<string, number>, was = DAY_RULES.map((k) => F[k]), strong = _strongMemo, pre = _preMemo;
  try { for (const k of DAY_RULES) F[k] = 0; _strongMemo = _dayStrong; _preMemo = _dayPre; return f(); } finally { DAY_RULES.forEach((k, i) => { F[k] = was[i]; }); _strongMemo = strong; _preMemo = pre; }
}
function designOfDayBefore(key: string, env: RealmEnv): RealmBuilt {
  let e = _dayEnvs.get(env);
  if (!e) { e = Object.create(env) as RealmEnv; _dayEnvs.set(env, e); }
  const out = inDayBefore(() => drain(designRawGen(key, e as RealmEnv, true)));
  if (out.file) _oldLook.add(out.file.data);
  return out;
}
const _listNo = new Map<string, RealmBuilt>();
function* designGen(key: string, env: RealmEnv, old = true): Generator<void, RealmBuilt, void> {
  const had = _designMemo.get(key);
  if (had) return had;
  if (!old && SMALL_FIX.R1187SK !== 0) { const no = _listNo.get(key); if (no) return no; }
  const day = old && SMALL_FIX.R1187SK !== 0 && SMALL_FIX.R1384D !== 0;
  let out = yield* designRawGen(key, env, old && !day, old);
  if (day && !out.file) out = designOfDayBefore(key, env);
  if (!old && !out.file && SMALL_FIX.R1187SK !== 0) { if (_listNo.size >= DESIGN_MEMO_MAX) _listNo.clear(); _listNo.set(key, out); return out; }
  if (_designMemo.size >= DESIGN_MEMO_MAX) {
    let drop = _designMemo.size >> 1;
    for (const k of _designMemo.keys()) { if (drop-- <= 0) break; _designMemo.delete(k); }
  }
  _designMemo.set(key, out);
  return out;
}
export function realmCheck(key: string, env: RealmEnv): boolean { return _knownGood.has(key) || (isRealmKey(key) && design(key, env).file !== null); }
const _knownGood = new Set<string>();
const KNOWN_GOOD_MAX = 50000;
export function realmKnowGood(key: string): void { if (_knownGood.size > KNOWN_GOOD_MAX) _knownGood.clear(); _knownGood.add(key); }
export function realmCheckReady(key: string): boolean { return _knownGood.has(key) || _designMemo.has(key); }
let _preMemo = new Map<string, PackData>();
const PRE_MEMO_MAX = 200;
function preKeep(key: string, d: PackData): void {
  if (_preMemo.size >= PRE_MEMO_MAX) { let drop = _preMemo.size >> 1; for (const k of _preMemo.keys()) { if (drop-- <= 0) break; _preMemo.delete(k); } }
  _preMemo.delete(key);
  _preMemo.set(key, d);
}
const _infoMemo = new Map<string, readonly RoundGroupInfo[]>();
const INFO_MEMO_MAX = 20000;
function infoRow(k0: string, mods: number, env: RealmEnv): number { return realmRow(k0, env) + Math.max(0, mods - 1); }
function infoKeep(k0: string, row: number, d: PackData, segs: readonly string[], env: RealmEnv): readonly RoundGroupInfo[] {
  const id = k0 + '@' + row, had = _infoMemo.get(id);
  if (had) return had;
  const out = REALM_HOOKS.roundInfo ? REALM_HOOKS.roundInfo(d, segs, env) : [];
  if (_infoMemo.size >= INFO_MEMO_MAX) _infoMemo.clear();
  _infoMemo.set(id, out);
  return out;
}
function* infoGen(k0: string, row: number, env: RealmEnv): Generator<void, readonly RoundGroupInfo[] | null, void> {
  const had = _infoMemo.get(k0 + '@' + row);
  if (had) return had;
  const d = yield* preDesignGen(k0, env);
  const p0 = parse(k0);
  if (!d || !p0 || !REALM_HOOKS.roundStepsGen) return null;
  if (REALM_HOOKS.roundPrep) yield* REALM_HOOKS.roundPrep(env);
  const segs = yield* REALM_HOOKS.roundStepsGen(d, [], env, row, p0.base);
  return infoKeep(k0, row, d, segs, env);
}
function* preDesignGen(k: string, env: RealmEnv): Generator<void, PackData | null, void> {
  const b = yield* designGen(k, env);
  if (!b.file) return null;
  return _preMemo.get(k) ?? b.file.data;
}
const firesAny = (ts: readonly PackPiece[] | undefined): boolean => !!ts && ts.some((t) => t.turretType === 'auto' ? firesAny(t.autoSubTurrets as PackPiece[] | undefined) : t.turretType === 'regular');
const GUN_SKILLS = ['bulletDamage', 'bulletPenetration', 'bulletHealth', 'bulletSpeed', 'reload'] as const;
type SkillCapsOf = { skillCaps?: Record<string, number> };
const STRONGER_COPY = /~s[0-9]+$/;
function twoKinds(d: PackData): boolean {
  let one = '';
  for (const t of d.turrets) {
    if (t.turretType !== 'regular' || !((t.bps as number) > 0) || !((t.width as number) > 0)) continue;
    const k = roundKind(t);
    if (one === '') one = k; else if (k !== one) return true;
  }
  return false;
}
const _birdBack = new Map<number, boolean>();
const BIRD_FRONT = 0.25;
function birdBack(a: number, env: RealmEnv): boolean {
  let r = _birdBack.get(a);
  if (r === undefined) {
    const D = env.fileOf(T.atoms[a][3] as string), ids = T.atoms[a][4] as readonly string[];
    r = !!D && (D.data.turrets || []).some((t) => t.turretType === 'regular' && Number(t.bps) > 0 && t.altFire === true && ids.indexOf(t.id) < 0);
    _birdBack.set(a, r);
  }
  return r;
}
function designRaw(key: string, env: RealmEnv): RealmBuilt { return drain(designRawGen(key, env)); }
function* designRawGen(key: string, env: RealmEnv, old = true, saved = old): Generator<void, RealmBuilt, void> {
  const p = parse(key);
  if (!p) return { file: null, error: 'no realm key ' + key };
  const g = p.g;
  const n = _tankRow.get(p.base) as number;
  const B = env.fileOf(p.base);
  if (!B) return { file: null, error: 'no base file ' + p.base };
  let T0: PackFile | null = null;
  let oldMade = false;
  if (g.mods.length > 0 && REALM_HOOKS.roundApply) {
    if (REALM_HOOKS.roundPrep) yield* REALM_HOOKS.roundPrep(env);
    const last = g.mods[g.mods.length - 1];
    const pre = _preMemo.get(keyOf({ ...g, atoms: g.atoms.slice(), mods: g.mods.slice(0, -1) }, SMALL_FIX.R1371N !== 0));
    if (pre) {
      const r = yield* roundStepGen(pre, last, env, old);
      if (!r) return { file: null, error: 'round mod ' + last + ' cannot be made' };
      if (_oldLook.has(r)) oldMade = true;
      T0 = { ...B, data: r };
    }
  }
  if (T0 === null) {
    T0 = clone(B);
    if (g.strong > 0) {
      if (!REALM_HOOKS.stronger) return { file: null, error: 'no stronger rule' };
      if (realmArChildren(p.base).length > 0) {
        if (!saved || SMALL_FIX.G1577 === 0) return { file: null, error: 'a stronger step only past a line\'s end' };
        oldMade = true;
      }
      for (let s = 1; s < g.strong; s++) { strongSteps(p.base, s, env); yield; }
      const L = strongSteps(p.base, g.strong, env);
      if (!L) return { file: null, error: 'no stronger rule' };
      let S: readonly (StrongStep | null)[] = L;
      if (old && SMALL_FIX.R1187SK !== 0 && skRulesOn() && L.slice(0, g.strong).some((x) => !x)) {
        const O = byRulesOfBefore(() => strongSteps(p.base, g.strong, env, _strongOldMemo));
        if (O && O.slice(0, g.strong).every((x) => !!x)) { S = O; oldMade = true; }
      }
      for (let s = 0; s < g.strong; s++) if (!S[s]) return { file: null, error: 'no stronger step ' + (s + 1) };
      T0.data = clone((S[g.strong - 1] as StrongStep).data);
    }
    yield;
    if (g.trait !== undefined && !traitBody(T0.data, p.base, g.trait, (id) => env.fileOf(id))) return { file: null, error: 'no third trait ' + g.trait };
    let d = T0.data;
    const baseIds = new Set<string>(d.turrets.map((t) => t.id));
    const groups = new Map<string, Set<string>>();
    const added: PackPiece[] = [];
    const ba = T.tanks[n][3], own = T.tanks[n][5];
    let gunless = SMALL_FIX.R1246 !== 0 && !firesAny(d.turrets);
    for (let k = 0; k < 4; k++) {
      if (g.atoms[k] === ba[k]) continue;
      if (ba[k] >= 0) {
        const drop = new Set(own[k] || []);
        const gone = (id: string): boolean => drop.has(id) || drop.has(id.replace(STRONGER_COPY, ''));
        d.turrets = d.turrets.filter((t) => !gone(t.id));
        for (const L of d.bodyLayers || []) if (Array.isArray(L.turretIds)) L.turretIds = L.turretIds.filter((id) => !gone(id));
        if (d.primaryTurretId && gone(d.primaryTurretId)) d.primaryTurretId = null;
      }
      const a = g.atoms[k];
      if (a < 0) continue;
      const donor = T.atoms[a][3] as string, ids = T.atoms[a][4] as readonly string[];
      const D = env.fileOf(donor);
      if (!D) return { file: null, error: 'no donor file ' + donor };
      const set = new Set<string>(), laid: PackPiece[] = [];
      for (const id of ids) {
        const piece = (D.data.turrets || []).find((t) => t.id === id);
        if (!piece) return { file: null, error: 'no piece ' + id + ' in ' + donor };
        const q = JSON.parse(replaceAllText(JSON.stringify(piece), '"' + donor + '__', '"NEWKEY__' + SLOT_LETTER[k] + '-' + donor + '-')) as PackPiece;
        d.turrets.push(q); added.push(q); set.add(q.id); laid.push(q);
      }
      groups.set(SLOT_NAME[k], set);
      if (SMALL_FIX.R1353 !== 0) layPart(d, D.data, laid, SLOT_LETTER[k]);
      else if (D.data.globalMaxAliveEnabled && !d.globalMaxAliveEnabled) { d.globalMaxAliveEnabled = true; d.globalMaxAlive = D.data.globalMaxAlive; }
      if (gunless && firesAny(added)) {
        gunless = false;
        const c = (d as SkillCapsOf).skillCaps, from = (D.data as SkillCapsOf).skillCaps;
        if (c && from) for (const s of GUN_SKILLS) if (c[s] === 0 && from[s] > 0) c[s] = from[s];
      }
    }
    if (SMALL_FIX.R1282 !== 0 && g.atoms[0] >= 0 && g.atoms[0] !== ba[0] && birdBack(g.atoms[0], env)) {
      const parts = new Set<string>(added.map((t) => t.id));
      for (let k = 0; k < 4; k++) for (const id of own[k] || []) parts.add(id);
      for (const t of d.turrets) if (t.turretType === 'regular' && Number(t.bps) > 0 && t.alwaysShoot !== true && Math.cos(Number(t.angle) || 0) > BIRD_FRONT && !parts.has(t.id) && !parts.has(t.id.replace(STRONGER_COPY, ''))) t.altFire = true;
    }
    const top = ba[2] < 0 ? groups.get('centre') ?? null : null;
    const isTop = (t: PackPiece): boolean => top !== null && top.has(t.id);
    const besideTop = (): boolean => top !== null && d.turrets.some((t) => plainAuto(t) && !isTop(t));
    const topGun = g.top !== null ? env.fileOf(g.top) : null;
    if (g.top !== null && (!topGun || !armable(g.top, env) || !besideTop() || !oneBarrelTop(g.atoms[2], env))) return { file: null, error: 'cannot top with ' + g.top };
    let topDone = false;
    if (topGun !== null && SMALL_FIX.G1553 !== 0 && added.length) {
      const own0 = clone(d), first = _pred[g.atoms[2]] === 0;
      underTheGuns(own0, own0.turrets.filter((t) => added.some((x) => x.id === t.id)));
      const sized = (k: number): PackData => { const q = clone(own0); for (const t of q.turrets) if (isTop(t) && t.turretType === 'auto') t.autoCircleSize = (typeof t.autoCircleSize === 'number' ? t.autoCircleSize : 25) * k; return q; };
      let size = 0;
      for (const k of first ? [1, ...TOP_FIT] : [1]) { yield; if (realmLookFix(sized(k), groups).ok) { size = k; break; } }
      for (const k of size > 0 ? (first ? [1, ...TOP_FIT] : [1]) : []) {
        const f = k === 1 ? 1 : k / size;
        if (k !== 1 && f >= 1) continue;
        yield;
        const q = sized(size);
        if (!armWith(q, topGun, env, isTop)) break;
        for (const t of q.turrets) if (isTop(t) && gunAuto(t)) barrelsAt(t, f);
        const l = realmLookFix(q, groups);
        if (!l.ok) continue;
        d = q; T0.data = q; topDone = true;
        if (SMALL_FIX.R1215 !== 0 && l.dropped > 0) _partLook.add(q);
        break;
      }
    }
    if (topGun !== null && !topDone && !armWith(d, topGun, env, isTop)) return { file: null, error: 'cannot top with ' + g.top };
    if (added.length && !topDone) {
      underTheGuns(d, added);
      const fitTop = top ?? (SMALL_FIX.R1375 !== 0 && g.atoms[3] === SIDE_RING && ba[3] < 0 && g.atoms[2] === ba[2] && autoMid(ba[2]) ? new Set<string>(own[2] || []) : null);
      const fits = (t: PackPiece): boolean => fitTop !== null && fitTop.has(t.id);
      const topAutos = fitTop !== null && _pred[g.atoms[2]] === 0 && d.turrets.some((t) => fits(t) && t.turretType === 'auto');
      const before = topAutos ? clone(d) : null;
      let look = realmLookFix(d, groups);
      yield;
      const onTop = (pair: [string, string] | null): boolean => fitTop !== null && pair !== null && (fitTop.has(pair[0]) || fitTop.has(pair[1]));
      if (!look.ok && before !== null && onTop(look.pair)) {
        for (const k of TOP_FIT) {
          yield;
          const d2 = clone(before);
          for (const t of d2.turrets) if (fits(t) && t.turretType === 'auto') t.autoCircleSize = (typeof t.autoCircleSize === 'number' ? t.autoCircleSize : 25) * k;
          const l2 = realmLookFix(d2, groups);
          if (l2.ok) { d = d2; T0.data = d2; look = l2; break; }
          if (!onTop(l2.pair)) break;
        }
      }
      if (!look.ok) return { file: null, error: 'look: ' + look.why };
      if (SMALL_FIX.R1215 !== 0 && look.dropped > 0) _partLook.add(d);
    }
    if (!d.primaryTurretId) d.primaryTurretId = leadGun(d, baseIds);
    yield;
    const tl = g.whole === true ? turretLine(p) : null;
    if (tl !== null) {
      const G = env.fileOf(g.arm as string), W = env.fileOf(tl.was);
      if (!G || !W || !armWhole(d, G, W)) return { file: null, error: 'cannot arm with ' + g.arm };
    } else if (g.arm !== null) {
      const G = env.fileOf(g.arm);
      const others = besideTop() ? (t: PackPiece): boolean => !isTop(t) : null;
      const offTop = SMALL_FIX.R1187M !== 0 && d.turrets.some((t) => offTopAuto(t) && (others === null || others(t)));
      if (!G || !armable(g.arm, env) || (offTop && !forwardGun(g.arm, env)) || !armWith(d, G, env, others)) return { file: null, error: 'cannot arm with ' + g.arm };
      if (SMALL_FIX.C562 !== 0 && others !== null && topGun !== null) dronesInAll(d, isTop);
    }
    yield;
    if (g.mods.length > 0 && REALM_HOOKS.roundPrep) yield* REALM_HOOKS.roundPrep(env);
    let dd: PackData = d;
    for (const m of g.mods) {
      const r = yield* roundStepGen(dd, m, env, old);
      if (!r) return { file: null, error: 'round mod ' + m + ' cannot be made' };
      if (_oldLook.has(r)) oldMade = true;
      dd = r;
      yield;
    }
    T0.data = dd;
  }
  if (oldMade) _oldLook.add(T0.data);
  preKeep(key, T0.data);
  yield;
  const head = idHead(key);
  let text = replaceAllText(JSON.stringify(T0), '"' + p.base + '__', '"' + head + '__');
  text = replaceAllText(text, '"NEWKEY__', '"' + head + '__');
  const T2 = JSON.parse(text) as PackFile;
  const all: string[] = [];
  idsIn(T2.data.turrets, all);
  const seen = new Set<string>();
  for (const id of all) { if (seen.has(id)) return { file: null, error: 'two pieces with id ' + id }; seen.add(id); }
  const prim = T2.data.primaryTurretId;
  if (prim != null && !seen.has(prim)) return { file: null, error: 'no main gun ' + prim };
  T2.data.recorded = null;
  const named = T2.data as { statNamesType?: string; isSmasher?: boolean };
  if (SMALL_FIX.R1247 !== 0 && named.statNamesType !== 'smasher' && named.isSmasher !== true && twoKinds(T2.data)) named.statNamesType = 'mixed';
  if (oldMade || _oldLook.has(T0.data)) _oldLook.add(T2.data);
  if (_partLook.has(T0.data)) _partLook.add(T2.data);
  return { file: T2, error: null };
}

const tok = (s: string): string[] => s.split(' ').filter(Boolean);
const low = (s: string): string => s.toLowerCase();
function applyWord(name: string, kind: string, w: string, beside = false): string | null {
  const t = tok(name);
  if (kind === 'W' && (' ' + low(name) + ' ').indexOf(' ' + low(w) + ' ') >= 0) return name;
  if (!beside) { const have = new Set(low(name).split(/[ -]/).filter(Boolean)); if (low(w).split(/[ -]/).filter(Boolean).some((x) => have.has(x))) return null; }
  if (kind === 'P' && low(name).startsWith(low(w))) return name;
  if (kind === 'P') return w + name;
  if (kind === 'S') { t[t.length - 1] += w; return t.join(' '); }
  if (kind === 'J' && t[0].indexOf('-') >= 0) return null;
  if (kind === 'J') { t[0] = w + (/^[A-Z][a-z]/.test(t[0]) ? low(t[0][0]) + t[0].slice(1) : t[0]); return t.join(' '); }
  t.splice(t.length - 1, 0, w); return t.join(' ');
}
const NUMBER_WORDS = ['Single', 'Twin', 'Triple', 'Quad', 'Penta', 'Hexa', 'Hepta', 'Octo', 'Nona', 'Deca', 'Hendeca', 'Dodeca'];
const STRONGER_WORDS = ['Greater', 'Grand', 'Supreme', 'Paramount', 'Ultimate', 'Apex', 'Sovereign', 'Absolute', 'Eternal'];
const ROMAN = ['II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
function strongerName(name: string, steps: number, count: { from: number; to: number } | null, own: string | null = null): string {
  if (count) {
    const up = (re: RegExp, was: string, is: string): string | null => {
      if (own !== null && !re.test(own)) return null;
      let at = -1;
      for (const m of name.matchAll(new RegExp(re.source, 'g'))) { at = (m.index ?? 0) + m[0].length - was.length; if (own === null) break; }
      return at < 0 ? null : name.slice(0, at) + is + name.slice(at + was.length);
    };
    const fw = NUMBER_WORDS[count.from - 1], tw = NUMBER_WORDS[count.to - 1];
    const said = up(new RegExp('(^|[^0-9])' + count.from + '(?![0-9])'), String(count.from), String(count.to)) ?? (fw && tw ? up(new RegExp('\\b' + fw + '\\b'), fw, tw) : null);
    if (said !== null) return said;
  }
  return (STRONGER_WORDS[Math.min(steps, STRONGER_WORDS.length) - 1] ?? 'Greater') + ' ' + name;
}

const _nameMemo = new Map<string, string>();
const NAME_MEMO_MAX = 20000;
const _rawMemo = new Map<string, string>();
export function realmName(key: string, env: RealmEnv): string {
  const had = _nameMemo.get(key);
  if (had !== undefined) return had;
  let name = realmNameRaw(key, env);
  if (name !== '' && !realmIsKey(key) && env.nameTaken(name)) { for (const r of ROMAN) if (!env.nameTaken(name + ' ' + r)) { name = name + ' ' + r; break; } }
  if (SMALL_FIX.R1187K !== 0 && _nameMemo.size >= NAME_MEMO_MAX) _nameMemo.clear();
  _nameMemo.set(key, name);
  return name;
}
export function* realmNameGen(key: string, env: RealmEnv): Generator<void, void, void> {
  if (SMALL_FIX.R1187R === 0 || _nameMemo.has(key) || _rawMemo.has(key) || !isRealmKey(key)) return;
  const p = parse(key);
  if (!p || p.g.mods.length === 0 || !REALM_HOOKS.roundWords) return;
  const k0 = keyOf({ ...p.g, atoms: p.g.atoms.slice(), mods: [] });
  yield* infoGen(k0, infoRow(k0, p.g.mods.length, env), env);
}
function realmNameRaw(key: string, env: RealmEnv): string {
  const had = _rawMemo.get(key);
  if (had !== undefined) return had;
  const name = realmWords(key, env);
  if (_rawMemo.size > 20000) _rawMemo.clear();
  _rawMemo.set(key, name);
  return name;
}
function partsName(atoms: readonly number[], ba: readonly number[], name: string, env: RealmEnv): string | null {
  if (SMALL_FIX.R1227 === 0 || atoms[3] < 0 || atoms[0] < 0 || ba[0] >= 0 || ba[1] >= 0 || ba[3] >= 0) return null;
  const f = _partsTank.get(atoms[0] + '|' + atoms[1] + '|' + atoms[3]), F = f === undefined ? null : env.fileOf(f);
  const r = F ? applyWord(name, 'W', F.name) : null;
  return r === name ? null : r;
}
const wordsOf = (s: string): string[] => s.match(/[^ -]+-?/g) ?? [];
const wordsJoin = (a: readonly string[]): string => a.map((t, i) => (i < a.length - 1 && !t.endsWith('-') ? t + ' ' : t)).join('');
const bareWord = (t: string): string => low(t.replace(/-$/, ''));
function twoTanks(s: string, env: RealmEnv): boolean {
  if (env.nameTaken(s)) return true;
  const t = wordsOf(s);
  for (let i = 1; i < t.length; i++) if (bareWord(t[i]) === bareWord(t[i - 1])) return true;
  for (let i = 1; i < t.length; i++) if (!t[i - 1].endsWith('-') && env.nameTaken(wordsJoin(t.slice(i))) && env.nameTaken(wordsJoin(t.slice(0, i)))) return true;
  return false;
}
function onceWords(w: string, name: string, env: RealmEnv): string {
  const long = w + ' ' + name;
  if (SMALL_FIX.R1199 === 0) return long;
  const a = wordsOf(w), b = wordsOf(name);
  const i = a.length - 1, last = bareWord(a[i] ?? '');
  if (a.length > 1 && !a[i - 1].endsWith('-') && b.some((t) => bareWord(t) === last)) {
    const s = wordsJoin(a.slice(0, i).concat(b));
    if (!twoTanks(s, env)) return s;
  }
  if (b.length < 2 || !env.nameTaken(name)) return long;
  const e = b.length - 1;
  for (const x of a) {
    const bw = bareWord(x);
    const rest = bareWord(b[0]) === bw && !b[0].endsWith('-') ? b.slice(1) : bareWord(b[e]) === bw && !b[e - 1].endsWith('-') ? b.slice(0, e) : null;
    if (rest === null) continue;
    const s = wordsJoin(a.concat(rest));
    if (!twoTanks(s, env)) return s;
  }
  return long;
}
function oneDrive(name: string, p: Parsed, env: RealmEnv): string {
  const short = name.replace(/(^| )Drive Drive(?= )/, '$1Drive');
  if (short === name || twoTanks(short, env)) return name;
  const mods = p.g.mods;
  for (let i = 0; i < mods.length; i++) {
    if (!/^C\d+-basic$/.test(mods[i])) continue;
    const head = mods[i].slice(0, mods[i].indexOf('-') + 1);
    if (mods.some((m, j) => j !== i && m.startsWith(head))) continue;
    if (realmWords(keyOf({ ...p.g, atoms: p.g.atoms.slice(), mods: mods.filter((_, j) => j !== i) }), env) === short) return name;
  }
  return short;
}
const RING_THREE = 'fdebeca722b5be61';
const PART_WORDS = new Map<string, readonly ['R1278' | 'R1285', string, string]>([[RING_THREE, ['R1278', 'P', 'Triple Auto-']], ['surfer', ['R1285', 'W', 'Surfer']]]);
function partWords(a: number): readonly (readonly [string, string])[] {
  const ws = T.atoms[a][9] as readonly (readonly [string, string])[], own = PART_WORDS.get(T.atoms[a][3] as string);
  return own !== undefined && SMALL_FIX[own[0]] !== 0 ? [[own[1], own[2]] as const, ...ws] : ws;
}
function autoHead(name: string): number {
  const m = SMALL_FIX.R1278 !== 0 ? /(?:^| )Auto-(?=[A-Za-z])/.exec(name) : null;
  return m ? m.index + m[0].length : -1;
}
function realmWords(key: string, env: RealmEnv, old = false): string {
  const p = parse(key);
  if (!p) return '';
  const B = env.fileOf(p.base);
  let name = B ? B.name : p.base;
  if (realmIsKey(key)) return name;
  if (p.g.trait !== undefined) name = traitName(p.g.trait, name);
  const g = p.g, ba = T.tanks[_tankRow.get(p.base) as number][3];
  let topLead: string | null = null;
  const parts = partsName(g.atoms, ba, name, env);
  if (parts !== null) name = parts;
  for (const k of INNER_FIRST) {
    if (g.atoms[k] === ba[k] || g.atoms[k] < 0 || (parts !== null && k !== 2)) continue;
    const words = old ? T.atoms[g.atoms[k]][9] : partWords(g.atoms[k]);
    if (k === 2 && ba[2] < 0 && (T.atoms[g.atoms[k]][8] & 5) === 4 && besideAutos(p, env)) {
      const autoP = words.find(([kind, w]) => kind === 'P' && /auto-$/i.test(w));
      const r = autoP ? applyWord(name, 'P', autoP[1]) : null;
      if (r !== null && r !== name) name = r;
      else topLead = autoP ? autoP[1].slice(0, -'Auto-'.length).trim() : '';
      continue;
    }
    let done = false;
    const beside = !old && SMALL_FIX.R1278 !== 0 && SMALL_FIX.R1278B !== 0 && T.atoms[g.atoms[k]][3] === RING_THREE && !/(^|[ -])auto([ -]|$)/i.test(name);
    for (const [kind, w] of words) { const r = applyWord(name, kind, w, beside); if (r !== null && r !== name) { name = r; done = true; break; } }
    const bigger = !done && k === 2 && !old && SMALL_FIX.R1236 !== 0 ? words.find(([kind, w]) => kind === 'P' && /^\S+ auto-$/i.test(w)) : undefined;
    if (bigger) { name = bigger[1].slice(0, -' Auto-'.length) + '-' + TOP_WORD + ' ' + name; done = true; }
    if (!done) {
      const D = env.fileOf(T.atoms[g.atoms[k]][3] as string);
      if (D) {
        const have = new Set(low(name).split(/[ -]/).filter(Boolean));
        const left = D.name.split(/[ -]/).filter((x) => x !== '' && !have.has(low(x)));
        if (left.length) name = left.join(' ') + ' ' + name;
      }
    }
  }
  if (g.strong > 0) {
    let count: { from: number; to: number } | null = null;
    let L = B ? strongSteps(p.base, g.strong, env) : null;
    if (SMALL_FIX.R1384D !== 0 && L && !L[g.strong - 1]) { const O = inDayBefore(() => strongSteps(p.base, g.strong, env)); if (O && O[g.strong - 1]) L = O; }
    if (SMALL_FIX.R1313F !== 0 && L && !L[g.strong - 1] && skRulesOn()) {
      const O = byRulesOfBefore(() => strongSteps(p.base, g.strong, env, _strongOldMemo));
      if (O && O[g.strong - 1]) L = O;
    }
    if (L) {
      let first: number | null = null, last: number | null = null;
      for (let s = 0; s < g.strong; s++) {
        const r = L[s];
        if (!r) break;
        if (r.count) { if (first === null) first = r.count.from; last = r.count.to; }
      }
      if (first !== null && last !== null) count = { from: first, to: last };
    }
    name = strongerName(name, g.strong, count, old || SMALL_FIX.R1278C === 0 ? null : B ? B.name : '');
  }
  if (g.arm !== null) { const G = env.fileOf(g.arm); const og = ownGunAt(p), tl = g.whole === true ? turretLine(p) : null;
    if (G) name = tl !== null ? name.replace(tl.word, G.name) : old ? G.name + ' ' + name : onceWords(G.name, og !== null ? name.replace(og[0], '') : name, env); }
  if (topLead !== null || g.top !== null) {
    const G = g.top !== null ? env.fileOf(g.top) : null;
    const core = g.top !== null ? (G ? G.name : g.top) + '-' + TOP_WORD : TOP_WORD;
    const lead = topLead ?? '';
    name = (lead !== '' ? lead + (g.top !== null ? ' ' : '-') : '') + core + ' ' + name;
  }
  if (g.mods.length && REALM_HOOKS.roundName) name = REALM_HOOKS.roundName(g.mods, name);
  if (g.mods.length && REALM_HOOKS.roundWords && SMALL_FIX.R1187R !== 0 && !old) {
    const k0 = keyOf({ ...g, atoms: g.atoms.slice(), mods: [] });
    const r = infoRow(k0, g.mods.length, env);
    const info = _infoMemo.get(k0 + '@' + r) ?? drain(infoGen(k0, r, env));
    const words = REALM_HOOKS.roundWords;
    const named = (nm0: string, how: 'glue' | 'kind' | 'swap' | null, word: string): string => {
      let nm = nm0, own: string[] | undefined;
      const at = autoHead(nm0);
      if (at > 0) {
        own = [];
        words(g.mods, env, { info, name: nm0, own });
        let s = nm0.slice(at);
        for (let i = own.length - 1; i >= 0; i--) s = onceWords(own[i], s, env);
        s = nm0.slice(0, at) + s;
        if (own.length > 0 && !env.nameTaken(s)) nm = s; else own = undefined;
      }
      const ws = words(g.mods, env, { info, name: nm0, own: own && [] }).filter((w) => w !== '');
      const wm = ws.length && env.nameTaken(ws.join(' ') + ' ' + nm) ? words(g.mods, env, { info, name: nm0, mark: true, own: own && [] }).filter((w) => w !== '') : ws;
      const wd = how !== null && REALM_HOOKS.roundDriveWords ? REALM_HOOKS.roundDriveWords(wm, how, word) : wm;
      if (SMALL_FIX.R1199 !== 0 && wd.length && !wd.some((w) => / Turret$/.test(w))) {
        let s = nm;
        for (let i = wd.length - 1; i >= 0; i--) s = onceWords(wd[i], s, env);
        if (!env.nameTaken(s)) return s;
      }
      return wd.length ? wd.join(' ') + ' ' + nm : nm;
    };
    const dv = SMALL_FIX.R1221 !== 0 && REALM_HOOKS.roundDrive ? REALM_HOOKS.roundDrive(g.mods, p.base, env) : null;
    if (dv === null) name = named(name, null, '');
    else if (dv.how === 'swap') name = named(name, 'swap', dv.word);
    else { const a = named(dv.how === 'glue' ? name + dv.glue : name, dv.how, dv.word); name = env.nameTaken(a) ? named(name, 'swap', dv.word) : a; }
    if (SMALL_FIX.R1199B !== 0) name = oneDrive(name, p, env);
  } else if (g.mods.length && REALM_HOOKS.roundWords) {
    const have = new Set(low(name).split(/[ -]/).filter(Boolean));
    const ws = REALM_HOOKS.roundWords(g.mods, env).filter((w) => w !== '' && !w.split(/[ -]/).filter(Boolean).every((x) => have.has(low(x))));
    if (ws.length) name = ws.join(' ') + ' ' + name;
  }
  return name;
}

export function realmBuild(key: string, env: RealmEnv): RealmBuilt {
  return realmBuildFrom(key, isRealmKey(key) ? design(key, env) : { file: null, error: 'not a realm tank: ' + key }, env);
}
export function* realmDesignGen(key: string, env: RealmEnv): Generator<void, RealmBuilt, void> {
  if (!isRealmKey(key)) return { file: null, error: 'not a realm tank: ' + key };
  return yield* designGen(key, env);
}
const STRONG_ONE = /^ir~([^~]+)((?:~[bscr][^~]+)*)~S([0-9]+)(?=~|$)/, CAP_STEP = 1.03, CAP_FAR = 1.15;
let _strongFire = new WeakMap<RealmEnv, Map<string, { fire: number; more: number }>>();
const fireAll = (d: PackData): number => (d.turrets || []).reduce((s, t) => s + (t.healer === true ? 0 : fireOfSubs([t]) + fireOfSubs((t.autoSubTurrets as PackPiece[] | undefined || []).filter((u) => u.healer !== true))), 0);
function* capGivenGen(key: string, d: PackData, capped: boolean, env: RealmEnv): Generator<void, void, void> {
  const m = STRONG_ONE.exec(key), B = m ? env.fileOf(m[1]) : null;
  if (!m || !B || (m[2] !== '' && SMALL_FIX.G1585 === 0)) return;
  let known = _strongFire.get(env);
  if (!known) _strongFire.set(env, known = new Map());
  const n = +m[3], bare = 'ir~' + m[1] + m[2], sayOf = function* (k: string): Generator<void, { fire: number; more: number } | undefined, void> { if (!known!.has(k)) yield* realmBuildFromGen(k, yield* designGen(k, env), env); return known!.get(k); };
  let more = 1;
  if (m[0].length < key.length) more = capped ? (yield* sayOf(m[0]))?.more ?? 1 : 1;
  else {
    const own = fireAll(d);
    if (capped && own > 0) {
      const plain = m[2] === '' ? B.data : (yield* realmBuildFromGen(bare, yield* designGen(bare, env), env)).file?.data;
      const first = plain ? fireAll(plain) : own, was = n > 1 ? (yield* sayOf(bare + '~S' + (n - 1)))?.fire ?? first : first;
      more = Math.max(1, was / own, Math.min(was * CAP_STEP, first * CAP_FAR) / own);
    }
    known.set(key, { fire: own * more, more });
  }
  if (more > 1) { for (const t of d.turrets || []) weaken(t, more, 0); realmBite(d); }
}
export function realmBuildFrom(key: string, b: RealmBuilt, env: RealmEnv): RealmBuilt { return drain(realmBuildFromGen(key, b, env)); }
export function* realmBuildFromGen(key: string, b: RealmBuilt, env: RealmEnv): Generator<void, RealmBuilt, void> {
  if (!b.file) return b;
  const cut = SMALL_FIX.R1365 !== 0;
  const f = clone(b.file);
  if (cut) yield;
  if (SMALL_FIX.R1187PO !== 0) realmMirrorOrder(f.data);
  if (cut) yield;
  if (SMALL_FIX.R1213 !== 0) realmThrustOrder(f.data);
  const pushers = SMALL_FIX.R1313C !== 0 ? new Set<string>((realmPushersOf(f.data) || []).flatMap((p, i) => (p ? [String(f.data.turrets[i].id)] : []))) : null;
  if (SMALL_FIX.G1472 !== 0) {
    const p = parse(key), B = p ? env.fileOf(p.base) : null, own = new Set<string>();
    const tail = (id: string): string => id.slice(id.indexOf('__') + 2).replace(STRONGER_COPY, '');
    if (B) for (const t of B.data.turrets || []) if (t && t.healer !== true && JSON.stringify(t.projectileType ?? null).indexOf('"autoCircleHealer":true') >= 0) own.add(tail(String(t.id)));
    realmCrossOff(f.data, (id) => own.has(tail(id)));
  }
  if (cut) yield;
  if (SMALL_FIX.R1272 !== 0) realmTrade(key, f.data, (id) => env.fileOf(id)?.data ?? null, realmSlowest(env));
  const push = realmPushNoted(f.data);
  let capped = SMALL_FIX.R1207 !== 0 && realmSpray(f.data);
  if (SMALL_FIX.G1549 !== 0 && realmSpray(f.data, STAND_MOST, true)) capped = true;
  capped = capped || roundsASecond(f.data) > SPRAY_MOST - 0.01;
  dronesFit(f.data);
  if (cut) yield;
  const missiles = key.split('~').some((x) => x[0] === 'K' && MISSILE_SHARE[x.slice(x.indexOf('-') + 1)] !== undefined) ? missilesKept(f.data) : null;
  if (SMALL_FIX.R1314 !== 0) realmWorth(key, f.data, env.fileOf(parse(key)?.base ?? '')?.data ?? null, SMALL_FIX.R1314G, realmPowerYard(env), SMALL_FIX.R1272 !== 0, realmRow(key, env) - realmRow(REALM_IS_HEAD + (parse(key)?.base ?? ''), env), SMALL_FIX.R1314K !== 0);
  else if (SMALL_FIX.R1241 !== 0) realmPower(key, f.data, env.fileOf(parse(key)?.base ?? '')?.data ?? null, realmPowerYard(env));
  if (missiles) missiles();
  if (SMALL_FIX.G1549 !== 0) realmSpray(f.data, STAND_MOST, true);
  if (SMALL_FIX.R1384G !== 0) yield* capGivenGen(key, f.data, capped, env);
  realmPushAgain(f.data, push);
  if (cut) yield;
  const laid = realmFitLook(key, f.data, env.fileOf(parse(key)?.base ?? '')?.data ?? null);
  dronesFit(f.data);
  if (cut) yield;
  if (SMALL_FIX.R1313C !== 0 || SMALL_FIX.R1313D !== 0) realmPaintOrder(f.data, key, pushers, laid);
  if (cut) yield;
  if (SMALL_FIX.R1340P !== 0) realmTurns(f.data);
  shotgunBuff(f.data);
  if (SMALL_FIX.R1388 !== 0) realmKicks(f.data);
  f.name = realmName(key, env); f.category = PACK_TANK_CATEGORY; f.source = REALM_SOURCE; f.timestamp = 0;
  return { file: f, error: null };
}

export function realmPartFlags(key: string): number {
  const p = parse(key);
  if (!p) return -1;
  let x = 0;
  for (const a of p.g.atoms) if (a >= 0) x |= T.atoms[a][8];
  return x;
}
export function realmRow(key: string, env: RealmEnv | null = null): number {
  const p = parse(key);
  if (!p) return 0;
  if (realmIsKey(key)) return realmArRow(p.base);
  const memo = env !== null ? _rowMemo : _rowMemo0;
  const had = memo.get(key);
  if (had !== undefined) return had;
  const chain: string[] = [];
  let k: string | null = key, top = 0;
  while (k !== null && chain.length < 400) {
    if (realmIsKey(k)) { top = realmArRow(k.slice(REALM_IS_HEAD.length)); break; }
    const m = memo.get(k);
    if (m !== undefined) { top = m; break; }
    if (chain.indexOf(k) >= 0) break;
    chain.push(k);
    k = realmParent(k, env);
  }
  if (memo.size > 50000) memo.clear();
  for (let i = chain.length - 1, r = top + 1; i >= 0; i--, r++) memo.set(chain[i], r);
  return memo.get(key) ?? 0;
}
const _rowMemo = new Map<string, number>();
const _rowMemo0 = new Map<string, number>();

function disliked(k: string, step: string, env: RealmEnv): boolean {
  const D = REALM_DISLIKES;
  if (D.steps.indexOf(step) >= 0) return true;
  if (!D.names.length && !D.baseNames.length && !D.donors.length && !D.pairs.length && !D.roundSegs.length) return false;
  const p = parse(k);
  if (!p) return true;
  if (dislikeHits(D.names, realmNameRaw(k, env))) return true;
  const baseName = env.fileOf(p.base)?.name ?? p.base;
  if (dislikeHits(D.baseNames, baseName)) return true;
  const ba = T.tanks[_tankRow.get(p.base) as number][3];
  for (let s = 0; s < 4; s++) {
    const a = p.g.atoms[s];
    if (a < 0 || a === ba[s]) continue;
    const dn = env.fileOf(T.atoms[a][3] as string)?.name ?? '';
    if (dislikeHits(D.donors, dn)) return true;
    for (const [bw, dw] of D.pairs) if (dislikeHits([bw], baseName) && dislikeHits([dw], dn)) return true;
  }
  if (D.donors.length || D.pairs.length) for (const m of p.g.mods) {
    const mm = /^[KLC]\d+-([A-Za-z0-9]+)$/.exec(m);
    if (!mm) continue;
    const dn = env.fileOf(mm[1])?.name ?? '';
    if (dislikeHits(D.donors, dn)) return true;
    for (const [bw, dw] of D.pairs) if (dislikeHits([bw], baseName) && dislikeHits([dw], dn)) return true;
  }
  for (const m of p.g.mods) for (const r of D.roundSegs) if (m.startsWith(r)) return true;
  return false;
}

const _evenMemo = new Map<string, RealmEven>();
function evenAsBase(k: string, d: PackData, env: RealmEnv): boolean {
  const p = parse(k);
  if (!p) return true;
  const e = _evenMemo.get(p.base) ?? env.fileOf(p.base);
  if (!e) return true;
  return realmEvenKeeps('data' in e ? evenOfBase(p.base, e.data) : e, d);
}
function evenOfBase(base: string, d: PackData): RealmEven {
  let e = _evenMemo.get(base);
  if (e === undefined) { if (_evenMemo.size > 4000) _evenMemo.clear(); e = realmEvenOf(d); _evenMemo.set(base, e); }
  return e;
}

const _baseIdsMemo = new Map<string, Set<string>>();
function overBase(k: string, d: PackData, env: RealmEnv): boolean {
  const p = parse(k);
  if (!p) return false;
  let ids = _baseIdsMemo.get(p.base);
  if (ids === undefined) {
    const B = env.fileOf(p.base);
    if (!B) return false;
    if (_baseIdsMemo.size > 4000) _baseIdsMemo.clear();
    const pre = p.base + '__';
    ids = new Set<string>();
    for (const t of B.data.turrets || []) { const id = String(t.id); ids.add(id.startsWith(pre) ? id.slice(pre.length) : id); }
    _baseIdsMemo.set(p.base, ids);
  }
  const own = ids;
  return realmBaseOverlap(d, (id) => own.has(id.slice(id.indexOf('__') + 2).replace(STRONGER_COPY, ''))) !== null;
}

function reviewKey(q: Parsed, env: RealmEnv): number {
  const own = T.tanks[_tankRow.get(q.base) as number][3][2], c = q.g.atoms[2], added = c >= 0 && c !== own ? T.atoms[c][3] as string : null;
  let f = reviewSteps(q.base, q.g.atoms[1] >= 0 ? T.atoms[q.g.atoms[1]][3] as string : null, q.g.mods);
  if (q.g.arm !== null || q.g.top !== null) f |= reviewTop(added, env.fileOf(q.base)?.name ?? '', added !== null && own < 0 && besideAutos(q, env) ? q.g.top : q.g.arm);
  return f;
}

const MORE_CARDS = 2, ARM_TRIES = 16, KIND_TRIES = 8;
const _kidsMemo = new Map<string, string[]>();
export function realmChildren(key: string, env: RealmEnv, already = 0): readonly string[] {
  const had = _kidsMemo.get(key);
  if (had) return had;
  try { return drain(listGen(key, env, already)); } finally { _listGens.delete(key); }
}
const _listGens = new Map<string, Generator<void, readonly string[], void>>();
const LIST_GENS_MAX = 64;
function listGen(key: string, env: RealmEnv, already: number): Generator<void, readonly string[], void> {
  let gen = _listGens.get(key);
  if (gen === undefined) {
    gen = kidsGen(key, env, already); _listGens.set(key, gen);
    if (SMALL_FIX.G1506 !== 0 && _listGens.size > LIST_GENS_MAX) for (const k of _listGens.keys()) if (k !== key) { _listGens.delete(k); break; }
  }
  return gen;
}
export function realmListStep(key: string, env: RealmEnv, already: number, ms: number): boolean {
  if (_kidsMemo.has(key)) return true;
  const gen = listGen(key, env, already);
  const end = performance.now() + ms;
  for (;;) {
    let done = true;
    try { done = gen.next().done === true; } catch (e) { _listGens.delete(key); throw e; }
    if (done) { _listGens.delete(key); return true; }
    if (performance.now() >= end) return false;
  }
}
export function realmListMade(key: string): boolean { return _kidsMemo.has(key); }

interface WarmJob { key: string; already: number; }
let _warmQ: WarmJob[] = [];
let _warmAt = 0;
let _warmEnv: RealmEnv | null = null;
let _warmCur: { key: string; gen: Generator<void, readonly string[], void> } | null = null;
export function realmWarmQueue(jobs: WarmJob[], env: RealmEnv): void {
  _warmQ = jobs; _warmAt = 0; _warmEnv = env; _warmCur = null;
  if (_listGens.size > 0) { const keep = new Set<string>(); for (const j of jobs) keep.add(j.key); for (const k of [..._listGens.keys()]) if (!keep.has(k)) _listGens.delete(k); }
}
export function realmWarmBusy(): boolean { return _warmCur !== null || _warmAt < _warmQ.length; }
export function realmWarmStep(ms: number): void {
  if (_warmEnv === null || !realmWarmBusy()) return;
  const end = performance.now() + ms;
  for (;;) {
    if (_warmCur === null) {
      while (_warmAt < _warmQ.length && _kidsMemo.has(_warmQ[_warmAt].key)) _warmAt++;
      if (_warmAt >= _warmQ.length) return;
      const j = _warmQ[_warmAt++];
      _warmCur = { key: j.key, gen: listGen(j.key, _warmEnv, j.already) };
    }
    const cur = _warmCur;
    let done = true;
    try { done = cur.gen.next().done === true; } finally { if (done) { if (_listGens.get(cur.key) === cur.gen) _listGens.delete(cur.key); _warmCur = null; } }
    if (performance.now() >= end) return;
  }
}

const TWIN_SHARE = 0.18, TWINS_FROM = 4;
const TWINS_ROOM = 36;
const kindsOnly = (a: string, b: string): boolean => {
  const A = a.split('~'), B = b.split('~');
  return A.length > 2 && B.length > 2 && A[1] === B[1] && A.every((s) => s[0] === 'K' || B.includes(s)) && B.every((s) => s[0] === 'K' || A.includes(s));
}, kindsOf = (k: string): string => k.split('~').filter((s) => s[0] === 'K').join();
const carryApart = (a: string, b: string): boolean => { const A = a.split('~'), B = b.split('~'); return A.some((s) => s[0] === 'C' && !B.includes(s)) || B.some((s) => s[0] === 'C' && !A.includes(s)); };
const THREE_SUMS = [0, 1, 2] as const;
function* twinsOff(key: string, base: string, ar: ReadonlySet<string>, out: string[], env: RealmEnv): Generator<void, void, void> {
  if (out.length + ar.size <= TWINS_FROM) return;
  interface Seen { key: string; d: PackData; look: RealmFeel; raw: WorthFelt | null; felt: WorthFelt | null | undefined }
  const fileOf = (k: string): PackFile | null => (realmIsKey(k) ? env.fileOf(k.slice(REALM_IS_HEAD.length)) : null);
  const flown = (d: PackData): PackData => { if (SMALL_FIX.R1292B === 0) return d; const o = { ...d }; dronesFit(o); return o; };
  const seenOf = (k: string, made: PackData, d = flown(made)): Seen => ({ key: k, d, look: lookOf(d), raw: worthFelt(k, d, env.fileOf(parse(k)?.base ?? '')?.data ?? null), felt: undefined });
  const kept: Seen[] = [], felt = function* (s: Seen): Generator<void, WorthFelt | null, void> {
    if (s.felt !== undefined) return s.felt;
    const F = fileOf(s.key) ?? (yield* realmBuildFromGen(s.key, yield* designGen(s.key, env), env)).file, q = parse(s.key);
    s.felt = F && q ? worthFelt(s.key, F.data, env.fileOf(q.base)?.data ?? null) : null;
    yield;
    return s.felt;
  };
  const own = fileOf(key) ?? (yield* designGen(key, env)).file, mine: Seen | null = own ? seenOf(key, own.data) : null;
  for (const k of ar) { const F = fileOf(k); if (F) kept.push(seenOf(k, F.data)); }
  let left = out.length + ar.size;
  for (let i = 0; i < out.length && left > TWINS_FROM;) {
    const k = out[i], D = realmIsKey(k) || /~M[0-9]+(-[^~]*)?(~|$)/.test(k) ? null : (yield* designGen(k, env)).file;
    if (!D) { i++; continue; }
    const me = seenOf(k, D.data);
    let twin = false, took = false;
    for (let j = -1; j < kept.length && !twin; j++) {
      const o = j < 0 ? mine : kept[j];
      if (!o || !me.raw || !o.raw || !feltAlike(me.raw, o.raw, TWIN_SHARE, true) || !(feelSame(me.look, o.look) || (SMALL_FIX.R1292B !== 0 && picSame(me.d, o.d, me.look, o.look)))) continue;
      const near = !roundsAlike(me.d, o.d, j >= 0 && kindsOnly(k, o.key));
      if (near && (SMALL_FIX.R1366 === 0 || j < 0 || carryApart(k, o.key) || !roundsAlike(me.d, o.d, true))) continue;
      const a = yield* felt(me), b = yield* felt(o);
      twin = !!a && !!b && feltAlike(a, b, TWIN_SHARE, false, j < 0 && kindsOf(k) !== kindsOf(key) ? 1 : 2) && (!near || THREE_SUMS.every((n) => Math.abs(a.n[n] - b.n[n]) <= Math.log(1 + TWIN_SHARE)));
      const at = twin && near && k.split('~').length < o.key.split('~').length ? out.indexOf(o.key) : -1;
      if (at >= 0) { out.splice(at, 1); i--; kept[j] = me; took = true; }
    }
    if (took) { left--; i++; } else if (twin) { out.splice(i, 1); left--; } else { kept.push(me); i++; }
    yield;
  }
}
const WEAK_ROUNDS = 0.7, NO_MINIONS = 0.95;
const roundNot = (seg: string): boolean => SMALL_FIX.R1284C !== 0 && seg.charAt(0) === 'C' && reviewTurretNot(seg.slice(seg.indexOf('-') + 1));
function* kidsGen(key: string, env: RealmEnv, already: number): Generator<void, readonly string[], void> {
  const had = _kidsMemo.get(key);
  if (had) return had;
  const out: string[] = [];
  const p = parse(key);
  if (!p) return out;
  const g = p.g;
  if ((realmPartFlags(key) & 5) === 5) { _kidsMemo.set(key, out); return out; }
  const shown = REALM_MAX_UPGRADES - already, room = shown + (SMALL_FIX.R1339B !== 0 && SMALL_FIX.R1292 !== 0 ? TWINS_ROOM : 0);
  const seen = new Set<string>([key]);
  const isArKid = new Set<string>();
  if (realmIsKey(key)) for (const c of arShown(p.base)) isArKid.add(REALM_IS_HEAD + c);
  const names = new Set<string>([realmNameRaw(key, env).toLowerCase()]);
  const oldNameOf = (k: string): string => (SMALL_FIX.R1187R !== 0 && (parse(k)?.g.mods.length ?? 0) > 0 ? realmWords(k, env, true) : realmNameRaw(k, env)).toLowerCase();
  const plains = new Set<string>([oldNameOf(key)]);
  const late: Array<[string, string]> = [];
  let realOk = false;
  yield;
  let ownGuns = -1;
  const losesGun = function* (k: string, d: PackData): Generator<void, boolean, void> {
    if (ownGuns < 0) { const own = realmIsKey(key) ? env.fileOf(p.base) : (yield* designGen(key, env)).file; ownGuns = own ? gunsFiring(own.data) : 0; }
    if (gunsFiring(d) >= ownGuns) return false;
    const kg = parse(k)?.g;
    if (SMALL_FIX.R1293 !== 0 && kg && kg.arm !== null && g.arm === null && armKind(kg.arm, env) === 2 && identKind(kg.ident).startsWith('body') && 2 * gunsFiring(d) >= ownGuns) return false;
    if (kg && kg.ident === g.ident && COMBO_BACK >= 0 && g.atoms[0] === COMBO_BACK && (_evo[COMBO_BACK].indexOf(kg.atoms[0]) >= 0 || _evoAdd[COMBO_BACK].indexOf(kg.atoms[0]) >= 0)) return false;
    const A = env.fileOf(p.base), ba = T.tanks[_tankRow.get(p.base) as number][3];
    return !kg || !A || !realmArChildren(p.base).some((c) => {
      const m = _tankRow.get(c), B = env.fileOf(c);
      if (m === undefined || !B || T.tanks[m][1] !== kg.ident || gunsFiring(B.data) >= gunsFiring(A.data)) return false;
      const ca = T.tanks[m][3];
      for (let s = 0; s < 4; s++) if (kg.atoms[s] !== (ca[s] !== ba[s] ? ca[s] : g.atoms[s])) return false;
      return true;
    });
  };
  let ownHits: { power: number; minions: number } | null = null;
  const weakRounds = function* (k: string, d: PackData): Generator<void, boolean, void> {
    const m = parse(k)?.g.mods ?? NONE;
    let i = 0;
    while (i < g.mods.length && m[i] === g.mods[i]) i++;
    const kind = /^[KL][0-9]+-/.test(m[i] ?? '') ? m[i].charAt(0) : '';
    if (kind === '' || (kind === 'K' && MISSILE_SHARE[m[i].slice(m[i].indexOf('-') + 1)] !== undefined && missileOnShotgun(d))) return false;
    if (ownHits === null) { const own = realmIsKey(key) ? env.fileOf(p.base) : (yield* designGen(key, env)).file; ownHits = own ? tankHits(own.data) : { power: 0, minions: 0 }; }
    if (ownHits.power <= 0 || (kind === 'L' && ownHits.minions < 0.5 * ownHits.power)) return false;
    const h = tankHits(d);
    return h.power < (ownHits.minions >= 0.5 * ownHits.power && h.minions === 0 ? NO_MINIONS : WEAK_ROUNDS) * ownHits.power;
  };
  const stepOf = (k: string): string => { const m = parse(k)?.g.mods ?? NONE; let i = 0; while (i < g.mods.length && m[i] === g.mods[i]) i++; return m[i] ?? ''; };
  const hornsOf = function* (q: Parsed, d: PackData): Generator<void, boolean, void> {
    const B = env.fileOf(q.base);
    if (!B || !realmFanOf(B.data).fan) return false;
    const k0 = keyOf({ ...q.g, atoms: q.g.atoms.slice(), mods: [] }), bare = realmIsKey(k0) ? B : (yield* designGen(k0, env)).file;
    return !!bare && reviewHorns(bare.data, d);
  };
  let feels: RealmFeel[] | null = null;
  const feelsNow = function* (): Generator<void, RealmFeel[], void> {
    if (feels) return feels;
    const fs: RealmFeel[] = [];
    const own = realmIsKey(key) ? env.fileOf(p.base) : (yield* designGen(key, env)).file;
    if (own) fs.push(feelOf(own.data));
    if (realmIsKey(key)) for (const c of arShown(p.base)) { const F = env.fileOf(c); if (F) fs.push(feelOf(F.data)); }
    feels = fs;
    return fs;
  };
  const tryKey = function* (k: string, step: string, held = false): Generator<void, void, void> {
    if (out.length >= room || seen.has(k) || isArKid.has(k)) return;
    seen.add(k);
    if (disliked(k, step, env)) return;
    if (!realmIsKey(k)) {
      const rk = parse(k);
      if (rk && (reviewKey(rk, env) & ~reviewKey(p, env)) !== 0) return;
      if (SMALL_FIX.C154 !== 0 && rk && rk.base !== p.base && !realmArListed(rk.base)) return;
    }
    if (realmIsKey(k)) {
      if (!realOk || !isRealmKey(key)) return;
      const F = env.fileOf(k.slice(REALM_IS_HEAD.length));
      const rn = F ? F.name.toLowerCase() : '';
      if (!F || rn === '' || names.has(rn)) return;
      if (SMALL_FIX.R1229B !== 0 && (yield* losesGun(k, F.data))) return;
      const rf = feelOf(F.data), rfs = yield* feelsNow();
      if (rfs.some((x) => feelSame(rf, x))) return;
      rfs.push(rf); names.add(rn); plains.add(rn); out.push(k);
      return;
    }
    const nm = realmNameRaw(k, env).toLowerCase();
    if (nm === '' || names.has(nm) || env.nameTaken(nm)) return;
    const was = held ? nm : oldNameOf(k);
    if (!held && (plains.has(was) || env.nameTaken(was))) { seen.delete(k); late.push([k, step]); return; }
    const b = yield* designGen(k, env, false);
    if (!b.file) return;
    if (SMALL_FIX.R1187SK !== 0 && realmOldLook(b.file.data)) return;
    if (SMALL_FIX.R1215 !== 0 && realmPartLook(b.file.data)) return;
    if (SMALL_FIX.R1229B !== 0 && (yield* losesGun(k, b.file.data))) return;
    const faults = reviewGuns(b.file.data);
    if (faults !== 0) {
      const own = realmIsKey(key) ? env.fileOf(p.base) : (yield* designGen(key, env)).file;
      if (!own || (faults & ~reviewGuns(own.data)) !== 0) return;
    }
    const rg = SMALL_FIX.R1324 !== 0 && step !== 'rounds' ? parse(k)?.g : undefined;
    if (rg && ramRing(rg.ident, rg.atoms) && ringCrowded(b.file.data)) return;
    if (SMALL_FIX.R1293 !== 0 && reviewMouths(b.file.data)) {
      const own = realmIsKey(key) ? env.fileOf(p.base) : (yield* designGen(key, env)).file;
      if (!own || !reviewMouths(own.data)) return;
    }
    if (step !== 'rounds' && (SMALL_FIX.R1284B !== 0 || SMALL_FIX.R1280B !== 0)) {
      const q = parse(k), d = b.file.data;
      const dark = SMALL_FIX.R1284B !== 0 && !!q && (q.g.arm !== null || q.g.top !== null) && reviewDark(d), under = SMALL_FIX.R1280B !== 0 && !!q && (SMALL_FIX.R1280B === 2 || !sawGun(q)) && reviewBuried(d, env.fileOf(q.base)?.data ?? null);
      if (dark || under) {
        const own = realmIsKey(key) ? env.fileOf(p.base) : (yield* designGen(key, env)).file;
        if (!own || (dark && !reviewDark(own.data)) || (under && !reviewBuried(own.data, env.fileOf(p.base)?.data ?? null))) return;
      }
      yield;
    }
    if (SMALL_FIX.R1283 !== 0 && reviewHeap(b.file.data)) {
      const own = realmIsKey(key) ? env.fileOf(p.base) : (yield* designGen(key, env)).file;
      if (!own || !reviewHeap(own.data)) return;
    }
    if (SMALL_FIX.R1300 !== 0 && step === 'rounds' && (yield* weakRounds(k, b.file.data))) return;
    if (SMALL_FIX.R1281 !== 0 && step === 'rounds' && (SMALL_FIX.R1281B !== 0 ? /^[LK][0-9]+-/.test(stepOf(k)) : /~[LK][0-9]+-[^~]+$/.test(k))) {
      const own = realmIsKey(key) ? env.fileOf(p.base) : (yield* designGen(key, env)).file;
      if (own && reviewHorns(own.data, b.file.data)) return;
    }
    if (SMALL_FIX.R1281 !== 0 && SMALL_FIX.R1281B !== 0 && step !== 'rounds' && g.mods.some((m) => /^[LK]/.test(m))) {
      const q = parse(k);
      if (q && (yield* hornsOf(q, b.file.data))) { const own = (yield* designGen(key, env)).file; if (!own || !(yield* hornsOf(p, own.data))) return; }
    }
    if (SMALL_FIX.R1187EV !== 0 && !evenAsBase(k, b.file.data, env)) return;
    if (SMALL_FIX.R1225 !== 0 && overBase(k, b.file.data, env)) return;
    if (SMALL_FIX.R1230 !== 0 && REALM_HOOKS.bothTurrets && REALM_HOOKS.bothTurrets(b.file.data)) {
      const both = REALM_HOOKS.bothTurrets, has = (f: string): boolean => { const F = env.fileOf(f); return !!F && both(F.data); };
      const may = (q: Parsed): boolean => {
        if (has(q.base)) return true;
        const ba = T.tanks[_tankRow.get(q.base) as number][3];
        for (let s = 0; s < 4; s++) if (s !== 2 && q.g.atoms[s] >= 0 && q.g.atoms[s] !== ba[s] && (T.atoms[q.g.atoms[s]][8] & 4) !== 0) return false;
        return realmArChildren(q.base).some((c) => { const r = _tankRow.get(c), ca = r === undefined ? null : T.tanks[r][3]; return !!ca && ca[2] >= 0 && ca[0] === ba[0] && ca[1] === ba[1] && ca[3] === ba[3] && has(c); });
      };
      const kp = parse(k);
      if (kp && !may(kp)) {
        const own = realmIsKey(key) || may(p) ? null : (yield* designGen(key, env)).file;
        if (!own || !both(own.data)) return;
      }
    }
    if (!(REALM_HOOKS.roundFeelFree && REALM_HOOKS.roundFeelFree(g.mods, parse(k)?.g.mods ?? NONE))) {
      const f = feelOf(b.file.data), fs = yield* feelsNow();
      if (fs.some((x) => feelSame(f, x))) return;
      fs.push(f);
    }
    names.add(nm);
    plains.add(was);
    out.push(k);
  };
  let fromD: PackData | null | undefined;
  const modsOnGen = function* (g2: Genome, check: boolean): Generator<void, string[] | null, void> {
    if (g.mods.length === 0 || SMALL_FIX.R1187R === 0 || !REALM_HOOKS.roundCarryGen) return g.mods.slice();
    if (fromD === undefined) fromD = yield* preDesignGen(keyOf({ ...g, atoms: g.atoms.slice(), mods: [] }), env);
    const k0 = keyOf(g2);
    const toD = yield* preDesignGen(k0, env);
    if (!fromD || !toD) return null;
    const p0 = parse(k0);
    const keep = check && _preMemo.get(k0) === toD ? (ms: readonly string[], d: PackData): void => preKeep(keyOf({ ...g2, atoms: g2.atoms.slice(), mods: ms.slice() }), d) : undefined;
    const out = yield* REALM_HOOKS.roundCarryGen(fromD, toD, g.mods, env, realmRow(k0, env), p0 ? p0.base : p.base, check, keep);
    if (out !== null) yield* infoGen(k0, infoRow(k0, out.length, env), env);
    return out;
  };
  let lifting = false;
  const liftQ: Array<[number[], string, number, number]> = [];
  const inHand = _tankRow.get(p.base) as number;
  const midArm = SMALL_FIX.G1579 !== 0 && g.arm !== null && g.top === null && g.whole !== true && isRealmKey(key) && T.tanks[inHand][3][2] < 0 && autoMid(g.atoms[2]) && !besideAutos(p, env);
  const midKept = (h: Genome): Genome | null => {
    if (!midArm || h.atoms[2] !== g.atoms[2]) return h;
    const q = parse(keyOf(h));
    if (!q || T.tanks[_tankRow.get(q.base) as number][3][2] >= 0 || !besideAutos(q, env)) return h;
    return oneBarrelTop(h.atoms[2], env) ? { ...h, arm: null, top: h.arm } : null;
  };
  const shapeKid = function* (atoms: number[], step: string, ident = g.ident, twin = ident === g.ident ? g.twin : undefined, from = inHand): Generator<void, void, void> {
    if (SMALL_FIX.G1444 !== 0 && out.length >= room) return;
    if (squareSlant(ident, atoms, env) && !squareSlant(g.ident, g.atoms, env)) return;
    if (!shapeOk(ident, atoms, lifting)) { if (!lifting && SMALL_FIX.R1219A !== 0 && shapeOk(ident, atoms, true)) liftQ.push([atoms.slice(), step, ident, from]); return; }
    if (twin === undefined) twin = lateReal(ident, atoms);
    const core = twin !== undefined && twin >= 0 ? undefined : coreRow(from, ident, atoms, env);
    if (core !== undefined) {
      const h = midKept({ ident, atoms, strong: g.strong, arm: g.arm, whole: g.whole, top: g.top, mods: [], twin: core, trait: g.trait });
      const had = out.length, ms = h === null ? null : yield* modsOnGen(h, step === 'evolve');
      if (h !== null && ms !== null) yield* tryKey(keyOf({ ...h, mods: ms }), step, true);
      if (out.length > had) return;
    }
    const h = midKept({ ident, atoms, strong: g.strong, arm: g.arm, whole: g.whole, top: g.top, mods: [], twin, trait: g.trait });
    const mods = h === null ? null : yield* modsOnGen(h, step === 'evolve');
    if (h === null || mods === null) return;
    yield* tryKey(keyOf({ ...h, mods }), step);
  };
  const droneTop = function* (): Generator<void, void, void> {
    const one = _rootsOfSlot[2].find((a) => oneBarrelTop(a, env));
    if (one === undefined || out.length >= room || healLast(g.ident, one) || out.some((k) => parse(k)?.g.atoms[2] === one)) return;
    const atoms = g.atoms.slice(); atoms[2] = one;
    const h: Genome = { ...g, atoms, mods: [] }, q = parse(keyOf(h));
    if (!q) return;
    const g2: Genome = besideAutos(q, env) ? { ...h, top: DRONER_ROOT } : { ...h, arm: DRONER_ROOT }, mods = yield* modsOnGen(g2, false);
    if (mods !== null) yield* tryKey(keyOf({ ...g2, mods }), 'add', true);
  };
  if (SMALL_FIX.R1330 !== 0 && g.trait === undefined && g.strong === 0 && traitsOf(p.base) !== '') for (const [f, x] of traitCards(p.base)) {
    const n = _tankRow.get(f), ba = T.tanks[inHand][3];
    if (n === undefined) continue;
    yield* tryKey(keyOf({ ...g, ident: T.tanks[n][1], atoms: T.tanks[n][3].map((a, k) => (g.atoms[k] !== ba[k] ? g.atoms[k] : a)), mods: g.mods.slice(), twin: twinOf(n), trait: x }), 'trait'); yield;
  }
  if (isRealmKey(key)) {
    const ba = T.tanks[_tankRow.get(p.base) as number][3];
    for (const c of realmArChildren(p.base)) {
      const m = _tankRow.get(c);
      if (m === undefined) continue;
      const ca = T.tanks[m][3].slice();
      let ok = true;
      for (let k = 0; k < 4 && ok; k++) {
        if (g.atoms[k] === ba[k]) continue;
        if (ca[k] >= 0 && ca[k] !== g.atoms[k] && (SMALL_FIX.R1187AC === 0 || ca[k] !== ba[k])) { ok = false; break; }
        ca[k] = g.atoms[k];
      }
      if (ok) { realOk = SMALL_FIX.R1187AC !== 0; yield* shapeKid(ca, 'evolve', T.tanks[m][1], twinOf(m) ?? -1, m); realOk = false; yield; }
    }
  }
  for (let k = 0; k < 4; k++) {
    const a = g.atoms[k];
    if (a < 0) continue;
    for (const b of nextForms(a)) { if (SMALL_FIX.R1345 !== 0 && a === COMBO_BACK && b === TRAP_BACK) continue; const at = g.atoms.slice(); at[k] = b; yield* shapeKid(at, 'evolve'); yield; }
    if (k === 2 && SMALL_FIX.R1342 !== 0 && g.atoms[3] < 0 && g.top === null && g.whole !== true && (g.arm === null || forwardGun(g.arm, env))) {
      for (const r of _rootsOfSlot[3]) if (ringMids(g.ident, r).indexOf(a) >= 0) { const at = g.atoms.slice(); at[2] = -1; at[3] = r; yield* shapeKid(at, 'evolve'); yield; }
    }
    if (SMALL_FIX.R1219C !== 0 && SMALL_FIX.R1343 === 0) for (const b of _evoAdd[a]) { const at = g.atoms.slice(); at[k] = b; liftQ.push([at, 'evolve', g.ident, inHand]); }
  }
  if (REALM_HOOKS.stronger && (g.arm === null || (SMALL_FIX.G1574 !== 0 && g.whole !== true)) && g.strong < 9 && realmArChildren(p.base).length === 0 && !(yield* strongCrowdedGen(p.base, g.strong + 1, env))) {
    const mods = yield* modsOnGen({ ...g, atoms: g.atoms.slice(), strong: g.strong + 1, mods: [] }, false);
    if (mods !== null) yield* tryKey(keyOf({ ...g, atoms: g.atoms.slice(), strong: g.strong + 1, mods }), 'stronger');
  }
  yield;
  if (g.mods.length === 0) {
    const cur = realmIsKey(key) ? env.fileOf(p.base) : (yield* designGen(key, env)).file;
    const tl = turretLine(p);
    if (cur && tl !== null) {
      const fits = (f: string): boolean => { const F = env.fileOf(f); return !!F && !reviewTurretNot(f) && wholeGun(F.data.turrets || []); };
      for (const f of turretCards(p.base, g.arm, realmArChildren).filter(fits)) { yield* tryKey(keyOf({ ...g, atoms: g.atoms.slice(), arm: f, whole: true, mods: [] }), 'arm'); yield; }
    }
    if (cur && g.whole !== true && (cur.data.turrets || []).some(gunAuto)) {
      const offTop = (cur.data.turrets || []).some(offTopAuto);
      for (const f of gunsNext(p, false, g.arm, offTop, env)) { if (uglyGun(f, p.base)) continue; yield* tryKey(keyOf({ ...g, atoms: g.atoms.slice(), arm: f, mods: [] }), 'arm'); yield; }
      const og = g.arm === null && SMALL_FIX.R1343 === 0 ? ownGunAt(p) : null;
      if (og !== null) for (const f of og[1]) if (!reviewTurretNot(f) && armable(f, env) && (!offTop || forwardGun(f, env))) { yield* tryKey(keyOf({ ...g, atoms: g.atoms.slice(), arm: f, mods: [] }), 'arm'); yield; }
    }
  }
  if (g.mods.length === 0 && isRealmKey(key) && g.atoms[2] >= 0 && T.tanks[_tankRow.get(p.base) as number][3][2] < 0 && oneBarrelTop(g.atoms[2], env)) {
    const cur = (yield* designGen(key, env)).file;
    const onTop = (t: PackPiece): boolean => t.id.indexOf('__c-') >= 0;
    if (cur && cur.data.turrets.some((t) => gunAuto(t) && onTop(t)) && cur.data.turrets.some((t) => gunAuto(t) && !onTop(t))) {
      for (const f of gunsNext(p, true, g.top, false, env)) { if (uglyTop(f)) continue; yield* tryKey(keyOf({ ...g, atoms: g.atoms.slice(), top: f, mods: [] }), 'top'); yield; }
    }
  }
  if (REALM_HOOKS.roundSteps) {
    const cur = realmIsKey(key) ? env.fileOf(p.base) : (yield* designGen(key, env)).file;
    if (cur && !realmIsKey(key) && !_preMemo.has(key)) yield* designRawGen(key, env);
    yield;
    if (cur) {
      const segs = REALM_HOOKS.roundStepsGen ? yield* REALM_HOOKS.roundStepsGen(cur.data, g.mods, env, realmRow(key, env), p.base) : REALM_HOOKS.roundSteps(cur.data, g.mods, env, realmRow(key), p.base);
      yield;
      if (SMALL_FIX.R1187R !== 0 && segs.length > 0) {
        const k0 = keyOf({ ...g, atoms: g.atoms.slice(), mods: [] });
        if (g.mods.length === 0) infoKeep(k0, realmRow(key, env), cur.data, segs, env);
        else yield* infoGen(k0, infoRow(k0, g.mods.length + 1, env), env);
      }
      for (const seg of segs) { if (roundNot(seg)) continue; yield* tryKey(keyOf({ ...g, atoms: g.atoms.slice(), mods: REALM_HOOKS.roundInsert ? REALM_HOOKS.roundInsert(g.mods, seg) : g.mods.concat([seg]) }), 'rounds'); yield; }
    }
  }
  const heldRings: number[] = [];
  const ringHeld = (a: number): boolean => {
    if (!ringWaits(g.ident, g.atoms, a, g.whole === true)) return false;
    if (g.whole !== true && g.atoms[2] < 0 && heldRings.indexOf(a) < 0 && !ringWaits(g.ident, g.atoms, a, true)) heldRings.push(a);
    return true;
  };
  let heldSide = false;
  const sideHeld = (a: number): boolean => { if (g.whole === true || !sideWaits(g.ident, g.atoms, a)) return false; heldSide = true; return true; };
  const heldBacks: number[] = [];
  const backHeld = (a: number): boolean => {
    const one = SMALL_FIX.R1373 !== 0 && SMALL_FIX.R1343 !== 0 && SMALL_FIX.R1345 !== 0 ? _moreOf[a] : -1;
    if (one < 0) return false;
    const at = g.atoms.slice(); at[0] = one;
    if (!shapeOk(g.ident, at, true) || squareSlant(g.ident, at, env)) return false;
    if (heldBacks.indexOf(a) < 0) heldBacks.push(a);
    return true;
  };
  if (g.mods.length === 0) {
    for (const k of SMALL_FIX.R1324 !== 0 && identKind(g.ident) === 'body' ? [0, 1, 2, 3] : [0, 1, 3, 2]) {
      if (g.atoms[k] >= 0) continue;
      let roots: readonly number[] = k === 0 ? firstBacks() : _rootsOfSlot[k];
      if (k === 2) {
        const cur = realmIsKey(key) ? env.fileOf(p.base) : (yield* designGen(key, env)).file;
        if (cur && (cur.data.turrets || []).some(gunAuto)) roots = roots.filter((a) => oneBarrelTop(a, env)).concat(roots.filter((a) => !oneBarrelTop(a, env)));
      }
      for (const a of roots) {
        if (k === 0 && backHeld(a)) continue;
        if (k === 3 && (ringHeld(a) || sideHeld(a))) continue;
        if (k === 2 && healLast(g.ident, a)) continue;
        if (k === 2 && g.whole === true) continue;
        const at = g.atoms.slice(); at[k] = a;
        if (k === 0 && a === COMBO_BACK && squareSlant(g.ident, at, env)) { for (const b of COMBO_SINGLES) { const one = g.atoms.slice(); one[0] = b; yield* shapeKid(one, 'add'); yield; } continue; }
        yield* shapeKid(at, 'add'); yield;
      }
    }
  }
  for (const [k, step] of late) { yield* tryKey(k, step, true); yield; }
  const lateAt = late.length;
  if (g.mods.length > 0 && SMALL_FIX.R1187B !== 0 && T.tanks[_tankRow.get(p.base) as number][3][2] < 0 && g.whole !== true) {
    const cur = (yield* designGen(key, env)).file;
    const autos = !!cur && cur.data.turrets.some(gunAuto);
    if (g.atoms[2] < 0) {
      let roots = _rootsOfSlot[2];
      if (autos) roots = roots.filter((a) => oneBarrelTop(a, env)).concat(roots.filter((a) => !oneBarrelTop(a, env)));
      for (const a of roots) { if (out.length >= room) break; if (healLast(g.ident, a)) continue; const at = g.atoms.slice(); at[2] = a; yield* shapeKid(at, 'add'); yield; }
    } else if (cur && autos) {
      const onTop = (t: PackPiece): boolean => t.id.indexOf('__c-') >= 0;
      const beside = cur.data.turrets.some((t) => gunAuto(t) && !onTop(t));
      const stepTo = function* (g2: Genome, step: string): Generator<void, void, void> {
        if (out.length >= room) return;
        const mods = yield* modsOnGen(g2, false);
        if (mods !== null) yield* tryKey(keyOf({ ...g2, mods }), step);
      };
      if (beside && oneBarrelTop(g.atoms[2], env) && cur.data.turrets.some((t) => gunAuto(t) && onTop(t))) {
        for (const f of gunsNext(p, true, g.top, false, env)) { if (uglyTop(f)) continue; yield* stepTo({ ...g, atoms: g.atoms.slice(), top: f, mods: [] }, 'top'); yield; }
      } else if (!beside && g.top === null) {
        const offTop = cur.data.turrets.some(offTopAuto);
        for (const f of gunsNext(p, false, g.arm, offTop, env)) { if (uglyTop(f)) continue; yield* stepTo({ ...g, atoms: g.atoms.slice(), arm: f, mods: [] }, 'arm'); yield; }
      }
    }
  }
  for (let i = lateAt; i < late.length; i++) { yield* tryKey(late[i][0], late[i][1], true); yield; }
  const lateLift = late.length;
  if (liftQ.length > 0) { lifting = true; for (const [at, step, id, from] of liftQ) { if (out.length >= room) break; yield* shapeKid(at, step, id, undefined, from); yield; } lifting = false; }
  if (SMALL_FIX.R1219B !== 0 && g.mods.length > 0 && g.atoms[0] < 0 && COMBO_BACK >= 0 && out.length < room) {
    const at = g.atoms.slice();
    at[0] = COMBO_BACK;
    lifting = SMALL_FIX.R1219A !== 0;
    if (squareSlant(g.ident, at, env)) { for (const b of COMBO_SINGLES) { if (out.length >= room) break; const one = at.slice(); one[0] = b; yield* shapeKid(one, 'add'); yield; } }
    else {
      yield* shapeKid(at, 'add');
      if (SMALL_FIX.R1345 !== 0 && TRAP_BACK >= 0) { const one = at.slice(); one[0] = TRAP_BACK; yield* shapeKid(one, 'add'); }
    }
    if (SMALL_FIX.R1343 !== 0 && SMALL_FIX.R1345 !== 0) for (const b of [DRONER_BACK, CANNON_BACK]) { if (b < 0 || out.length >= room) continue; const one = at.slice(); one[0] = b; yield* shapeKid(one, 'add'); yield; }
    lifting = false;
    yield;
  }
  if (SMALL_FIX.R1219D !== 0 && REALM_HOOKS.roundStepsLate && g.atoms[0] >= 0 && out.length < room) {
    const curL = realmIsKey(key) ? env.fileOf(p.base) : (yield* designGen(key, env)).file;
    yield;
    const segsL = curL ? yield* REALM_HOOKS.roundStepsLate(curL.data, g.mods, env, realmRow(key, env), p.base) : [];
    for (const seg of segsL) { if (out.length >= room) break; if (roundNot(seg)) continue; yield* tryKey(keyOf({ ...g, atoms: g.atoms.slice(), mods: REALM_HOOKS.roundInsert ? REALM_HOOKS.roundInsert(g.mods, seg) : g.mods.concat([seg]) }), 'rounds'); yield; }
  }
  for (let i = lateLift; i < late.length; i++) { yield* tryKey(late[i][0], late[i][1], true); yield; }
  if (SMALL_FIX.R1279 !== 0 && g.mods.length > 0) {
    const lateAdd = late.length;
    for (const k of [0, 1, 3]) {
      if (g.atoms[k] >= 0) continue;
      for (const a of _rootsOfSlot[k]) {
        if (out.length >= room) break;
        if ((k === 3 && (ringHeld(a) || sideHeld(a))) || (k === 0 && (a === COMBO_BACK || backHeld(a)))) continue;
        const at = g.atoms.slice(); at[k] = a; yield* shapeKid(at, 'add'); yield;
      }
    }
    for (let i = lateAdd; i < late.length; i++) { yield* tryKey(late[i][0], late[i][1], true); yield; }
  }
  if (heldRings.length > 0 && out.length < room) {
    const lateRing = late.length;
    for (const a of heldRings) {
      const mids = ringMids(g.ident, a), one = (q: readonly number[] | undefined): boolean => q !== undefined && q[3] < 0 && mids.indexOf(q[2]) >= 0;
      if (out.some((k) => one(parse(k)?.g.atoms)) || (realmIsKey(key) && arShown(p.base).some((c) => one(T.tanks[_tankRow.get(c) as number]?.[3])))) continue;
      const at = g.atoms.slice(); at[3] = a; yield* shapeKid(at, 'add'); yield;
    }
    for (let i = lateRing; i < late.length; i++) { yield* tryKey(late[i][0], late[i][1], true); yield; }
  }
  if (heldSide && out.length < room) {
    const lateSide = late.length;
    const ones: number[] = [];
    const see = (q: readonly number[] | undefined): void => { if (q !== undefined && q[3] < 0 && autoMid(q[2]) && ones.indexOf(q[2]) < 0) ones.push(q[2]); };
    for (const k of out) see(parse(k)?.g.atoms);
    if (realmIsKey(key)) for (const c of arShown(p.base)) { const m = _tankRow.get(c); if (m !== undefined && T.tanks[m][1] === g.ident) see(T.tanks[m][3]); }
    let way = false;
    for (const m of ones) {
      const at = g.atoms.slice(); at[2] = m; at[3] = SIDE_RING;
      if (shapeOk(g.ident, at) && (yield* designGen(keyOf({ ...g, atoms: at, mods: [], twin: inHand }), env, false)).file) { way = true; break; }
      yield;
    }
    if (!way) { const at = g.atoms.slice(); at[3] = SIDE_RING; yield* shapeKid(at, 'add'); yield; }
    for (let i = lateSide; i < late.length; i++) { yield* tryKey(late[i][0], late[i][1], true); yield; }
  }
  if (heldBacks.length > 0 && out.length < room) {
    const lateBack = late.length;
    for (const a of heldBacks) {
      const one = _moreOf[a];
      if (out.some((k) => parse(k)?.g.atoms[0] === one) || (realmIsKey(key) && arShown(p.base).some((c) => T.tanks[_tankRow.get(c) as number]?.[3][0] === one))) continue;
      const at = g.atoms.slice(); at[0] = a; yield* shapeKid(at, 'add'); yield;
    }
    for (let i = lateBack; i < late.length; i++) { yield* tryKey(late[i][0], late[i][1], true); yield; }
  }
  const goOn = function* (): Generator<void, void, void> {
    const cur = realmIsKey(key) ? env.fileOf(p.base) : (yield* designGen(key, env)).file;
    yield;
    const more = cur && REALM_HOOKS.roundStepsMore && REALM_HOOKS.roundInsert ? yield* REALM_HOOKS.roundStepsMore(cur.data, g.mods, env, realmRow(key, env), p.base, (gi) => out.some((k) => stepOf(k).startsWith('L' + gi + '-')), SMALL_FIX.R1343 === 0 && out.length === 0 && realmIsKey(key) && isArKid.size === 0) : [];
    for (let gi = 0; gi < more.length; gi++) {
      let left = MORE_CARDS;
      for (const seg of more[gi]) {
        if (out.length >= room || left === 0) break;
        const k = keyOf({ ...g, atoms: g.atoms.slice(), mods: (REALM_HOOKS.roundInsert as NonNullable<RealmHooks['roundInsert']>)(g.mods, seg) }), n = out.length;
        if (seen.has(k) || roundNot(seg)) continue;
        yield* tryKey(k, 'rounds', true);
        if (out.length > n) left--;
        yield;
      }
    }
    if (SMALL_FIX.G1559 !== 0 && REALM_HOOKS.roundStepsGen && REALM_HOOKS.roundInsert) for (const kind of g.mods.filter((m) => /^K[0-9]+-/.test(m))) {
      if (out.length >= room) break;
      const gi = parseInt(kind.slice(1), 10), mine = 'L' + gi + '-';
      if (out.some((k) => stepOf(k).startsWith(mine))) continue;
      const bare = g.mods.filter((m) => !(/^[KC]/.test(m) && parseInt(m.slice(1), 10) === gi)), k0 = keyOf({ ...g, atoms: g.atoms.slice(), mods: bare });
      const B = realmIsKey(k0) ? env.fileOf(p.base) : (yield* designGen(k0, env)).file;
      yield;
      if (!B) continue;
      const guns = (yield* REALM_HOOKS.roundStepsGen(B.data, bare, env, realmRow(k0, env), p.base)).filter((s) => s.startsWith(mine));
      if (guns.length === 0 && REALM_HOOKS.roundStepsMore) guns.push(...((yield* REALM_HOOKS.roundStepsMore(B.data, bare, env, realmRow(k0, env), p.base, (i) => i !== gi))[gi] ?? []));
      let left = MORE_CARDS, tries = KIND_TRIES;
      for (const seg of guns) {
        if (out.length >= room || left === 0 || tries-- === 0) break;
        if (roundNot(seg)) continue;
        const n = out.length;
        yield* tryKey(keyOf({ ...g, atoms: g.atoms.slice(), mods: REALM_HOOKS.roundInsert(g.mods, (seg.charAt(0) === '<' ? '' : '<') + seg) }), 'rounds', true);
        if (out.length > n) left--;
        yield;
      }
    }
    const autos = cur && g.whole !== true && !realmPartLook(cur.data) ? (cur.data.turrets || []).filter(gunAuto) : [];
    const armUp = out.some((k) => { const q = parse(k)?.g; return !!q && q.arm !== g.arm; }), topUp = out.some((k) => { const q = parse(k)?.g; return !!q && q.top !== g.top; });
    if (autos.length > 0 && (SMALL_FIX.G1559 !== 0 ? !armUp || !topUp : !armUp && !topUp)) {
      const onTop = (t: PackPiece): boolean => t.id.indexOf('__c-') >= 0;
      const added = isRealmKey(key) && g.atoms[2] >= 0 && T.tanks[inHand][3][2] < 0 && autos.some(onTop), beside = added && !autos.every(onTop);
      for (const top of beside && oneBarrelTop(g.atoms[2], env) ? [true, false] : beside ? [false] : g.top === null ? [false] : []) {
        if (SMALL_FIX.G1559 !== 0 && (top ? topUp : armUp)) continue;
        const now = top ? g.top : g.arm, front = !top && autos.some(offTopAuto), row = realmRow(key, env);
        let left = MORE_CARDS, tries = ARM_TRIES;
        for (const f of new Set<string>(gunsFurther(p, top, now, front, row, env))) {
          if (out.length >= room || left === 0 || tries-- === 0) break;
          if (top ? uglyTop(f) : uglyGun(f, p.base)) continue;
          const g2: Genome = { ...g, atoms: g.atoms.slice(), arm: top ? g.arm : f, top: top ? f : g.top, mods: [] }, mods = yield* modsOnGen(g2, false), n = out.length;
          if (mods !== null) yield* tryKey(keyOf({ ...g2, mods }), top ? 'top' : 'arm', true);
          if (out.length > n) left--;
          yield;
        }
      }
    }
  };
  if (SMALL_FIX.R1334 !== 0 && out.length < room) yield* goOn();
  if (SMALL_FIX.R1236 !== 0 && out.length === 0 && (SMALL_FIX.G1552 !== 0 ? isArKid.size === 0 : already === 0) && g.atoms[2] < 0) {
    for (const a of _rootsOfSlot[2]) {
      if (!healLast(g.ident, a) || !oneBarrelTop(a, env)) continue;
      const at = g.atoms.slice(); at[2] = a; yield* shapeKid(at, 'add'); yield;
    }
  }
  if (SMALL_FIX.R1463 !== 0 && SMALL_FIX.R1410 !== 0 && g.atoms[2] < 0 && OVER_MID >= 0) {
    const i = out.findIndex((k) => parse(k)?.g.atoms[2] === OVER_MID);
    if (i >= 0) { const was = out.splice(i, 1)[0], n = out.length; yield* droneTop(); if (out.length > n) out.splice(i, 0, out.pop() as string); else if (!out.some((k) => autoMid(parse(k)?.g.atoms[2] ?? -1))) out.splice(i, 0, was); yield; }
  }
  if (SMALL_FIX.R1292 !== 0) {
    const gunOf = (k: string): string => { const q = parse(k)?.g; return !q ? '' : SMALL_FIX.G1573 !== 0 && q.top !== g.top ? 'T' : q.arm !== g.arm || q.top !== g.top ? 'A' : /^L[0-9]+(?=-)/.exec(stepOf(k))?.[0] ?? ''; };
    const had = SMALL_FIX.R1339B !== 0 && SMALL_FIX.R1334 !== 0 ? new Set(out.map(gunOf)) : null;
    yield* twinsOff(key, p.base, isArKid, out, env);
    if (had) {
      for (const k of out) had.delete(gunOf(k));
      had.delete('');
      const n = out.length;
      if (had.size > 0) yield* goOn();
      if (out.length > n) yield* twinsOff(key, p.base, isArKid, out, env);
    }
  }
  if (out.length > shown) out.length = shown;
  if (_knownGood.size > KNOWN_GOOD_MAX) _knownGood.clear();
  for (const k of out) _knownGood.add(k);
  if (_kidsMemo.size > 4000) _kidsMemo.clear();
  _kidsMemo.set(key, out);
  return out;
}

export function realmParent(key: string, env: RealmEnv | null = null): string | null {
  const p = parse(key);
  if (!p || !isRealmKey(key)) return null;
  const g = p.g;
  const was = wayOfBefore(g.ident, g.atoms, p.base), back = (h: Genome): string => keyOf(h, was);
  if (g.mods.length) return back({ ...g, atoms: g.atoms.slice(), mods: (REALM_HOOKS.roundBack ? REALM_HOOKS.roundBack(g.mods) : null) ?? g.mods.slice(0, -1) });
  if (SMALL_FIX.R1343 !== 0 && env !== null && g.whole !== true && (g.top !== null || g.arm !== null)) { const up = gunWayBack(p, env, was); if (up !== null) return up; }
  if (g.top !== null) { const up = env !== null ? gunBack(g.top, env) : realmArParent(g.top); return back({ ...g, atoms: g.atoms.slice(), top: up === null || up === AR_ROOT ? null : up }); }
  if (g.whole === true) return back(wholeBack(p));
  const og = g.arm !== null ? ownGunAt(p) : null;
  if (og !== null && og[1].indexOf(g.arm as string) >= 0) return back({ ...g, atoms: g.atoms.slice(), arm: null });
  if (g.arm !== null) { const up = env !== null ? gunBack(g.arm, env) : realmArParent(g.arm); return back({ ...g, atoms: g.atoms.slice(), arm: up === null || up === AR_ROOT ? null : up }); }
  if (g.strong > 0) return back({ ...g, atoms: g.atoms.slice(), strong: g.strong - 1 });
  const ba = T.tanks[_tankRow.get(p.base) as number][3];
  if (SMALL_FIX.R1227 !== 0 && g.atoms[3] >= 0 && g.atoms[3] !== ba[3] && ba[3] < 0 && g.atoms[0] !== ba[0] && _ringBack[g.atoms[3]] >= 0 && _ringBack[g.atoms[3]] === g.atoms[0] && g.atoms[2] === ba[2]) {
    const at = g.atoms.slice();
    at[3] = -1;
    return back({ ...g, atoms: at });
  }
  if (SMALL_FIX.R1375 !== 0 && env !== null && g.atoms[3] === SIDE_RING && ba[3] < 0 && autoMid(g.atoms[2])) {
    const at = g.atoms.slice(), b = _tankRow.get(p.base) as number;
    at[3] = -1;
    return back({ ...g, atoms: at, twin: ba[2] >= 0 || twinOf(b) !== undefined ? g.twin : coreRow(b, g.ident, at, env) });
  }
  let best = -1, bestD = -1;
  for (let k = 0; k < 4; k++) if (g.atoms[k] !== ba[k] && g.atoms[k] >= 0 && T.atoms[g.atoms[k]][1] > bestD) { best = k; bestD = T.atoms[g.atoms[k]][1]; }
  if (best >= 0) {
    const at = g.atoms.slice(), a = at[best];
    const mid = best === 3 && ba[3] < 0 && at[2] < 0 ? ringMidOf(g.ident, at, a, was) : -1;
    if (mid >= 0) {
      at[2] = mid; at[3] = -1;
      const core = env !== null && !(g.twin !== undefined && g.twin >= 0) ? coreRow(_tankRow.get(p.base) as number, g.ident, at, env) : undefined;
      return back({ ...g, atoms: at, twin: core ?? g.twin });
    }
    let one = ba[best];
    let found = best === 0 && firstBeside(a);
    const fits = (x: number, lift?: boolean): boolean => { const t = at.slice(); t[best] = x; return shapeOk(g.ident, t, lift, was) && !squareSlant(g.ident, t, env); };
    for (let x = 0; x < _evo.length && !found; x++) if (nextForms(x).indexOf(a) >= 0 && fits(x)) { one = x; found = true; }
    for (let pass = 0; pass < 2 && !found && SMALL_FIX.R1219A !== 0; pass++) {
      for (let x = 0; x < _evo.length; x++) {
        if (!(pass === 0 ? nextForms(x).indexOf(a) >= 0 : SMALL_FIX.R1219C !== 0 && SMALL_FIX.R1343 === 0 && _evoAdd[x].indexOf(a) >= 0)) continue;
        if (fits(x, true)) { one = x; found = true; break; }
      }
    }
    at[best] = one;
    return back({ ...g, atoms: at });
  }
  return REALM_IS_HEAD + p.base;
}

export function realmStepKind(cur: string, k: string): '' | 'away' | 'turret' | 'shots' {
  const a = parse(cur)?.g, b = parse(k)?.g;
  if (!a || !b || a.ident !== b.ident) return '';
  if (a.atoms[0] !== b.atoms[0] || a.atoms[1] !== b.atoms[1]) return 'away';
  if (a.atoms[2] !== b.atoms[2] || a.atoms[3] !== b.atoms[3]) return 'turret';
  if (a.strong !== b.strong) return '';
  if (a.arm !== b.arm || a.top !== b.top) return 'turret';
  let i = 0;
  while (i < a.mods.length && a.mods[i] === b.mods[i]) i++;
  return /^[KCNM]/.test(b.mods[i] ?? '') ? 'shots' : '';
}
export interface RealmStrength { worth: number; heal: number }
const _strengthMemo = new Map<string, RealmStrength | null>();
const STRENGTH_MEMO_MAX = 20000;
export function* realmStrengthGen(key: string, env: RealmEnv): Generator<void, RealmStrength | null, void> {
  const had = _strengthMemo.get(key);
  if (had !== undefined) return had;
  const p = parse(key), B = p ? env.fileOf(p.base) : null, F = !B ? null : realmIsKey(key) ? B : (yield* realmBuildFromGen(key, yield* designGen(key, env), env)).file;
  yield;
  const f = F && B ? worthFelt(key, F.data, B.data, SMALL_FIX.R1314K !== 0) : null;
  let shot = 1;
  if (f && B && realmIsKey(key)) { const d = clone(B.data); if (shotgunBuff(d)) shot = Math.max(1, worthOf(worthRead(d)) / Math.max(1e-9, worthOf(worthRead(B.data)))); }
  const out = f ? { worth: shot * worthOf([Math.exp(f.n[0]) - 8, Math.exp(f.n[1]) - 8, Math.exp(f.n[2]) - 8]), heal: Math.max(0, Math.exp(f.n[7]) - 0.3) } : null;
  if (_strengthMemo.size >= STRENGTH_MEMO_MAX) _strengthMemo.clear();
  _strengthMemo.set(key, out);
  yield;
  return out;
}

export function realmLineBack(key: string, env: RealmEnv): string | null {
  const up = realmParent(key, env);
  if (SMALL_FIX.R1248 === 0 || up === null || !isRealmKey(up) || realmCheck(up, env)) return up;
  const p = parse(key);
  if (!p || p.g.mods.length || p.g.top !== null || p.g.arm !== null || p.g.strong > 0) return up;
  const g = p.g, ba = T.tanks[_tankRow.get(p.base) as number][3];
  const slots = [0, 1, 2, 3].filter((k) => g.atoms[k] !== ba[k] && g.atoms[k] >= 0).sort((a, b) => (T.atoms[g.atoms[b]][1] as number) - (T.atoms[g.atoms[a]][1] as number));
  for (const k of slots) {
    const a = g.atoms[k], back: number[] = [];
    for (let x = 0; x < _evo.length; x++) if (nextForms(x).indexOf(a) >= 0) back.push(x);
    if (SMALL_FIX.R1219C !== 0 && SMALL_FIX.R1343 === 0) for (let x = 0; x < _evoAdd.length; x++) if (_evoAdd[x].indexOf(a) >= 0) back.push(x);
    if (back.indexOf(ba[k]) < 0) back.push(ba[k]);
    for (const x of back) {
      const at = g.atoms.slice();
      at[k] = x;
      if (x >= 0 && x !== ba[k] && (!shapeOk(g.ident, at, true) || squareSlant(g.ident, at, env))) continue;
      const q = keyOf({ ...g, atoms: at });
      if (q !== key && (!isRealmKey(q) || realmCheck(q, env))) return q;
    }
  }
  return up;
}

export function realmForget(): void { _strengthMemo.clear(); _core.clear(); _birdBack.clear(); _slowest.clear(); _gunTop.clear(); _gunsAlike.clear(); _topForms.clear(); _homes.clear(); _rowMemo0.clear(); _infoMemo.clear(); _rowMemo.clear(); _parseMemo.clear(); _designMemo.clear(); _nameMemo.clear(); _rawMemo.clear(); _kidsMemo.clear(); _armable.clear(); _forward.clear(); _strongMemo.clear(); _preMemo.clear(); _oneBarrel.clear(); _baseAutos.clear(); _warmQ = []; _warmAt = 0; _warmCur = null; _knownGood.clear(); _listGens.clear(); _evenMemo.clear(); _listNo.clear(); _oldEnvs = new WeakMap(); _strongOldMemo.clear(); _dayStrong = new Map(); _dayPre = new Map(); _dayEnvs = new WeakMap(); _strongFire = new WeakMap(); }

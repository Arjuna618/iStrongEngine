import { REALM_HOOKS, realmMarkPart, realmPartLook, realmArChildren, realmArRow, realmArRoot, realmArParent, realmGunNext } from './realm';
import { realmMainYard } from './realm';
import { realmDesignGen } from './realm';
import { realmStems, realmGunStops } from './realm';
import type { RealmEnv, RoundGroupInfo, RoundWordsCtx } from './realm';
import type { PackData, PackPiece, RoundGun } from './realmTypes';
import { roundGunsOf, roundTwinsOf, carryTurretWhy, takeRoundKindWhy, nestRoundsWhy, NEST_MAX, kindFelt, carriesOnePlainGun, takeLayerGunWhy, layerLookOf, layerUnitLookOf, layerRoundKey, layerFamilyOf, layerGunOf, layerMountIdsOf, mimicMinionsWhy, mimicWhyNot, mimicPlain, DRONER_KINDS, barrelSlipped } from './realmRounds';
import { layerUnitGunIdsOf, layerStackOf } from './realmRounds';
import { carryTopOf, carryRoomOf } from './realmRounds';
import { missileOf, missileGunOf, missileSig, takeMissileWhy } from './realmRounds';
import { pelletGuns } from './realmShotgun';
import { MISSILE_SHARE } from './missileShare.generated';
import { dummyGun, gunHolesOf } from './realmRounds';
import type { LayerLook, MainYard } from './realmRounds';
import { wholeOnly } from './realmWhole';
import { realmKeepGuns } from './realmKeep';
import { strongerStep, STRONGER_NUMBERS, strongerStructures } from './realmStronger';
import { REALM_TABLE, OLD_TANKS } from './realmTableNow';
import { SMALL_FIX } from '../smallFixSwitch';
import { feelOf, feelSame, feelPlays, turretsAlike } from './realmFeel';
import type { RealmFeel } from './realmFeel';

type Obj = Record<string, unknown>;
const isObj = (x: unknown): x is Obj => !!x && typeof x === 'object' && !Array.isArray(x);
const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

const SEG = /^([CKLMN])([0-9]{1,2})-([A-Za-z0-9]+)$/;
interface Seg { t: 'C' | 'K' | 'L' | 'M' | 'N'; g: number; v: string; }
function segOf(s: string): Seg | null {
  const m = SEG.exec(s);
  return m ? { t: m[1] as Seg['t'], g: Number(m[2]), v: m[3] } : null;
}
const KIND_KINDS: ReadonlySet<RoundGun['kind']> = new Set<RoundGun['kind']>(['trap', 'drone', 'minion', 'swarm']);
const CARRY_KINDS: ReadonlySet<RoundGun['kind']> = new Set<RoundGun['kind']>(['trap', 'drone', 'minion']);
const NEST_WORDS: readonly string[] = ['', 'Beta', 'Alpha', 'Omega'];
const FIRST_TURRET_WORD = 'Turret';
const _driveTanks = new Set<string>();
const _driveTwins = new Set<string>();
const _lateDrives = new Set<string>();
{
  const T = REALM_TABLE;
  for (const [i, t] of T.tanks.entries()) {
    const a = t[3];
    let flags = 0;
    for (const x of a) if (x >= 0) flags |= T.atoms[x][8];
    if (a[2] < 0 || (T.atoms[a[2]][8] & 1) === 0 || (flags & 4) !== 0) continue;
    _driveTanks.add(t[0]);
    const n = T.shapes[t[1] + '|' + a[0] + '|' + a[1] + '|-1|' + a[3]];
    if (n !== undefined && i >= OLD_TANKS && n < OLD_TANKS && !_driveTwins.has(T.tanks[n][0])) _lateDrives.add(T.tanks[n][0]);
    if (n !== undefined && (i < OLD_TANKS || realmArChildren(T.tanks[n][0]).indexOf(t[0]) >= 0)) _driveTwins.add(T.tanks[n][0]);
  }
}
function autoFires(d: PackData): boolean {
  const top = new Set<string>(((d.turrets || []) as PackPiece[]).filter((t) => t && t.turretType !== 'auto').map((t) => t.id));
  return groupsOf(d).some((x) => x.gun.id !== '' && !top.has(x.gun.id));
}
function noFirstCarry(d: PackData, G: RoundGun, base: string): boolean {
  const trap = SMALL_FIX.R1221A !== 0 && G.kind === 'trap';
  if (SMALL_FIX.R1187DM === 0 || (G.kind !== 'drone' && G.kind !== 'minion' && !trap)) return false;
  return _driveTwins.has(base) || autoFires(d);
}
function noTurretDonor(kind: RoundGun['kind'], carried: boolean, base: string): boolean {
  return SMALL_FIX.R1187DM !== 0 && carried && (kind === 'drone' || kind === 'minion') && !_driveTanks.has(base);
}
function holdTurretRounds(d: PackData, G: RoundGun, gi: number, env: RealmEnv, base: string): boolean {
  if (SMALL_FIX.R1226 === 0 || G.carried !== null || _driveTanks.has(base)) return false;
  if (autoFires(d)) return true;
  return G.kind === 'trap' && (noFirstCarry(d, G, base) || roundApply(d, 'C' + gi + '-' + realmArRoot(), env) !== null);
}
function atDriveOf(G: RoundGun, on: readonly Seg[], base: string): boolean {
  if (SMALL_FIX.R1226 === 0 || G.kind !== 'trap' || G.carried === null || on.length === 0 || _driveTanks.has(base)) return false;
  const s = on[on.length - 1];
  return s.t === 'C' && s.v === realmArRoot() && on.every((x, i) => i === on.length - 1 || x.t === 'L');
}
const _bare = new WeakMap<PackData, Map<string, PackData>>();
function bareOf(d: PackData, G: Group): PackData {
  let M = _bare.get(d);
  if (!M) { M = new Map(); _bare.set(d, M); }
  const had = M.get(G.gun.id);
  if (had) return had;
  const ids = new Set<string>([G.gun.id, ...G.twins]);
  const turrets = ((d.turrets || []) as PackPiece[]).map((t) => {
    const pt = t && ids.has(t.id) && isObj((t as Obj).projectileType) ? ((t as Obj).projectileType as Obj) : null;
    const c = pt && isObj(pt.customProjectileDesign) ? (pt.customProjectileDesign as Obj) : null;
    if (!pt || !c || !Array.isArray(c.turrets)) return t;
    const rest = (c.turrets as PackPiece[]).filter((u) => !u || u.turretType !== 'auto');
    const q: Obj = { ...pt };
    if (rest.length > 0) q.customProjectileDesign = { ...c, turrets: rest }; else delete q.customProjectileDesign;
    return { ...t, projectileType: q } as PackPiece;
  });
  const out = { ...d, turrets } as PackData;
  M.set(G.gun.id, out);
  return out;
}

interface Group { gun: RoundGun; twins: string[]; }
const _groups = new WeakMap<object, Group[]>();
function groupsOf(d: PackData): Group[] {
  const had = _groups.get(d);
  if (had) return had;
  const out: Group[] = [];
  const seen = new Set<string>();
  for (const rg of roundGunsOf(d)) {
    if (seen.has(rg.id)) continue;
    const tw = roundTwinsOf(d, rg.id);
    for (const t of tw) seen.add(t);
    seen.add(rg.id);
    out.push({ gun: rg, twins: tw });
  }
  for (const at of gunHolesOf(d)) out.splice(at, 0, { gun: { id: '', kind: 'other', block: false, carried: null, shapeSides: null }, twins: [] });
  _groups.set(d, out);
  return out;
}
const noGun = (d: PackData, id: string): boolean => { if (id === '') return true; const p = SMALL_FIX.R1334 !== 0 ? pieceOf(d, id) : null; return p !== null && dummyGun(p); };
const pushGroup = (d: PackData, G: Group): boolean => SMALL_FIX.R1346 !== 0 && G.gun.id !== '' && [G.gun.id, ...G.twins].every((id) => pieceOf(d, id)?.pushOnly === true);
function placesKept(d: PackData, out: PackData, g: number): boolean {
  const was = groupsOf(d), now = groupsOf(out), id = (x: PackData, G: Group | undefined): string => (G && !noGun(x, G.gun.id) ? G.gun.id : '');
  for (let j = 0; j < Math.max(was.length, now.length); j++) if (j === g ? id(out, now[j]) === '' : id(d, was[j]) !== id(out, now[j])) return false;
  return true;
}
export function realmGunGroups(d: PackData): readonly (readonly string[])[] { return groupsOf(d).map((G) => [G.gun.id, ...G.twins]); }
export function realmStepGroup(seg: string): number { return segOf(seg)?.g ?? -1; }
export function realmStepGuns(key: string, seg: string, env: RealmEnv): readonly string[] {
  const s = segOf(seg), it = realmDesignGen(key, env);
  let r = it.next();
  while (!r.done) r = it.next();
  const G = s !== null && r.value.file ? groupsOf(r.value.file.data)[s.g] : undefined;
  return G ? [G.gun.id, ...G.twins] : [];
}
function pieceOf(d: PackData, id: string): PackPiece | null {
  for (const t of (d.turrets || []) as PackPiece[]) {
    if (t.id === id) return t;
    for (const u of ((t as Obj).autoSubTurrets || []) as PackPiece[]) if (u && u.id === id) return u;
  }
  return null;
}
function bodyGunIds(d: PackData): string[] {
  const top = new Set<string>(((d.turrets || []) as PackPiece[]).filter((t) => t && t.turretType !== 'auto').map((t) => t.id));
  return roundGunsOf(d).filter((g) => top.has(g.id)).map((g) => g.id);
}
function sigOf(p: PackPiece | null): string {
  if (!p) return '';
  const pt: Obj = isObj((p as Obj).projectileType) ? ((p as Obj).projectileType as Obj) : {};
  const c = isObj(pt.customProjectileDesign) ? (pt.customProjectileDesign as Obj) : null;
  const beh = Array.isArray((p as Obj).projectileBehaviors) ? ((p as Obj).projectileBehaviors as unknown[]) : [];
  const q = (v: number): number => Math.round(Math.log(Math.max(1e-6, v)) * 20);
  return [pt.visual, pt.shape, pt.motionType, pt.facingType, pt.statCalculatorType, c ? String(c.name) + '#' + (Array.isArray(c.turrets) ? c.turrets.length : 0) : '-',
    beh.filter((b) => isObj(b) && !!b.enabled).map((b) => String((b as Obj).type)).sort().join(','),
    q(num(pt.size)), q(num(pt.lifetime)), q(num((p as Obj).speed)), num(pt.maxAlive)].join('|');
}

interface KindDonor { file: string; gun: string; kind: RoundGun['kind']; block: boolean; carried: boolean; shape: boolean; boom: boolean; sig: string; row: number; }
function boomOf(p: PackPiece | null): boolean {
  const beh = p && Array.isArray((p as Obj).projectileBehaviors) ? ((p as Obj).projectileBehaviors as unknown[]) : [];
  return beh.some((b) => isObj(b) && b.type === 'returnToOwner' && b.enabled !== false);
}
let _arOrder: string[] | null = null;
const _arParents = new Map<string, string[]>();
const _late: ReadonlySet<string> = new Set(REALM_TABLE.tanks.slice(OLD_TANKS).map((t) => t[0]));
const homeWalks = (base: string): readonly (boolean | null)[] => (_late.size > 0 && !_late.has(base) ? [false, true] : [null]);
function arOrder(): string[] {
  if (_arOrder) return _arOrder;
  const order: string[] = [realmArRoot()];
  const inOrder = new Set<string>(order);
  for (let i = 0, all = _late.size === 0; i < order.length || !all; i++) {
    if (i >= order.length) { all = true; i = 0; }
    for (const c of realmArChildren(order[i])) {
      if (!all && _late.has(c)) continue;
      const ps = _arParents.get(c);
      if (ps) { if (ps.indexOf(order[i]) < 0) ps.push(order[i]); } else _arParents.set(c, [order[i]]);
      if (!inOrder.has(c)) { inOrder.add(c); order.push(c); }
    }
  }
  _arOrder = order;
  return order;
}
function kindFits(G: RoundGun, boom: boolean, k: KindDonor): boolean {
  return k.kind === G.kind && k.block === G.block && k.shape === (G.shapeSides !== null) && k.boom === boom && !(G.carried !== null && !k.carried);
}
function kindGun(env: RealmEnv, G: RoundGun, boom: boolean, mine: string, file: string): KindDonor | null {
  for (const k of kindDonors(env)) if (k.file === file && k.sig !== mine && kindFits(G, boom, k)) return k;
  return null;
}
function roundsHome(env: RealmEnv, G: RoundGun, p: PackPiece | null): string | null {
  if (!p) return null;
  const boom = boomOf(p);
  for (const k of kindDonors(env)) {
    if (k.kind !== G.kind || k.block !== G.block || k.shape !== (G.shapeSides !== null) || k.carried !== (G.carried !== null) || k.boom !== boom) continue;
    const F = env.fileOf(k.file), q = F ? pieceOf(F.data, k.gun) : null;
    if (q && !kindFelt(p, q, true)) return k.file;
  }
  return null;
}
const MISSILE_HOME = 'launcher';
function smallMissile(d: PackData, id: string): PackPiece | null { const p = pieceOf(d, id); return p && missileOf(p) && pelletGuns(d.turrets || []).some((u) => u.id === p.id) ? p : null; }
function missileHome(env: RealmEnv, p: PackPiece): string | null {
  const sig = missileSig(p), seen = new Set<string>([MISSILE_HOME]);
  let late: string | null = null;
  for (const f of seen) { const F = env.fileOf(f), g = F ? missileGunOf(F.data) : null; if (g && missileSig(g) === sig) { if (!_late.has(f)) return f; late = late ?? f; } for (const c of realmArChildren(f)) seen.add(c); }
  return late;
}
function missileSteps(env: RealmEnv, p: PackPiece, from: string, row: number): string[] {
  const had = new Set<string>([missileSig(p)]), out: string[] = [];
  for (const all of _late.size > 0 ? [false, true] : [true]) {
  const seen = new Set<string>(realmArChildren(from));
  for (const f of seen) {
    if (!all && _late.has(f)) continue;
    const F = env.fileOf(f), g = F ? missileGunOf(F.data) : null;
    if (!F || !g || g.healer === true) continue;
    const sig = missileSig(g);
    if (sig === missileSig(p)) { for (const c of realmArChildren(f)) seen.add(c); continue; }
    if (had.has(sig) || realmArRow(f) > row) continue;
    had.add(sig); out.push(f);
  }
  }
  return out;
}
const _kinds = new WeakMap<RealmEnv, KindDonor[]>();
function kindDonors(env: RealmEnv): KindDonor[] { return _kinds.get(env) ?? drain(kindDonorsGen(env)); }
function drain<X>(gen: Generator<void, X, void>): X { let r = gen.next(); while (!r.done) r = gen.next(); return r.value; }
const _kindsMaking = new WeakMap<RealmEnv, { order: readonly string[]; at: number; out: KindDonor[]; seenSig: Set<string> }>();
function* kindDonorsGen(env: RealmEnv): Generator<void, KindDonor[], void> {
  for (;;) {
    const had = _kinds.get(env);
    if (had) return had;
    let m = _kindsMaking.get(env);
    if (!m) { m = { order: arOrder(), at: 0, out: [], seenSig: new Set<string>() }; _kindsMaking.set(env, m); }
    if (m.at >= m.order.length) { _kinds.set(env, m.out); _kindsMaking.delete(env); continue; }
    const f = m.order[m.at++];
    const F = env.fileOf(f);
    if (!F) continue;
    const top = new Set<string>(bodyGunIds(F.data));
    for (const G of groupsOf(F.data)) {
      if (!KIND_KINDS.has(G.gun.kind) || !top.has(G.gun.id)) continue;
      const sig = G.gun.kind + '#' + (G.gun.block ? 1 : 0) + '#' + sigOf(pieceOf(F.data, G.gun.id));
      if (m.seenSig.has(sig)) continue;
      m.seenSig.add(sig);
      m.out.push({ file: f, gun: G.gun.id, kind: G.gun.kind, block: G.gun.block, carried: G.gun.carried !== null, shape: G.gun.shapeSides !== null, boom: boomOf(pieceOf(F.data, G.gun.id)), sig, row: realmArRow(f) });
    }
    yield;
  }
}

const _line = new Map<string, Set<string>>();
function lineOf(base: string): Set<string> {
  let s = _line.get(base);
  if (s) return s;
  arOrder();
  s = new Set<string>([base]);
  const todo: string[] = [base];
  for (let i = 0; i < todo.length && i < 4096; i++) for (const p of _arParents.get(todo[i]) ?? []) if (!s.has(p) && (!_late.has(p) || _late.has(base))) { s.add(p); todo.push(p); }
  if (_line.size > 5000) _line.clear();
  _line.set(base, s);
  return s;
}
const _arIndex = new Map<string, number>();
function arIndexOf(f: string): number {
  if (_arIndex.size === 0) { const o = arOrder(); for (let i = 0; i < o.length; i++) _arIndex.set(o[i], i); }
  return _arIndex.get(f) ?? -1;
}
const _echoBases = new Map<string, string[]>();
function echoBasesOf(base: string): string[] {
  const had = _echoBases.get(base);
  if (had) return had;
  const set = new Set<string>(lineOf(base));
  set.delete(base);
  const me = arIndexOf(base);
  for (const p of _arParents.get(base) ?? []) for (const s of realmArChildren(p)) { const i = arIndexOf(s); if (s !== base && i >= 0 && i < me) set.add(s); }
  const out = Array.from(set);
  if (_echoBases.size > 5000) _echoBases.clear();
  _echoBases.set(base, out);
  return out;
}
const _echoFeel = new WeakMap<RealmEnv, Map<string, RealmFeel | null>>();
function echoFeelOf(S: string, kind: RoundGun['kind'], f: string, env: RealmEnv): RealmFeel | null {
  let M = _echoFeel.get(env);
  if (!M) { M = new Map(); _echoFeel.set(env, M); }
  const ck = S + '|' + kind + '|' + f;
  const had = M.get(ck);
  if (had !== undefined) return had;
  let out: RealmFeel | null = null;
  const F = env.fileOf(S);
  if (F) {
    const gs = groupsOf(F.data).findIndex((x) => x.gun.kind === kind && x.gun.carried !== null);
    if (gs >= 0) { const B = roundApply(F.data, 'C' + gs + '-' + f, env); if (B) out = feelPlays(feelOf(B)); }
  }
  if (M.size > 20000) M.clear();
  M.set(ck, out);
  return out;
}
function* carryEchoesGen(d: PackData, G: RoundGun, seg: string, f: string, env: RealmEnv, base: string): Generator<void, boolean, void> {
  const others = echoBasesOf(base);
  let mine: RealmFeel | null = null;
  for (const S of others) {
    const e = echoFeelOf(S, G.kind, f, env);
    yield;
    if (!e) continue;
    if (!mine) { const A = roundApply(d, seg, env); if (!A) return false; mine = feelPlays(feelOf(A)); yield; }
    if (feelSame(mine, e)) return true;
  }
  return false;
}

interface CarryTable { kinds: Map<string, string>; first: Map<string, string>; autos: Map<string, 1 | 2>; }
const _carryTables = new WeakMap<RealmEnv, CarryTable>();
const _carryMaking = new WeakMap<RealmEnv, { at: number; t: CarryTable }>();
function* carryTableGen(env: RealmEnv): Generator<void, CarryTable, void> {
  for (;;) {
    const had = _carryTables.get(env);
    if (had) return had;
    let m = _carryMaking.get(env);
    if (!m) { m = { at: 0, t: { kinds: new Map(), first: new Map(), autos: new Map() } }; _carryMaking.set(env, m); }
    const order = arOrder();
    if (m.at >= order.length) { _carryTables.set(env, m.t); _carryMaking.delete(env); continue; }
    const f = order[m.at++];
    const F = env.fileOf(f);
    if (!F) continue;
    const top = new Set<string>(bodyGunIds(F.data));
    const ks = roundGunsOf(F.data).filter((g) => top.has(g.id)).map((g) => g.kind).sort().join('+');
    m.t.kinds.set(f, ks);
    if (ks !== '' && !m.t.first.has(ks)) m.t.first.set(ks, f);
    if (carryTopOf(F.data) !== null) m.t.autos.set(f, 1); else if (autoFires(F.data)) m.t.autos.set(f, 2);
    yield;
  }
}
function carriedKindsOf(p: PackPiece | null): string {
  const pt = p && isObj((p as Obj).projectileType) ? ((p as Obj).projectileType as Obj) : null;
  const c = pt && isObj(pt.customProjectileDesign) ? (pt.customProjectileDesign as Obj) : null;
  for (const u of (c && Array.isArray(c.turrets) ? c.turrets : []) as PackPiece[]) {
    if (!u || u.turretType !== 'auto') continue;
    const ks = roundGunsOf({ turrets: [u] } as unknown as PackData).map((g) => g.kind);
    if (ks.length) return ks.sort().join('+');
  }
  return '';
}
const kindsWithin = (a: string, b: string): boolean => a !== '' && b !== '' && a.split('+').every((k) => b.split('+').indexOf(k) >= 0);
const firing = (u: PackPiece): boolean => u.turretType === 'regular' && num((u as Obj).bps) > 0;
function aheadAndBehind(p: PackPiece | null): boolean {
  const pt = p && isObj((p as Obj).projectileType) ? ((p as Obj).projectileType as Obj) : null, c = pt && isObj(pt.customProjectileDesign) ? (pt.customProjectileDesign as Obj) : null;
  const t = ((c && Array.isArray(c.turrets) ? c.turrets : []) as PackPiece[]).find((u) => u && u.turretType === 'auto' && ((u.autoSubTurrets || []) as PackPiece[]).some(firing));
  const way = t ? ((t.autoSubTurrets || []) as PackPiece[]).filter(firing).map((u) => Math.cos(num(u.angle))) : [];
  return way.length === 2 && Math.max(...way) > 0.9 && Math.min(...way) < -0.9;
}
const firesBehind = (env: RealmEnv, f: string): boolean => (env.fileOf(f)?.data.turrets || []).some((u) => firing(u) && Math.cos(num(u.angle)) < -0.9);
function* carryStepsGen(d: PackData, G: RoundGun, gi: number, cur: string | null, env: RealmEnv): Generator<void, string[], void> {
  const T = yield* carryTableGen(env);
  const ks = carriedKindsOf(pieceOf(d, G.id));
  const from = cur ?? T.first.get(ks) ?? null;
  if (from === null) return [];
  const kinds = SMALL_FIX.R1266 === 0 ? null : ks.split('+'), p0 = kinds === null ? null : pieceOf(d, G.id), room = p0 ? carryRoomOf(p0) : 'own';
  const mixed = kinds !== null && kinds.indexOf('bullet') >= 0 && kinds.every((k) => k === 'bullet' || k === 'swarm') && G.kind !== 'swarm' ? 'bullet+swarm' : ks;
  const ok = (f: string): boolean => {
    const k = T.kinds.get(f) ?? '';
    if (!kindsWithin(k, mixed)) return false;
    if (kinds === null) return true;
    const own = T.autos.get(f) ?? 0;
    if (own === 1 && room === 'top') return false;
    if (own !== 0 && !(own === 1 && room === 'free') && k.split('+').length < kinds.length) return false;
    return kinds.indexOf('bullet') < 0 || k.split('+').indexOf('bullet') >= 0;
  };
  if (cur === null && SMALL_FIX.R1343 !== 0 && aheadAndBehind(pieceOf(d, G.id))) return realmArChildren(from).filter((f) => ok(f) && firesBehind(env, f));
  return cur === null ? realmArChildren(from).filter(ok) : realmGunNext(from, ok, (a, b) => carriedAlike(d, G, gi, a, b, env));
}
function* carryFromGen(d: PackData, G: RoundGun, vs: readonly string[], env: RealmEnv): Generator<void, string | null, void> {
  const last = vs.length ? vs[vs.length - 1] : null;
  if (SMALL_FIX.R1266 === 0 || last === null) return last;
  const p = pieceOf(d, G.id);
  if (!p || carryRoomOf(p) !== 'top') return last;
  const T = yield* carryTableGen(env);
  if (T.autos.get(last) !== 1) return last;
  const before = vs.length > 1 ? vs[vs.length - 2] : null, kinds = T.kinds.get(last) ?? '';
  return kinds === (before !== null ? T.kinds.get(before) ?? '' : T.kinds.get(T.first.get(kinds) ?? '') ?? '') ? before : last;
}
const toppedIn = (p: PackPiece | null): boolean => SMALL_FIX.R1266 !== 0 && p !== null && carryRoomOf(p) === 'top';
function autoIn(pt: Obj | null): PackPiece | null {
  const c = pt && isObj(pt.customProjectileDesign) ? (pt.customProjectileDesign as Obj) : null;
  return ((c && Array.isArray(c.turrets) ? c.turrets : []) as PackPiece[]).find((u) => u.turretType === 'auto' && (u.autoSubTurrets || []).some((s) => num(s.bps) > 0)) ?? null;
}
interface CarriedTurret { a: PackPiece; topped: boolean; }
const _carriedTop = new WeakMap<RealmEnv, Map<string, CarriedTurret | null>>();
function carriedTop(d: PackData, G: RoundGun, gi: number, f: string, env: RealmEnv): CarriedTurret | null {
  let M = _carriedTop.get(env);
  if (!M) { M = new Map(); _carriedTop.set(env, M); }
  const p = pieceOf(d, G.id), pt = p && isObj((p as Obj).projectileType) ? ((p as Obj).projectileType as Obj) : null;
  const ck = G.kind + (G.block ? '#' : '') + (num(pt?.lifetime) > 0 || num(p?.bulletLifetime) > 0 ? 'd' : '') + (p && ((p as Obj).necro === true || pt?.necroInfect === true || pt?.statCalculatorType === 'necro') ? 'n' : '') + '|' + Math.round(num(autoIn(pt)?.autoCircleSize) * 100) + '|' + (SMALL_FIX.R1238 !== 0 ? Math.round((num(pt?.lifetime) > 0 ? num(pt?.lifetime) : num(p?.bulletLifetime)) * 100) + '|' : '') + (SMALL_FIX.R1266 !== 0 && p ? carryRoomOf(p) + '|' : '') + f;
  const had = M.get(ck);
  if (had !== undefined) return had;
  const A = roundApply(d, 'C' + gi + '-' + f, env), q = A ? pieceOf(A, G.id) : null;
  const a = autoIn(q && isObj((q as Obj).projectileType) ? ((q as Obj).projectileType as Obj) : null), out = a ? { a, topped: toppedIn(q) } : null;
  M.set(ck, out);
  return out;
}
function carriedAlike(d: PackData, G: RoundGun, gi: number, a: string, b: string, env: RealmEnv): 0 | 1 | 2 {
  const A = carriedTop(d, G, gi, a, env), B = A ? carriedTop(d, G, gi, b, env) : null;
  return A && B && A.topped === B.topped ? turretsAlike(A.a, B.a) : 0;
}
function turretKindKept(G: RoundGun, p: PackPiece | null, kp: PackPiece | null): boolean {
  if (SMALL_FIX.R1209 === 0 || G.carried === null) return true;
  const a = carriedKindsOf(kp), b = carriedKindsOf(p);
  return kindsWithin(a, b) && kindsWithin(b, a);
}
function layerTurretKept(d: PackData, G: RoundGun, f: string, env: RealmEnv): boolean {
  if (SMALL_FIX.R1209 === 0 || G.carried === null) return true;
  const fam = layerInfo(d, G.id).fam;
  const dn = fam ? layerDonor(env, f, d, G.id, fam) : null;
  const F = env.fileOf(f);
  return !!dn && !!F && turretKindKept(G, pieceOf(d, G.id), pieceOf(F.data, dn.gun));
}

function layerLends(d: PackData, G: RoundGun, f: string, env: RealmEnv): boolean {
  const fam = layerInfo(d, G.id).fam, dn = fam ? layerDonor(env, f, d, G.id, fam) : null;
  return !!dn && dn.carried;
}

const PLAIN_WIDE = 1.3, PLAIN_REACH = 1.25;
const STEP_WIDE = 0.97, STEP_REACH = 1.03;
const SAME_WIDE = 0.15, SAME_REACH = 0.15;
const SAME_DEPTH = 8;
interface LayerDonor { gun: string; look: LayerLook; rk: string; kind: RoundGun['kind']; carried: boolean;
  src?: PackData;
  form: TurretForm; }
interface TurretForm { root: number; mouth: number; }
function formOf(d: PackData, ids: readonly string[]): TurretForm {
  let root = 0, mouth = 0;
  for (const id of ids) {
    const t = pieceOf(d, id);
    if (!t || t.turretType === 'auto') continue;
    const w = num(t.width), a = num(t.aspect) > 0 ? num(t.aspect) : 1;
    root = Math.max(root, w); mouth = Math.max(mouth, w * a);
  }
  return { root, mouth };
}
const _layerDonors = new WeakMap<RealmEnv, Map<string, LayerDonor | null>>();
function layerDonor(env: RealmEnv, f: string, d: PackData, id: string, fam: string): LayerDonor | null {
  let M = _layerDonors.get(env);
  if (!M) { M = new Map(); _layerDonors.set(env, M); }
  const ck = f + '|' + fam;
  const had = M.get(ck);
  if (had !== undefined) return had;
  let out: LayerDonor | null = null;
  const F = env.fileOf(f);
  if (F) {
    let src: PackData = F.data;
    let gun = layerGunOf(d, id, src);
    if (!gun && SMALL_FIX.G1541S !== 0) { const D2 = stackOneTurret(F.data); if (D2) { gun = layerGunOf(d, id, D2); if (gun) src = D2; } }
    const look = gun ? (SMALL_FIX.G1541 !== 0 ? wholeLookOf(src, gun) : null) ?? layerUnitLookOf(src, gun) : null;
    const rg = gun ? roundGunsOf(src).find((x) => x.id === gun) : undefined;
    if (gun && look) out = { gun, look, rk: layerRoundKey(src, gun), kind: rg ? rg.kind : 'other', carried: !!rg && rg.carried !== null, form: formOf(src, layerUnitGunIdsOf(src, gun) ?? [gun]) };
    if (out && src !== F.data) out.src = src;
  }
  if (M.size > 20000) M.clear();
  M.set(ck, out);
  return out;
}
const _layerInfo = new WeakMap<PackData, Map<string, { look: LayerLook | null; fam: string | null }>>();
function layerInfo(d: PackData, id: string): { look: LayerLook | null; fam: string | null } {
  let M = _layerInfo.get(d);
  if (!M) { M = new Map(); _layerInfo.set(d, M); }
  let r = M.get(id);
  if (!r) { r = { look: layerLookOf(d, id), fam: layerFamilyOf(d, id) }; M.set(id, r); }
  return r;
}
function sameTurret(a: { look: LayerLook; rk: string }, b: { look: LayerLook; rk: string }): boolean {
  const near = (x: number, y: number, tol: number): boolean => x > 0 && y > 0 && Math.abs(Math.log(x / y)) <= Math.log(1 + tol);
  return a.look.count === b.look.count && near(a.look.wide, b.look.wide, SAME_WIDE) && near(a.look.reach, b.look.reach, SAME_REACH) && a.rk === b.rk;
}
const _layerStarts = new WeakMap<RealmEnv, Map<string, string>>();
function layerStart(env: RealmEnv, base: string, d: PackData, id: string, look: LayerLook, fam: string): string { return drain(layerStartGen(env, base, d, id, look, fam)); }
function* layerStartGen(env: RealmEnv, base: string, d: PackData, id: string, look: LayerLook, fam: string): Generator<void, string, void> {
  let M = _layerStarts.get(env);
  if (!M) { M = new Map(); _layerStarts.set(env, M); }
  const ck = base + '|' + fam + '|' + look.count + '|' + Math.round(look.wide * 1000) + '|' + Math.round(look.reach * 1000);
  const had = M.get(ck);
  if (had !== undefined) return had;
  const chain = Array.from(lineOf(base)).sort((a, b) => realmArRow(a) - realmArRow(b) || arIndexOf(a) - arIndexOf(b));
  let out = base;
  for (const X of chain) {
    if (X === base) break;
    const dn = layerDonor(env, X, d, id, fam);
    yield;
    if (dn && look.count <= dn.look.count && look.wide <= dn.look.wide * PLAIN_WIDE && look.reach <= dn.look.reach * PLAIN_REACH) { out = X; break; }
  }
  if (M.size > 20000) M.clear();
  M.set(ck, out);
  return out;
}
function turretNow(d: PackData, id: string, look: LayerLook): { look: LayerLook; rk: string; form: TurretForm } {
  const ms = layerMountIdsOf(d, id), m = ms ? ms.find((x) => x.indexOf(id) >= 0) : undefined, fire = new Set<string>(roundGunsOf(d).map((g) => g.id));
  return { look, rk: layerRoundKey(d, id), form: formOf(d, m ? m.filter((x) => fire.has(x)) : [id]) };
}
function isTurret(a: { look: LayerLook; rk: string; form: TurretForm }, b: { look: LayerLook; rk: string; form: TurretForm }): boolean {
  const near = (x: number, y: number): boolean => x > 0 && y > 0 && Math.abs(Math.log(x / y)) <= Math.log(1 + SAME_WIDE);
  return sameTurret(a, b) && near(a.form.root, b.form.root) && near(a.form.mouth, b.form.mouth);
}
const LIKE_WIDE = 1.6;
function likeTurret(a: { look: LayerLook; form: TurretForm }, b: { look: LayerLook; form: TurretForm }): boolean {
  const near = (x: number, y: number): boolean => x > 0 && y > 0 && Math.abs(Math.log(x / y)) <= Math.log(LIKE_WIDE);
  return a.look.count === b.look.count && near(a.form.root, b.form.root) && near(a.form.mouth, b.form.mouth);
}
interface MainTurret { f: string; row: number; look: LayerLook; rk: string; form: TurretForm; kind: RoundGun['kind']; first: boolean; }
const _mainTurrets = new WeakMap<RealmEnv, MainTurret[]>();
function* mainTurretsGen(env: RealmEnv): Generator<void, MainTurret[], void> {
  const had = _mainTurrets.get(env);
  if (had) return had;
  const out: MainTurret[] = [];
  for (const f of arOrder().slice().sort((a, b) => Number(_late.has(a)) - Number(_late.has(b)) || realmArRow(a) - realmArRow(b) || arIndexOf(a) - arIndexOf(b))) {
    const F = env.fileOf(f), id = F ? F.data.primaryTurretId : undefined;
    if (!F || typeof id !== 'string') continue;
    const g = roundGunsOf(F.data).find((x) => x.id === id), look = g ? (SMALL_FIX.G1541 !== 0 ? wholeLookOf(F.data, id) : null) ?? layerUnitLookOf(F.data, id) : null;
    if (g && look) {
      const m: MainTurret = { f, row: realmArRow(f), look, rk: layerRoundKey(F.data, id), form: formOf(F.data, layerUnitGunIdsOf(F.data, id) ?? [id]), kind: g.kind, first: true };
      m.first = !out.some((o) => isTurret(o, m));
      out.push(m);
    }
    yield;
  }
  if (_late.size > 0) out.sort((a, b) => a.row - b.row || arIndexOf(a.f) - arIndexOf(b.f));
  _mainTurrets.set(env, out);
  return out;
}
const _layerHomes = new WeakMap<RealmEnv, Map<string, string | null>>();
function ownMain(env: RealmEnv, base: string, d: PackData, id: string): boolean {
  const own = env.fileOf(base)?.data.primaryTurretId;
  return typeof own === 'string' && groupsOf(d).some((x) => (x.gun.id === id || x.twins.indexOf(id) >= 0) && (x.gun.id === own || x.twins.indexOf(own) >= 0));
}
function mainNow(d: PackData, id: string): boolean {
  const m = SMALL_FIX.R1344 !== 0 ? d.primaryTurretId : undefined;
  return typeof m === 'string' && groupsOf(d).some((x) => (x.gun.id === id || x.twins.indexOf(id) >= 0) && (x.gun.id === m || x.twins.indexOf(m) >= 0));
}
function noBigger(now: { look: LayerLook; form: TurretForm }, basic: MainTurret | undefined): boolean {
  return basic !== undefined && now.look.count === 1 && now.form.root <= 1.1 * basic.form.root && now.form.mouth <= 1.1 * basic.form.mouth && now.look.reach <= 1.25 * basic.look.reach;
}
const _trueHomes = new WeakMap<RealmEnv, Map<string, string | null>>();
function* trueHomeGen(env: RealmEnv, base: string, d: PackData, id: string, look: LayerLook, fam: string): Generator<void, string | null | undefined, void> {
  const B = env.fileOf(base)?.data, own = !!B && B.turrets.some((t) => t.id === id), at = B && own ? B : d, all = yield* mainTurretsGen(env), root = all.find((m) => m.f === realmArRoot());
  const unit = layerUnitLookOf(at, id), rk = layerRoundKey(at, id);
  if (!root || rk !== root.rk) return undefined;
  const mine = ownMain(env, base, d, id), none = mine ? base : null;
  if (!unit || unit.count !== (layerLookOf(at, id) ?? look).count) return none;
  const G = groupsOf(at).find((x) => x.gun.id === id || x.twins.indexOf(id) >= 0);
  if (!G || (id.indexOf('__b-') < 0 && [G.gun.id, ...G.twins].every((g) => { const t = pieceOf(at, g); return !!t && wayGap(num(t.angle), 0) > PUSHER_FROM; }))) return none;
  let M = _trueHomes.get(env);
  if (!M) { M = new Map(); _trueHomes.set(env, M); }
  const now = { look: unit, rk, form: formOf(at, layerUnitGunIdsOf(at, id) ?? [id]) }, whole = SMALL_FIX.G1541 !== 0 ? wholeLookOf(at, id) : null, alone = whole === null || whole.count === unit.count, r3 = (x: number): number => Math.round(x * 1000);
  const ck = base + '|' + fam + '|' + unit.count + '|' + r3(unit.wide) + '|' + r3(unit.reach) + '|' + r3(now.form.root) + '|' + r3(now.form.mouth) + '|' + (mine ? 1 : 0) + (alone ? 1 : 0);
  const had = M.get(ck);
  if (had !== undefined) return had;
  const line = lineOf(base);
  let out: string | null = null;
  for (const X of Array.from(line).sort((p, q) => realmArRow(p) - realmArRow(q) || arIndexOf(p) - arIndexOf(q))) {
    if (X === base) continue;
    const dn = layerDonor(env, X, d, id, fam);
    yield;
    if (dn && isTurret(dn, now)) { out = X; break; }
  }
  if (alone) for (const late of homeWalks(base)) {
    if (late === true && (out !== null || mine)) break;
    const below = out !== null ? realmArRow(out) : mine ? realmArRow(base) : Infinity;
    for (const m of all) {
      if (m.row >= below) break;
      if (late !== null && _late.has(m.f) !== late) continue;
      if (m.f === base || line.has(m.f) || !isTurret(m, now) || lineOf(m.f).has(base)) continue;
      const dn = layerDonor(env, m.f, d, id, fam);
      yield;
      if (dn && isTurret(dn, now)) { out = m.f; break; }
    }
  }
  if (out === null) out = none;
  if (M.size > 20000) M.clear();
  M.set(ck, out);
  return out;
}
function* layerHomeGen(env: RealmEnv, base: string, d: PackData, id: string, look: LayerLook, fam: string): Generator<void, string | null, void> {
  if (SMALL_FIX.R1384 !== 0) { const home = yield* trueHomeGen(env, base, d, id, look, fam); if (home !== undefined) return home; }
  let M = _layerHomes.get(env);
  if (!M) { M = new Map(); _layerHomes.set(env, M); }
  const now = turretNow(d, id, look), r3 = (x: number): number => Math.round(x * 1000);
  const ck = base + '|' + fam + '|' + look.count + '|' + r3(look.wide) + '|' + r3(look.reach) + '|' + r3(now.form.root) + '|' + r3(now.form.mouth) + '|' + (ownMain(env, base, d, id) ? 1 : 0) + '|' + now.rk;
  const had = M.get(ck);
  if (had !== undefined) return had;
  const line = lineOf(base), old = yield* layerStartGen(env, base, d, id, look, fam), all = yield* mainTurretsGen(env), mine = ownMain(env, base, d, id);
  const small = old !== base && noBigger(now, all.find((m) => m.f === realmArRoot()));
  let out: string | null = null;
  for (const X of Array.from(line).sort((a, b) => realmArRow(a) - realmArRow(b) || arIndexOf(a) - arIndexOf(b))) {
    if (X === base) continue;
    const dn = layerDonor(env, X, d, id, fam);
    yield;
    if (dn && isTurret(dn, now)) { out = X; break; }
  }
  for (const late of homeWalks(base)) {
    if (late === true && (out !== null || small || mine)) break;
    const below = out !== null ? realmArRow(out) : mine ? realmArRow(base) : Infinity;
    for (const m of all) {
      if (m.row >= below || (small && m.row > realmArRow(realmArRoot()) + 1)) break;
      if ((late !== null && _late.has(m.f) !== late) || m.f === base || line.has(m.f) || !isTurret(m, now) || lineOf(m.f).has(base)) continue;
      const dn = layerDonor(env, m.f, d, id, fam);
      yield;
      if (dn && isTurret(dn, now)) { out = m.f; break; }
    }
  }
  if (out === null && small) out = old;
  if (out === null && mine && SMALL_FIX.R1344 !== 0) out = base;
  if (out === null && mine) { const dn = old !== base ? layerDonor(env, old, d, id, fam) : null; out = dn && likeTurret(dn, now) ? old : base; }
  if (M.size > 20000) M.clear();
  M.set(ck, out);
  return out;
}
const HEAVIER = 1.12, HEAVIER_SHORT = 0.8, HEAVIER_LEAST = 0.55, HEAVIER_MOST = 3;
const NO_THINNER = 0.87;
const NEEDLE = 4.5;
function heavierWay(m: { look: LayerLook; form: TurretForm }, now: { look: LayerLook; form: TurretForm }, least: number): number {
  const a = m.form.root / now.form.root, b = m.form.mouth / now.form.mouth, r = m.look.reach / now.look.reach, c = m.look.count / now.look.count;
  if (!(r >= least) || c < 1 || a < 0.5 || (c > 1 ? b < 0.7 || b * c < 1.3 : b < STEP_WIDE)) return -1;
  return c > 1 ? 0 : Math.max(a, b) >= HEAVIER ? 1 : r >= HEAVIER ? 2 : -1;
}
function* ownHeavierGen(d: PackData, G: RoundGun, look: LayerLook, fam: string, env: RealmEnv, base: string, row: number, hold: boolean, from: string | null, main = false): Generator<void, string[], void> {
  const old = yield* layerStartGen(env, base, d, G.id, look, fam);
  if (old === base || old === from) return [];
  const tankOf = SMALL_FIX.R1384 !== 0 ? yield* trueHomeGen(env, base, d, G.id, look, fam) : undefined;
  if (tankOf === null || tankOf === base) return [];
  const now = turretNow(d, G.id, look), start = layerDonor(env, old, d, G.id, fam), kids = realmArChildren(base), out: string[] = [], seen = new Set<string>([old]), queue: [string, number][] = [[old, 0]], tried = new Set<string>();
  if (main && !(start && sameTurret(start, now))) return [];
  const gi = groupsOf(d).findIndex((x) => x.gun.id === G.id);
  const ofLine = from === null ? (env.fileOf(base)?.data.turrets || []).some((t) => t.id === G.id) : !!start && sameTurret(start, now) && (from === base || realmStems(old, from));
  for (let qi = 0, whole = _late.size === 0; qi < queue.length || !whole; qi++) {
    if (qi >= queue.length) { whole = true; qi = 0; queue.length = 1; seen.clear(); seen.add(old); }
    const [at, depth] = queue[qi];
    for (const f of realmArChildren(at)) {
      if ((!whole && _late.has(f)) || seen.has(f) || f === base || kids.indexOf(f) >= 0 || realmArRow(f) > row || realmGunStops(at, f)) continue;
      const dn = layerDonor(env, f, d, G.id, fam);
      yield;
      if (!dn || layerParentOf(env, f, d, G.id, fam) !== at) continue;
      seen.add(f);
      if ((start && sameTurret(dn, start)) || sameTurret(dn, now)) { if (depth < SAME_DEPTH) queue.push([f, depth + 1]); continue; }
      if (tried.has(f)) continue;
      tried.add(f);
      if (SMALL_FIX.R1343 !== 0 && !ofLine && (from === null || !realmStems(from, f))) continue;
      if (heavierWay(dn, now, HEAVIER_SHORT) < 0 || noTurretDonor(dn.kind, dn.carried, base) || (hold && dn.carried)) continue;
      if (SMALL_FIX.R1227 !== 0 && dn.kind === 'bullet' && pushersOnly(env, f)) continue;
      const F = env.fileOf(f), made = F ? takeLayerGunWhy(d, G.id, dn.src ?? F.data, dn.gun, 'L' + gi + f, false, true).data : null;
      yield;
      if (made && roundHeavier(made, d, gi)) out.push(f);
    }
  }
  return out;
}
function withLine(out: string[], line: readonly string[], env: RealmEnv, d: PackData, id: string, fam: string): string[] {
  if (line.length === 0) return out;
  const have: LayerDonor[] = [];
  for (const f of out) { const q = layerDonor(env, f, d, id, fam); if (q) have.push(q); }
  for (const f of line) { const q = out.indexOf(f) < 0 ? layerDonor(env, f, d, id, fam) : null; if (q && !have.some((p) => sameTurret(q, p))) { have.push(q); out.push(f); } }
  return out;
}
function* heavierGen(d: PackData, G: RoundGun, look: LayerLook, fam: string, env: RealmEnv, base: string, row: number, hold: boolean, from: string | null, has: readonly string[], loose = false, most = HEAVIER_MOST): Generator<void, string[], void> {
  const now = turretNow(d, G.id, look), kids = realmArChildren(base), ways: [number, MainTurret][][] = [[], [], [], [], [], []];
  const all = yield* mainTurretsGen(env), root = all.find((m) => m.f === realmArRoot());
  const low = realmArRow(from ?? (yield* layerStartGen(env, base, d, G.id, look, fam))), last = all.length > 0 && low >= all[all.length - 1].row;
  for (const m of all) {
    if (SMALL_FIX.R1343 !== 0 && (from === null || !realmStems(from, m.f))) continue;
    if (realmGunStops(from, m.f) || !m.first || m.row > row || m.row < low || m.kind !== G.kind || m.f === base || m.f === from || has.indexOf(m.f) >= 0 || kids.indexOf(m.f) >= 0 || (root !== undefined && isTurret(m, root))) continue;
    const b = m.form.mouth / now.form.mouth, r = m.look.reach / look.reach, c = m.look.count / look.count, way = heavierWay(m, now, loose ? HEAVIER_LEAST : HEAVIER_SHORT);
    if (way < 0 || (m.row === low && way !== 1 && !(loose && last && way === 0))) continue;
    ways[way + (_late.has(m.f) && !_late.has(base) ? 3 : 0)].push([Math.log(b) + Math.abs(Math.log(r)) + Math.log(c), m]);
  }
  for (const w of ways) w.sort((x, y) => x[0] - y[0] || x[1].row - y[1].row || arIndexOf(x[1].f) - arIndexOf(y[1].f));
  const out: string[] = has.slice(), picked: LayerDonor[] = [];
  for (const f of has) { const q = layerDonor(env, f, d, G.id, fam); if (q) picked.push(q); }
  for (const set of [ways.slice(0, 3), ways.slice(3)]) for (let left = true; left && out.length < most;) {
    left = false;
    for (const w of set) {
      while (w.length > 0 && out.length < most) {
        const m = (w.shift() as [number, MainTurret])[1], dn = layerDonor(env, m.f, d, G.id, fam);
        yield;
        if (!dn || dn.look.count < look.count || dn.form.mouth * dn.look.count < now.form.mouth * look.count * STEP_WIDE || sameTurret(dn, now) || picked.some((p) => sameTurret(dn, p))) continue;
        if (noTurretDonor(dn.kind, dn.carried, base) || (hold && dn.carried)) continue;
        if (SMALL_FIX.R1227 !== 0 && dn.kind === 'bullet' && pushersOnly(env, m.f)) continue;
        picked.push(dn); out.push(m.f); left = true;
        break;
      }
    }
  }
  return out;
}
function layerParentOf(env: RealmEnv, f: string, d: PackData, id: string, fam: string): string | null {
  arOrder();
  for (const q of _arParents.get(f) ?? []) if (layerDonor(env, q, d, id, fam)) return q;
  return null;
}
const _pushers = new WeakMap<PackData, boolean>();
const PUSHER_FROM = (85 * Math.PI) / 180;
function pushersOnly(env: RealmEnv, f: string): boolean {
  const F = env.fileOf(f);
  if (!F) return false;
  const had = _pushers.get(F.data);
  if (had !== undefined) return had;
  const top = new Set<string>(bodyGunIds(F.data));
  const gs = roundGunsOf(F.data).filter((g) => top.has(g.id));
  const out = gs.length > 0 && gs.every((g) => { const t = pieceOf(F.data, g.id); return !!t && t.turretType === 'regular' && wayGap(num(t.angle), 0) > PUSHER_FROM; });
  _pushers.set(F.data, out);
  return out;
}
const FULL_RING = 16;
function crowdsRing(d: PackData, G: Group, f: string, env: RealmEnv): boolean {
  if (SMALL_FIX.R1285 === 0 || G.twins.length < FULL_RING) return false;
  const ms = layerMountIdsOf(d, G.gun.id);
  if (!ms || ms.length < FULL_RING) return false;
  const { look, fam } = layerInfo(d, G.gun.id), dn = look && fam ? layerDonor(env, f, d, G.gun.id, fam) : null;
  return look !== null && dn !== null && dn.look.count > look.count;
}
function* layerStepsGen(d: PackData, G: RoundGun, on: readonly Seg[], env: RealmEnv, base: string, row: number, hold = false): Generator<void, string[], void> {
  const { look, fam } = layerInfo(d, G.id);
  if (!look || !fam) return [];
  const from = on.length ? on[on.length - 1].v : SMALL_FIX.R1334 !== 0 ? yield* layerHomeGen(env, base, d, G.id, look, fam) : yield* layerStartGen(env, base, d, G.id, look, fam);
  const page = SMALL_FIX.R1334 === 0 || (on.length === 0 && ownMain(env, base, d, G.id) && realmArChildren(base).length > 0);
  const main = mainNow(d, G.id);
  const line = SMALL_FIX.R1339 !== 0 && SMALL_FIX.R1334 !== 0 && on.length === 0 ? yield* ownHeavierGen(d, G, look, fam, env, base, row, hold, from, main) : [];
  if (from === base || from === null) return withLine(page || main ? [] : yield* heavierGen(d, G, look, fam, env, base, row, hold, from, []), line, env, d, G.id, fam);
  const fromDn = layerDonor(env, from, d, G.id, fam);
  const now = { look, rk: layerRoundKey(d, G.id) };
  let held: TurretForm | null = null;
  const cmp = on.length && fromDn ? fromDn.look : look;
  const baseKids = realmArChildren(base);
  const out: string[] = [];
  const picked: LayerDonor[] = [];
  const seen = new Set<string>([from]);
  const queue: [string, number][] = [[from, 0]];
  for (let qi = 0, whole = _late.size === 0; qi < queue.length || !whole; qi++) {
    if (qi >= queue.length) { whole = true; qi = 0; queue.length = 1; seen.clear(); seen.add(from); }
    const [at, depth] = queue[qi];
    for (const f of realmArChildren(at)) {
      if ((!whole && _late.has(f)) || seen.has(f) || f === base || baseKids.indexOf(f) >= 0 || realmArRow(f) > row || realmGunStops(at, f)) continue;
      const dn = layerDonor(env, f, d, G.id, fam);
      yield;
      if (!dn || (layerParentOf(env, f, d, G.id, fam) !== at && !(SMALL_FIX.R1384F !== 0 && at === from))) continue;
      seen.add(f);
      if ((fromDn && sameTurret(dn, fromDn)) || sameTurret(dn, now)) { if (depth < SAME_DEPTH) queue.push([f, depth + 1]); continue; }
      if (dn.look.count < cmp.count || (dn.look.wide < cmp.wide * STEP_WIDE && dn.look.reach < cmp.reach * STEP_REACH)) continue;
      if (picked.some((p) => sameTurret(dn, p))) continue;
      if (noTurretDonor(dn.kind, dn.carried, base) || (hold && dn.carried)) continue;
      if (SMALL_FIX.R1227 !== 0 && dn.kind === 'bullet' && pushersOnly(env, f)) continue;
      if (SMALL_FIX.R1334 !== 0 && dn.look.count === cmp.count && dn.form.mouth < NO_THINNER * (on.length && fromDn ? fromDn.form.mouth : (held ?? (held = turretNow(d, G.id, look).form)).mouth)) continue;
      picked.push(dn);
      out.push(f);
    }
  }
  if (out.length < HEAVIER_MOST && !page && !main && (SMALL_FIX.R1343 === 0 || out.length === 0)) return withLine(yield* heavierGen(d, G, look, fam, env, base, row, hold, from, out), line, env, d, G.id, fam);
  return withLine(out, line, env, d, G.id, fam);
}
function loneBackDroner(G: Group): boolean {
  return G.gun.id.indexOf('__b-') >= 0 && DRONER_KINDS.has(G.gun.kind) && G.gun.carried === null && G.twins.every((t) => t === G.gun.id);
}
function layerDonorX(env: RealmEnv, f: string, d: PackData, id: string, fam: string): LayerDonor | null {
  let M = _layerDonors.get(env);
  if (!M) { M = new Map(); _layerDonors.set(env, M); }
  const ck = f + '|' + fam + '|X';
  const had = M.get(ck);
  if (had !== undefined) return had;
  let out: LayerDonor | null = null;
  const F = env.fileOf(f);
  if (F) {
    const gun = layerGunOf(d, id, F.data, true);
    const look = gun ? layerUnitLookOf(F.data, gun) : null;
    const rg = gun ? roundGunsOf(F.data).find((x) => x.id === gun) : undefined;
    if (gun && look) out = { gun, look, rk: layerRoundKey(F.data, gun), kind: rg ? rg.kind : 'other', carried: !!rg && rg.carried !== null, form: formOf(F.data, layerUnitGunIdsOf(F.data, gun) ?? [gun]) };
  }
  if (M.size > 20000) M.clear();
  M.set(ck, out);
  return out;
}
function layerParentOfX(env: RealmEnv, f: string, d: PackData, id: string, fam: string): string | null {
  arOrder();
  for (const q of _arParents.get(f) ?? []) if (layerDonorX(env, q, d, id, fam)) return q;
  return null;
}
let _arByRow: string[] | null = null;
const _xStarts = new WeakMap<RealmEnv, Map<string, string | null>>();
function* layerStartXGen(env: RealmEnv, d: PackData, id: string, look: LayerLook, fam: string, kind: string): Generator<void, string | null, void> {
  let M = _xStarts.get(env);
  if (!M) { M = new Map(); _xStarts.set(env, M); }
  const ck = fam + '|' + look.count + '|' + Math.round(look.wide * 1000) + '|' + Math.round(look.reach * 1000);
  const had = M.get(ck);
  if (had !== undefined) return had;
  if (_arByRow === null) _arByRow = arOrder().slice().sort((a, b) => Number(_late.has(a)) - Number(_late.has(b)) || realmArRow(a) - realmArRow(b) || arIndexOf(a) - arIndexOf(b));
  let out: string | null = null;
  for (const X of _arByRow) {
    const dn = layerDonorX(env, X, d, id, fam);
    yield;
    if (dn && (SMALL_FIX.R1343 === 0 || dn.kind === kind) && look.count <= dn.look.count && look.wide <= dn.look.wide * PLAIN_WIDE && look.reach <= dn.look.reach * PLAIN_REACH) { out = X; break; }
  }
  if (M.size > 20000) M.clear();
  M.set(ck, out);
  return out;
}
function* layerStepsXGen(d: PackData, G: RoundGun, env: RealmEnv, base: string, row: number): Generator<void, string[], void> {
  const { look, fam } = layerInfo(d, G.id);
  if (!look || !fam) return [];
  const from = yield* layerStartXGen(env, d, G.id, look, fam, G.kind);
  if (from === null || from === base) return [];
  const fromDn = layerDonorX(env, from, d, G.id, fam);
  const now = { look, rk: layerRoundKey(d, G.id) };
  const alike = (a: LayerLook, b: LayerLook): boolean => a.props === b.props && sameTurret({ look: a, rk: '' }, { look: b, rk: '' });
  const stray = SMALL_FIX.R1463 !== 0 && fromDn !== null && !alike(look, fromDn.look);
  const baseKids = realmArChildren(base);
  const out: string[] = [];
  const picked: LayerDonor[] = [];
  const seen = new Set<string>([from]);
  const queue: [string, number][] = [[from, 0]];
  for (let qi = 0, whole = _late.size === 0; qi < queue.length || !whole; qi++) {
    if (qi >= queue.length) { whole = true; qi = 0; queue.length = 1; seen.clear(); seen.add(from); }
    const [at, depth] = queue[qi];
    for (const f of realmArChildren(at)) {
      if ((!whole && _late.has(f)) || seen.has(f) || f === base || baseKids.indexOf(f) >= 0 || realmArRow(f) > row) continue;
      const dn = layerDonorX(env, f, d, G.id, fam);
      yield;
      if (!dn || layerParentOfX(env, f, d, G.id, fam) !== at) continue;
      seen.add(f);
      if ((fromDn && sameTurret(dn, fromDn)) || sameTurret(dn, now)) { if (depth < SAME_DEPTH) queue.push([f, depth + 1]); continue; }
      if (stray && depth < SAME_DEPTH && dn.kind === G.kind && alike(dn.look, look)) queue.push([f, depth + 1]);
      if (dn.look.count < look.count || (dn.look.wide < look.wide * STEP_WIDE && dn.look.reach < look.reach * STEP_REACH)) continue;
      if (picked.some((p) => sameTurret(dn, p))) continue;
      if (noTurretDonor(dn.kind, dn.carried, base) || (SMALL_FIX.R1226 !== 0 && dn.carried && autoFires(d))) continue;
      picked.push(dn);
      out.push(f);
    }
  }
  return out;
}
function* roundStepsLateGen(d: PackData, mods: readonly string[], env: RealmEnv, row: number, base: string): Generator<void, string[], void> {
  if (SMALL_FIX.R1219D === 0) return [];
  const segs: Seg[] = [];
  for (const m of mods) { const s = segOf(m); if (!s) return []; segs.push(s); }
  const groups = groupsOf(d);
  const out: string[] = [];
  for (let gi = 0; gi < groups.length && gi < 100; gi++) {
    if (segs.some((s) => s.g === gi) || !loneBackDroner(groups[gi])) continue;
    const G = groups[gi].gun;
    const had = new Set<string>(yield* layerStepsGen(d, G, [], env, base, row));
    for (const f of yield* layerStepsXGen(d, G, env, base, row)) if (!had.has(f) && layerTurretKept(d, G, f, env)) out.push('L' + gi + '-' + f);
    yield;
  }
  return out;
}

function mimicGroupOf(d: PackData): number {
  const gs = groupsOf(d);
  for (let i = 0; i < gs.length; i++) if (gs[i].gun.kind === 'minion' && gs[i].gun.carried === null && mimicPlain(d, gs[i].gun.id)) return i;
  return -1;
}
function mimicOk(env: RealmEnv, f: string, autos: boolean): boolean {
  const F = env.fileOf(f);
  return !!F && mimicWhyNot(F.data, autos) === null;
}
const isMimic = (m: string): boolean => { const s = segOf(m); return s !== null && s.t === 'M'; };
const UNDER = '<', MORE_FIT = 4, MORE_TRIES = 24;
function* roundStepsMoreGen(d: PackData, mods: readonly string[], env: RealmEnv, row: number, base: string, skip: (gi: number) => boolean, mainToo = false, want: string | null = null): Generator<void, string[][], void> {
  const segs: Seg[] = [], out: string[][] = [];
  for (const m of mods) { const s = segOf(m); if (!s) return []; segs.push(s); }
  const groups = groupsOf(d);
  for (let gi = 0; gi < groups.length && gi < 100; gi++) {
    const list: string[] = [], G = groups[gi].gun, on = segs.filter((s) => s.g === gi), own = on.filter((s) => s.t === 'L');
    out.push(list);
    const under = G.carried !== null && own.length < on.length;
    if (skip(gi) || pushGroup(d, groups[gi]) || (!mainToo && mainNow(d, G.id)) || on.some((s, i) => s.t !== (i < own.length ? 'L' : 'C')) || (on.length === 0 && ownMain(env, base, d, G.id) && realmArChildren(base).length > 0)) continue;
    const b = under ? bareOf(d, groups[gi]) : d, bG = under ? roundGunsOf(b).find((x) => x.id === G.id) : G;
    const { look, fam } = bG ? layerInfo(b, bG.id) : { look: null, fam: null };
    if (!bG || !look || !fam) continue;
    const from = own.length ? own[own.length - 1].v : yield* layerHomeGen(env, base, b, bG.id, look, fam);
    let tries = 0;
    for (const f of yield* heavierGen(b, bG, look, fam, env, base, row, under || (G.carried === null && holdTurretRounds(d, G, gi, env, base)), from, [], true, Infinity)) {
      if (list.length >= MORE_FIT || tries++ >= MORE_TRIES) break;
      if (want !== null && f !== want) continue;
      if ((!under && !layerTurretKept(d, G, f, env)) || crowdsRing(d, groups[gi], f, env)) continue;
      const dn = layerDonor(env, f, b, bG.id, fam), F = env.fileOf(f), made = dn && F ? takeLayerGunWhy(b, bG.id, dn.src ?? F.data, dn.gun, 'L' + gi + f, false, true).data : null;
      yield;
      if (made && roundHeavier(made, b, under ? groupsOf(b).findIndex((x) => x.gun.id === bG.id) : gi)) list.push((under ? UNDER : '') + 'L' + gi + '-' + f);
    }
  }
  return out;
}
const DRAWN_MORE = 1.08;
function roundHeavier(d: PackData, was: PackData, gi: number): boolean {
  const f = (D: PackData): { n: number; w: number; r: number } | null => { const G = groupsOf(D)[gi], look = G ? layerInfo(D, G.gun.id).look : null; return G && look ? { n: look.count, w: formOf(D, [G.gun.id, ...G.twins]).mouth, r: look.reach } : null; };
  const a = f(was), b = f(d);
  return !!a && !!b && b.n >= a.n && b.r >= HEAVIER_LEAST * a.r && (b.n * b.w >= DRAWN_MORE * a.n * a.w || (b.n * b.w >= STEP_WIDE * a.n * a.w && b.r >= HEAVIER * a.r));
}

function roundBack(mods: readonly string[]): string[] | null {
  const s = mods.length ? segOf(mods[mods.length - 1]) : null;
  if (!s || s.t !== 'M') return null;
  const up = s.v === realmArRoot() ? null : realmArParent(s.v);
  return up === null ? mods.slice(0, -1) : mods.slice(0, -1).concat(['M' + s.g + '-' + up]);
}
const MIMIC_WORD = 'Mimic';
function roundName(mods: readonly string[], name: string): string {
  if (!mods.some(isMimic)) return name;
  const at = name.lastIndexOf('Spawner'), end = at + 'Spawner'.length;
  if (at >= 0 && !/[A-Za-z]/.test(name.charAt(at - 1)) && !/[A-Za-z]/.test(name.charAt(end))) return name.slice(0, at) + MIMIC_WORD + name.slice(end);
  return name + ' ' + MIMIC_WORD;
}
function roundFeelFree(from: readonly string[], to: readonly string[]): boolean {
  const t = to.filter(isMimic).join('~');
  return t !== '' && t !== from.filter(isMimic).join('~');
}

function roundInsert(mods: readonly string[], seg: string): string[] {
  if (seg.charAt(0) === UNDER) {
    const bare = seg.slice(1), g = segOf(bare)?.g, out = mods.slice(), i = out.findIndex((m) => { const t = segOf(m); return t !== null && t.g === g && (t.t === 'C' || (SMALL_FIX.G1559 !== 0 && t.t === 'K')); });
    if (i < 0) return roundInsert(mods, bare);
    out.splice(i, 0, bare);
    return out;
  }
  const s = segOf(seg), out = mods.slice();
  if (s && s.t === 'M') { const i = out.findIndex((m) => { const t = segOf(m); return t !== null && t.t === 'M' && t.g === s.g; }); if (i >= 0) { out[i] = seg; return out; } }
  let at = out.length;
  if (s) for (let i = 0; i < out.length; i++) { const t = segOf(out[i]); if (t && t.g > s.g) { at = i; break; } }
  out.splice(at, 0, seg);
  return out;
}

const NEST_STAT_STEP = Math.sqrt(STRONGER_NUMBERS.power);

function roundSteps(d: PackData, mods: readonly string[], env: RealmEnv, row: number, base: string): string[] { return drain(roundStepsGen(d, mods, env, row, base)); }
function* roundStepsGen(d: PackData, mods: readonly string[], env: RealmEnv, row: number, base: string): Generator<void, string[], void> {
  yield* kindDonorsGen(env);
  const at = SMALL_FIX.R1343 + '|' + row + '|' + base + (SMALL_FIX.R1334 !== 0 ? '' : '|0');
  if (mods.length === 0) { const c = _firsts.get(d)?.get(at); if (c !== undefined) return c.slice(); }
  const out = yield* roundStepsRawGen(d, mods, env, row, base);
  if (mods.length === 0) { let m = _firsts.get(d); if (m === undefined) { m = new Map(); _firsts.set(d, m); } if (m.size >= 8) m.clear(); m.set(at, out.slice()); }
  return out;
}
const _firsts = new WeakMap<PackData, Map<string, string[]>>();
function* roundStepsRawGen(d: PackData, mods: readonly string[], env: RealmEnv, row: number, base: string, only = -1): Generator<void, string[], void> {
  const segs: Seg[] = [];
  for (const m of mods) { const s = segOf(m); if (!s) return []; segs.push(s); }
  const groups = groupsOf(d);
  const carry: string[] = [], layer: string[] = [], nest: string[] = [], kind: string[] = [], mimic: string[] = [];
  const mAny = segs.some((s) => s.t === 'M');
  for (let gi = 0; gi < groups.length && gi < 100; gi++) {
    if ((only >= 0 && gi !== only) || noGun(d, groups[gi].gun.id) || pushGroup(d, groups[gi])) continue;
    const G = groups[gi].gun;
    const on = segs.filter((s) => s.g === gi);
    const lastT = on.length ? on[on.length - 1].t : null;
    const atDrive = atDriveOf(G, on, base);
    let held: boolean | null = null;
    const hold = (): boolean => held ?? (held = holdTurretRounds(d, G, gi, env, base));
    const mOn = on.length === 1 && on[0].t === 'M' ? on[0] : null;
    if (SMALL_FIX.R1210 !== 0 && G.kind === 'minion' && (mOn !== null || (on.length === 0 && !mAny && gi === mimicGroupOf(d)))) {
      const autos = autoFires(d);
      if (mOn === null) { if (mimicOk(env, realmArRoot(), autos)) mimic.push('M' + gi + '-' + realmArRoot()); }
      else for (const f of realmArChildren(mOn.v)) if (mimicOk(env, f, autos)) mimic.push('M' + gi + '-' + f);
    }
    if ((lastT !== 'N' || SMALL_FIX.G1570 !== 0) && lastT !== 'M') {
      let w = on.length - 1;
      while (w >= 0 && on[w].t !== 'K' && on[w].t !== 'L') w--;
      const cs = on.filter((s, i) => i > w && s.t === 'C');
      const cur = cs.length ? yield* carryFromGen(d, G, cs.map((s) => s.v), env) : null;
      if (cur === null && G.carried === null) { if (CARRY_KINDS.has(G.kind) && !noFirstCarry(d, G, base)) carry.push('C' + gi + '-' + realmArRoot()); }
      else if (cur !== null) { const tos = SMALL_FIX.R1209 !== 0 ? yield* carryStepsGen(d, G, gi, cur, env) : realmArChildren(cur); for (const f of tos) carry.push('C' + gi + '-' + f); }
      else {
        const gp = pieceOf(d, G.id);
        const tos = SMALL_FIX.R1209 !== 0 ? yield* carryStepsGen(d, G, gi, null, env) : realmArChildren(realmArRoot());
        if (gp && carriesOnePlainGun(gp)) for (const f of tos) carry.push('C' + gi + '-' + f);
        else if (gp) for (const f of tos) { const seg = 'C' + gi + '-' + f; if (!(yield* carryEchoesGen(d, G, seg, f, env, base))) carry.push(seg); }
      }
    }
    if (on.every((s) => s.t === 'L')) { for (const f of yield* layerStepsGen(d, G, on, env, base, row, G.carried === null && hold())) if (layerTurretKept(d, G, f, env) && !crowdsRing(d, groups[gi], f, env)) layer.push('L' + gi + '-' + f); yield; }
    else if (atDrive) {
      const b = bareOf(d, groups[gi]), bG = roundGunsOf(b).find((x) => x.id === G.id);
      if (bG) for (const f of yield* layerStepsGen(b, bG, on.filter((s) => s.t === 'L'), env, base, row)) if (layerLends(d, G, f, env)) layer.push('L' + gi + '-' + f);
      yield;
    } else if (SMALL_FIX.R1226 !== 0 && lastT === 'L' && on.every((s) => s.t === 'L' || (s.t === 'C' && s.v === realmArRoot()))) {
      for (const f of yield* layerStepsGen(d, G, on.filter((s) => s.t === 'L'), env, base, row)) if (layerTurretKept(d, G, f, env)) layer.push('L' + gi + '-' + f);
      yield;
    }
    if (G.shapeSides !== null) {
      const ns = on.filter((s) => s.t === 'N');
      const p = pieceOf(d, G.id);
      const pt = p && isObj((p as Obj).projectileType) ? ((p as Obj).projectileType as Obj) : null;
      const n = ns.length ? Number(ns[ns.length - 1].v) : pt && isObj(pt.foodShape) ? num((pt.foodShape as Obj).nested) : 0;
      if (n < NEST_MAX) nest.push('N' + gi + '-' + (n + 1));
    }
    if ((lastT === null || (atDrive && on.length === 1)) && KIND_KINDS.has(G.kind)) {
      const p = pieceOf(d, G.id);
      const mine = G.kind + '#' + (G.block ? 1 : 0) + '#' + sigOf(p), boom = boomOf(p);
      const line = lineOf(base);
      const ld = atDrive ? bareOf(d, groups[gi]) : d;
      const { look, fam } = layerInfo(ld, G.id);
      const start = look && fam ? yield* layerStartGen(env, base, ld, G.id, look, fam) : base;
      const had = new Set<string>();
      const rh = SMALL_FIX.R1343 !== 0 ? roundsHome(env, atDrive ? roundGunsOf(ld).find((x) => x.id === G.id) ?? G : G, atDrive ? pieceOf(ld, G.id) : p) : null;
      for (const k of kindDonors(env)) {
        if (SMALL_FIX.R1343 !== 0 && (rh === null || (k.file !== rh && !realmStems(rh, k.file)))) continue;
        if (had.has(k.file) || k.row > row || line.has(k.file) || k.sig === mine || !kindFits(G, boom, k) || noTurretDonor(k.kind, k.carried, base)) continue;
        if (start !== base && lineOf(k.file).has(start)) continue;
        if (k.carried && G.carried === null && hold()) continue;
        yield;
        if (kindGun(env, G, boom, mine, k.file) !== k) continue;
        const kp = p && env.fileOf(k.file) ? pieceOf((env.fileOf(k.file) as { data: PackData }).data, k.gun) : null;
        if (!p || !kp || !kindFelt(p, kp, SMALL_FIX.R1187LA !== 0 && !G.block)) continue;
        if (!atDrive && !turretKindKept(G, p, kp)) continue;
        had.add(k.file);
        kind.push('K' + gi + '-' + k.file);
      }
    }
    if (SMALL_FIX.R1384E !== 0 && on.every((s) => s.t === 'K')) {
      const p = smallMissile(d, G.id), from = p ? (on.length ? on[on.length - 1].v : missileHome(env, p)) : null;
      if (p && from) for (const f of missileSteps(env, p, from, row)) kind.push('K' + gi + '-' + f);
    }
    yield;
  }
  return mimic.concat(carry, wholeOnly(layer, d, env), nest, wholeOnly(kind, d, env));
}

const _hatRow = new Map<string, number>();
REALM_TABLE.tanks.forEach((t, i) => { if (!_hatRow.has(t[0])) _hatRow.set(t[0], i); });
function driveHatOf(file: string): { ids: readonly string[]; fires: boolean } | null {
  const i = _hatRow.get(file);
  if (i === undefined) return null;
  const t = REALM_TABLE.tanks[i], a = t[3][2];
  if (a < 0 || (REALM_TABLE.atoms[a][8] & 1) === 0) return null;
  return { ids: t[5][2] ?? [], fires: (REALM_TABLE.atoms[a][8] & 4) !== 0 };
}
const subsOf = (t: PackPiece): PackPiece[] => (Array.isArray((t as Obj).autoSubTurrets) ? ((t as Obj).autoSubTurrets as PackPiece[]) : []);
const firingAuto = (t: PackPiece): boolean => t.turretType === 'auto' && subsOf(t).some((u) => !!u && u.turretType === 'regular' && num((u as Obj).bps) > 0 && num((u as Obj).width) > 0);
const inMiddle = (t: PackPiece): boolean => t.turretType === 'auto' && Math.abs(num((t as Obj).xOffset)) < 1e-6 && Math.abs(num((t as Obj).yOffset)) < 1e-6;
const laidSquare = (t: PackPiece): boolean => /__hC\d/.test(String(t.id));
const broughtHat = (t: PackPiece): boolean => /__h[KL]\d/.test(String(t.id));
function driveHatOn(d: PackData, file: string, gunId: string, donor: PackData, tag: string): PackData | null {
  const hat = driveHatOf(file);
  const D = pieceOf(donor, gunId);
  const pt = D && isObj((D as Obj).projectileType) ? ((D as Obj).projectileType as Obj) : null;
  const c = pt && isObj(pt.customProjectileDesign) ? (pt.customProjectileDesign as Obj) : null;
  if (hat === null || !c || !Array.isArray(c.turrets) || c.turrets.length === 0) return d;
  const ts0 = (d.turrets || []) as PackPiece[];
  if (hat.fires || ts0.some(firingAuto)) return null;
  const ts = ts0.some(broughtHat) ? ts0.filter((t) => !broughtHat(t)) : ts0;
  if (ts.some(inMiddle)) return ts === ts0 ? d : { ...d, turrets: ts };
  const pieces = ((donor.turrets || []) as PackPiece[]).filter((t) => t && hat.ids.indexOf(t.id) >= 0);
  if (pieces.length === 0) return ts === ts0 ? d : { ...d, turrets: ts };
  const hats = pieces.map((q) => JSON.parse(JSON.stringify(q).split('"' + file + '__').join('"NEWKEY__h' + tag + '-' + file + '-')) as PackPiece);
  return { ...d, turrets: ts.concat(hats) };
}

const DRIVE_SQUARE_FILE = 'overdrive';
function driveSquareOn(d: PackData, env: RealmEnv, tag: string): PackData {
  const ts = (d.turrets || []) as PackPiece[];
  if (ts.some(inMiddle) || ts.some(firingAuto)) return d;
  const hat = driveHatOf(DRIVE_SQUARE_FILE), D = env.fileOf(DRIVE_SQUARE_FILE);
  if (hat === null || hat.fires || !D) return d;
  const pieces = ((D.data.turrets || []) as PackPiece[]).filter((t) => t && hat.ids.indexOf(t.id) >= 0);
  if (pieces.length === 0) return d;
  const hats = pieces.map((q) => JSON.parse(JSON.stringify(q).split('"' + DRIVE_SQUARE_FILE + '__').join('"NEWKEY__h' + tag + '-' + DRIVE_SQUARE_FILE + '-')) as PackPiece);
  return { ...d, turrets: ts.concat(hats) };
}

const wayGap = (a: number, b: number): number => { const x = Math.abs(a - b) % (2 * Math.PI); return x > Math.PI ? 2 * Math.PI - x : x; };
function leftOutOf(donor: PackData, lent: string, out: PackData, tag: string): PackPiece[] {
  const taken = new Set<string>();
  for (const t of (out.turrets || []) as PackPiece[]) { const i = String(t.id).indexOf(tag); if (i > 0) taken.add(String(t.id).slice(0, i)); }
  return leftOutBy(donor, lent, taken);
}
function leftOutBy(donor: PackData, lent: string, taken: ReadonlySet<string>): PackPiece[] {
  const onLayer = new Set<string>();
  for (const L of donor.bodyLayers || []) for (const id of L.turretIds || []) onLayer.add(id);
  const body = bodyGunIds(donor).map((id) => pieceOf(donor, id)).filter((t): t is PackPiece => !!t && !onLayer.has(t.id) && !t.mountedTurretId && !dummyGun(t));
  const drawn = body.filter((t) => taken.has(t.id));
  if (drawn.length === 0) return [];
  const ax = Math.atan2(drawn.reduce((a, t) => a + Math.sin(num(t.angle)), 0), drawn.reduce((a, t) => a + Math.cos(num(t.angle)), 0));
  const twins = new Set<string>(roundTwinsOf(donor, lent));
  return body.filter((t) => !taken.has(t.id) && !twins.has(t.id) && wayGap(num(t.angle), ax) < Math.PI / 3);
}
const ROUND_LIKE = 2;
function roundsLookAlike(L: PackPiece, t: PackPiece): boolean {
  const a: Obj = isObj((L as Obj).projectileType) ? ((L as Obj).projectileType as Obj) : {};
  const b: Obj = isObj((t as Obj).projectileType) ? ((t as Obj).projectileType as Obj) : {};
  const same = (x: unknown, y: unknown): boolean => JSON.stringify(x) === JSON.stringify(y);
  const near = (x: unknown, y: unknown): boolean => {
    const p = typeof x === 'number' ? x : NaN, q = typeof y === 'number' ? y : NaN;
    return p > 0 && q > 0 ? Math.max(p / q, q / p) <= ROUND_LIKE : same(x, y);
  };
  for (const k of new Set<string>(Object.keys(a).concat(Object.keys(b)))) {
    if (k === 'size' || k === 'topSpeedRatio' || k === 'lifetime' ? !near(a[k], b[k]) : !same(a[k], b[k])) return false;
  }
  return same((L as Obj).projectileBehaviors ?? null, (t as Obj).projectileBehaviors ?? null);
}
const _stackOne = new WeakMap<PackData, PackData | null>();
function stackOneTurret(donor: PackData): PackData | null {
  const had = _stackOne.get(donor);
  if (had !== undefined) return had;
  let out: PackData | null = null;
  const main = typeof donor.primaryTurretId === 'string' ? pieceOf(donor, donor.primaryTurretId) : null;
  const st = main ? layerStackOf(donor, main.id) : [];
  if (main && st.length > 0) {
    const kinds = new Map<string, RoundGun['kind']>(roundGunsOf(donor).map((x) => [x.id, x.kind]));
    if (st.every((id) => { const t = pieceOf(donor, id); return !!t && kinds.get(id) === kinds.get(main.id) && roundsLookAlike(main, t); })) {
      const D2 = JSON.parse(JSON.stringify(donor)) as PackData;
      const L = pieceOf(D2, main.id) as Obj | null;
      if (L) {
        const ids = new Set<string>(st);
        const copy = (x: unknown): unknown => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
        for (const t of D2.turrets as Obj[]) if (ids.has(String(t.id))) { t.projectileType = copy(L.projectileType); t.projectileBehaviors = copy(L.projectileBehaviors); }
        out = D2;
      }
    }
  }
  _stackOne.set(donor, out);
  return out;
}
function wholeLookOf(donor: PackData, lent: string): LayerLook | null {
  const unit = layerUnitGunIdsOf(donor, lent);
  if (!unit) return null;
  const left = leftOutBy(donor, lent, new Set<string>(unit));
  if (left.length === 0) return null;
  const kinds = new Map<string, RoundGun['kind']>(roundGunsOf(donor).map((x) => [x.id, x.kind]));
  if (left.some((t) => kinds.get(t.id) !== kinds.get(lent))) return null;
  if (SMALL_FIX.G1541R !== 0) { const Lp = pieceOf(donor, lent); if (!Lp || left.some((t) => !roundsLookAlike(Lp, t))) return null; }
  const D2 = JSON.parse(JSON.stringify(donor)) as PackData;
  const L = pieceOf(D2, lent) as Obj | null;
  if (!L) return null;
  const ids = new Set<string>(left.map((t) => t.id));
  const copy = (x: unknown): unknown => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
  for (const t of D2.turrets as Obj[]) if (ids.has(String(t.id))) { t.projectileType = copy(L.projectileType); t.projectileBehaviors = copy(L.projectileBehaviors); }
  return layerUnitLookOf(D2, lent);
}
function wholeOf(d: PackData, g: number, donor: PackData, lent: string, tag: string, plain: PackData, kindOnly = false, cross = false, yard: MainYard | null = null): PackData | null {
  const G = groupsOf(d)[g];
  if (!G) return null;
  const kinds = new Map<string, RoundGun['kind']>(roundGunsOf(donor).map((x) => [x.id, x.kind]));
  const lends = (t: PackPiece): boolean => !kindOnly || kinds.get(t.id) === kinds.get(lent);
  let w: PackData | null = plain;
  const left = leftOutOf(donor, lent, plain, tag).filter(lends);
  if (left.length > 0) {
    if (left.some((t) => kinds.get(t.id) !== kinds.get(lent))) return null;
    if (SMALL_FIX.G1541R !== 0) { const Lp = pieceOf(donor, lent); if (!Lp || left.some((t) => !roundsLookAlike(Lp, t))) return null; }
    const D2 = JSON.parse(JSON.stringify(donor)) as PackData;
    const L = pieceOf(D2, lent) as Obj | null;
    if (!L) return null;
    const ids = new Set<string>(left.map((t) => t.id));
    const copy = (x: unknown): unknown => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
    for (const t of D2.turrets as Obj[]) if (ids.has(String(t.id))) { t.projectileType = copy(L.projectileType); t.projectileBehaviors = copy(L.projectileBehaviors); }
    w = takeLayerGunWhy(d, G.gun.id, D2, lent, tag, false, !kindOnly, cross, kindOnly ? null : yard).data;
    if (!w || leftOutOf(D2, lent, w, tag).filter(lends).length > 0 || left.some((t) => !((w as PackData).turrets || []).some((u) => String(u.id).startsWith(t.id + tag)))) return null;
  }
  return placesKept(d, w, g) ? w : null;
}
function kindDrawnWhole(d: PackData, s: Seg, res: PackData, donor: PackData, kg: string, tag: string): PackData {
  const G = groupsOf(d)[s.g];
  if (G && SMALL_FIX.R1215B !== 0) {
    const ms = layerMountIdsOf(d, G.gun.id);
    if (ms && ms.length === 1) {
      const on = new Set<string>(ms[0]);
      const square = SMALL_FIX.R1226 !== 0 && G.gun.kind === 'trap' && G.gun.carried !== null;
      if (((d.turrets || []) as PackPiece[]).every((t) => !t || on.has(t.id) || (square && laidSquare(t)))) return res;
    }
  }
  const lg = G ? layerGunOf(d, G.gun.id, donor) : null;
  const mine = G ? layerInfo(d, G.gun.id).look : null, theirs = lg ? layerUnitLookOf(donor, lg) : null;
  if (mine && theirs && sameTurret({ look: mine, rk: '' }, { look: theirs, rk: '' }) && (SMALL_FIX.R1218 === 0 || mine.props === theirs.props)) return res;
  const plain = G && lg && roundTwinsOf(donor, kg).indexOf(lg) >= 0 ? takeLayerGunWhy(d, G.gun.id, donor, lg, tag).data : null;
  const whole = plain && lg ? wholeOf(d, s.g, donor, lg, tag, plain, true) : null;
  const out = whole && lg && SMALL_FIX.R1187Q !== 0 ? driveHatOn(whole, s.v, lg, donor, tag) : whole;
  if (out) { if (barrelSlipped(whole) || (SMALL_FIX.R1229 !== 0 && roundGunsOf(out).length < roundGunsOf(d).length)) realmMarkPart(out); return out; }
  realmMarkPart(res);
  return res;
}

const mainYardOf = (env: RealmEnv): MainYard | null => realmMainYard(env);
const SIGHT_MOST = 1.2, AHEAD = Math.cos(Math.PI / 9);
function sightOfFront(d: PackData, res: PackData, ids: readonly string[], F: PackData, gun: string, env: RealmEnv): void {
  const ahead = (D: PackData, id: string): boolean => (D.turrets || []).some((t) => !!t && t.id === id && t.turretType !== 'auto' && !/__[bs]-/.test(id) && Math.cos(num(t.angle)) >= AHEAD), sight = (D: PackData | undefined): number => num(D?.fovMultiplier) || 1;
  if (SMALL_FIX.R1291 === 0 || !ahead(F, gun) || !ids.some((id) => ahead(d, id))) return;
  const v = Math.min(sight(F), SIGHT_MOST * sight(env.fileOf(realmArRoot())?.data));
  if (v > sight(res)) res.fovMultiplier = v;
}
function roundApply(d: PackData, seg: string, env: RealmEnv): PackData | null { return drain(roundApplyGen(d, seg, env)); }
function* roundApplyGen(d: PackData, seg: string, env: RealmEnv): Generator<void, PackData | null, void> {
  const s = segOf(seg), cut = SMALL_FIX.R1365 !== 0;
  if (!s) return null;
  const G = groupsOf(d)[s.g];
  if (!G) return null;
  const tag = seg.replace('-', '');
  if (s.t === 'N') {
    const out = nestRoundsWhy(d, G.gun.id, Number(s.v)).data;
    if (!out) return null;
    const ids = new Set<string>([G.gun.id, ...roundTwinsOf(out, G.gun.id)]);
    for (const id of ids) {
      const q = pieceOf(out, id) as Obj | null;
      if (!q) continue;
      if (typeof q.bulletDamage === 'number' && Number.isFinite(q.bulletDamage)) q.bulletDamage = q.bulletDamage * NEST_STAT_STEP;
      if (typeof q.bulletPenetration === 'number' && Number.isFinite(q.bulletPenetration)) q.bulletPenetration = q.bulletPenetration * NEST_STAT_STEP;
      if (SMALL_FIX.G1446 !== 0 && typeof q.bulletHealthBase === 'number' && Number.isFinite(q.bulletHealthBase)) q.bulletHealthBase = q.bulletHealthBase * NEST_STAT_STEP;
    }
    return out;
  }
  const D = env.fileOf(s.v);
  if (!D) return null;
  if (s.t === 'M') {
    const out = mimicMinionsWhy(d, G.gun.id, D.data, tag, autoFires(d)).data;
    if (!out) return null;
    const was = groupsOf(d), now = groupsOf(out);
    if (now.length !== was.length) return null;
    for (let j = 0; j < was.length; j++) if (now[j].gun.id !== was[j].gun.id) return null;
    return out;
  }
  if (s.t === 'L') {
    const fam = layerInfo(d, G.gun.id).fam;
    let dn = fam ? layerDonor(env, s.v, d, G.gun.id, fam) : null;
    const cross = dn === null && fam !== null && loneBackDroner(G);
    if (cross) dn = layerDonorX(env, s.v, d, G.gun.id, fam as string);
    if (!dn) return null;
    const DD = dn.src ?? D.data;
    const late = SMALL_FIX.G1541F !== 0 && SMALL_FIX.R1215 !== 0;
    const yard = SMALL_FIX.R1271 !== 0 ? mainYardOf(env) : null;
    if (cut) yield;
    let plain = takeLayerGunWhy(d, G.gun.id, DD, dn.gun, tag, false, !late, cross, yard).data;
    if (!plain) return null;
    if (cut) yield;
    let whole = SMALL_FIX.R1215 !== 0 ? wholeOf(d, s.g, DD, dn.gun, tag, plain, false, cross, yard) : plain;
    if (late && (whole === null || whole === plain)) {
      if (cut) yield;
      plain = takeLayerGunWhy(d, G.gun.id, DD, dn.gun, tag, false, true, cross, yard).data;
      if (!plain) return null;
      if (whole !== null) whole = plain;
    }
    const out = whole ?? plain;
    if (cut) yield;
    const now = groupsOf(out);
    if (!placesKept(d, out, s.g)) return null;
    for (const id of new Set<string>([now[s.g].gun.id, ...now[s.g].twins])) {
      const q = pieceOf(out, id) as Obj | null;
      if (!q) continue;
      if (typeof q.bulletDamage === 'number' && Number.isFinite(q.bulletDamage)) q.bulletDamage = q.bulletDamage * NEST_STAT_STEP;
      if (typeof q.bulletPenetration === 'number' && Number.isFinite(q.bulletPenetration)) q.bulletPenetration = q.bulletPenetration * NEST_STAT_STEP;
      if (SMALL_FIX.G1446 !== 0 && typeof q.bulletHealthBase === 'number' && Number.isFinite(q.bulletHealthBase)) q.bulletHealthBase = q.bulletHealthBase * NEST_STAT_STEP;
    }
    const res = SMALL_FIX.R1187Q !== 0 ? driveHatOn(out, s.v, dn.gun, D.data, tag) : out;
    if (res && (whole === null || barrelSlipped(out))) realmMarkPart(res);
    if (res && SMALL_FIX.R1334 !== 0 && formOf(out, [now[s.g].gun.id, ...now[s.g].twins]).mouth < Math.min(NEEDLE, NO_THINNER * formOf(d, [G.gun.id, ...G.twins]).mouth)) realmMarkPart(res);
    if (res) realmKeepGuns(d, res, new Set<string>([G.gun.id, ...G.twins]));
    if (res) sightOfFront(d, res, [G.gun.id, ...G.twins], D.data, dn.gun, env);
    return res;
  }
  if (s.t === 'C') {
    const ids = bodyGunIds(D.data);
    const out = ids.length ? carryTurretWhy(d, G.gun.id, D.data, ids, tag).data : null;
    return out && SMALL_FIX.R1221 !== 0 && s.v === realmArRoot() ? driveSquareOn(out, env, tag) : out;
  }
  const p = pieceOf(d, G.gun.id);
  if (smallMissile(d, G.gun.id)) {
    const h = p ? missileHome(env, p) : null, H = h ? env.fileOf(h) : null, made = H ? takeMissileWhy(d, G.gun.id, D.data, H.data, tag, (MISSILE_SHARE[s.v] ?? 1) / (MISSILE_SHARE[h as string] ?? 1)).data : null;
    if (made) realmKeepGuns(d, made, new Set<string>([G.gun.id, ...G.twins]));
    return made;
  }
  const k = kindGun(env, G.gun, boomOf(p), G.gun.kind + '#' + (G.gun.block ? 1 : 0) + '#' + sigOf(p), s.v);
  const out = k ? takeRoundKindWhy(d, G.gun.id, D.data, k.gun, tag).data : null;
  const res = out && k && SMALL_FIX.R1187Q !== 0 ? driveHatOn(out, s.v, k.gun, D.data, tag) : out;
  const made = res && k && SMALL_FIX.R1215 !== 0 ? kindDrawnWhole(d, s, res, D.data, k.gun, tag) : res;
  if (made) realmKeepGuns(d, made, new Set<string>([G.gun.id, ...G.twins]));
  return made;
}

const AUTO_HEAD = 'Auto-';
function toppedBefore(on: readonly Seg[], c: Seg, env: RealmEnv): boolean {
  const cs = on.filter((s) => s.t === 'C');
  return SMALL_FIX.R1266 !== 0 && !String(env.fileOf(c.v)?.name ?? '').startsWith(AUTO_HEAD) && cs.slice(0, -1).some((s) => { const F = env.fileOf(s.v); return !!F && carryTopOf(F.data) !== null; });
}
function roundWords(mods: readonly string[], env: RealmEnv, ctx?: RoundWordsCtx): string[] {
  const segs = mods.map(segOf).filter((s): s is Seg => s !== null);
  const out: string[] = [];
  const groups: number[] = [];
  for (const s of segs) if (groups.indexOf(s.g) < 0) groups.push(s.g);
  const nameOf = (f: string): string => env.fileOf(f)?.name ?? f;
  const have = ctx ? new Set(ctx.name.toLowerCase().split(/[ -]/).filter(Boolean)) : null;
  const inName = (w: string): boolean => have !== null && w.split(/[ -]/).filter(Boolean).every((x) => have.has(x.toLowerCase()));
  for (const g of groups) {
    const on = segs.filter((s) => s.g === g);
    const n = on.filter((s) => s.t === 'N').pop();
    const c = on.filter((s) => s.t === 'C').pop();
    const k = on.filter((s) => s.t === 'K' || s.t === 'L').pop();
    const ws: string[] = [];
    if (n) ws.push(NEST_WORDS[Number(n.v)] || '');
    if (c) { const w = c.v === realmArRoot() ? FIRST_TURRET_WORD : (ctx && ctx.info && ctx.info[g] && ctx.info[g].free === true && toppedBefore(on, c, env) ? AUTO_HEAD : '') + nameOf(c.v); ws.push(ctx && w !== FIRST_TURRET_WORD && (ctx.mark === true || inName(w)) ? w + ' ' + FIRST_TURRET_WORD : w); }
    if (k) ws.push(nameOf(k.v));
    const l = SMALL_FIX.G1559 !== 0 && k && k.t === 'K' ? on.filter((s) => s.t === 'L').pop() : undefined;
    if (l && l.v !== (k as Seg).v) ws.push(nameOf(l.v));
    const mm = on.filter((s) => s.t === 'M').pop();
    if (mm && mm.v !== realmArRoot()) ws.push(nameOf(mm.v));
    const q = ctx ? roundOf(ctx.info, g, groups, on.map((s) => segWord(s, env))) : null;
    if (q !== null && q.after) ws.push(q.word);
    else if (q !== null) ws.unshift(q.word);
    const kind = ctx && ctx.own && ctx.info && ctx.info[g] ? ctx.info[g].kind : '';
    if (ctx && ctx.own && q === null && (kind === 'bullet' || kind === 'trap') && on.every((s) => s.t === 'L')) { for (const w of ws) if (w !== '') ctx.own.push(w); continue; }
    for (const w of ws) out.push(w);
  }
  return out.filter((w) => w !== '');
}

const KIND_WORDS: Readonly<Record<string, string>> = { trap: 'Trap', drone: 'Drone', minion: 'Minion', swarm: 'Swarm', bullet: 'Bullet' };
const ORDINAL_WORDS: readonly string[] = ['', 'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth', 'Eleventh', 'Twelfth'];
function segWord(s: Seg, env: RealmEnv): string {
  if (s.t === 'N') return NEST_WORDS[Number(s.v)] || '';
  if (s.t === 'M' && s.v === realmArRoot()) return '';
  if (s.t === 'C' && s.v === realmArRoot()) return FIRST_TURRET_WORD;
  return env.fileOf(s.v)?.name ?? s.v;
}
function roundOf(info: readonly RoundGroupInfo[] | null, g: number, stepped: readonly number[], words: readonly string[]): { word: string; after: boolean } | null {
  const me = info ? info[g] : undefined;
  if (!info || !me) return null;
  const lws = words.filter((w) => w !== '').map((w) => w.toLowerCase());
  if (lws.length === 0) return null;
  let clash = false, clashKind = false, sameKind = 0;
  for (let j = 0; j < g; j++) {
    const o = info[j];
    if (!o) continue;
    if (o.kind === me.kind) sameKind++;
    if (stepped.indexOf(j) >= 0 || !o.firsts.some((w) => lws.indexOf(w) >= 0)) continue;
    clash = true;
    if (o.kind === me.kind) clashKind = true;
  }
  if (!clash) return null;
  if (!clashKind && KIND_WORDS[me.kind] !== undefined) return { word: KIND_WORDS[me.kind], after: true };
  let own = me.pos !== '';
  for (let j = 0; own && j < info.length; j++) { const o = info[j]; if (j !== g && o && o.kind === me.kind && o.pos === me.pos) own = false; }
  if (own) return { word: me.pos, after: false };
  const n = sameKind + 1;
  return { word: n < ORDINAL_WORDS.length ? ORDINAL_WORDS[n] : n + 'th', after: false };
}
function posOf(d: PackData, ids: readonly string[]): string {
  let f = 0, b = 0, s = 0;
  for (const id of ids) {
    const t = ((d.turrets || []) as PackPiece[]).find((x) => x && x.id === id);
    if (!t || t.turretType === 'auto') return '';
    const a0 = num((t as Obj).angle), a = Math.abs(Math.atan2(Math.sin(a0), Math.cos(a0)));
    if (a <= Math.PI / 4) f++; else if (a >= Math.PI * 3 / 4) b++; else s++;
  }
  return f > 0 && b === 0 && s === 0 ? 'Front' : b > 0 && f === 0 && s === 0 ? 'Back' : s > 0 && f === 0 && b === 0 ? 'Side' : '';
}
function roundInfo(d: PackData, segs: readonly string[], env: RealmEnv): RoundGroupInfo[] {
  const out: RoundGroupInfo[] = groupsOf(d).map((G) => { const p = SMALL_FIX.R1266 !== 0 ? pieceOf(d, G.gun.id) : null; return { kind: G.gun.kind, pos: posOf(d, G.twins.length ? G.twins : [G.gun.id]), firsts: [], free: p !== null && carryRoomOf(p) === 'free' }; });
  for (const m of segs) {
    const s = segOf(m);
    const o = s ? out[s.g] : undefined;
    if (!s || !o) continue;
    const w = segWord(s, env).toLowerCase();
    if (w !== '' && o.firsts.indexOf(w) < 0) o.firsts.push(w);
  }
  if (SMALL_FIX.R1187DM !== 0) groupsOf(d).forEach((G, i) => { const o = out[i], w = FIRST_TURRET_WORD.toLowerCase(); if (o && G.gun.carried === null && CARRY_KINDS.has(G.gun.kind) && o.firsts.indexOf(w) < 0) o.firsts.push(w); });
  return out;
}
function lendsTurret(env: RealmEnv, f: string, G: RoundGun): boolean {
  const F = env.fileOf(f);
  if (!F) return false;
  const top = new Set<string>(bodyGunIds(F.data));
  const g = groupsOf(F.data).find((x) => top.has(x.gun.id) && x.gun.kind === G.kind && (!G.block || x.gun.block));
  return !!g && g.gun.carried !== null;
}
function* roundCarryGen(from: PackData, to: PackData, mods: readonly string[], env: RealmEnv, row0: number, base: string, check: boolean, keep?: (mods: readonly string[], d: PackData) => void): Generator<void, string[] | null, void> {
  const segs: Seg[] = [];
  for (const m of mods) { const s = segOf(m); if (!s) return null; segs.push(s); }
  const was = groupsOf(from), now = groupsOf(to);
  const map = new Map<number, number>(), taken = new Set<number>();
  for (const s of segs) {
    if (map.has(s.g)) continue;
    const G = was[s.g];
    if (!G) return null;
    if (s.t === 'M') { const m = mimicGroupOf(to); if (m < 0 || taken.has(m)) return null; map.set(s.g, m); taken.add(m); continue; }
    const fits = (j: number): boolean => j < now.length && !taken.has(j) && now[j].gun.kind === G.gun.kind && !noGun(to, now[j].gun.id);
    let j = fits(s.g) ? s.g : -1;
    for (let i = 0; j < 0 && i < now.length; i++) if (fits(i)) j = i;
    if (j < 0) return null;
    map.set(s.g, j); taken.add(j);
  }
  let out: string[] = [];
  for (const s of segs) out = roundInsert(out, s.t + map.get(s.g) + '-' + s.v);
  if (SMALL_FIX.R1187DM !== 0 && autoFires(to) && out.some((m) => { const s = segOf(m), G = s ? now[s.g] : undefined; return !!s && s.t === 'C' && !!G && (G.gun.kind === 'drone' || G.gun.kind === 'minion' || (SMALL_FIX.R1221A !== 0 && G.gun.kind === 'trap' && s.v === realmArRoot())); })) return null;
  if (SMALL_FIX.R1226 !== 0 && autoFires(to) && out.some((m) => { const s = segOf(m), G = s ? now[s.g] : undefined; return !!s && !!G && (s.t === 'K' || s.t === 'L') && G.gun.carried === null && lendsTurret(env, s.v, G.gun); })) return null;
  if (out.some(isMimic) && (SMALL_FIX.R1210 === 0 || out.some((m) => { const s = segOf(m); return s !== null && s.t === 'M' && !mimicOk(env, s.v, autoFires(to)); }))) return null;
  if (!check) return out;
  let d = to;
  for (let i = 0; i < out.length; i++) {
    if (!isMimic(out[i])) {
      const offered = out.length === 1 ? yield* roundStepsGen(d, [], env, row0, base) : yield* roundStepsRawGen(d, out.slice(0, i), env, row0 + i, base, (segOf(out[i]) as Seg).g);
      if (offered.indexOf(out[i]) < 0) {
        if (SMALL_FIX.G1550 === 0 || (yield* roundStepsLateGen(d, out.slice(0, i), env, row0 + i, base)).indexOf(out[i]) < 0) {
          const s = segOf(out[i]) as Seg;
          const under = SMALL_FIX.G1559 !== 0 && s.t === 'K' && out.slice(0, i).some((m) => segOf(m)?.g === s.g) && (yield* roundStepsRawGen(to, [], env, row0, base, s.g)).indexOf(out[i]) >= 0;
          if (!under && (SMALL_FIX.G1559 === 0 || s.t !== 'L' || !((yield* roundStepsMoreGen(d, out.slice(0, i), env, row0 + i, base, (gi) => gi !== s.g, false, s.v))[s.g] ?? []).length)) return null;
        }
      }
    }
    if (i === out.length - 1) break;
    yield;
    const r = yield* roundApplyGen(d, out[i], env);
    if (!r) return null;
    if (SMALL_FIX.G1440 !== 0 && realmPartLook(d)) realmMarkPart(r);
    d = r;
    if (keep) keep(out.slice(0, i + 1), d);
    yield;
  }
  return out;
}

function strongerShows(d: PackData): number {
  let m = Infinity;
  for (const st of strongerStructures(d)) {
    if (st.shape === 'ring') continue;
    const fl = STRONGER_NUMBERS.show[st.shape];
    for (const v of st.show) if (v - fl < m) m = v - fl;
  }
  return m;
}

const DRIVE_GLUE = 'drive', DRIVE_WORD = 'Drive';
type DriveHow = 'glue' | 'kind' | 'swap';
function roundDrive(mods: readonly string[], base: string, env: RealmEnv): { how: DriveHow; glue: string; word: string } | null {
  const root = realmArRoot(), segs: Seg[] = [];
  for (const m of mods) { const s = segOf(m); if (!s) return null; segs.push(s); }
  const drive: number[] = [];
  for (const s of segs) if (s.t === 'C' && s.v === root && drive.indexOf(s.g) < 0) drive.push(s.g);
  if (drive.length === 0) return null;
  const swap = { how: 'swap' as DriveHow, glue: DRIVE_GLUE, word: DRIVE_WORD };
  const B = env.fileOf(base);
  if (_driveTanks.has(base) || (!!B && /drive$/i.test(B.name))) {
    const G = segs.length === 1 && B ? groupsOf(B.data)[drive[0]] : undefined;
    const w = G ? KIND_WORDS[G.gun.kind] : undefined;
    return w !== undefined ? { how: 'kind', glue: DRIVE_GLUE, word: w } : swap;
  }
  if (_driveTwins.has(base) && !_lateDrives.has(base)) return swap;
  const groups: number[] = [];
  for (const s of segs) if (groups.indexOf(s.g) < 0) groups.push(s.g);
  if (groups.length > 1) for (const g of drive) { const cs = segs.filter((s) => s.g === g && (s.t === 'C' || s.t === 'K' || s.t === 'L')); if (cs[cs.length - 1].v === root) return swap; }
  return { how: 'glue', glue: DRIVE_GLUE, word: DRIVE_WORD };
}
function roundDriveWords(ws: readonly string[], how: DriveHow, word: string): string[] {
  const out: string[] = [];
  for (const w of ws) { if (w !== FIRST_TURRET_WORD) out.push(w); else if (how !== 'glue') out.push(how === 'kind' ? word : DRIVE_WORD); }
  if (how === 'kind') for (let i = out.length - 1; i > 0; i--) if (out[i] === out[i - 1]) out.splice(i, 1);
  return out;
}
REALM_HOOKS.stronger = strongerStep;
REALM_HOOKS.strongerShows = strongerShows;
REALM_HOOKS.roundSteps = roundSteps;
REALM_HOOKS.roundStepsGen = roundStepsGen;
REALM_HOOKS.roundPrep = kindDonorsGen;
REALM_HOOKS.roundApply = roundApply;
REALM_HOOKS.roundApplyGen = roundApplyGen;
REALM_HOOKS.roundWords = roundWords;
REALM_HOOKS.roundInsert = roundInsert;
REALM_HOOKS.roundCarryGen = roundCarryGen;
REALM_HOOKS.roundInfo = roundInfo;
REALM_HOOKS.roundBack = roundBack;
REALM_HOOKS.roundName = roundName;
REALM_HOOKS.roundFeelFree = roundFeelFree;
REALM_HOOKS.roundDrive = roundDrive;
REALM_HOOKS.roundStepsLate = roundStepsLateGen;
REALM_HOOKS.roundStepsMore = roundStepsMoreGen;
REALM_HOOKS.roundDriveWords = roundDriveWords;
REALM_HOOKS.bothTurrets = (d) => {
  const body = new Set<string>(((d.turrets || []) as PackPiece[]).filter((t) => t && t.turretType !== 'auto').map((t) => t.id));
  const gs = roundGunsOf(d);
  return gs.some((g) => !body.has(g.id)) && gs.some((g) => g.carried !== null);
};

export const REALM_WIRED = true;

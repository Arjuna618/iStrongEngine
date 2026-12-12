import { REALM_HOOKS, realmArChildren, realmArRow, realmArRoot } from './realm';
import type { RealmEnv, RoundGroupInfo, RoundWordsCtx } from './realm';
import type { PackData, PackPiece, RoundGun } from './realmTypes';
import { roundGunsOf, roundTwinsOf, carryTurretWhy, takeRoundKindWhy, nestRoundsWhy, NEST_MAX, kindFelt, carriesOnePlainGun, takeLayerGunWhy, layerLookOf, layerUnitLookOf, layerRoundKey, layerFamilyOf, layerGunOf } from './realmRounds';
import type { LayerLook } from './realmRounds';
import { wholeOnly } from './realmWhole';
import { strongerStep, STRONGER_NUMBERS } from './realmStronger';
import { REALM_TABLE } from './realmTable.generated';
import { SMALL_FIX } from '../smallFixSwitch';
import { feelOf, feelSame, feelPlays } from './realmFeel';
import type { RealmFeel } from './realmFeel';

type Obj = Record<string, unknown>;
const isObj = (x: unknown): x is Obj => !!x && typeof x === 'object' && !Array.isArray(x);
const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

const SEG = /^([CKLN])([0-9]{1,2})-([A-Za-z0-9]+)$/;
interface Seg { t: 'C' | 'K' | 'L' | 'N'; g: number; v: string; }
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
{
  const T = REALM_TABLE;
  for (const t of T.tanks) {
    const a = t[3];
    let flags = 0;
    for (const x of a) if (x >= 0) flags |= T.atoms[x][8];
    if (a[2] < 0 || (T.atoms[a[2]][8] & 1) === 0 || (flags & 4) !== 0) continue;
    _driveTanks.add(t[0]);
    const n = T.shapes[t[1] + '|' + a[0] + '|' + a[1] + '|-1|' + a[3]];
    if (n !== undefined) _driveTwins.add(T.tanks[n][0]);
  }
}
function autoFires(d: PackData): boolean {
  const top = new Set<string>(((d.turrets || []) as PackPiece[]).filter((t) => t && t.turretType !== 'auto').map((t) => t.id));
  return groupsOf(d).some((x) => !top.has(x.gun.id));
}
function noFirstCarry(d: PackData, G: RoundGun, base: string): boolean {
  if (SMALL_FIX.R1187DM === 0 || (G.kind !== 'drone' && G.kind !== 'minion')) return false;
  return _driveTwins.has(base) || autoFires(d);
}
function noTurretDonor(kind: RoundGun['kind'], carried: boolean, base: string): boolean {
  return SMALL_FIX.R1187DM !== 0 && carried && (kind === 'drone' || kind === 'minion') && !_driveTanks.has(base);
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
  _groups.set(d, out);
  return out;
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
function arOrder(): string[] {
  if (_arOrder) return _arOrder;
  const order: string[] = [realmArRoot()];
  const inOrder = new Set<string>(order);
  for (let i = 0; i < order.length; i++) {
    for (const c of realmArChildren(order[i])) {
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
  for (let i = 0; i < todo.length && i < 4096; i++) for (const p of _arParents.get(todo[i]) ?? []) if (!s.has(p)) { s.add(p); todo.push(p); }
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

const PLAIN_WIDE = 1.3, PLAIN_REACH = 1.25;
const STEP_WIDE = 0.97, STEP_REACH = 1.03;
const SAME_WIDE = 0.15, SAME_REACH = 0.15;
const SAME_DEPTH = 8;
interface LayerDonor { gun: string; look: LayerLook; rk: string; kind: RoundGun['kind']; carried: boolean; }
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
    const gun = layerGunOf(d, id, F.data);
    const look = gun ? layerUnitLookOf(F.data, gun) : null;
    const rg = gun ? roundGunsOf(F.data).find((x) => x.id === gun) : undefined;
    if (gun && look) out = { gun, look, rk: layerRoundKey(F.data, gun), kind: rg ? rg.kind : 'other', carried: !!rg && rg.carried !== null };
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
function layerParentOf(env: RealmEnv, f: string, d: PackData, id: string, fam: string): string | null {
  arOrder();
  for (const q of _arParents.get(f) ?? []) if (layerDonor(env, q, d, id, fam)) return q;
  return null;
}
function* layerStepsGen(d: PackData, G: RoundGun, on: readonly Seg[], env: RealmEnv, base: string, row: number): Generator<void, string[], void> {
  const { look, fam } = layerInfo(d, G.id);
  if (!look || !fam) return [];
  const from = on.length ? on[on.length - 1].v : yield* layerStartGen(env, base, d, G.id, look, fam);
  if (from === base) return [];
  const fromDn = layerDonor(env, from, d, G.id, fam);
  const now = { look, rk: layerRoundKey(d, G.id) };
  const cmp = on.length && fromDn ? fromDn.look : look;
  const baseKids = realmArChildren(base);
  const out: string[] = [];
  const picked: LayerDonor[] = [];
  const seen = new Set<string>([from]);
  const queue: [string, number][] = [[from, 0]];
  for (let qi = 0; qi < queue.length; qi++) {
    const [at, depth] = queue[qi];
    for (const f of realmArChildren(at)) {
      if (seen.has(f) || f === base || baseKids.indexOf(f) >= 0 || realmArRow(f) > row) continue;
      const dn = layerDonor(env, f, d, G.id, fam);
      yield;
      if (!dn || layerParentOf(env, f, d, G.id, fam) !== at) continue;
      seen.add(f);
      if ((fromDn && sameTurret(dn, fromDn)) || sameTurret(dn, now)) { if (depth < SAME_DEPTH) queue.push([f, depth + 1]); continue; }
      if (dn.look.count < cmp.count || (dn.look.wide < cmp.wide * STEP_WIDE && dn.look.reach < cmp.reach * STEP_REACH)) continue;
      if (picked.some((p) => sameTurret(dn, p))) continue;
      if (noTurretDonor(dn.kind, dn.carried, base)) continue;
      picked.push(dn);
      out.push(f);
    }
  }
  return out;
}
function roundInsert(mods: readonly string[], seg: string): string[] {
  const s = segOf(seg), out = mods.slice();
  let at = out.length;
  if (s) for (let i = 0; i < out.length; i++) { const t = segOf(out[i]); if (t && t.g > s.g) { at = i; break; } }
  out.splice(at, 0, seg);
  return out;
}

const NEST_STAT_STEP = Math.sqrt(STRONGER_NUMBERS.power);

function roundSteps(d: PackData, mods: readonly string[], env: RealmEnv, row: number, base: string): string[] { return drain(roundStepsGen(d, mods, env, row, base)); }
function* roundStepsGen(d: PackData, mods: readonly string[], env: RealmEnv, row: number, base: string): Generator<void, string[], void> {
  yield* kindDonorsGen(env);
  const at = row + '|' + base;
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
  const carry: string[] = [], layer: string[] = [], nest: string[] = [], kind: string[] = [];
  for (let gi = 0; gi < groups.length && gi < 100; gi++) {
    if (only >= 0 && gi !== only) continue;
    const G = groups[gi].gun;
    const on = segs.filter((s) => s.g === gi);
    const lastT = on.length ? on[on.length - 1].t : null;
    if (lastT !== 'N') {
      const cs = on.filter((s) => s.t === 'C');
      const cur = cs.length ? cs[cs.length - 1].v : null;
      if (cur === null && G.carried === null) { if (CARRY_KINDS.has(G.kind) && !noFirstCarry(d, G, base)) carry.push('C' + gi + '-' + realmArRoot()); }
      else if (cur !== null) for (const f of realmArChildren(cur)) carry.push('C' + gi + '-' + f);
      else {
        const gp = pieceOf(d, G.id);
        if (gp && carriesOnePlainGun(gp)) for (const f of realmArChildren(realmArRoot())) carry.push('C' + gi + '-' + f);
        else if (gp) for (const f of realmArChildren(realmArRoot())) { const seg = 'C' + gi + '-' + f; if (!(yield* carryEchoesGen(d, G, seg, f, env, base))) carry.push(seg); }
      }
    }
    if (on.every((s) => s.t === 'L')) { for (const f of yield* layerStepsGen(d, G, on, env, base, row)) layer.push('L' + gi + '-' + f); yield; }
    if (G.shapeSides !== null) {
      const ns = on.filter((s) => s.t === 'N');
      const p = pieceOf(d, G.id);
      const pt = p && isObj((p as Obj).projectileType) ? ((p as Obj).projectileType as Obj) : null;
      const n = ns.length ? Number(ns[ns.length - 1].v) : pt && isObj(pt.foodShape) ? num((pt.foodShape as Obj).nested) : 0;
      if (n < NEST_MAX) nest.push('N' + gi + '-' + (n + 1));
    }
    if (lastT === null && KIND_KINDS.has(G.kind)) {
      const p = pieceOf(d, G.id);
      const mine = G.kind + '#' + (G.block ? 1 : 0) + '#' + sigOf(p), boom = boomOf(p);
      const line = lineOf(base);
      const { look, fam } = layerInfo(d, G.id);
      const start = look && fam ? yield* layerStartGen(env, base, d, G.id, look, fam) : base;
      const had = new Set<string>();
      for (const k of kindDonors(env)) {
        if (had.has(k.file) || k.row > row || line.has(k.file) || k.sig === mine || !kindFits(G, boom, k) || noTurretDonor(k.kind, k.carried, base)) continue;
        if (start !== base && lineOf(k.file).has(start)) continue;
        yield;
        if (kindGun(env, G, boom, mine, k.file) !== k) continue;
        const kp = p && env.fileOf(k.file) ? pieceOf((env.fileOf(k.file) as { data: PackData }).data, k.gun) : null;
        if (!p || !kp || !kindFelt(p, kp, SMALL_FIX.R1187LA !== 0 && !G.block)) continue;
        had.add(k.file);
        kind.push('K' + gi + '-' + k.file);
      }
    }
    yield;
  }
  return carry.concat(wholeOnly(layer, d, env), nest, wholeOnly(kind, d, env));
}

function roundApply(d: PackData, seg: string, env: RealmEnv): PackData | null {
  const s = segOf(seg);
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
    }
    return out;
  }
  const D = env.fileOf(s.v);
  if (!D) return null;
  if (s.t === 'L') {
    const fam = layerInfo(d, G.gun.id).fam;
    const dn = fam ? layerDonor(env, s.v, d, G.gun.id, fam) : null;
    if (!dn) return null;
    const out = takeLayerGunWhy(d, G.gun.id, D.data, dn.gun, tag).data;
    if (!out) return null;
    const was = groupsOf(d), now = groupsOf(out);
    if (now.length !== was.length) return null;
    for (let j = 0; j < was.length; j++) if (j !== s.g && now[j].gun.id !== was[j].gun.id) return null;
    for (const id of new Set<string>([now[s.g].gun.id, ...now[s.g].twins])) {
      const q = pieceOf(out, id) as Obj | null;
      if (!q) continue;
      if (typeof q.bulletDamage === 'number' && Number.isFinite(q.bulletDamage)) q.bulletDamage = q.bulletDamage * NEST_STAT_STEP;
      if (typeof q.bulletPenetration === 'number' && Number.isFinite(q.bulletPenetration)) q.bulletPenetration = q.bulletPenetration * NEST_STAT_STEP;
    }
    return out;
  }
  if (s.t === 'C') {
    const ids = bodyGunIds(D.data);
    return ids.length ? carryTurretWhy(d, G.gun.id, D.data, ids, tag).data : null;
  }
  const p = pieceOf(d, G.gun.id);
  const k = kindGun(env, G.gun, boomOf(p), G.gun.kind + '#' + (G.gun.block ? 1 : 0) + '#' + sigOf(p), s.v);
  return k ? takeRoundKindWhy(d, G.gun.id, D.data, k.gun, tag).data : null;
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
    if (c) { const w = c.v === realmArRoot() ? FIRST_TURRET_WORD : nameOf(c.v); ws.push(ctx && w !== FIRST_TURRET_WORD && (ctx.mark === true || inName(w)) ? w + ' ' + FIRST_TURRET_WORD : w); }
    if (k) ws.push(nameOf(k.v));
    const q = ctx ? roundOf(ctx.info, g, groups, on.map((s) => segWord(s, env))) : null;
    if (q !== null && q.after) ws.push(q.word);
    else if (q !== null) ws.unshift(q.word);
    for (const w of ws) out.push(w);
  }
  return out.filter((w) => w !== '');
}

const KIND_WORDS: Readonly<Record<string, string>> = { trap: 'Trap', drone: 'Drone', minion: 'Minion', swarm: 'Swarm', bullet: 'Bullet' };
const ORDINAL_WORDS: readonly string[] = ['', 'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth', 'Eleventh', 'Twelfth'];
function segWord(s: Seg, env: RealmEnv): string {
  if (s.t === 'N') return NEST_WORDS[Number(s.v)] || '';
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
  const out: RoundGroupInfo[] = groupsOf(d).map((G) => ({ kind: G.gun.kind, pos: posOf(d, G.twins.length ? G.twins : [G.gun.id]), firsts: [] }));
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
function* roundCarryGen(from: PackData, to: PackData, mods: readonly string[], env: RealmEnv, row0: number, base: string, check: boolean, keep?: (mods: readonly string[], d: PackData) => void): Generator<void, string[] | null, void> {
  const segs: Seg[] = [];
  for (const m of mods) { const s = segOf(m); if (!s) return null; segs.push(s); }
  const was = groupsOf(from), now = groupsOf(to);
  const map = new Map<number, number>(), taken = new Set<number>();
  for (const s of segs) {
    if (map.has(s.g)) continue;
    const G = was[s.g];
    if (!G) return null;
    const fits = (j: number): boolean => j < now.length && !taken.has(j) && now[j].gun.kind === G.gun.kind;
    let j = fits(s.g) ? s.g : -1;
    for (let i = 0; j < 0 && i < now.length; i++) if (fits(i)) j = i;
    if (j < 0) return null;
    map.set(s.g, j); taken.add(j);
  }
  let out: string[] = [];
  for (const s of segs) out = roundInsert(out, s.t + map.get(s.g) + '-' + s.v);
  if (SMALL_FIX.R1187DM !== 0 && autoFires(to) && out.some((m) => { const s = segOf(m), G = s ? now[s.g] : undefined; return !!s && s.t === 'C' && !!G && (G.gun.kind === 'drone' || G.gun.kind === 'minion'); })) return null;
  if (!check) return out;
  let d = to;
  for (let i = 0; i < out.length; i++) {
    const offered = out.length === 1 ? yield* roundStepsGen(d, [], env, row0, base) : yield* roundStepsRawGen(d, out.slice(0, i), env, row0 + i, base, (segOf(out[i]) as Seg).g);
    if (offered.indexOf(out[i]) < 0) return null;
    if (i === out.length - 1) break;
    yield;
    const r = roundApply(d, out[i], env);
    if (!r) return null;
    d = r;
    if (keep) keep(out.slice(0, i + 1), d);
    yield;
  }
  return out;
}

REALM_HOOKS.stronger = strongerStep;
REALM_HOOKS.roundSteps = roundSteps;
REALM_HOOKS.roundStepsGen = roundStepsGen;
REALM_HOOKS.roundPrep = kindDonorsGen;
REALM_HOOKS.roundApply = roundApply;
REALM_HOOKS.roundWords = roundWords;
REALM_HOOKS.roundInsert = roundInsert;
REALM_HOOKS.roundCarryGen = roundCarryGen;
REALM_HOOKS.roundInfo = roundInfo;
export const REALM_WIRED = true;

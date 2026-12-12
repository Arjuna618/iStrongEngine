import { REALM_TABLE } from './realmTable.generated';
import { BOOK_TREES } from '../evolutionTrees.generated';
import { underTheGuns, PACK_TANK_CATEGORY } from './packBuild';
import type { PackData, PackFile, PackPiece } from './packBuild';
import type { StrongerResult } from './realmTypes';
import { realmLookFix, pieceFires } from './realmLook';
import { feelOf, feelSame } from './realmFeel';
import type { RealmFeel } from './realmFeel';
import { REALM_DISLIKES, dislikeHits } from './realmDislikes';
import { SMALL_FIX } from '../smallFixSwitch';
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
  stronger: ((cur: PackData, prev: PackData | null, step: number, first?: PackData | null) => StrongerResult | null) | null;
  roundSteps: ((d: PackData, mods: readonly string[], env: RealmEnv, row: number, base: string) => string[]) | null;
  roundStepsGen: ((d: PackData, mods: readonly string[], env: RealmEnv, row: number, base: string) => Generator<void, string[], void>) | null;
  roundPrep: ((env: RealmEnv) => Generator<void, unknown, void>) | null;
  roundApply: ((d: PackData, seg: string, env: RealmEnv) => PackData | null) | null;
  roundWords: ((mods: readonly string[], env: RealmEnv, ctx?: RoundWordsCtx) => string[]) | null;
  roundInsert: ((mods: readonly string[], seg: string) => string[]) | null;
  roundCarryGen?: ((from: PackData, to: PackData, mods: readonly string[], env: RealmEnv, row0: number, base: string, check: boolean, keep?: (mods: readonly string[], d: PackData) => void) => Generator<void, string[] | null, void>) | null;
  roundInfo?: ((d: PackData, segs: readonly string[], env: RealmEnv) => RoundGroupInfo[]) | null;
}
export interface RoundGroupInfo { kind: string; pos: string; firsts: string[]; }
export interface RoundWordsCtx { info: readonly RoundGroupInfo[] | null; name: string; mark?: boolean; }
export const REALM_HOOKS: RealmHooks = { stronger: null, roundSteps: null, roundStepsGen: null, roundPrep: null, roundApply: null, roundWords: null, roundInsert: null, roundCarryGen: null, roundInfo: null };

const _arKids = new Map<string, string[]>();
const _arParent = new Map<string, string>();
const _arRow = new Map<string, number>();
let AR_ROOT = 'basic';
{
  const ar = BOOK_TREES.find((t) => t.page === 'arms-race');
  if (ar) {
    const fileOfKey = new Map<string, string>();
    for (const [i, f] of ar.files) fileOfKey.set(ar.keys[i], f);
    const fk = (k: string) => fileOfKey.get(k) ?? k;
    AR_ROOT = fk(ar.keys[ar.root]);
    _arRow.set(AR_ROOT, 1);
    for (const list of ar.lists) {
      const p = fk(ar.keys[list[0]]);
      let kids = _arKids.get(p);
      if (!kids) { kids = []; _arKids.set(p, kids); }
      for (let j = 2; j < list.length; j++) {
        const c = fk(ar.keys[list[j]]);
        if (kids.indexOf(c) < 0) kids.push(c);
        if (!_arParent.has(c)) _arParent.set(c, p);
        const row = list[1] + 1;
        if (!_arRow.has(c) || (_arRow.get(c) as number) > row) _arRow.set(c, row);
      }
    }
  }
}
const NONE: readonly string[] = [];
export const realmArChildren = (file: string): readonly string[] => _arKids.get(file) ?? NONE;
export const realmArParent = (file: string): string | null => _arParent.get(file) ?? null;
export const realmArRow = (file: string): number => _arRow.get(file) ?? 0;
export const realmArRoot = (): string => AR_ROOT;

const T = REALM_TABLE;
const SLOT_LETTER = ['b', 's', 'c', 'r'];
const SLOT_NAME = ['back', 'side', 'centre', 'ring'];
const INNER_FIRST = [0, 1, 3, 2];
const _tankRow = new Map<string, number>();
for (let n = 0; n < T.tanks.length; n++) if (!_tankRow.has(T.tanks[n][0])) _tankRow.set(T.tanks[n][0], n);
const _parked = new Set(T.parked);
const identKind = (ident: number): string => T.kinds[T.tanks[T.idents[ident][3][0]][2]];
const _evo: number[][] = T.atoms.map((a) => a[2].slice());
const _pred: number[] = new Array(T.atoms.length).fill(0);
for (let n = 0; n < T.tanks.length; n++) {
  const [file, , , atoms] = T.tanks[n];
  for (const c of realmArChildren(file)) {
    const m = _tankRow.get(c);
    if (m === undefined) continue;
    const catoms = T.tanks[m][3];
    for (let k = 0; k < 4; k++) {
      const a = atoms[k], b = catoms[k];
      if (a >= 0 && b >= 0 && a !== b && _evo[a].indexOf(b) < 0) _evo[a].push(b);
    }
  }
}
let _evoRings = 0;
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
      if (color[b] === 1) { _evo[a].splice(top[1], 1); _evoRings++; continue; }
      top[1]++;
      if (color[b] === 0) { color[b] = 1; stack.push([b, 0]); }
    }
  }
}
export const REALM_LINE_RINGS_DROPPED = _evoRings;
for (const list of _evo) for (const b of list) _pred[b]++;
const _rootsOfSlot: number[][] = [[], [], [], []];
for (let a = 0; a < T.atoms.length; a++) if (_pred[a] === 0 && T.atoms[a][3] !== null) _rootsOfSlot[T.atoms[a][0]].push(a);

interface Genome { ident: number; atoms: number[]; strong: number; arm: string | null; top: string | null; mods: string[]; }
interface Parsed { g: Genome; base: string; }

const isRealmKey = (k: string): boolean => k.startsWith(REALM_KEY_HEAD);
export const realmIsKey = (k: string): boolean => k.startsWith(REALM_IS_HEAD) && _tankRow.has(k.slice(REALM_IS_HEAD.length));
export const realmOwns = (k: string): boolean => isRealmKey(k) || realmIsKey(k);

function baseOf(ident: number, atoms: readonly number[]): number {
  const list = T.idents[ident][3];
  let best = -1, bestN = -1;
  for (const n of list) {
    const a = T.tanks[n][3];
    let ok = true, cnt = 0;
    for (let k = 0; k < 4; k++) { if (a[k] < 0) continue; if (a[k] !== atoms[k]) { ok = false; break; } cnt++; }
    if (ok && cnt > bestN) { best = n; bestN = cnt; }
  }
  return best >= 0 ? best : list[0];
}

function keyOf(g: Genome): string {
  const noMods = g.strong === 0 && g.arm === null && g.top === null && g.mods.length === 0;
  if (noMods) {
    const n = T.shapes[g.ident + '|' + g.atoms.join('|')];
    if (n !== undefined) return REALM_IS_HEAD + T.tanks[n][0];
  }
  const b = baseOf(g.ident, g.atoms);
  const ba = T.tanks[b][3];
  let key = REALM_KEY_HEAD + T.tanks[b][0];
  for (let k = 0; k < 4; k++) {
    if (g.atoms[k] === ba[k]) continue;
    key += '~' + SLOT_LETTER[k] + (g.atoms[k] < 0 ? '-' : T.atoms[g.atoms[k]][3]);
  }
  if (g.strong > 0) key += '~S' + g.strong;
  if (g.arm !== null) key += '~A' + g.arm;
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
    out = { base: file, g: { ident: T.tanks[n][1], atoms: T.tanks[n][3].slice(), strong: 0, arm: null, top: null, mods: [] } };
  } else if (isRealmKey(key)) {
    const segs = key.slice(REALM_KEY_HEAD.length).split('~');
    const n = _tankRow.get(segs[0]);
    if (n !== undefined) {
      const g: Genome = { ident: T.tanks[n][1], atoms: T.tanks[n][3].slice(), strong: 0, arm: null, top: null, mods: [] };
      let ok = true;
      for (let i = 1; i < segs.length && ok; i++) {
        const s = segs[i], k = SLOT_LETTER.indexOf(s[0]);
        if (k >= 0 && g.strong === 0 && g.arm === null && g.top === null && g.mods.length === 0) {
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
        } else if (s[0] === 'T' && g.top === null && g.mods.length === 0) {
          const f = s.slice(1);
          if (!/^[A-Za-z0-9]+$/.test(f) || realmArRow(f) === 0) ok = false; else g.top = f;
        } else if (/^[A-Z]/.test(s) && s.length > 1) {
          g.mods.push(s);
        } else ok = false;
      }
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
function shapeOk(ident: number, atoms: readonly number[]): boolean {
  if (_parked.has(ident + '|' + atoms.join('|'))) return false;
  const kind = identKind(ident), ki = T.kinds.indexOf(kind);
  const own = new Set<number>();
  for (const n of T.idents[ident][3]) for (const a of T.tanks[n][3]) if (a >= 0) own.add(a);
  for (let k = 0; k < 4; k++) {
    const a = atoms[k];
    if (a < 0 || own.has(a)) continue;
    if (T.atoms[a][3] === null) return false;
    if (T.atoms[a][6].indexOf(ki) < 0) return false;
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

const clone = <X>(o: X): X => JSON.parse(JSON.stringify(o)) as X;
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
const _armable = new Map<string, boolean>();
function armable(file: string, env: RealmEnv): boolean {
  const had = _armable.get(file);
  if (had !== undefined) return had;
  const F = env.fileOf(file);
  const ts = F ? F.data.turrets || [] : [];
  const ok = ts.length > 0 && ts.length <= 8 && ts.every((t) => t.turretType === 'regular' && !t.mountedTurretId && (visualOf(t) === 'bullet' || visualOf(t) === 'trap')) && ts.some(pieceFires);
  _armable.set(file, ok);
  return ok;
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
const offTopAuto = (t: PackPiece): boolean => plainAuto(t) && Math.hypot(Number(t.xOffset) || 0, Number(t.yOffset) || 0) >= 0.1;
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
function armWith(d: PackData, gun: PackFile, only: ((t: PackPiece) => boolean) | null = null): boolean {
  const gs = (gun.data.turrets || []).filter((t) => t.turretType === 'regular');
  if (!gs.length) return false;
  const gp = gs.find((t) => t.id === gun.data.primaryTurretId) ?? gs[0];
  let n = 0;
  for (const t of d.turrets) {
    if (!plainAuto(t) || (only !== null && !only(t))) continue;
    const sub = t.autoSubTurrets as PackPiece[];
    const own = sub.find((u) => u.id === t.primarySubTurretId) ?? sub[0];
    const kd = Number(gp.bulletDamage) > 0 ? Number(own.bulletDamage) / Number(gp.bulletDamage) : 1;
    const kr = Number(gp.bps) > 0 ? Number(own.bps) / Number(gp.bps) : 1;
    const shots0 = shotsOf(sub), fire0 = fireOfSubs(sub);
    t.autoSubTurrets = gs.map((g, j) => {
      const c = clone(g);
      c.id = t.id + '~a' + j;
      if (Number.isFinite(kd) && Number(c.bulletDamage) !== 0) c.bulletDamage = Number(c.bulletDamage) * kd;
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
    }
    t.primarySubTurretId = t.id + '~a' + gs.indexOf(gp);
    n++;
  }
  return n > 0;
}

function leadGun(d: PackData, base: ReadonlySet<string>): string | null {
  const turns = (id: string) => (d.bodyLayers || []).some((l) => (l.turretIds || []).indexOf(id) >= 0 && (l.stationary === true || l.spinEnabled === true));
  const ok = d.turrets.filter((t) => !turns(t.id));
  const b = ok.find((t) => base.has(t.id));
  return (b ?? ok[0] ?? { id: null }).id ?? null;
}

export interface RealmBuilt { file: PackFile | null; error: string | null; }

interface StrongStep { data: PackData; count: { from: number; to: number } | null; }
const _strongMemo = new Map<string, (StrongStep | null)[]>();
const STRONG_MEMO_MAX = 256;
function strongSteps(base: string, n: number, env: RealmEnv): readonly (StrongStep | null)[] | null {
  const hook = REALM_HOOKS.stronger, B = env.fileOf(base);
  if (!hook || !B) return null;
  let L = _strongMemo.get(base);
  if (!L) { if (_strongMemo.size >= STRONG_MEMO_MAX) _strongMemo.clear(); L = []; _strongMemo.set(base, L); }
  while (L.length < n) {
    const s = L.length;
    if (s > 0 && L[s - 1] === null) { L.push(null); continue; }
    const cur = s === 0 ? B.data : (L[s - 1] as StrongStep).data;
    const par = realmArParent(base);
    const prev = s === 0 ? (par ? (env.fileOf(par)?.data ?? null) : null) : s === 1 ? B.data : (L[s - 2] as StrongStep).data;
    const r = hook(clone(cur), prev ? clone(prev) : null, s, SMALL_FIX.R1187V !== 0 ? B.data : null);
    L.push(r ? { data: r.data, count: r.count ?? null } : null);
  }
  return L;
}

const _designMemo = new Map<string, RealmBuilt>();
const DESIGN_MEMO_MAX = 500;
function design(key: string, env: RealmEnv): RealmBuilt { return drain(designGen(key, env)); }
function* designGen(key: string, env: RealmEnv): Generator<void, RealmBuilt, void> {
  const had = _designMemo.get(key);
  if (had) return had;
  const out = yield* designRawGen(key, env);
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
const _preMemo = new Map<string, PackData>();
const PRE_MEMO_MAX = 200;
function preKeep(key: string, d: PackData): void {
  if (_preMemo.size >= PRE_MEMO_MAX) { let drop = _preMemo.size >> 1; for (const k of _preMemo.keys()) { if (drop-- <= 0) break; _preMemo.delete(k); } }
  _preMemo.delete(key);
  _preMemo.set(key, d);
}
const _infoMemo = new Map<string, readonly RoundGroupInfo[]>();
const INFO_MEMO_MAX = 20000;
function infoRow(k0: string, mods: number): number { return realmRow(k0) + Math.max(0, mods - 1); }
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
const STRONGER_COPY = /~s[0-9]+$/;
function designRaw(key: string, env: RealmEnv): RealmBuilt { return drain(designRawGen(key, env)); }
function* designRawGen(key: string, env: RealmEnv): Generator<void, RealmBuilt, void> {
  const p = parse(key);
  if (!p) return { file: null, error: 'no realm key ' + key };
  const g = p.g;
  const n = _tankRow.get(p.base) as number;
  const B = env.fileOf(p.base);
  if (!B) return { file: null, error: 'no base file ' + p.base };
  let T0: PackFile | null = null;
  if (g.mods.length > 0 && REALM_HOOKS.roundApply) {
    if (REALM_HOOKS.roundPrep) yield* REALM_HOOKS.roundPrep(env);
    const last = g.mods[g.mods.length - 1];
    const pre = _preMemo.get(keyOf({ ...g, atoms: g.atoms.slice(), mods: g.mods.slice(0, -1) }));
    if (pre) {
      const r = REALM_HOOKS.roundApply(pre, last, env);
      if (!r) return { file: null, error: 'round mod ' + last + ' cannot be made' };
      T0 = { ...B, data: r };
    }
  }
  if (T0 === null) {
    T0 = clone(B);
    if (g.strong > 0) {
      if (!REALM_HOOKS.stronger) return { file: null, error: 'no stronger rule' };
      if (realmArChildren(p.base).length > 0) return { file: null, error: 'a stronger step only past a line\'s end' };
      for (let s = 1; s < g.strong; s++) { strongSteps(p.base, s, env); yield; }
      const L = strongSteps(p.base, g.strong, env);
      if (!L) return { file: null, error: 'no stronger rule' };
      for (let s = 0; s < g.strong; s++) if (!L[s]) return { file: null, error: 'no stronger step ' + (s + 1) };
      T0.data = clone((L[g.strong - 1] as StrongStep).data);
    }
    yield;
    let d = T0.data;
    const baseIds = new Set<string>(d.turrets.map((t) => t.id));
    const groups = new Map<string, Set<string>>();
    const added: PackPiece[] = [];
    const ba = T.tanks[n][3], own = T.tanks[n][5];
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
      const set = new Set<string>();
      for (const id of ids) {
        const piece = (D.data.turrets || []).find((t) => t.id === id);
        if (!piece) return { file: null, error: 'no piece ' + id + ' in ' + donor };
        const q = JSON.parse(replaceAllText(JSON.stringify(piece), '"' + donor + '__', '"NEWKEY__' + SLOT_LETTER[k] + '-' + donor + '-')) as PackPiece;
        d.turrets.push(q); added.push(q); set.add(q.id);
      }
      groups.set(SLOT_NAME[k], set);
      if (D.data.globalMaxAliveEnabled && !d.globalMaxAliveEnabled) { d.globalMaxAliveEnabled = true; d.globalMaxAlive = D.data.globalMaxAlive; }
    }
    const top = ba[2] < 0 ? groups.get('centre') ?? null : null;
    const isTop = (t: PackPiece): boolean => top !== null && top.has(t.id);
    const besideTop = (): boolean => top !== null && d.turrets.some((t) => plainAuto(t) && !isTop(t));
    if (g.top !== null) {
      const G = env.fileOf(g.top);
      if (!G || !armable(g.top, env) || !besideTop() || !oneBarrelTop(g.atoms[2], env) || !armWith(d, G, isTop)) return { file: null, error: 'cannot top with ' + g.top };
    }
    if (added.length) {
      underTheGuns(d, added);
      const topAutos = top !== null && _pred[g.atoms[2]] === 0 && d.turrets.some((t) => isTop(t) && t.turretType === 'auto');
      const before = topAutos ? clone(d) : null;
      let look = realmLookFix(d, groups);
      yield;
      const onTop = (pair: [string, string] | null): boolean => top !== null && pair !== null && (top.has(pair[0]) || top.has(pair[1]));
      if (!look.ok && before !== null && onTop(look.pair)) {
        for (const k of TOP_FIT) {
          yield;
          const d2 = clone(before);
          for (const t of d2.turrets) if (isTop(t) && t.turretType === 'auto') t.autoCircleSize = (typeof t.autoCircleSize === 'number' ? t.autoCircleSize : 25) * k;
          const l2 = realmLookFix(d2, groups);
          if (l2.ok) { d = d2; T0.data = d2; look = l2; break; }
          if (!onTop(l2.pair)) break;
        }
      }
      if (!look.ok) return { file: null, error: 'look: ' + look.why };
    }
    if (!d.primaryTurretId) d.primaryTurretId = leadGun(d, baseIds);
    yield;
    if (g.arm !== null) {
      const G = env.fileOf(g.arm);
      const others = besideTop() ? (t: PackPiece): boolean => !isTop(t) : null;
      const offTop = SMALL_FIX.R1187M !== 0 && d.turrets.some((t) => offTopAuto(t) && (others === null || others(t)));
      if (!G || !armable(g.arm, env) || (offTop && !forwardGun(g.arm, env)) || !armWith(d, G, others)) return { file: null, error: 'cannot arm with ' + g.arm };
    }
    yield;
    if (g.mods.length > 0 && REALM_HOOKS.roundPrep) yield* REALM_HOOKS.roundPrep(env);
    let dd: PackData = d;
    for (const m of g.mods) {
      const hook = REALM_HOOKS.roundApply;
      const r = hook ? hook(dd, m, env) : null;
      if (!r) return { file: null, error: 'round mod ' + m + ' cannot be made' };
      dd = r;
      yield;
    }
    T0.data = dd;
  }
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
  return { file: T2, error: null };
}

const tok = (s: string): string[] => s.split(' ').filter(Boolean);
const low = (s: string): string => s.toLowerCase();
function applyWord(name: string, kind: string, w: string): string | null {
  const t = tok(name);
  if (kind === 'W' && (' ' + low(name) + ' ').indexOf(' ' + low(w) + ' ') >= 0) return name;
  { const have = new Set(low(name).split(/[ -]/).filter(Boolean)); if (low(w).split(/[ -]/).filter(Boolean).some((x) => have.has(x))) return null; }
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
function strongerName(name: string, steps: number, count: { from: number; to: number } | null): string {
  if (count) {
    const dig = new RegExp('(^|[^0-9])' + count.from + '(?![0-9])');
    if (dig.test(name)) return name.replace(dig, (m, pre) => pre + count.to);
    const fw = NUMBER_WORDS[count.from - 1], tw = NUMBER_WORDS[count.to - 1];
    if (fw && tw && new RegExp('\\b' + fw + '\\b').test(name)) return name.replace(new RegExp('\\b' + fw + '\\b'), tw);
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
  yield* infoGen(k0, infoRow(k0, p.g.mods.length), env);
}
function realmNameRaw(key: string, env: RealmEnv): string {
  const had = _rawMemo.get(key);
  if (had !== undefined) return had;
  const name = realmWords(key, env);
  if (_rawMemo.size > 20000) _rawMemo.clear();
  _rawMemo.set(key, name);
  return name;
}
function realmWords(key: string, env: RealmEnv, old = false): string {
  const p = parse(key);
  if (!p) return '';
  const B = env.fileOf(p.base);
  let name = B ? B.name : p.base;
  if (realmIsKey(key)) return name;
  const g = p.g, ba = T.tanks[_tankRow.get(p.base) as number][3];
  let topLead: string | null = null;
  for (const k of INNER_FIRST) {
    if (g.atoms[k] === ba[k] || g.atoms[k] < 0) continue;
    const words = T.atoms[g.atoms[k]][9];
    if (k === 2 && ba[2] < 0 && (T.atoms[g.atoms[k]][8] & 5) === 4 && besideAutos(p, env)) {
      const autoP = words.find(([kind, w]) => kind === 'P' && /auto-$/i.test(w));
      const r = autoP ? applyWord(name, 'P', autoP[1]) : null;
      if (r !== null && r !== name) name = r;
      else topLead = autoP ? autoP[1].slice(0, -'Auto-'.length).trim() : '';
      continue;
    }
    let done = false;
    for (const [kind, w] of words) { const r = applyWord(name, kind, w); if (r !== null && r !== name) { name = r; done = true; break; } }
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
    const L = B ? strongSteps(p.base, g.strong, env) : null;
    if (L) {
      let first: number | null = null, last: number | null = null;
      for (let s = 0; s < g.strong; s++) {
        const r = L[s];
        if (!r) break;
        if (r.count) { if (first === null) first = r.count.from; last = r.count.to; }
      }
      if (first !== null && last !== null) count = { from: first, to: last };
    }
    name = strongerName(name, g.strong, count);
  }
  if (g.arm !== null) { const G = env.fileOf(g.arm); if (G) name = G.name + ' ' + name; }
  if (topLead !== null || g.top !== null) {
    const G = g.top !== null ? env.fileOf(g.top) : null;
    const core = g.top !== null ? (G ? G.name : g.top) + '-' + TOP_WORD : TOP_WORD;
    const lead = topLead ?? '';
    name = (lead !== '' ? lead + (g.top !== null ? ' ' : '-') : '') + core + ' ' + name;
  }
  if (g.mods.length && REALM_HOOKS.roundWords && SMALL_FIX.R1187R !== 0 && !old) {
    const k0 = keyOf({ ...g, atoms: g.atoms.slice(), mods: [] });
    const r = infoRow(k0, g.mods.length);
    const info = _infoMemo.get(k0 + '@' + r) ?? drain(infoGen(k0, r, env));
    const ws = REALM_HOOKS.roundWords(g.mods, env, { info, name }).filter((w) => w !== '');
    const wm = ws.length && env.nameTaken(ws.join(' ') + ' ' + name) ? REALM_HOOKS.roundWords(g.mods, env, { info, name, mark: true }).filter((w) => w !== '') : ws;
    if (wm.length) name = wm.join(' ') + ' ' + name;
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
export function realmBuildFrom(key: string, b: RealmBuilt, env: RealmEnv): RealmBuilt {
  if (!b.file) return b;
  const f = clone(b.file);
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
export function realmRow(key: string): number {
  const p = parse(key);
  if (!p) return 0;
  if (realmIsKey(key)) return realmArRow(p.base);
  const had = _rowMemo.get(key);
  if (had !== undefined) return had;
  const chain: string[] = [];
  let k: string | null = key, top = 0;
  while (k !== null && chain.length < 400) {
    if (realmIsKey(k)) { top = realmArRow(k.slice(REALM_IS_HEAD.length)); break; }
    const m = _rowMemo.get(k);
    if (m !== undefined) { top = m; break; }
    if (chain.indexOf(k) >= 0) break;
    chain.push(k);
    k = realmParent(k);
  }
  if (_rowMemo.size > 50000) _rowMemo.clear();
  for (let i = chain.length - 1, r = top + 1; i >= 0; i--, r++) _rowMemo.set(chain[i], r);
  return _rowMemo.get(key) ?? 0;
}
const _rowMemo = new Map<string, number>();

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
  for (const m of p.g.mods) for (const r of D.roundSegs) if (m.startsWith(r)) return true;
  return false;
}

const _kidsMemo = new Map<string, string[]>();
export function realmChildren(key: string, env: RealmEnv, already = 0): readonly string[] {
  const had = _kidsMemo.get(key);
  if (had) return had;
  try { return drain(listGen(key, env, already)); } finally { _listGens.delete(key); }
}
const _listGens = new Map<string, Generator<void, readonly string[], void>>();
function listGen(key: string, env: RealmEnv, already: number): Generator<void, readonly string[], void> {
  let gen = _listGens.get(key);
  if (gen === undefined) { gen = kidsGen(key, env, already); _listGens.set(key, gen); }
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

function* kidsGen(key: string, env: RealmEnv, already: number): Generator<void, readonly string[], void> {
  const had = _kidsMemo.get(key);
  if (had) return had;
  const out: string[] = [];
  const p = parse(key);
  if (!p) return out;
  const g = p.g;
  if ((realmPartFlags(key) & 5) === 5) { _kidsMemo.set(key, out); return out; }
  const room = REALM_MAX_UPGRADES - already;
  const seen = new Set<string>([key]);
  const isArKid = new Set<string>();
  if (realmIsKey(key)) for (const c of realmArChildren(p.base)) isArKid.add(REALM_IS_HEAD + c);
  const names = new Set<string>([realmNameRaw(key, env).toLowerCase()]);
  const oldNameOf = (k: string): string => (SMALL_FIX.R1187R !== 0 && (parse(k)?.g.mods.length ?? 0) > 0 ? realmWords(k, env, true) : realmNameRaw(k, env)).toLowerCase();
  const plains = new Set<string>([oldNameOf(key)]);
  const late: Array<[string, string]> = [];
  yield;
  let feels: RealmFeel[] | null = null;
  const feelsNow = function* (): Generator<void, RealmFeel[], void> {
    if (feels) return feels;
    const fs: RealmFeel[] = [];
    const own = realmIsKey(key) ? env.fileOf(p.base) : (yield* designGen(key, env)).file;
    if (own) fs.push(feelOf(own.data));
    if (realmIsKey(key)) for (const c of realmArChildren(p.base)) { const F = env.fileOf(c); if (F) fs.push(feelOf(F.data)); }
    feels = fs;
    return fs;
  };
  const tryKey = function* (k: string, step: string, held = false): Generator<void, void, void> {
    if (out.length >= room || seen.has(k) || isArKid.has(k)) return;
    seen.add(k);
    if (disliked(k, step, env)) return;
    if (realmIsKey(k)) return;
    const nm = realmNameRaw(k, env).toLowerCase();
    if (nm === '' || names.has(nm) || env.nameTaken(nm)) return;
    const was = held ? nm : oldNameOf(k);
    if (!held && (plains.has(was) || env.nameTaken(was))) { seen.delete(k); late.push([k, step]); return; }
    const b = yield* designGen(k, env);
    if (!b.file) return;
    const f = feelOf(b.file.data), fs = yield* feelsNow();
    if (fs.some((x) => feelSame(f, x))) return;
    fs.push(f);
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
    const out = yield* REALM_HOOKS.roundCarryGen(fromD, toD, g.mods, env, realmRow(k0), p0 ? p0.base : p.base, check, keep);
    if (out !== null) yield* infoGen(k0, infoRow(k0, out.length), env);
    return out;
  };
  const shapeKid = function* (atoms: number[], step: string, ident = g.ident): Generator<void, void, void> {
    if (!shapeOk(ident, atoms)) return;
    const mods = yield* modsOnGen({ ident, atoms, strong: g.strong, arm: g.arm, top: g.top, mods: [] }, step === 'evolve');
    if (mods === null) return;
    yield* tryKey(keyOf({ ident, atoms, strong: g.strong, arm: g.arm, top: g.top, mods }), step);
  };
  if (isRealmKey(key)) {
    const ba = T.tanks[_tankRow.get(p.base) as number][3];
    for (const c of realmArChildren(p.base)) {
      const m = _tankRow.get(c);
      if (m === undefined) continue;
      const ca = T.tanks[m][3].slice();
      let ok = true;
      for (let k = 0; k < 4 && ok; k++) {
        if (g.atoms[k] === ba[k]) continue;
        if (ca[k] >= 0 && ca[k] !== g.atoms[k]) { ok = false; break; }
        ca[k] = g.atoms[k];
      }
      if (ok) { yield* shapeKid(ca, 'evolve', T.tanks[m][1]); yield; }
    }
  }
  for (let k = 0; k < 4; k++) {
    const a = g.atoms[k];
    if (a < 0) continue;
    for (const b of _evo[a]) { const at = g.atoms.slice(); at[k] = b; yield* shapeKid(at, 'evolve'); yield; }
  }
  if (REALM_HOOKS.stronger && g.arm === null && g.strong < 9 && realmArChildren(p.base).length === 0) {
    const mods = yield* modsOnGen({ ...g, atoms: g.atoms.slice(), strong: g.strong + 1, mods: [] }, false);
    if (mods !== null) yield* tryKey(keyOf({ ...g, atoms: g.atoms.slice(), strong: g.strong + 1, mods }), 'stronger');
  }
  yield;
  if (g.mods.length === 0) {
    const cur = realmIsKey(key) ? env.fileOf(p.base) : (yield* designGen(key, env)).file;
    if (cur && (cur.data.turrets || []).some(plainAuto)) {
      const offTop = (cur.data.turrets || []).some(offTopAuto);
      for (const f of realmArChildren(g.arm ?? AR_ROOT)) { if (armable(f, env) && (!offTop || forwardGun(f, env))) yield* tryKey(keyOf({ ...g, atoms: g.atoms.slice(), arm: f, mods: [] }), 'arm'); yield; }
    }
  }
  if (g.mods.length === 0 && isRealmKey(key) && g.atoms[2] >= 0 && T.tanks[_tankRow.get(p.base) as number][3][2] < 0 && oneBarrelTop(g.atoms[2], env)) {
    const cur = (yield* designGen(key, env)).file;
    const onTop = (t: PackPiece): boolean => t.id.indexOf('__c-') >= 0;
    if (cur && cur.data.turrets.some((t) => plainAuto(t) && onTop(t)) && cur.data.turrets.some((t) => plainAuto(t) && !onTop(t))) {
      for (const f of realmArChildren(g.top ?? AR_ROOT)) { if (armable(f, env)) yield* tryKey(keyOf({ ...g, atoms: g.atoms.slice(), top: f, mods: [] }), 'top'); yield; }
    }
  }
  if (REALM_HOOKS.roundSteps) {
    const cur = realmIsKey(key) ? env.fileOf(p.base) : (yield* designGen(key, env)).file;
    if (cur && !realmIsKey(key) && !_preMemo.has(key)) yield* designRawGen(key, env);
    yield;
    if (cur) {
      const segs = REALM_HOOKS.roundStepsGen ? yield* REALM_HOOKS.roundStepsGen(cur.data, g.mods, env, realmRow(key), p.base) : REALM_HOOKS.roundSteps(cur.data, g.mods, env, realmRow(key), p.base);
      yield;
      if (SMALL_FIX.R1187R !== 0 && segs.length > 0) {
        const k0 = keyOf({ ...g, atoms: g.atoms.slice(), mods: [] });
        if (g.mods.length === 0) infoKeep(k0, realmRow(key), cur.data, segs, env);
        else yield* infoGen(k0, infoRow(k0, g.mods.length + 1), env);
      }
      for (const seg of segs) { yield* tryKey(keyOf({ ...g, atoms: g.atoms.slice(), mods: REALM_HOOKS.roundInsert ? REALM_HOOKS.roundInsert(g.mods, seg) : g.mods.concat([seg]) }), 'rounds'); yield; }
    }
  }
  if (g.mods.length === 0) {
    for (const k of [0, 1, 3, 2]) {
      if (g.atoms[k] >= 0) continue;
      let roots = _rootsOfSlot[k];
      if (k === 2) {
        const cur = realmIsKey(key) ? env.fileOf(p.base) : (yield* designGen(key, env)).file;
        if (cur && (cur.data.turrets || []).some(plainAuto)) roots = roots.filter((a) => oneBarrelTop(a, env)).concat(roots.filter((a) => !oneBarrelTop(a, env)));
      }
      for (const a of roots) { const at = g.atoms.slice(); at[k] = a; yield* shapeKid(at, 'add'); yield; }
    }
  }
  for (const [k, step] of late) { yield* tryKey(k, step, true); yield; }
  const lateAt = late.length;
  if (g.mods.length > 0 && SMALL_FIX.R1187B !== 0 && T.tanks[_tankRow.get(p.base) as number][3][2] < 0) {
    const cur = (yield* designGen(key, env)).file;
    const autos = !!cur && cur.data.turrets.some(plainAuto);
    if (g.atoms[2] < 0) {
      let roots = _rootsOfSlot[2];
      if (autos) roots = roots.filter((a) => oneBarrelTop(a, env)).concat(roots.filter((a) => !oneBarrelTop(a, env)));
      for (const a of roots) { if (out.length >= room) break; const at = g.atoms.slice(); at[2] = a; yield* shapeKid(at, 'add'); yield; }
    } else if (cur && autos) {
      const onTop = (t: PackPiece): boolean => t.id.indexOf('__c-') >= 0;
      const beside = cur.data.turrets.some((t) => plainAuto(t) && !onTop(t));
      const stepTo = function* (g2: Genome, step: string): Generator<void, void, void> {
        if (out.length >= room) return;
        const mods = yield* modsOnGen(g2, false);
        if (mods !== null) yield* tryKey(keyOf({ ...g2, mods }), step);
      };
      if (beside && oneBarrelTop(g.atoms[2], env) && cur.data.turrets.some((t) => plainAuto(t) && onTop(t))) {
        for (const f of realmArChildren(g.top ?? AR_ROOT)) { if (armable(f, env)) yield* stepTo({ ...g, atoms: g.atoms.slice(), top: f, mods: [] }, 'top'); yield; }
      } else if (!beside && g.top === null) {
        const offTop = cur.data.turrets.some(offTopAuto);
        for (const f of realmArChildren(g.arm ?? AR_ROOT)) { if (armable(f, env) && (!offTop || forwardGun(f, env))) yield* stepTo({ ...g, atoms: g.atoms.slice(), arm: f, mods: [] }, 'arm'); yield; }
      }
    }
  }
  for (let i = lateAt; i < late.length; i++) { yield* tryKey(late[i][0], late[i][1], true); yield; }
  if (_knownGood.size > KNOWN_GOOD_MAX) _knownGood.clear();
  for (const k of out) _knownGood.add(k);
  if (_kidsMemo.size > 4000) _kidsMemo.clear();
  _kidsMemo.set(key, out);
  return out;
}

export function realmParent(key: string): string | null {
  const p = parse(key);
  if (!p || !isRealmKey(key)) return null;
  const g = p.g;
  if (g.mods.length) return keyOf({ ...g, atoms: g.atoms.slice(), mods: g.mods.slice(0, -1) });
  if (g.top !== null) { const up = realmArParent(g.top); return keyOf({ ...g, atoms: g.atoms.slice(), top: up === null || up === AR_ROOT ? null : up }); }
  if (g.arm !== null) { const up = realmArParent(g.arm); return keyOf({ ...g, atoms: g.atoms.slice(), arm: up === null || up === AR_ROOT ? null : up }); }
  if (g.strong > 0) return keyOf({ ...g, atoms: g.atoms.slice(), strong: g.strong - 1 });
  const ba = T.tanks[_tankRow.get(p.base) as number][3];
  let best = -1, bestD = -1;
  for (let k = 0; k < 4; k++) if (g.atoms[k] !== ba[k] && g.atoms[k] >= 0 && T.atoms[g.atoms[k]][1] > bestD) { best = k; bestD = T.atoms[g.atoms[k]][1]; }
  if (best >= 0) {
    const at = g.atoms.slice(), a = at[best];
    let back = ba[best];
    for (let x = 0; x < _evo.length; x++) if (_evo[x].indexOf(a) >= 0 && shapeOk(g.ident, (() => { const t = at.slice(); t[best] = x; return t; })())) { back = x; break; }
    at[best] = back;
    return keyOf({ ...g, atoms: at });
  }
  return REALM_IS_HEAD + p.base;
}

export function realmForget(): void { _infoMemo.clear(); _rowMemo.clear(); _parseMemo.clear(); _designMemo.clear(); _nameMemo.clear(); _rawMemo.clear(); _kidsMemo.clear(); _armable.clear(); _forward.clear(); _strongMemo.clear(); _preMemo.clear(); _oneBarrel.clear(); _baseAutos.clear(); _warmQ = []; _warmAt = 0; _warmCur = null; _knownGood.clear(); _listGens.clear(); }

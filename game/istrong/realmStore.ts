import type { ExportFile, LibraryItem } from '../../types';
import { realmBuild, realmCheck, realmName, realmNameGen, realmChildren, realmRow, realmParent, realmIsKey, realmArParent, realmArRoot, realmArChildren, realmOwns, REALM_IS_HEAD, REALM_KEY_HEAD, REALM_SOURCE, realmWarmQueue, realmWarmBusy, realmWarmStep, realmListStep, realmListMade, realmDesignGen, realmBuildFrom, realmKnowGood, realmCheckReady, REALM_MAX_UPGRADES } from './realm';
import type { RealmEnv } from './realm';
import type { PackFile } from './packBuild';
import { PACK_TANK_CATEGORY, PACK_BOSS_CATEGORY } from './packBuild';
import type { RealmSource } from './realmTypes';
import { bossRealmFamilies, bossRealmRoots, bossRealmChildren, buildBossRealm, bossRealmName, bossRealmTier, bossRealmBase, bossRealmIsBase, bossWarmGen } from './realmBosses';
import { REALM_BOSSES_ROOT, REALM_BOSS_CARD_HEAD, REALM_BOSS_HEAD } from './realmPages';
import { ISTRONG_PACK, ISTRONG_REALM } from './packSwitch';
import { REALM_WIRED } from './realmWire';
import { setRealmFinder } from '../tankByName';
import { SMALL_FIX } from '../smallFixSwitch';
export const REALM_HOOKS_SET = REALM_WIRED;

export const REALM_ON = ISTRONG_PACK.ON !== 0 && ISTRONG_REALM.ON !== 0;

export interface RealmEntry { tier: number; upgrades: string[]; layoutTier?: number; }

let _lib: () => readonly LibraryItem[] = () => [];
let _validate: ((json: unknown) => ExportFile | null) | null = null;
export function realmUseLibrary(lib: () => readonly LibraryItem[] | undefined): void { _lib = () => lib() ?? []; }
export function realmUseValidator(v: (json: unknown) => ExportFile | null): void { _validate = v; }

const TANK_ID_HEAD = 'data-data/Tanks/';
const GAME_ID_HEAD = 'data-data/';
let _posOf: readonly LibraryItem[] | null = null;
let _posLen = -1;
const _pos = new Map<string, number>();
const _names = new Set<string>();
function index(lib: readonly LibraryItem[]): void {
  _pos.clear(); _names.clear();
  for (let i = 0; i < lib.length; i++) {
    const it = lib[i];
    if (!it || !it.fileData || it.fileData.type !== 'Tank') continue;
    const id = it.id;
    if (typeof it.name === 'string' && (SMALL_FIX.R1187U === 0 || (typeof id === 'string' && id.startsWith(GAME_ID_HEAD)))) _names.add(it.name.toLowerCase());
    if (typeof id !== 'string' || !id.startsWith(TANK_ID_HEAD) || !id.endsWith('.json')) continue;
    const key = id.slice(TANK_ID_HEAD.length, -5);
    if (key.indexOf('/') >= 0 || _pos.has(key)) continue;
    _pos.set(key, i);
  }
  _posOf = lib; _posLen = lib.length;
}
const ENV: RealmEnv = {
  fileOf(key: string): PackFile | null {
    const lib = _lib();
    if (lib !== _posOf || lib.length !== _posLen) index(lib);
    for (let pass = 0; pass < 2; pass++) {
      const at = _pos.get(key);
      if (at === undefined) return null;
      const row = lib[at];
      if (row && row.id === TANK_ID_HEAD + key + '.json') return row.fileData && row.fileData.type === 'Tank' ? (row.fileData as unknown as PackFile) : null;
      if (pass === 0) index(lib);
    }
    return null;
  },
  nameTaken(name: string): boolean {
    const lib = _lib();
    if (lib !== _posOf || lib.length !== _posLen) index(lib);
    return _names.has(name.toLowerCase());
  },
};
export function realmEnv(): RealmEnv { return ENV; }

let _arAll: string[] | null = null;
let _arTier: Map<string, number> | null = null;
function arTierOf(key: string): number {
  if (_arTier === null) {
    const t = new Map<string, number>([[realmArRoot(), 0]]);
    const order = [realmArRoot()];
    for (let i = 0; i < order.length; i++) for (const c of realmArChildren(order[i])) if (!t.has(c)) { t.set(c, (t.get(order[i]) as number) + 1); order.push(c); }
    _arTier = t;
  }
  return _arTier.get(key) ?? -1;
}
const SRC: RealmSource = {
  fileOf: (key: string) => ENV.fileOf(key),
  arChildren: (key: string) => realmArChildren(key),
  arParent: (key: string) => realmArParent(key),
  arTier: (key: string) => arTierOf(key),
  arAll: () => {
    if (_arAll === null) {
      const need = new Map<string, number>();
      const seen: string[] = [realmArRoot()];
      const has = new Set<string>(seen);
      for (let i = 0; i < seen.length; i++) for (const c of realmArChildren(seen[i])) { need.set(c, (need.get(c) ?? 0) + 1); if (!has.has(c)) { has.add(c); seen.push(c); } }
      const out: string[] = [];
      const ready: string[] = [realmArRoot()];
      while (ready.length) {
        const k = ready.shift() as string;
        out.push(k);
        for (const c of realmArChildren(k)) { const n = (need.get(c) ?? 1) - 1; need.set(c, n); if (n === 0) ready.push(c); }
      }
      for (const k of seen) if (out.indexOf(k) < 0) out.push(k);
      _arAll = out;
    }
    return _arAll;
  },
};
export function realmBossSource(): RealmSource { return SRC; }

const _cardFamily = new Map<string, string>();
for (const f of bossRealmFamilies()) _cardFamily.set(REALM_BOSS_CARD_HEAD + f.family, f.family);
function realmRowKey(key: string): boolean {
  if (typeof key !== 'string') return false;
  const c = key.charCodeAt(0);
  return (c === 105 && key.startsWith(REALM_KEY_HEAD)) || (c === 114 && key.startsWith(REALM_BOSS_HEAD));
}
export function realmAsks(key: string): boolean {
  const c = key.charCodeAt(0);
  if (c === 105) return realmOwns(key);
  if (c === 114) return key.startsWith(REALM_BOSS_HEAD);
  if (c === 109) return _cardFamily.has(key);
  return false;
}

type RowBuilt = { file: PackFile | null; error: string | null };
interface RowState { key: string; built: boolean; fill: (b: RowBuilt) => unknown; used: number; value: unknown; unbuild: () => void; }
const _rowState = new WeakMap<object, RowState>();
const _rows = new Map<string, LibraryItem | null>();
const _built = new Set<RowState>();
let BUILT_MAX = 1200;
let _useClock = 0;
export function realmBuiltMax(n?: number): number { if (n !== undefined && n >= 1) BUILT_MAX = n; return BUILT_MAX; }
export function realmBuiltCount(): number { return _built.size; }
function keepBuilt(st: RowState): void {
  _built.delete(st); _built.add(st);
  if (SMALL_FIX.R1187W === 0) return;
  while (_built.size > BUILT_MAX) {
    let old: RowState | null = null;
    for (const s of _built) if (s !== st && (old === null || s.used < old.used)) old = s;
    if (old === null) return;
    _built.delete(old);
    old.unbuild();
  }
}
function lazyRow(key: string, name: string, category: string, build: () => RowBuilt): LibraryItem {
  const fd: Record<string, unknown> = { version: '1.0.0', type: 'Tank', name, timestamp: 0, category };
  const st: RowState = { key, built: false, fill, used: ++_useClock, value: undefined, unbuild };
  function settle(v: unknown, mine: boolean): void {
    st.built = true;
    st.value = mine ? v : undefined;
    Object.defineProperty(fd, 'data', { value: v, writable: true, enumerable: true, configurable: true });
    if (mine) keepBuilt(st); else _built.delete(st);
  }
  function fill(b: RowBuilt): unknown {
    const f = b.file ? (_validate ? _validate(b.file) : (b.file as unknown as ExportFile)) : null;
    if (!f || f.type !== 'Tank') throw new Error('[iStrong realm] ' + key + ' cannot be built: ' + (b.error ?? 'the data load refuses the built tank'));
    fd.version = f.version; fd.name = f.name; fd.category = f.category;
    settle(f.data, true);
    aheadOf(f.data);
    return f.data;
  }
  function lazy(): void {
    Object.defineProperty(fd, 'data', {
      enumerable: true, configurable: true,
      get() { return fill(build()); },
      set(v) { settle(v, false); },
    });
  }
  function unbuild(): void {
    if (fd.data !== st.value) { st.value = undefined; return; }
    st.built = false; st.value = undefined; lazy();
  }
  lazy();
  _rowState.set(fd, st);
  return { id: 'data-data/iStrong/realm/' + key + '.json', name, fileData: fd as unknown as ExportFile, loadedAt: 0, source: 'data-library' };
}
const BOSS_NUMBERS = ['II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
function bossName(key: string): string {
  const n = bossRealmName(key, SRC);
  if (n === '' || !ENV.nameTaken(n)) return n;
  const base = bossRealmBase(key, SRC);
  if (base !== null && ENV.fileOf(base)?.name === n && (bossRealmTier(key) === 0 || (SMALL_FIX.R1187C !== 0 && bossRealmIsBase(key, SRC)))) return n;
  for (const r of BOSS_NUMBERS) if (!ENV.nameTaken(n + ' ' + r)) return n + ' ' + r;
  return n;
}
export function realmRowOf(key: string): LibraryItem | null {
  const had = _rows.get(key);
  if (had !== undefined) {
    if (had !== null) { const st = _rowState.get(had.fileData); if (st !== undefined) st.used = ++_useClock; }
    return had;
  }
  let row: LibraryItem | null = null;
  if (!REALM_ON || ENV.fileOf(realmArRoot()) === null) return null;
  if (key.startsWith(REALM_KEY_HEAD)) {
    if (realmCheck(key, ENV)) row = lazyRow(key, realmName(key, ENV), PACK_TANK_CATEGORY, () => realmBuild(key, ENV));
  } else if (key.startsWith(REALM_BOSS_HEAD)) {
    const name = bossName(key);
    if (name !== '') row = lazyRow(key, name, PACK_BOSS_CATEGORY, () => {
      const f = buildBossRealm(key, SRC);
      if (!f) return { file: null, error: 'the bosses\' rules refuse it' };
      const c = JSON.parse(JSON.stringify(f)) as PackFile;
      c.source = REALM_SOURCE;
      if (SMALL_FIX.R1187C !== 0) c.name = name;
      return { file: c, error: null };
    });
  } else return null;
  _rows.set(key, row);
  return row;
}
if (REALM_ON) setRealmFinder((w: string): LibraryItem | null => (realmRowKey(w) ? realmRowOf(w) : null));

export function realmRowUnbuilt(row: unknown): boolean {
  const fd = row && typeof row === 'object' ? (row as { fileData?: unknown }).fileData : undefined;
  const st = fd && typeof fd === 'object' ? _rowState.get(fd) : undefined;
  return st !== undefined && !st.built;
}

export function realmRowReady(key: string): boolean {
  if (!REALM_ON || !realmRowKey(key)) return true;
  const row = _rows.get(key);
  if (row === undefined) return ENV.fileOf(realmArRoot()) === null;
  return row === null || !realmRowUnbuilt(row);
}
function* rowGen(key: string): Generator<void, void, void> {
  if (ENV.fileOf(realmArRoot()) === null) return;
  let row = _rows.get(key);
  if (key.startsWith(REALM_KEY_HEAD)) {
    if (row === undefined) {
      if (!realmCheckReady(key)) {
        const d = yield* realmDesignGen(key, ENV);
        if (d.file !== null) realmKnowGood(key);
        yield;
      }
      yield* realmNameGen(key, ENV);
      row = realmRowOf(key);
      yield;
    }
    if (!row || !realmRowUnbuilt(row)) return;
    const b = yield* realmDesignGen(key, ENV);
    yield;
    const st = _rowState.get(row.fileData);
    if (st !== undefined && !st.built) st.fill(realmBuildFrom(key, b, ENV));
    return;
  }
  if (row === undefined) { yield* bossWarmGen(key, SRC); yield; row = realmRowOf(key); yield; }
  if (!row || !realmRowUnbuilt(row)) return;
  void row.fileData.data;
}
const _rowGens = new Map<string, Generator<void, void, void>>();
const ROW_GENS_MAX = 2000;
export function realmRowsStep(keys: readonly string[], ms: number): boolean {
  const end = performance.now() + ms;
  let ran = false;
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    if (realmRowReady(key)) continue;
    if (ran && performance.now() >= end) return false;
    let gen = _rowGens.get(key);
    if (gen === undefined) {
      if (_rowGens.size >= ROW_GENS_MAX) _rowGens.clear();
      gen = rowGen(key); _rowGens.set(key, gen);
    }
    for (;;) {
      ran = true;
      let done = true;
      try { done = gen.next().done === true; } catch (e) { _rowGens.delete(key); throw e; }
      if (done) { _rowGens.delete(key); break; }
      if (performance.now() >= end) return false;
    }
  }
  return true;
}

const _ahead: string[] = [];
const AHEAD_MAX = 256;
function aheadOf(d: unknown): void {
  if (SMALL_FIX.R1187A === 0) return;
  const ts = d && typeof d === 'object' ? (d as { turrets?: unknown }).turrets : undefined;
  if (!Array.isArray(ts)) return;
  for (const t of ts) {
    aheadOfBarrel(t);
    const subs = t && typeof t === 'object' ? (t as { autoSubTurrets?: unknown }).autoSubTurrets : undefined;
    if (Array.isArray(subs)) for (const u of subs) aheadOfBarrel(u);
  }
}
function aheadOfBarrel(t: unknown): void {
  const p = t && typeof t === 'object' ? (t as { projectileType?: unknown }).projectileType : undefined;
  if (!p || typeof p !== 'object') return;
  const one = (p as { tankAsProjectile?: unknown }).tankAsProjectile, cyc = (p as { tankAsProjectileCycle?: unknown }).tankAsProjectileCycle;
  if (typeof one === 'string') aheadKey(one);
  if (Array.isArray(cyc)) for (const w of cyc) if (typeof w === 'string') aheadKey(w);
}
function aheadKey(w: string): void {
  if (_ahead.length >= AHEAD_MAX || !realmRowKey(w) || _ahead.includes(w) || realmRowReady(w)) return;
  _ahead.push(w);
}
const _aheadOne: string[] = [''];
export function realmAheadStep(ms: number): void {
  if (_ahead.length === 0) return;
  const end = performance.now() + ms;
  while (_ahead.length > 0) {
    _aheadOne[0] = _ahead[0];
    let done = true;
    try { done = realmRowsStep(_aheadOne, end - performance.now()); }
    catch (e) { console.error('[iStrong realm] a tank spawned by its key cannot be built: ' + _aheadOne[0], e); }
    if (!done) return;
    _ahead.shift();
    if (performance.now() >= end) return;
  }
}
export function realmAheadCount(): number { return _ahead.length; }

export class RealmLibMap extends Map<string, LibraryItem> {
  get(key: string): LibraryItem | undefined {
    const v = super.get(key);
    if (v !== undefined || !realmRowKey(key)) return v;
    return realmRowOf(key) ?? undefined;
  }
  has(key: string): boolean {
    if (super.has(key)) return true;
    return realmRowKey(key) && realmRowOf(key) !== null;
  }
}
export function newLibMap(lib: () => readonly LibraryItem[] | undefined): Map<string, LibraryItem> {
  if (!REALM_ON) return new Map<string, LibraryItem>();
  realmUseLibrary(lib);
  return new RealmLibMap();
}
export function realmMapAgain<M extends Map<string, LibraryItem> | null>(map: M): M {
  if (REALM_ON && map !== null && !(map instanceof RealmLibMap)) Object.setPrototypeOf(map, RealmLibMap.prototype);
  return map;
}
export function realmAdopt(map: Map<string, LibraryItem> | null, lib: () => readonly LibraryItem[] | undefined): void {
  if (!REALM_ON) return;
  realmMapAgain(map);
  realmUseLibrary(lib);
}

interface Merge { own: RealmEntry[] | undefined; part: RealmEntry | null; out: RealmEntry[] | undefined; }
const _merged = new Map<string, Merge>();
const MERGED_MAX = 4000;
export function realmGroups(key: string, own: RealmEntry[] | undefined): RealmEntry[] | undefined {
  if (!REALM_ON || !realmAsks(key)) return own;
  const had = _merged.get(key);
  if (had !== undefined) return had.own === own || SMALL_FIX.R1187L === 0 ? had.out : joinOwn(key, had.part, own, realmOwns(key));
  if (!realmOwns(key)) return bossGroups(key, own);
  if (ENV.fileOf(realmIsKey(key) ? key.slice(REALM_IS_HEAD.length) : realmArRoot()) === null) return own;
  const kids = realmChildren(key, ENV, ownRoom(own));
  return joinOwn(key, kids.length ? { tier: 0, layoutTier: realmRow(key), upgrades: kids.slice() } : null, own, true);
}
function ownRoom(own: RealmEntry[] | undefined): number {
  if (SMALL_FIX.R1187L !== 0) return 0;
  let n = 0;
  if (own) for (const e of own) n += e.upgrades.length;
  return n;
}
function joinOwn(key: string, part: RealmEntry | null, own: RealmEntry[] | undefined, cut: boolean): RealmEntry[] | undefined {
  let out = own;
  if (part !== null) {
    let ups = part.upgrades;
    if (cut && SMALL_FIX.R1187L !== 0) {
      let n = 0;
      if (own) for (const e of own) n += e.upgrades.length;
      const room = Math.max(0, REALM_MAX_UPGRADES - n);
      if (ups.length > room) ups = ups.slice(0, room);
    }
    if (ups.length) out = [...(own ?? []), ups === part.upgrades ? part : { tier: part.tier, layoutTier: part.layoutTier, upgrades: ups }];
  }
  if (SMALL_FIX.R1187L !== 0 && _merged.size >= MERGED_MAX && !_merged.has(key)) _merged.clear();
  _merged.set(key, { own, part, out });
  return out;
}
export function realmGroupsReady(key: string): boolean {
  if (!REALM_ON || !realmAsks(key) || _merged.has(key)) return true;
  if (realmOwns(key)) return ENV.fileOf(realmIsKey(key) ? key.slice(REALM_IS_HEAD.length) : realmArRoot()) === null || realmListMade(key);
  return ENV.fileOf(realmArRoot()) === null;
}
const _groupGens = new Map<string, Generator<void, void, void> | null>();
export function realmGroupsStep(key: string, own: RealmEntry[] | undefined, ms: number): boolean {
  if (realmGroupsReady(key)) return true;
  if (realmOwns(key)) {
    if (!realmListStep(key, ENV, ownRoom(own), ms)) return false;
    realmGroups(key, own);
    return true;
  }
  if (key.startsWith(REALM_BOSS_HEAD)) {
    let gen = _groupGens.get(key);
    if (gen === undefined) { gen = bossWarmGen(key, SRC); _groupGens.set(key, gen); }
    if (gen !== null) {
      const end = performance.now() + ms;
      for (;;) {
        let done = true;
        try { done = gen.next().done === true; } catch (e) { _groupGens.delete(key); throw e; }
        if (done) { _groupGens.set(key, null); return false; }
        if (performance.now() >= end) return false;
      }
    }
  }
  _groupGens.delete(key);
  realmGroups(key, own);
  return true;
}

export function realmWarmLists(keys: readonly string[], ownOf: (key: string) => RealmEntry[] | undefined): void {
  const jobs: { key: string; already: number }[] = [];
  if (REALM_ON) for (const k of keys) {
    if (!realmAsks(k) || _merged.has(k) || !realmOwns(k)) continue;
    if (ENV.fileOf(realmIsKey(k) ? k.slice(REALM_IS_HEAD.length) : realmArRoot()) === null) continue;
    jobs.push({ key: k, already: ownRoom(ownOf(k)) });
  }
  realmWarmQueue(jobs, ENV);
}
export { realmWarmBusy, realmWarmStep };

const _bossUp = new Map<string, string>();
const _letterCard = new Map<string, string>();
function bossKidsRow(key: string): number { return _cardFamily.has(key) ? 2 : bossRow(key) + 1; }
function bossRow(key: string): number {
  let k = key;
  for (let n = 0; n < 400; n++) {
    if (_cardFamily.has(k)) return n + 1;
    const up = _bossUp.get(k);
    if (up === undefined) return n + Math.max(0, bossRealmTier(k)) + 2;
    k = up;
  }
  return Math.max(0, bossRealmTier(key)) + 2;
}
function cardsLearnt(card: string, kids: readonly string[]): void {
  for (const k of kids) {
    if (!_bossUp.has(k)) _bossUp.set(k, card);
    const at = k.indexOf('~', REALM_BOSS_HEAD.length);
    if (at > 0) { const L = k.slice(REALM_BOSS_HEAD.length, at); if (!_letterCard.has(L)) _letterCard.set(L, card); }
  }
}
function bossGroups(key: string, own: RealmEntry[] | undefined): RealmEntry[] | undefined {
  if (ENV.fileOf(realmArRoot()) === null) return own;
  const fam = _cardFamily.get(key);
  const kids = fam !== undefined ? bossRealmRoots(fam, SRC) : bossRealmChildren(key, SRC);
  if (fam !== undefined) cardsLearnt(key, kids);
  else for (const k of kids) if (!_bossUp.has(k)) _bossUp.set(k, key);
  return joinOwn(key, kids.length ? { tier: 0, layoutTier: bossKidsRow(key), upgrades: kids.slice() } : null, own, false);
}
function bossUp(key: string): string {
  const up = _bossUp.get(key);
  if (up !== undefined) return up;
  const at = key.indexOf('~', REALM_BOSS_HEAD.length);
  const L = at > 0 ? key.slice(REALM_BOSS_HEAD.length, at) : '';
  if (!_letterCard.has(L)) for (const [card, fam] of _cardFamily) if (ENV.fileOf(realmArRoot()) !== null) cardsLearnt(card, bossRealmRoots(fam, SRC));
  return _letterCard.get(L) ?? REALM_BOSSES_ROOT;
}

export const REALM_TREE_ROOT = REALM_IS_HEAD + realmArRoot();
export const REALM_BOSS_TREE_ROOT = REALM_BOSSES_ROOT;

let _focus: string | null = null;
const _pathNext = new Map<string, string>();
function focusPath(focus: string): Map<string, string> {
  if (focus === _focus) return _pathNext;
  _focus = focus; _pathNext.clear();
  let k: string | null = focus, below = '';
  for (let i = 0; k !== null && i < 64 && !_pathNext.has(k); i++) {
    _pathNext.set(k, below);
    below = k;
    if (k.startsWith(REALM_KEY_HEAD)) { k = realmParent(k); continue; }
    if (realmIsKey(k)) { const up = realmArParent(k.slice(REALM_IS_HEAD.length)); k = up === null ? null : REALM_IS_HEAD + up; continue; }
    if (k.startsWith(REALM_BOSS_HEAD)) { k = bossUp(k); continue; }
    if (_cardFamily.has(k)) { k = REALM_BOSSES_ROOT; continue; }
    k = null;
  }
  return _pathNext;
}
const _viewMemo = new Map<string, { list: RealmEntry[] | undefined; out: RealmEntry[] | undefined }>();
export function realmTreeGroups(key: string, focus: string, own: RealmEntry[] | undefined, full: () => RealmEntry[] | undefined): RealmEntry[] | undefined {
  if (!REALM_ON || !realmAsks(key)) return full();
  const path = focusPath(focus);
  const next = path.get(key);
  if (next === undefined) return realmRowKey(key) ? undefined : own;
  const list = full();
  if (next === '' || !realmRowKey(next)) return list;
  if (list) for (const e of list) if (e.upgrades.indexOf(next) >= 0) return list;
  const mk = key + '\u0000' + next;
  const had = _viewMemo.get(mk);
  if (had !== undefined && (had.list === list || SMALL_FIX.R1187L === 0)) return had.out;
  const out = [...(list ?? []), { tier: 0, layoutTier: realmOwns(key) ? realmRow(key) : bossKidsRow(key), upgrades: [next] }];
  if (_viewMemo.size > 200) _viewMemo.clear();
  _viewMemo.set(mk, { list, out });
  return out;
}

export function realmTreeGroupsNow(key: string, focus: string, own: RealmEntry[] | undefined, full: () => RealmEntry[] | undefined,
  want: (key: string) => void): RealmEntry[] | undefined {
  if (!REALM_ON || !realmAsks(key) || realmGroupsReady(key)) return realmTreeGroups(key, focus, own, full);
  const next = focusPath(focus).get(key);
  if (next === undefined) return realmRowKey(key) ? undefined : own;
  want(key);
  if (next === '' || !realmRowKey(next)) return own;
  if (own) for (const e of own) if (e.upgrades.indexOf(next) >= 0) return own;
  return [...(own ?? []), { tier: 0, layoutTier: realmOwns(key) ? realmRow(key) : bossKidsRow(key), upgrades: [next] }];
}

interface PageJob { lists: string[]; ownOf: (key: string) => RealmEntry[] | undefined; rows: string[]; done: () => void; at: number; }
const _pageJobs = new Map<string, PageJob>();
let _pageRaf = 0, _pageLast = 0;
const PAGE_FRAME_FRAC = 0.4, PAGE_MIN_MS = 0.5, PAGE_MAX_MS = 4;
export function realmPageWant(view: string, lists: readonly string[], ownOf: (key: string) => RealmEntry[] | undefined, rows: readonly string[], done: () => void): void {
  _pageJobs.set(view, { lists: lists.slice(), ownOf, rows: rows.slice(), done, at: 0 });
  if (_pageRaf === 0 && typeof requestAnimationFrame === 'function') { _pageLast = performance.now(); _pageRaf = requestAnimationFrame(pageFrame); }
}
export function realmPageDrop(view: string): void { _pageJobs.delete(view); }
function pageFrame(now: number): void {
  _pageRaf = 0;
  const dt = Math.min(50, Math.max(0, now - _pageLast));
  _pageLast = now;
  const end = performance.now() + Math.min(PAGE_MAX_MS, Math.max(PAGE_MIN_MS, dt * PAGE_FRAME_FRAC));
  const told: (() => void)[] = [];
  for (const [view, job] of _pageJobs) {
    if (performance.now() >= end) break;
    let left = false;
    while (job.at < job.lists.length) {
      const k = job.lists[job.at];
      if (!realmGroupsStep(k, job.ownOf(k), Math.max(0, end - performance.now()))) { left = true; break; }
      const g = realmGroups(k, job.ownOf(k));
      const cards: string[] = [];
      if (g) for (const e of g) for (const u of e.upgrades) if (realmRowKey(u)) cards.push(u);
      if (!realmRowsStep(cards, Math.max(0, end - performance.now()))) { left = true; break; }
      job.at++;
      if (performance.now() >= end) { left = true; break; }
    }
    if (!left && !realmRowsStep(job.rows, Math.max(0, end - performance.now()))) left = true;
    if (!left) { _pageJobs.delete(view); told.push(job.done); }
  }
  if (_pageJobs.size > 0) _pageRaf = requestAnimationFrame(pageFrame);
  for (const f of told) f();
}

export function realmStoreForget(): void { _rows.clear(); _merged.clear(); _focus = null; _pathNext.clear(); _viewMemo.clear(); _posOf = null; _posLen = -1; _bossUp.clear(); _letterCard.clear(); _arAll = null; _arTier = null; _rowGens.clear(); _groupGens.clear(); _pageJobs.clear(); _built.clear(); _ahead.length = 0; }

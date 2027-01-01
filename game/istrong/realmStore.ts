import type { ExportFile, LibraryItem } from '../../types';
import { realmBuild, realmCheck, realmName, realmNameGen, realmChildren, realmRow, realmParent, realmLineBack, realmIsKey, realmArParent, realmPageParent, realmArRoot, realmArChildren, realmArCounts, realmOwns, REALM_IS_HEAD, REALM_KEY_HEAD, REALM_SOURCE, realmWarmQueue, realmWarmBusy, realmWarmStep, realmListStep, realmListMade, realmDesignGen, realmBuildFromGen, realmKnowGood, realmCheckReady, REALM_MAX_UPGRADES } from './realm';
import type { RealmEnv } from './realm';
import { menuOrderGen } from './realmMenu';
import type { PackFile } from './packBuild';
import { PACK_TANK_CATEGORY, PACK_BOSS_CATEGORY } from './packBuild';
import type { RealmSource } from './realmTypes';
import { bossRealmFamilies, bossRealmParent, bossRealmRoots, bossRealmChildren, buildBossRealm, bossRealmName, bossRealmTier, bossRealmStep, bossRealmFamily, bossRealmBase, bossRealmIsBase, bossWarmGen, bossFitLook, bossRowWarmGen, bossFileTake, buildBossGen } from './realmBosses';
import { REALM_BOSSES_ROOT, REALM_BOSS_CARD_HEAD, REALM_BOSS_HEAD, REALM_OLD_DREADS } from './realmPages';
import { DREAD_KEY_HEAD, DREAD_CATEGORY, DREAD_BODY, buildDread, dreadName, dreadRoots, dreadChildren, dreadParent, dreadForget, dreadWarmGen } from './realmDreads';
import { ISTRONG_PACK, ISTRONG_REALM } from './packSwitch';
import { realmPaintOrder } from './realmDrawn';
import { REALM_WIRED, realmGunGroups, realmStepGroup, realmStepGuns } from './realmWire';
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
    for (let i = 0; i < order.length; i++) for (const c of realmArChildren(order[i])) if (!t.has(c) && realmArCounts(order[i], c)) { t.set(c, (t.get(order[i]) as number) + 1); order.push(c); }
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
export function realmBossBaseOf(key: string): string | null { return key.startsWith(REALM_BOSS_HEAD) ? bossRealmBase(key, SRC) : null; }

const _cardFamily = new Map<string, string>();
for (const f of bossRealmFamilies()) _cardFamily.set(REALM_BOSS_CARD_HEAD + f.family, f.family);
export const realmIsDread = (key: string): boolean => SMALL_FIX.R1331 !== 0 && key.startsWith(DREAD_KEY_HEAD);
function realmRowKey(key: string): boolean {
  if (typeof key !== 'string') return false;
  const c = key.charCodeAt(0);
  return (c === 105 && (key.startsWith(REALM_KEY_HEAD) || realmIsDread(key))) || (c === 114 && key.startsWith(REALM_BOSS_HEAD));
}
export function realmAsks(key: string): boolean {
  const c = key.charCodeAt(0);
  if (c === 105) return realmOwns(key) || realmIsDread(key);
  if (c === 114) return key.startsWith(REALM_BOSS_HEAD);
  if (c === 109) return _cardFamily.has(key) || (key === REALM_OLD_DREADS && SMALL_FIX.R1331 !== 0);
  return false;
}

type RowBuilt = { file: PackFile | null; error: string | null };
interface RowState { key: string; built: boolean; fill: (b: RowBuilt) => unknown; used: number; value: unknown; unbuild: () => void; guns: readonly (readonly string[])[] | null; }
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
  if (SMALL_FIX.G1466 !== 0) {
    st.used = ++_useClock;
    while (_built.size > BUILT_MAX) {
      let old: RowState | null = null;
      for (const s of _built) if (s !== st) { old = s; break; }
      if (old === null) return;
      _built.delete(old);
      old.unbuild();
    }
    return;
  }
  while (_built.size > BUILT_MAX) {
    let old: RowState | null = null;
    for (const s of _built) if (s !== st && (old === null || s.used < old.used)) old = s;
    if (old === null) return;
    _built.delete(old);
    old.unbuild();
  }
}
export const REALM_ROW_ID_HEAD = 'data-data/iStrong/realm/';
export function realmKeyOfRowId(id: string): string | null {
  return typeof id === 'string' && id.startsWith(REALM_ROW_ID_HEAD) && id.endsWith('.json') ? id.slice(REALM_ROW_ID_HEAD.length, -5) : null;
}
function lazyRow(key: string, name: string, category: string, build: () => RowBuilt): LibraryItem {
  const fd: Record<string, unknown> = { version: '1.0.0', type: 'Tank', name, timestamp: 0, category };
  const st: RowState = { key, built: false, fill, used: ++_useClock, value: undefined, unbuild, guns: null };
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
  return { id: REALM_ROW_ID_HEAD + key + '.json', name, fileData: fd as unknown as ExportFile, loadedAt: 0, source: 'data-library' };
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
function bossBuilt(key: string, name: string, f: PackFile | null): RowBuilt {
  if (!f) return { file: null, error: 'the bosses\' rules refuse it' };
  const c = SMALL_FIX.G1505 !== 0 ? f : JSON.parse(JSON.stringify(f)) as PackFile;
  c.source = REALM_SOURCE;
  bossFitLook(key, SRC, c.data);
  realmPaintOrder(c.data);
  if (SMALL_FIX.R1187C !== 0) c.name = name;
  return { file: c, error: null };
}
export function realmRowOf(key: string): LibraryItem | null {
  const had = _rows.get(key);
  if (had !== undefined) {
    if (had !== null) {
      const st = _rowState.get(had.fileData);
      if (st !== undefined) { st.used = ++_useClock; if (SMALL_FIX.G1466 !== 0 && _built.has(st)) { _built.delete(st); _built.add(st); } }
    }
    return had;
  }
  let row: LibraryItem | null = null;
  if (!REALM_ON || ENV.fileOf(realmArRoot()) === null) return null;
  if (key.startsWith(REALM_KEY_HEAD)) {
    if (realmCheck(key, ENV)) row = lazyRow(key, realmName(key, ENV), PACK_TANK_CATEGORY, () => realmBuild(key, ENV));
  } else if (key.startsWith(REALM_BOSS_HEAD)) {
    const name = bossName(key);
    if (name !== '') row = lazyRow(key, name, PACK_BOSS_CATEGORY, () => bossBuilt(key, name, buildBossRealm(key, SRC)));
  } else if (realmIsDread(key)) {
    if (ENV.fileOf(DREAD_BODY) === null) return null;
    const name = dreadName(key, SRC);
    if (name !== '') row = lazyRow(key, name, DREAD_CATEGORY, () => ({ file: buildDread(key, SRC), error: 'the dreadnoughts\' rules refuse it' }));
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
const ROUND_STEP = /~[CKNML][0-9]+-/;
export function realmRowGuns(key: string, seg: string): readonly string[] {
  const row = _rows.get(key), kept = row ? _rowState.get(row.fileData)?.guns : null;
  return kept ? kept[realmStepGroup(seg)] ?? [] : realmStepGuns(key, seg, ENV);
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
    if (SMALL_FIX.R1328 !== 0 && st !== undefined && st.guns === null && b.file && ROUND_STEP.test(key)) { st.guns = realmGunGroups(b.file.data); yield; }
    if (st !== undefined && !st.built) { const made = yield* realmBuildFromGen(key, b, ENV); if (!st.built) st.fill(made); }
    return;
  }
  if (realmIsDread(key)) {
    if (row === undefined) { row = realmRowOf(key); yield; }
    if (row && realmRowUnbuilt(row)) void row.fileData.data;
    return;
  }
  if (row === undefined) { yield* (SMALL_FIX.R1265P !== 0 ? bossRowWarmGen(key, SRC) : bossWarmGen(key, SRC, false)); yield; row = realmRowOf(key); yield; }
  if (!row || !realmRowUnbuilt(row)) return;
  if (SMALL_FIX.R1265P !== 0) {
    const f = bossFileTake(key, SRC) ?? (yield* buildBossGen(key, SRC));
    yield;
    const b = bossBuilt(key, row.name, f);
    yield;
    const st = _rowState.get(row.fileData);
    if (st !== undefined && !st.built) st.fill(b);
    return;
  }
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
  if (SMALL_FIX.G1443 !== 0 && ran) for (let i = 0; i < keys.length; i++) if (!realmRowReady(keys[i])) return false;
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
  if (!realmOwns(key)) return realmIsDread(key) || key === REALM_OLD_DREADS ? dreadGroups(key, own) : bossGroups(key, own);
  if (ENV.fileOf(realmIsKey(key) ? key.slice(REALM_IS_HEAD.length) : realmArRoot()) === null) return own;
  const kids = realmChildren(key, ENV, ownRoom(own));
  return joinOwn(key, kids.length ? { tier: 0, layoutTier: realmRow(key, ENV), upgrades: kids.slice() } : null, own, true);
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
  const dread = realmIsDread(key);
  if (dread || key.startsWith(REALM_BOSS_HEAD)) {
    let gen = _groupGens.get(key);
    if (gen === undefined) { gen = dread ? dreadWarmGen(key, SRC) : bossWarmGen(key, SRC); _groupGens.set(key, gen); }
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

const _menus = new Map<string, { own: RealmEntry[] | undefined; out: RealmEntry[] | undefined }>();
let _menuCur: { key: string; own: RealmEntry[] | undefined; gen: Generator<void, RealmEntry[] | undefined, void> } | null = null;
function* menuGen(key: string, own: RealmEntry[] | undefined): Generator<void, RealmEntry[] | undefined, void> {
  const list = realmGroups(key, own);
  if (SMALL_FIX.R1325 === 0 || list === undefined || list === own) return list;
  const part = list[list.length - 1], before: string[] = [];
  for (let i = 0; i < list.length - 1; i++) for (const u of list[i].upgrades) before.push(u);
  const ups = yield* menuOrderGen(key, before, part.upgrades, ENV);
  return ups === part.upgrades ? list : [...list.slice(0, -1), { ...part, upgrades: ups.slice() }];
}
export function realmMenuReady(key: string, own: RealmEntry[] | undefined): boolean {
  if (!realmGroupsReady(key)) return false;
  const had = _menus.get(key);
  return !realmOwns(key) || SMALL_FIX.R1325 === 0 || (had !== undefined && had.own === own) || ENV.fileOf(realmArRoot()) === null;
}
export function realmMenuStep(key: string, own: RealmEntry[] | undefined, ms: number): boolean {
  if (realmMenuReady(key, own)) return true;
  const end = performance.now() + ms;
  if (!realmGroupsReady(key) && (!realmGroupsStep(key, own, ms) || performance.now() >= end)) return false;
  if (_menuCur === null || _menuCur.key !== key || _menuCur.own !== own) _menuCur = { key, own, gen: menuGen(key, own) };
  const gen = _menuCur.gen;
  for (;;) {
    let r: IteratorResult<void, RealmEntry[] | undefined>;
    try { r = gen.next(); } catch (e) { _menuCur = null; throw e; }
    if (r.done) { _menuCur = null; menuKeep(key, own, r.value); return true; }
    if (performance.now() >= end) return false;
  }
}
function menuKeep(key: string, own: RealmEntry[] | undefined, out: RealmEntry[] | undefined): void {
  if (_menus.size >= MERGED_MAX && !_menus.has(key)) _menus.clear();
  _menus.set(key, { own, out });
}
export function realmMenuGroups(key: string, own: RealmEntry[] | undefined): RealmEntry[] | undefined {
  if (!REALM_ON || !realmOwns(key) || SMALL_FIX.R1325 === 0) return realmGroups(key, own);
  const had = _menus.get(key);
  if (had !== undefined && had.own === own) return had.out;
  if (ENV.fileOf(realmArRoot()) === null) return realmGroups(key, own);
  const gen = _menuCur !== null && _menuCur.key === key && _menuCur.own === own ? _menuCur.gen : menuGen(key, own);
  _menuCur = null;
  let r = gen.next();
  while (!r.done) r = gen.next();
  menuKeep(key, own, r.value);
  return r.value;
}

export function realmBossWalkStep(key: string, ms: number): readonly string[] | null {
  const had = _walks.get(key);
  if (had !== undefined) return had;
  let gen = _walkGens.get(key);
  if (gen === undefined) { gen = bossWarmGen(key, SRC, false); _walkGens.set(key, gen); }
  const end = performance.now() + ms;
  try { while (gen.next().done !== true) if (performance.now() >= end) return null; }
  catch (e) { _walkGens.delete(key); throw e; }
  _walkGens.delete(key);
  const kids = bossRealmChildren(key, SRC, false);
  for (const k of kids) bossUpSet(k, key);
  if (_walks.size >= WALKS_MAX) _walks.clear();
  _walks.set(key, kids);
  return kids;
}
const _walkGens = new Map<string, Generator<void, void, void>>();
const _walks = new Map<string, readonly string[]>();
const WALKS_MAX = 3000;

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
const BOSS_UP_MAX = 50000;
function bossUpGet(k: string): string | undefined {
  const v = _bossUp.get(k);
  if (v !== undefined && SMALL_FIX.G1442 !== 0) { _bossUp.delete(k); _bossUp.set(k, v); }
  return v;
}
function bossUpSet(k: string, up: string): void {
  if (_bossUp.has(k)) return;
  if (SMALL_FIX.G1442 !== 0 && _bossUp.size >= BOSS_UP_MAX) { let n = BOSS_UP_MAX >> 3; for (const key of _bossUp.keys()) { _bossUp.delete(key); if (--n <= 0) break; } }
  _bossUp.set(k, up);
}
const _letterCard = new Map<string, string>();
const FAMILY_OF_LETTER: Readonly<Record<string, string>> = { E: 'elites', S: 'elites', M: 'mysticals', N: 'nesters', R: 'rogues', C: 'celestials', X: 'rammers' };
function bossKidsRow(key: string): number { return _cardFamily.has(key) ? 2 : bossRow(key) + 1; }
function bossRow(key: string): number {
  let k = key;
  for (let n = 0; n < 400; n++) {
    if (_cardFamily.has(k)) return n + 1;
    const up = bossUpGet(k);
    if (up === undefined) return n + Math.max(0, bossRealmStep(k)) + 2;
    k = up;
  }
  return Math.max(0, bossRealmStep(key)) + 2;
}
function cardsLearnt(card: string, kids: readonly string[]): void {
  for (const k of kids) {
    bossUpSet(k, card);
    const L = letterOf(k);
    if (L !== '' && !_letterCard.has(L)) _letterCard.set(L, card);
  }
}
function letterOf(key: string): string {
  if (SMALL_FIX.R1264A !== 0) return bossRealmFamily(key);
  const at = key.indexOf('~', REALM_BOSS_HEAD.length);
  return at > 0 ? key.slice(REALM_BOSS_HEAD.length, at) : '';
}
function bossGroups(key: string, own: RealmEntry[] | undefined): RealmEntry[] | undefined {
  if (ENV.fileOf(realmArRoot()) === null) return own;
  const fam = _cardFamily.get(key);
  const kids = fam !== undefined ? bossRealmRoots(fam, SRC) : bossRealmChildren(key, SRC);
  if (fam !== undefined) cardsLearnt(key, kids);
  else for (const k of kids) bossUpSet(k, key);
  return joinOwn(key, kids.length ? { tier: 0, layoutTier: bossKidsRow(key), upgrades: kids.slice() } : null, own, false);
}
function dreadGroups(key: string, own: RealmEntry[] | undefined): RealmEntry[] | undefined {
  if (ENV.fileOf(DREAD_BODY) === null) return own;
  const kids = key === REALM_OLD_DREADS ? dreadRoots() : dreadChildren(key, SRC);
  return joinOwn(key, kids.length ? { tier: 0, upgrades: kids } : null, own, false);
}
function bossUp(key: string): string {
  const up = bossUpGet(key);
  if (up !== undefined) return up;
  if (SMALL_FIX.G1571 !== 0 && ENV.fileOf(realmArRoot()) !== null) { const was = bossRealmParent(key, SRC); if (was !== null) { bossUpSet(key, was); return was; } }
  const L = letterOf(key);
  const want = SMALL_FIX.G1451 !== 0 ? (SMALL_FIX.R1264A !== 0 ? L : FAMILY_OF_LETTER[L] ?? '') : null;
  if (!_letterCard.has(L)) for (const [card, fam] of _cardFamily) if ((want === null || fam === want) && ENV.fileOf(realmArRoot()) !== null) cardsLearnt(card, bossRealmRoots(fam, SRC));
  return _letterCard.get(L) ?? REALM_BOSSES_ROOT;
}

export const REALM_TREE_ROOT = REALM_IS_HEAD + realmArRoot();
export const REALM_BOSS_TREE_ROOT = REALM_BOSSES_ROOT;

let _focus: string | null = null;
const _pathNext = new Map<string, string>();
const _walked = new Map<string, string>();
export function realmWalked(from: string, to: string): void {
  if (SMALL_FIX.R1187WK === 0 || !REALM_ON || from === '' || from === to || !realmAsks(from) || !realmAsks(to)) return;
  if (_walked.get(to) === from) return;
  if (_walked.size > 500) _walked.clear();
  _walked.set(to, from);
  _focus = null;
}
function focusPath(focus: string): Map<string, string> {
  if (focus === _focus) return _pathNext;
  _focus = focus;
  if (!_lineOf(focus, _walked.size > 0)) _lineOf(focus, false);
  return _pathNext;
}
function _lineOf(focus: string, walked: boolean): boolean {
  _pathNext.clear();
  let k: string | null = focus, below = '';
  for (let i = 0; k !== null && i < 64 && !_pathNext.has(k); i++) {
    _pathNext.set(k, below);
    below = k;
    const was = walked ? _walked.get(k) : undefined;
    if (was !== undefined) { k = was; continue; }
    if (k.startsWith(REALM_KEY_HEAD)) { k = realmLineBack(k, ENV); continue; }
    if (realmIsKey(k)) { const up = realmPageParent(k.slice(REALM_IS_HEAD.length)); k = up === null ? null : REALM_IS_HEAD + up; continue; }
    if (k.startsWith(REALM_BOSS_HEAD)) { k = bossUp(k); continue; }
    if (realmIsDread(k)) { k = dreadParent(k, SRC) ?? REALM_OLD_DREADS; continue; }
    if (_cardFamily.has(k)) { k = REALM_BOSSES_ROOT; continue; }
    k = null;
  }
  return k === null;
}
const nextEntry = (key: string, next: string): RealmEntry => (realmIsDread(key) || key === REALM_OLD_DREADS ? { tier: 0, upgrades: [next] }
  : { tier: 0, layoutTier: realmOwns(key) ? realmRow(key, ENV) : bossKidsRow(key), upgrades: [next] });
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
  const out = [...(list ?? []), nextEntry(key, next)];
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
  return [...(own ?? []), nextEntry(key, next)];
}

interface PageJob { lists: string[]; ownOf: (key: string) => RealmEntry[] | undefined; rows: string[]; done: () => void; at: number;
  cards: string[]; cardsAt: number;
  ahead: boolean; }
const _pageJobs = new Map<string, PageJob>();
let _pageRaf = 0, _pageLast = 0;
const PAGE_FRAME_FRAC = 0.4, PAGE_MIN_MS = 0.5, PAGE_MAX_MS = 4;
const PAGE_AHEAD_FRAC = 0.2, PAGE_AHEAD_MAX_MS = 3;
export function realmPageWant(view: string, lists: readonly string[], ownOf: (key: string) => RealmEntry[] | undefined, rows: readonly string[], done: () => void, ahead = false): void {
  _pageJobs.set(view, { lists: lists.slice(), ownOf, rows: rows.slice(), done, at: 0, cards: [], cardsAt: -1, ahead });
  if (_pageRaf === 0 && typeof requestAnimationFrame === 'function') { _pageLast = performance.now(); _pageRaf = requestAnimationFrame(pageFrame); }
}
export function realmPageDrop(view: string): void { _pageJobs.delete(view); }
const _aheadDone = (): void => { };
export function realmTreeAhead(focus: string, ownOf: (key: string) => RealmEntry[] | undefined): void {
  if (!REALM_ON || focus === '' || !realmAsks(focus)) { _pageJobs.delete('treeAhead'); return; }
  const lists: string[] = [], rows: string[] = [];
  for (const k of focusPath(focus).keys()) { if (realmAsks(k)) lists.push(k); if (realmRowKey(k)) rows.push(k); }
  realmPageWant('treeAhead', lists, ownOf, rows, _aheadDone, true);
}
let _engineAt = -Infinity;
const ENGINE_MAKES_MS = 100;
export function realmEngineMakes(): void { _engineAt = performance.now(); }
function pageFrame(now: number): void {
  _pageRaf = 0;
  if (SMALL_FIX.R1265 !== 0 && performance.now() - _engineAt < ENGINE_MAKES_MS) { _pageLast = now; if (_pageJobs.size > 0) _pageRaf = requestAnimationFrame(pageFrame); return; }
  const dt = Math.min(50, Math.max(0, now - _pageLast));
  _pageLast = now;
  let waited = false;
  for (const j of _pageJobs.values()) if (!j.ahead) { waited = true; break; }
  const end = performance.now() + (waited ? Math.min(PAGE_MAX_MS, Math.max(PAGE_MIN_MS, dt * PAGE_FRAME_FRAC)) : Math.min(PAGE_AHEAD_MAX_MS, Math.max(PAGE_MIN_MS, dt * PAGE_AHEAD_FRAC)));
  const told: (() => void)[] = [];
  for (const [view, job] of _pageJobs) {
    if (performance.now() >= end) break;
    if (waited && job.ahead) continue;
    let left = false;
    while (job.at < job.lists.length) {
      const k = job.lists[job.at];
      if (!realmGroupsStep(k, job.ownOf(k), Math.max(0, end - performance.now()))) { left = true; break; }
      let cards = job.cards;
      if (SMALL_FIX.G1500 === 0 || job.cardsAt !== job.at) {
        const g = realmGroups(k, job.ownOf(k));
        cards = SMALL_FIX.G1500 === 0 ? [] : job.cards;
        cards.length = 0;
        if (g) for (const e of g) for (const u of e.upgrades) if (realmRowKey(u)) cards.push(u);
        job.cardsAt = job.at;
      }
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

export function realmStoreForget(): void { _menus.clear(); _menuCur = null; _walkGens.clear(); _walks.clear(); _walked.clear(); _rows.clear(); _merged.clear(); _focus = null; _pathNext.clear(); _viewMemo.clear(); _posOf = null; _posLen = -1; _bossUp.clear(); _letterCard.clear(); _arAll = null; _arTier = null; _rowGens.clear(); _groupGens.clear(); _pageJobs.clear(); _built.clear(); _ahead.length = 0; dreadForget(); }

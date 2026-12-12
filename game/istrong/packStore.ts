import type { ExportFile, LibraryItem } from '../../types';
import { buildPackTank, buildPackBoss, PACK_TANK_CATEGORY, PACK_BOSS_CATEGORY } from './packBuild';
import type { TankRecipe, BossRecipe, PackFile, PackSource } from './packBuild';
import { realmRowUnbuilt } from './realmStore';
export interface TankPackData { tankPack: 1; pack: string; tanks: TankRecipe[]; bosses: BossRecipe[]; }

export interface PackEnv {
  lib(): readonly LibraryItem[];
  validate(json: unknown): ExportFile | null;
}

const TANK_ID_HEAD = 'data-data/Tanks/';

interface PackSet {
  path: string;
  head: string;
  tanks: Map<string, TankRecipe>;
  env: PackEnv;
  pos: Map<string, number>;
  posOf: readonly LibraryItem[] | null;
  posLen: number;
}

interface RowState { set: PackSet; kind: 't' | 'b'; r: TankRecipe | BossRecipe; built: boolean; byHand: boolean; }

const _rowOf = new WeakMap<object, RowState>();
const _wireSets = new WeakMap<PackEnv, Map<string, PackSet>>();

export function tankPackOf(json: unknown): TankPackData | null {
  const j = json as { type?: unknown; data?: unknown } | null;
  if (!j || typeof j !== 'object' || j.type !== 'TankPack' || !j.data || typeof j.data !== 'object') return null;
  const d = j.data as Partial<TankPackData>;
  if (d.tankPack !== 1 || typeof d.pack !== 'string' || !Array.isArray(d.tanks) || !Array.isArray(d.bosses)) return null;
  return d as TankPackData;
}

export function packRowIdHead(path: string): string { return 'data-' + path.replace(/\.json$/, '') + '/'; }

function newSet(path: string, env: PackEnv): PackSet {
  return { path, head: packRowIdHead(path), tanks: new Map(), env, pos: new Map(), posOf: null, posLen: -1 };
}

function indexFiles(set: PackSet, lib: readonly LibraryItem[]): void {
  set.pos.clear();
  for (let i = 0; i < lib.length; i++) {
    const id = lib[i] && lib[i].id;
    if (typeof id !== 'string' || !id.startsWith(TANK_ID_HEAD) || !id.endsWith('.json')) continue;
    const key = id.slice(TANK_ID_HEAD.length, -5);
    if (key.indexOf('/') >= 0 || set.pos.has(key)) continue;
    set.pos.set(key, i);
  }
  set.posOf = lib; set.posLen = lib.length;
}

function fileOf(set: PackSet, key: string): PackFile | null {
  const want = TANK_ID_HEAD + key + '.json';
  const lib = set.env.lib();
  if (lib !== set.posOf || lib.length !== set.posLen) indexFiles(set, lib);
  for (let pass = 0; pass < 2; pass++) {
    const at = set.pos.get(key);
    if (at === undefined) return null;
    const row = lib[at];
    if (row && row.id === want) return row.fileData && row.fileData.type === 'Tank' ? (row.fileData as unknown as PackFile) : null;
    if (pass === 0) indexFiles(set, lib);
  }
  return null;
}

function sourceOf(set: PackSet): PackSource {
  return { fileOf: (k: string) => fileOf(set, k), recipeOf: (k: string) => set.tanks.get(k) ?? null, bases: new Map() };
}

function buildOf(st: RowState): ExportFile {
  const src = sourceOf(st.set);
  const b = st.kind === 't' ? buildPackTank(st.r as TankRecipe, src) : buildPackBoss(st.r as BossRecipe, src);
  const f = b.file ? st.set.env.validate(b.file) : null;
  if (!f || f.type !== 'Tank') throw new Error('[iStrong pack] ' + st.r.k + ' (' + st.r.n + ') cannot be built: ' + (b.error ?? 'the data load refuses the built tank'));
  return f;
}

function lazyRow(set: PackSet, kind: 't' | 'b', r: TankRecipe | BossRecipe, id: string, loadedAt: number): LibraryItem {
  const fd: Record<string, unknown> = { version: '1.0.0', type: 'Tank', name: r.n, timestamp: 0, category: kind === 't' ? PACK_TANK_CATEGORY : PACK_BOSS_CATEGORY };
  const st: RowState = { set, kind, r, built: false, byHand: false };
  const settle = (v: unknown): void => { st.built = true; Object.defineProperty(fd, 'data', { value: v, writable: true, enumerable: true, configurable: true }); };
  Object.defineProperty(fd, 'data', {
    enumerable: true, configurable: true,
    get() {
      const f = buildOf(st);
      fd.version = f.version; fd.name = f.name; fd.timestamp = f.timestamp; fd.category = f.category;
      settle(f.data);
      return f.data;
    },
    set(v) { st.byHand = true; settle(v); },
  });
  _rowOf.set(fd, st);
  return { id, name: r.n, fileData: fd as unknown as ExportFile, loadedAt, source: 'data-library' };
}

function refsOk(set: PackSet, kind: 't' | 'b', r: TankRecipe | BossRecipe, memo: Map<string, boolean>): boolean {
  const k = r.k;
  const had = memo.get(k);
  if (had !== undefined) return had;
  memo.set(k, false);
  let ok = typeof k === 'string' && /^[a-z]{2}[0-9a-f]{14}$/.test(k) && typeof r.n === 'string' && r.n.trim() !== '' && fileOf(set, k) === null;
  const has = (F: PackFile | null, id: string): boolean => !!F && Array.isArray(F.data.turrets) && F.data.turrets.some((t) => t && t.id === id);
  if (ok && kind === 't') {
    const t = r as TankRecipe;
    const base = set.tanks.get(t.b);
    ok = base ? refsOk(set, 't', base, memo) : fileOf(set, t.b) !== null;
    for (const [, donor, ids] of t.a || []) { if (!ok) break; const D = fileOf(set, donor); ok = !!D && ids.every((id) => has(D, id)); }
  } else if (ok) {
    const b = r as BossRecipe;
    const T = fileOf(set, b.b);
    ok = !!T && Array.isArray(b.r) && b.r.length > 0 && b.r.every((id) => has(T, id));
    const hash = b.l.indexOf('#');
    if (ok && hash < 0) ok = fileOf(set, b.l) !== null;
    if (ok && hash >= 0) {
      const B = fileOf(set, b.l.slice(0, hash)), tid = b.l.slice(hash + 1);
      const rt = B ? B.data.turrets.find((u) => u && u.id === tid) : undefined;
      ok = !!rt && Array.isArray(rt.autoSubTurrets) && rt.autoSubTurrets.length > 0;
    }
  }
  memo.set(k, ok);
  return ok;
}

export function packRowsOf(pack: TankPackData, path: string, env: PackEnv, loadedAt: number): { rows: LibraryItem[]; left: string[] } {
  const set = newSet(path, env);
  for (const r of pack.tanks) if (r && typeof r.k === 'string') set.tanks.set(r.k, r);
  const rows: LibraryItem[] = [], left: string[] = [], memo = new Map<string, boolean>(), seen = new Set<string>();
  const take = (kind: 't' | 'b', r: TankRecipe | BossRecipe): void => {
    if (!r || seen.has(r.k) || !refsOk(set, kind, r, memo)) { left.push(r && typeof r.k === 'string' ? r.k : '?'); return; }
    seen.add(r.k);
    rows.push(lazyRow(set, kind, r, set.head + r.k + '.json', loadedAt));
  };
  for (const r of pack.tanks) take('t', r);
  for (const r of pack.bosses) take('b', r);
  return { rows, left };
}

export function packRowUnbuilt(row: unknown): boolean {
  const fd = row && typeof row === 'object' ? (row as { fileData?: unknown }).fileData : undefined;
  const st = fd && typeof fd === 'object' ? _rowOf.get(fd) : undefined;
  return st !== undefined ? !st.built : realmRowUnbuilt(row);
}

export interface PackWire { ipk: 1; path: string; kind: 't' | 'b'; r: TankRecipe | BossRecipe; id: string; loadedAt: number; data?: unknown; }

export function packWireRows(rows: readonly unknown[]): readonly unknown[] {
  let out: unknown[] | null = null;
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i] as LibraryItem;
    const st = row && row.fileData ? _rowOf.get(row.fileData as object) : undefined;
    if (st === undefined) { if (out) out.push(row); continue; }
    if (!out) out = rows.slice(0, i) as unknown[];
    const w: PackWire = { ipk: 1, path: st.set.path, kind: st.kind, r: st.r, id: row.id, loadedAt: row.loadedAt };
    if (st.byHand) w.data = row.fileData.data;
    out.push(w);
  }
  return out ?? rows;
}

export function packRowFromWire(x: unknown, env: PackEnv): unknown {
  const w = x as PackWire | null;
  if (!w || typeof w !== 'object' || w.ipk !== 1) return x;
  let sets = _wireSets.get(env);
  if (!sets) { sets = new Map(); _wireSets.set(env, sets); }
  let set = sets.get(w.path);
  if (!set) { set = newSet(w.path, env); sets.set(w.path, set); }
  if (w.kind === 't') set.tanks.set(w.r.k, w.r as TankRecipe);
  const row = lazyRow(set, w.kind, w.r, w.id, w.loadedAt);
  if (w.data !== undefined) row.fileData.data = w.data as ExportFile['data'];
  return row;
}


export function packBuiltForCatalog(path: string, pack: TankPackData, rawFileOf: (key: string) => PackFile | null): { id: string; name: string; category: string; data: unknown }[] {
  const tanks = new Map<string, TankRecipe>();
  for (const r of pack.tanks) if (r && typeof r.k === 'string') tanks.set(r.k, r);
  const src: PackSource = { fileOf: rawFileOf, recipeOf: (k: string) => tanks.get(k) ?? null, bases: new Map() };
  const head = packRowIdHead(path), out: { id: string; name: string; category: string; data: unknown }[] = [];
  for (const r of pack.tanks) { const b = buildPackTank(r, src); if (b.file) out.push({ id: head + r.k + '.json', name: r.n, category: PACK_TANK_CATEGORY, data: b.file.data }); }
  for (const r of pack.bosses) { const b = buildPackBoss(r, src); if (b.file) out.push({ id: head + r.k + '.json', name: r.n, category: PACK_BOSS_CATEGORY, data: b.file.data }); }
  return out;
}

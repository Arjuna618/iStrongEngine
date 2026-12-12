export type ClassReg = Readonly<Record<string, { prototype: object; revive?: (o: any) => void }>>;

const K_FN = 0, K_ENGINE = 1, K_LIB = 2, K_WEAK = 3, K_HOST = 4, K_HOT = 5, K_IMAGE = 6;

export interface ModuleState { name: string; get: () => unknown; set: (v: unknown) => void }

export interface HandPack {
  v: 2;
  members: Record<string, unknown>;
  cls: unknown[];
  slots: unknown[];
  paths: (string | number)[][];
  weak: unknown[];
  weakKinds: string[];
  frozen: unknown[];
  bare: unknown[];
  libSig: number;
  libSize: number;
  mods: Record<string, unknown>;
  libGuns: unknown[];
  hotCls: string[];
  hotLay: Int32Array;
  hotOff: Int32Array;
  layCls: string[];
  layKeys: string[][];
  flats: unknown[][];
  images: unknown[][];
  imageKinds: string[];
}

export interface PackOut {
  pack: HandPack;
  restore: () => void;
  stats: { members: number; objects: number; classes: number; slots: number; weakPairs: number; walkMs: number; weakMs: number; hots: number; layouts: number };
}

const TS = Object.prototype.toString;
const CLONEABLE_TAGS = new Set([
  '[object Object]', '[object Array]', '[object Map]', '[object Set]', '[object Date]', '[object RegExp]', '[object ArrayBuffer]',
  '[object DataView]', '[object Int8Array]', '[object Uint8Array]', '[object Uint8ClampedArray]', '[object Int16Array]',
  '[object Uint16Array]', '[object Int32Array]', '[object Uint32Array]', '[object Float32Array]', '[object Float64Array]',
  '[object BigInt64Array]', '[object BigUint64Array]', '[object Boolean]', '[object Number]', '[object String]',
]);

export class LibIndex {
  objs: unknown[] = [];
  at = new Map<unknown, number>();
  sig = 0;
  of(lib: unknown): this {
    const arr = Array.isArray(lib) ? lib : [];
    this.objs = [lib];
    this.at = new Map();
    this.at.set(lib, 0);
    let h = 0x811c9dc5;
    for (let i = 0; i < arr.length; i++) {
      const e = arr[i];
      this.objs.push(e);
      if (e !== null && typeof e === 'object') {
        if (!this.at.has(e)) this.at.set(e, i + 1);
        const id = String((e as { id?: unknown }).id ?? '');
        for (let c = 0; c < id.length; c++) { h ^= id.charCodeAt(c); h = Math.imul(h, 0x01000193); }
      }
      h ^= 0xffff; h = Math.imul(h, 0x01000193);
    }
    this.sig = (h ^ arr.length) >>> 0;
    return this;
  }
}

export interface PackOpts {
  keepOwn?: ReadonlySet<string>;
  lib: LibIndex;
  mods?: readonly ModuleState[];
  now?: () => number;
  hot?: ReadonlySet<string>;
  libSkip?: (row: unknown) => boolean;
}

export function packWorld(g: any, reg: ClassReg, opts: PackOpts): PackOut {
  const now = opts.now ?? (() => performance.now());
  const t0 = now();
  const keyOf = new Map<object, string>();
  for (const k of Object.keys(reg)) keyOf.set(reg[k].prototype, k);
  const libAt = opts.lib.at;
  const hotOf = new Map<object, string>();
  if (opts.hot) for (const k of opts.hot) { const c = reg[k]; if (c) hotOf.set(c.prototype, k); }
  const hotId = new Map<object, number>();
  const hots: object[] = [];
  const hotCls: string[] = [];
  const hotStack: number[] = [];
  const hotLay: number[] = [];
  const hotOff: number[] = [];
  const layCls: string[] = [];
  const layKeys: string[][] = [];
  const flats: unknown[][] = [];
  const lastLay = new Map<string, number>();
  const imageOf = new Map<object, number>();
  const images: unknown[][] = [];
  const imageKinds: string[] = [];
  const imageArrs = new Set<unknown>();
  const hotInside = (c: Map<unknown, unknown> | Set<unknown>): boolean => {
    if (c instanceof Map) { for (const k of c.keys()) if (k !== null && typeof k === 'object' && hotOf.has(Object.getPrototypeOf(k))) return true; return false; }
    for (const x of c) if (x !== null && typeof x === 'object' && hotOf.has(Object.getPrototypeOf(x))) return true;
    return false;
  };
  const members: Record<string, unknown> = {};
  const parent = new Map<unknown, [unknown, string | number]>();
  const ROOT = members;
  const seen = new Set<unknown>();
  const cls: unknown[] = [];
  const slots: unknown[] = [];
  const paths: (string | number)[][] = [];
  const weakIds = new Map<unknown, number>();
  const weakKinds: string[] = [];
  const frozen: unknown[] = [];
  const bare: unknown[] = [];
  const problems: string[] = [];
  const stack: unknown[] = [];

  const pathOf = (holder: unknown): (string | number)[] => {
    const p: (string | number)[] = [];
    let h: unknown = holder;
    while (h !== ROOT) { const e = parent.get(h); if (!e) return ['?']; p.push(e[1]); h = e[0]; }
    return p.reverse();
  };
  const where = (holder: unknown, key: string | number): string => pathOf(holder).concat([key]).join('.');
  const slot = (holder: unknown, key: string | number, kind: number, extra: number) => {
    if (!(holder instanceof Map) && Object.isFrozen(holder)) { problems.push('a slot inside a frozen object at ' + where(holder, key)); return; }
    slots.push(holder, key, kind, extra);
  };
  const visit = (holder: unknown, key: string | number, v: unknown, inSet: boolean, isMapKey: boolean) => {
    if (typeof v === 'function') {
      if (inSet || isMapKey) { problems.push('a function inside a Set or as a Map key at ' + where(holder, key)); return; }
      paths.push(pathOf(holder)); slot(holder, key, K_FN, paths.length - 1); return;
    }
    if (v === null || typeof v !== 'object') return;
    if (v === g) { if (inSet || isMapKey) { problems.push('the engine inside a Set or as a Map key at ' + where(holder, key)); return; } slot(holder, key, K_ENGINE, 0); return; }
    const li = libAt.get(v);
    if (li !== undefined) { if (inSet || isMapKey) { problems.push('a library object inside a Set or as a Map key at ' + where(holder, key)); return; } slot(holder, key, K_LIB, li); return; }
    if (v instanceof WeakMap || v instanceof WeakSet) {
      if (inSet || isMapKey) { problems.push('a WeakMap inside a Set or as a Map key at ' + where(holder, key)); return; }
      let id = weakIds.get(v);
      if (id === undefined) { id = weakKinds.length; weakIds.set(v, id); weakKinds.push(v instanceof WeakMap ? 'm' : 's'); }
      slot(holder, key, K_WEAK, id); return;
    }
    const tag = TS.call(v);
    if (!CLONEABLE_TAGS.has(tag)) {
      if (inSet || isMapKey) { problems.push('a host object ' + tag + ' inside a Set or as a Map key at ' + where(holder, key)); return; }
      paths.push(pathOf(holder)); slot(holder, key, K_HOST, paths.length - 1); return;
    }
    if (hotOf.size !== 0 && (v instanceof Map || v instanceof Set)) {
      let im = imageOf.get(v);
      if (im === undefined && !seen.has(v) && hotInside(v)) {
        if (imageArrs.has(holder)) { problems.push('a container of hot objects inside another at ' + where(holder, key)); return; }
        im = images.length; imageOf.set(v, im);
        const arr: unknown[] = [];
        images.push(arr); imageKinds.push(v instanceof Map ? 'm' : 's'); imageArrs.add(arr);
        if (v instanceof Map) { for (const [mk, mv] of v) arr.push(mk, mv); } else { for (const x of v) arr.push(x); }
        for (let i = 0; i < arr.length; i++) { const x = arr[i]; if (x !== null && (typeof x === 'object' || typeof x === 'function')) visit(arr, i, x, false, false); }
      }
      if (im !== undefined) {
        if (inSet || isMapKey) { problems.push('a container of hot objects inside a Set or as a Map key at ' + where(holder, key)); return; }
        if (imageArrs.has(holder)) { problems.push('a container of hot objects inside another at ' + where(holder, key)); return; }
        slot(holder, key, K_IMAGE, im);
        return;
      }
    }
    const hk = hotOf.size !== 0 ? hotOf.get(Object.getPrototypeOf(v)) : undefined;
    if (hk !== undefined) {
      if (inSet || isMapKey) { problems.push('a ' + hk + ' inside a Set or as a Map key at ' + where(holder, key)); return; }
      let id = hotId.get(v as object);
      if (id === undefined) { id = hots.length; hotId.set(v as object, id); hots.push(v as object); hotCls.push(hk); hotStack.push(id); }
      slot(holder, key, K_HOT, id);
      return;
    }
    if (seen.has(v)) return;
    seen.add(v); parent.set(v, [holder, key]);
    stack.push(v);
  };
  const sameKeys = (a: readonly string[], b: readonly string[]): boolean => {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
  };
  const buildRow = (id: number) => {
    const v = hots[id] as any, ck = hotCls[id];
    const ks = Object.keys(v);
    let lay = lastLay.get(ck);
    if (lay === undefined || !sameKeys(layKeys[lay], ks)) {
      lay = -1;
      for (let j = 0; j < layKeys.length; j++) if (layCls[j] === ck && sameKeys(layKeys[j], ks)) { lay = j; break; }
      if (lay < 0) { lay = layKeys.length; layCls.push(ck); layKeys.push(ks); flats.push([]); }
      lastLay.set(ck, lay);
    }
    const flat = flats[lay];
    const off = flat.length;
    hotLay[id] = lay; hotOff[id] = off;
    for (let i = 0; i < ks.length; i++) {
      const x = v[ks[i]];
      flat.push(x);
      if (x !== null && (typeof x === 'object' || typeof x === 'function')) visit(flat, off + i, x, false, false);
    }
  };

  const libGuns: unknown[] = [];
  { const la = opts.lib.objs.length > 0 ? opts.lib.objs[0] : null;
    if (Array.isArray(la)) for (let e = 0; e < la.length; e++) {
      if (opts.libSkip !== undefined && opts.libSkip(la[e])) continue;
      const d = la[e] && (la[e] as any).fileData && (la[e] as any).fileData.data; const ts = d && d.turrets;
      if (Array.isArray(ts)) for (let i = 0; i < ts.length; i++) { const tu = ts[i]; if (tu !== null && typeof tu === 'object' && tu._normalized === true) libGuns.push(e, i, tu); }
    } }
  for (let i = 2; i < libGuns.length; i += 3) visit(libGuns, i, libGuns[i], false, false);
  for (const k of Object.keys(g)) {
    const x = g[k];
    if (typeof x === 'function') continue;
    if (opts.keepOwn && opts.keepOwn.has(k)) continue;
    members[k] = x;
    visit(ROOT, k, x, false, false);
  }

  const walk = () => {
    while (stack.length || hotStack.length) {
      if (hotStack.length) { buildRow(hotStack.pop() as number); continue; }
      const v = stack.pop() as any;
      if (ArrayBuffer.isView(v) || v instanceof ArrayBuffer) continue;
      if (v instanceof Date || v instanceof RegExp) continue;
      if (v instanceof Map) { for (const [mk, mv] of v) { visit(v, mk, mk, false, true); visit(v, mk, mv, false, false); } continue; }
      if (v instanceof Set) { for (const sv of v) visit(v, -1, sv, true, false); continue; }
      const pr = Object.getPrototypeOf(v);
      if (pr === null) bare.push(v);
      else if (pr !== Object.prototype && pr !== Array.prototype) {
        const ck = keyOf.get(pr);
        if (ck === undefined) problems.push('an object of a class not in the registry (' + ((pr.constructor && pr.constructor.name) || '?') + ') at ' + where(parent.get(v)![0], parent.get(v)![1]));
        else cls.push(v, ck);
      }
      if (Object.isFrozen(v)) frozen.push(v);
      if (Array.isArray(v)) { for (let i = 0; i < v.length; i++) visit(v, i, v[i], false, false); }
      const ks = Object.keys(v);
      if (Array.isArray(v)) { for (const k of ks) if (!(String(+k) === k && +k >= 0)) visit(v, k, v[k], false, false); }
      else for (let i = 0; i < ks.length; i++) visit(v, ks[i], v[ks[i]], false, false);
    }
  };
  walk();
  const mods: Record<string, unknown> = {};
  if (opts.mods) for (const m of opts.mods) mods[m.name] = m.get();
  for (const k of Object.keys(mods)) visit(mods, k, mods[k], false, false);
  walk();
  const tWalk = now() - t0;

  const t1 = now();
  const weak: unknown[] = [];
  const wms = [...weakIds.keys()] as (WeakMap<object, unknown> | WeakSet<object>)[];
  if (wms.length) {
    const asked = new Set<unknown>();
    const ask = (o: unknown, kind: number) => {
      for (let w = 0; w < wms.length; w++) {
        const wm = wms[w] as any;
        if (wm.has(o)) {
          const val = wm instanceof WeakMap ? wm.get(o as object) : true;
          weak.push(w, kind === 1 ? libAt.get(o) : kind === 2 ? hotId.get(o as object) : o, kind, val);
          if (val !== null && typeof val === 'object' && !seen.has(val) && libAt.get(val) === undefined) visit(weak, weak.length - 1, val, false, false);
          else if (typeof val === 'function' || (val !== null && typeof val === 'object' && libAt.get(val) !== undefined)) visit(weak, weak.length - 1, val, false, false);
        }
      }
    };
    for (const o of opts.lib.objs) ask(o, 1);
    for (let round = 0; round < 4; round++) {
      let fresh = 0;
      for (const o of seen) { if (asked.has(o)) continue; asked.add(o); fresh++; ask(o, 0); }
      for (let i = 0; i < hots.length; i++) { const o = hots[i]; if (asked.has(o)) continue; asked.add(o); fresh++; ask(o, 2); }
      walk();
      if (fresh === 0) break;
    }
  }
  const tWeak = now() - t1;
  if (problems.length) { const err = new Error('MULTICORE hand-over refused: ' + problems.slice(0, 6).join('; ') + (problems.length > 6 ? ' (+' + (problems.length - 6) + ' more)' : '')); (err as any).problems = problems; throw err; }

  const held: unknown[] = [];
  for (let i = 0; i < slots.length; i += 4) {
    const h = slots[i] as any, k = slots[i + 1] as any;
    if (h instanceof Map) { held.push(h, k, h.get(k)); h.set(k, null); }
    else { held.push(h, k, h[k]); h[k] = null; }
  }
  const restore = () => {
    for (let i = held.length - 3; i >= 0; i -= 3) {
      const h = held[i] as any, k = held[i + 1] as any;
      if (h instanceof Map) h.set(k, held[i + 2]); else h[k] = held[i + 2];
    }
    held.length = 0;
  };
  const pack: HandPack = { v: 2, members, cls, slots, paths, weak, weakKinds, frozen, bare, libSig: opts.lib.sig, libSize: opts.lib.objs.length, mods, libGuns,
    hotCls, hotLay: Int32Array.from(hotLay), hotOff: Int32Array.from(hotOff), layCls, layKeys, flats, images, imageKinds };
  return { pack, restore, stats: { members: Object.keys(members).length, objects: seen.size, classes: cls.length / 2, slots: slots.length / 4, weakPairs: weak.length / 4, walkMs: tWalk, weakMs: tWeak, hots: hots.length, layouts: layKeys.length } };
}

export interface UnpackOpts {
  lib: LibIndex;
  mods?: readonly ModuleState[];
  makers?: Readonly<Record<string, () => object>>;
  now?: () => number;
}

const ROW_COPIERS = new Map<string, (n: any, r: unknown[], o: number) => void>();
function rowCopier(ck: string, keys: readonly string[]): (n: any, r: unknown[], o: number) => void {
  const sig = ck + '|' + keys.length + '|' + keys.join(',');
  let fn = ROW_COPIERS.get(sig);
  if (fn === undefined) {
    const body = keys.map((k, i) => 'n[' + JSON.stringify(k) + '] = r[o + ' + i + '];').join(String.fromCharCode(10));
    fn = new Function('n', 'r', 'o', body) as (n: any, r: unknown[], o: number) => void;
    ROW_COPIERS.set(sig, fn);
  }
  return fn;
}
export function warmHot(samples: Readonly<Record<string, Record<string, unknown>>>, makers: Readonly<Record<string, () => object>>): number {
  let n = 0;
  for (const ck of Object.keys(samples)) {
    const mk = makers[ck];
    if (mk === undefined) continue;
    const s = samples[ck];
    const ks = Object.keys(s);
    rowCopier(ck, ks)(mk(), ks.map((k) => s[k]), 0);
    n++;
  }
  return n;
}
export function warmSample(o: object): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(o)) { const v = (o as any)[k]; out[k] = v !== null && typeof v === 'object' ? null : typeof v === 'function' ? null : v; }
  return out;
}

export const REBUILD_STATS = { made: 0, layouts: 0, tMake: 0, tCopy: 0, byClass: {} as Record<string, number[]> };

export function unpackWorld(h: any, pack: HandPack, reg: ClassReg, opts: UnpackOpts): { slots: number; unfilled: string[]; rebuilt: number } {
  if (pack.v !== 2) throw new Error('MULTICORE hand-over: a pack of another version');
  const libObjs = opts.lib.objs;
  if (libObjs.length !== pack.libSize || opts.lib.sig !== pack.libSig) throw new Error('MULTICORE hand-over: the two libraries differ (' + (libObjs.length - 1) + ' and ' + (pack.libSize - 1) + ' entries)');
  const unfilled: string[] = [];
  const ownAt = (p: (string | number)[], key: string | number): unknown => {
    let v: any = h;
    for (const s of p) { if (v === null || v === undefined) return undefined; v = v instanceof Map ? v.get(s) : v[s]; }
    if (v === null || v === undefined) return undefined;
    return v instanceof Map ? v.get(key) : v[key];
  };
  const S = pack.slots;
  const own: unknown[] = new Array(S.length / 4);
  for (let i = 0, j = 0; i < S.length; i += 4, j++) {
    const kind = S[i + 2] as number;
    if (kind === K_FN || kind === K_HOST) {
      const p = pack.paths[S[i + 3] as number];
      const v = ownAt(p, S[i + 1] as any);
      own[j] = v;
      if (v === undefined) unfilled.push(p.concat([S[i + 1] as any]).join('.'));
    }
  }
  const C = pack.cls;
  for (let i = 0; i < C.length; i += 2) {
    const c = reg[C[i + 1] as string];
    if (!c) throw new Error('MULTICORE hand-over: the class ' + String(C[i + 1]) + ' is not in this side\'s registry');
    Object.setPrototypeOf(C[i] as object, c.prototype);
  }
  for (const o of pack.bare) Object.setPrototypeOf(o as object, null);
  const wms: (WeakMap<object, unknown> | WeakSet<object>)[] = pack.weakKinds.map((k) => (k === 'm' ? new WeakMap() : new WeakSet()));
  const R = REBUILD_STATS; R.made = 0; R.layouts = pack.layKeys.length; R.tMake = 0; R.tCopy = 0; R.byClass = {};
  const HC = pack.hotCls;
  const hotNew: object[] = new Array(HC.length);
  const F = pack.flats, HL = pack.hotLay, HO = pack.hotOff, LK = pack.layKeys;
  const fns = LK.map((ks, j) => rowCopier(pack.layCls[j], ks));
  const tm = opts.now;
  const tm0 = tm ? tm() : 0;
  for (let i = 0; i < HC.length; i++) {
    const f = opts.makers ? opts.makers[HC[i]] : undefined;
    if (f === undefined) throw new Error('MULTICORE hand-over: no maker for the class ' + HC[i]);
    const ta = tm ? tm() : 0;
    const n = f();
    hotNew[i] = n;
    fns[HL[i]](n, F[HL[i]], HO[i]);
    if (tm) { const d = tm() - ta; const e = R.byClass[HC[i]] || (R.byClass[HC[i]] = [0, 0, 0, 0]); e[0]++; e[2] += d; if (e[0] === 1) e[3] = d; }
  }
  R.made = HC.length;
  if (tm) R.tMake = tm() - tm0;
  const flatAt = new Map<unknown, number>();
  for (let j = 0; j < F.length; j++) flatAt.set(F[j], j);
  const ownerOf: Int32Array[] = LK.map((ks, j) => new Int32Array(ks.length > 0 ? F[j].length / ks.length : 0));
  for (let i = 0; i < HC.length; i++) { const j = HL[i], len = LK[j].length; if (len > 0) ownerOf[j][HO[i] / len] = i; }
  const put = (holder: any, key: any, v: unknown): void => {
    const j = flatAt.get(holder);
    if (j !== undefined) {
      const len = LK[j].length, r = (key / len) | 0;
      (hotNew[ownerOf[j][r]] as any)[LK[j][key - r * len]] = v;
      holder[key] = v;
      return;
    }
    if (holder instanceof Map) holder.set(key, v); else holder[key] = v;
  };
  const tc0 = tm ? tm() : 0;
  for (let i = 0, j = 0; i < S.length; i += 4, j++) {
    const holder = S[i] as any, key = S[i + 1] as any, kind = S[i + 2] as number, extra = S[i + 3] as number;
    let v: unknown;
    if (kind === K_ENGINE) v = h;
    else if (kind === K_LIB) v = libObjs[extra];
    else if (kind === K_WEAK) v = wms[extra];
    else if (kind === K_HOT) v = hotNew[extra];
    else if (kind === K_IMAGE) continue;
    else v = own[j] === undefined ? null : own[j];
    put(holder, key, v);
  }
  if (pack.images.length) {
    const made = pack.images.map((arr, j) => {
      if (pack.imageKinds[j] === 'm') { const m = new Map<unknown, unknown>(); for (let i = 0; i < arr.length; i += 2) m.set(arr[i], arr[i + 1]); return m; }
      return new Set<unknown>(arr);
    });
    for (let i = 0; i < S.length; i += 4) if ((S[i + 2] as number) === K_IMAGE) put(S[i], S[i + 1], made[S[i + 3] as number]);
  }
  if (tm) R.tCopy = tm() - tc0;
  const W = pack.weak;
  for (let i = 0; i < W.length; i += 4) {
    const wm = wms[W[i] as number] as any;
    const key = W[i + 2] === 1 ? libObjs[W[i + 1] as number] : W[i + 2] === 2 ? hotNew[W[i + 1] as number] : W[i + 1];
    if (wm instanceof WeakMap) wm.set(key as object, W[i + 3]); else wm.add(key as object);
  }
  for (let i = 0; i < C.length; i += 2) { const c = reg[C[i + 1] as string]; if (c.revive) c.revive(C[i]); }
  for (const o of pack.frozen) Object.freeze(o);
  { const la = libObjs[0] as any[]; const G = pack.libGuns;
    for (let i = 0; i < G.length; i += 3) { const it = la[G[i] as number] as any; const ts = it && it.fileData && it.fileData.data && it.fileData.data.turrets; if (Array.isArray(ts)) ts[G[i + 1] as number] = G[i + 2]; else unfilled.push('library gun ' + String(G[i]) + '.' + String(G[i + 1])); } }
  const M = pack.members;
  for (const k of Object.keys(M)) h[k] = M[k];
  if (opts.mods) for (const m of opts.mods) if (Object.prototype.hasOwnProperty.call(pack.mods, m.name)) m.set(pack.mods[m.name]);
  return { slots: S.length / 4, unfilled, rebuilt: HC.length };
}

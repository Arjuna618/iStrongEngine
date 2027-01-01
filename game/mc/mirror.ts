import type { ClassReg } from './handover';
import type { LibIndex } from './handover';

export interface MirrorSpec {
  readonly skipMembers: ReadonlySet<string>;
  readonly skipKey: (k: string) => boolean;
  readonly restProtos?: ReadonlySet<object>;
  readonly fixedProtos?: ReadonlySet<object>;
}

const K_OBJ = 0, K_ARR = 1, K_MAP = 2, K_SET = 3, K_TYPED = 4;
const T_PRIM = 0, T_REF = 1, T_LIB = 2, T_ENG = 3, T_NONE = 4, T_ANY = 5;

export interface MirrorMsg {
  born: unknown[];
  n: number;
  ch: Int32Array;
  num: Float64Array;
  any: unknown[];
  lay: unknown[];
  whole: unknown[];
  free: number[];
}

const TS = Object.prototype.toString;
const CLONEABLE = new Set([
  '[object Object]', '[object Array]', '[object Map]', '[object Set]', '[object Int8Array]', '[object Uint8Array]',
  '[object Uint8ClampedArray]', '[object Int16Array]', '[object Uint16Array]', '[object Int32Array]', '[object Uint32Array]',
  '[object Float32Array]', '[object Float64Array]', '[object BigInt64Array]', '[object BigUint64Array]',
]);
const OPAQUE = new Set(['[object Date]', '[object RegExp]', '[object ArrayBuffer]', '[object DataView]', '[object Boolean]', '[object Number]', '[object String]']);

function natureOf(v: unknown): number {
  if (v === null || typeof v !== 'object') return typeof v === 'function' ? 2 : 0;
  if (v instanceof WeakMap || v instanceof WeakSet) return 2;
  const t = TS.call(v);
  if (CLONEABLE.has(t)) return 1;
  return OPAQUE.has(t) ? 0 : 2;
}
function kindOf(v: any): number {
  if (Array.isArray(v)) return K_ARR;
  if (v instanceof Map) return K_MAP;
  if (v instanceof Set) return K_SET;
  if (ArrayBuffer.isView(v)) return K_TYPED;
  return K_OBJ;
}
const sameVal = (a: unknown, b: unknown): boolean => a === b ? (a !== 0 || 1 / (a as number) === 1 / (b as number)) : (a !== a && b !== b);

function keysOf(o: any, isRoot: boolean, spec: MirrorSpec): string[] {
  const ks = Object.keys(o);
  const out: string[] = [];
  for (let i = 0; i < ks.length; i++) {
    const k = ks[i];
    if (isRoot ? (spec.skipMembers.has(k) || typeof o[k] === 'function') : spec.skipKey(k)) continue;
    out.push(k);
  }
  if (isRoot) out.sort();
  return out;
}

function walkAll(root: any, spec: MirrorSpec, lib: LibIndex, onObj: (o: any, kind: number, keys: string[] | null) => void): void {
  const seen = new Set<any>();
  const stack: any[] = [root];
  seen.add(root);
  while (stack.length) {
    const o = stack.pop();
    const kind = o === root ? K_OBJ : kindOf(o);
    const keys = kind === K_OBJ ? keysOf(o, o === root, spec) : null;
    onObj(o, kind, keys);
    const kids: any[] = [];
    const add = (v: any) => { if (v === null || typeof v !== 'object' || v === root || seen.has(v) || lib.at.has(v) || natureOf(v) !== 1) return; seen.add(v); kids.push(v); };
    if (kind === K_OBJ) { for (let i = 0; i < keys!.length; i++) add(o[keys![i]]); }
    else if (kind === K_ARR) { for (let i = 0; i < o.length; i++) add(o[i]); }
    else if (kind === K_MAP) { for (const [k, v] of o) { add(k); add(v); } }
    else if (kind === K_SET) { for (const v of o) add(v); }
    for (let i = kids.length - 1; i >= 0; i--) stack.push(kids[i]);
  }
}

export class MirrorEncoder {
  private objs: any[] = [];
  private ids = new Map<any, number>();
  private kinds: number[] = [];
  private keys: (string[] | null)[] = [];
  private sh: any[][] = [];
  private cmps: (((o: any, sh: any[], id: number, enc: MirrorEncoder) => void) | null)[] = [];
  private gens = new Map<string, (o: any, sh: any[], id: number, enc: MirrorEncoder) => void>();
  private classKey = new Map<object, string>();
  private msg: MirrorMsg = { born: [], n: 0, ch: new Int32Array(0), num: new Float64Array(0), any: [], lay: [], whole: [], free: [] };
  private chBuf = new Int32Array(3 * 16384); private chN = 0;
  private numBuf = new Float64Array(16384); private numN = 0;
  private anyBuf: unknown[] = [];
  private pushCh(id: number, slot: number, tag: number): void {
    let b = this.chBuf; const at = this.chN * 3;
    if (at + 3 > b.length) { const nb = new Int32Array(b.length * 2); nb.set(b); this.chBuf = b = nb; }
    b[at] = id; b[at + 1] = slot; b[at + 2] = tag; this.chN++;
  }
  private pushNum(v: number): void {
    let b = this.numBuf;
    if (this.numN >= b.length) { const nb = new Float64Array(b.length * 2); nb.set(b); this.numBuf = b = nb; }
    b[this.numN++] = v;
  }
  private put(id: number, slot: number, v: any): void {
    const nat = natureOf(v);
    let tag: number;
    if (nat === 0) { if (typeof v === 'number') { tag = T_PRIM; this.pushNum(v); } else { tag = T_ANY; this.anyBuf.push(v); } }
    else if (nat === 2) return;
    else if (v === this.g) tag = T_ENG;
    else {
      const li = this.lib.at.get(v);
      if (li !== undefined) { tag = T_LIB; this.pushNum(li); }
      else { let oid = this.ids.get(v); if (oid === undefined) oid = this.birth(v); tag = T_REF; this.pushNum(oid); }
    }
    this.pushCh(id, slot, tag);
  }
  private freeIds: number[] = [];
  private auditAt = 0;
  layoutChanges = 0;
  births = 0;
  tObj = 0; tArr = 0; tColl = 0;
  now: () => number = () => 0;
  constructor(private g: any, private spec: MirrorSpec, reg: ClassReg, private lib: LibIndex) {
    for (const k of Object.keys(reg)) this.classKey.set(reg[k].prototype, k);
  }
  get size(): number { return this.objs.length - this.freeIds.length; }
  idOf(o: any): number { const id = this.ids.get(o); return id === undefined ? -1 : id; }
  objOf(id: number): any { return this.objs[id]; }

  private gen(keys: string[]): (o: any, sh: any[], id: number, enc: MirrorEncoder) => void {
    const sig = keys.join('\u0001');
    let f = this.gens.get(sig);
    if (f) return f;
    const parts: ((o: any, sh: any[], id: number, enc: any) => void)[] = [];
    for (let c = 0; c < keys.length; c += 48) {
      const lines: string[] = [];
      for (let i = c; i < Math.min(keys.length, c + 48); i++) {
        lines.push(`v = o[${JSON.stringify(keys[i])}]; p = sh[${i}]; if (v !== p ? (v === v || p === p) : (v === 0 && 1 / v !== 1 / p)) enc.chg(id, ${i}, v, sh);`);
      }
      parts.push(new Function(`return function (o, sh, id, enc) { let v, p;\n${lines.join('\n')}\n};`)() as any);
    }
    const n = parts.length, p0 = parts[0], p1 = parts[1];
    f = n === 0 ? () => {} : n === 1 ? p0 : n === 2 ? (o, sh, id, enc) => { p0(o, sh, id, enc); p1(o, sh, id, enc); }
      : (o, sh, id, enc) => { for (let q = 0; q < n; q++) parts[q](o, sh, id, enc); };
    this.gens.set(sig, f);
    return f;
  }
  private register(o: any, kind: number, keys: string[] | null): number {
    const id = this.freeIds.length ? this.freeIds.pop()! : this.objs.length;
    this.objs[id] = o; this.ids.set(o, id); this.kinds[id] = kind; this.keys[id] = keys;
    let s: any[];
    if (kind === K_OBJ) { s = new Array(keys!.length); for (let i = 0; i < keys!.length; i++) s[i] = o[keys![i]]; this.cmps[id] = this.gen(keys!); }
    else if (kind === K_ARR) { s = o.slice(); this.cmps[id] = null; }
    else if (kind === K_MAP) { s = []; for (const [k, v] of o) s.push(k, v); this.cmps[id] = null; }
    else if (kind === K_SET) { s = [...o]; this.cmps[id] = null; }
    else { s = (o as any).slice(); this.cmps[id] = null; }
    this.sh[id] = s;
    return id;
  }
  seed(): void {
    walkAll(this.g, this.spec, this.lib, (o, kind, keys) => { this.register(o, kind, keys); });
  }
  private _pv: unknown = null;
  private enc(v: any): number {
    const nat = natureOf(v);
    if (nat === 0) { this._pv = v; return T_PRIM; }
    if (nat === 2) { this._pv = null; return T_NONE; }
    if (v === this.g) { this._pv = 0; return T_ENG; }
    const li = this.lib.at.get(v);
    if (li !== undefined) { this._pv = li; return T_LIB; }
    let id = this.ids.get(v);
    if (id === undefined) id = this.birth(v);
    this._pv = id;
    return T_REF;
  }
  chg(id: number, slot: number, v: any, sh: any[]): void {
    sh[slot] = v;
    this.put(id, slot, v);
  }
  private birth(o: any): number {
    const kind = kindOf(o);
    const keys = kind === K_OBJ ? keysOf(o, false, this.spec) : null;
    const id = this.register(o, kind, keys);
    this.births++;
    const pr = Object.getPrototypeOf(o);
    const ck = pr === null ? '#null' : (pr === Object.prototype || pr === Array.prototype || kind !== K_OBJ) ? '' : (this.classKey.get(pr) ?? '?' + ((pr.constructor && pr.constructor.name) || ''));
    this.msg.born.push(id, kind, ck, kind === K_OBJ ? keys : kind === K_TYPED ? [o.constructor.name, o.length] : null);
    const s = this.sh[id];
    if (kind === K_OBJ) { for (let i = 0; i < keys!.length; i++) this.put(id, i, s[i]); }
    else if (kind === K_ARR) { this.put(id, -1, o.length); for (let i = 0; i < s.length; i++) { if (!(i in o)) continue; this.put(id, i, s[i]); } }
    else this.sendWhole(id);
    return id;
  }
  private sendWhole(id: number): void {
    const o = this.objs[id], kind = this.kinds[id];
    if (kind === K_TYPED) { this.msg.whole.push(id, (o as any).slice()); return; }
    const pairs: unknown[] = [];
    if (kind === K_MAP) for (const [k, v] of o) { let tag = this.enc(k); pairs.push(tag, this._pv); tag = this.enc(v); pairs.push(tag, this._pv); }
    else for (const v of o) { const tag = this.enc(v); pairs.push(tag, this._pv); }
    this.msg.whole.push(id, pairs);
  }
  private cmpArr(id: number): void {
    const a = this.objs[id], s = this.sh[id];
    if (a.length !== s.length) this.put(id, -1, a.length);
    for (let i = 0; i < a.length; i++) {
      const v = a[i], p = s[i];
      if (v !== p ? (v === v || p === p) : (v === 0 && 1 / v !== 1 / p)) { s[i] = v; this.put(id, i, v); }
    }
    s.length = a.length;
  }
  private _cs: any[] = []; private _cj = 0; private _csame = true;
  private readonly _mapStep = (v: any, k: any): void => { if (!this._csame) return; const s = this._cs, j = this._cj; if (!sameVal(k, s[j]) || !sameVal(v, s[j + 1])) this._csame = false; this._cj = j + 2; };
  private readonly _setStep = (v: any): void => { if (!this._csame) return; const s = this._cs, j = this._cj; if (!sameVal(v, s[j])) this._csame = false; this._cj = j + 1; };
  private readonly _mapFill = (v: any, k: any): void => { this._cs.push(k, v); };
  private readonly _setFill = (v: any): void => { this._cs.push(v); };
  private cmpColl(id: number): void {
    const o = this.objs[id], s = this.sh[id], kind = this.kinds[id];
    let same = true;
    if (kind === K_MAP) {
      if (o.size * 2 !== s.length) same = false;
      else { this._cs = s; this._cj = 0; this._csame = true; o.forEach(this._mapStep); same = this._csame; }
      if (!same) { s.length = 0; this._cs = s; o.forEach(this._mapFill); }
    } else if (kind === K_SET) {
      if (o.size !== s.length) same = false;
      else { this._cs = s; this._cj = 0; this._csame = true; o.forEach(this._setStep); same = this._csame; }
      if (!same) { s.length = 0; this._cs = s; o.forEach(this._setFill); }
    } else {
      const n = o.length;
      if (n !== s.length) same = false;
      else for (let i = 0; i < n; i++) { const x = o[i], y = s[i]; if (x !== y && (x === x || y === y)) { same = false; break; } }
      if (!same) this.sh[id] = (o as any).slice();
    }
    if (!same) this.sendWhole(id);
  }
  encode(): MirrorMsg {
    const m = this.msg = { born: [], n: 0, ch: this.chBuf, num: this.numBuf, any: this.anyBuf, lay: [], whole: [], free: [] };
    this.chN = 0; this.numN = 0; this.anyBuf.length = 0;
    const fixed = this.spec.fixedProtos;
    const n0 = this.objs.length;
    const from = Math.floor(this.auditAt * n0 / 30), to = Math.floor((this.auditAt + 1) * n0 / 30);
    this.auditAt = (this.auditAt + 1) % 30;
    for (let id = from; id < to; id++) {
      if (this.kinds[id] !== K_OBJ) continue;
      const o = this.objs[id];
      if (o === undefined) continue;
      if (fixed !== undefined && id !== 0 && fixed.has(Object.getPrototypeOf(o))) continue;
      const ks = keysOf(o, id === 0, this.spec), old = this.keys[id]!;
      let same = ks.length === old.length;
      if (same) for (let i = 0; i < ks.length; i++) if (ks[i] !== old[i]) { same = false; break; }
      if (same) continue;
      this.layoutChanges++;
      const was = new Map<string, unknown>(); for (let i = 0; i < old.length; i++) was.set(old[i], this.sh[id][i]);
      this.keys[id] = ks; this.cmps[id] = this.gen(ks);
      const s = new Array(ks.length);
      for (let i = 0; i < ks.length; i++) s[i] = was.has(ks[i]) ? was.get(ks[i]) : { __new: 1 };
      this.sh[id] = s;
      m.lay.push(id, ks);
    }
    const rest = this.spec.restProtos;
    let tq = this.now();
    for (let id = 0; id < this.objs.length; id++) {
      if (this.kinds[id] !== K_OBJ) continue;
      const o = this.objs[id];
      if (o === undefined) continue;
      const sh = this.sh[id];
      if (rest !== undefined && o.active === false && sh[0] === false && rest.has(Object.getPrototypeOf(o)) && this.keys[id]![0] === 'active') continue;
      this.cmps[id]!(o, sh, id, this);
    }
    let tn = this.now(); this.tObj += tn - tq; tq = tn;
    for (let id = 0; id < this.objs.length; id++) if (this.kinds[id] === K_ARR && this.objs[id] !== undefined) this.cmpArr(id);
    tn = this.now(); this.tArr += tn - tq; tq = tn;
    for (let id = 0; id < this.objs.length; id++) { const kd = this.kinds[id]; if (kd !== K_OBJ && kd !== K_ARR && this.objs[id] !== undefined) this.cmpColl(id); }
    tn = this.now(); this.tColl += tn - tq;
    return this.seal();
  }
  private seal(): MirrorMsg {
    const m = this.msg;
    m.n = this.chN;
    m.ch = this.chBuf.slice(0, this.chN * 3);
    m.num = this.numBuf.slice(0, this.numN);
    m.any = this.anyBuf.slice();
    return m;
  }
  sweep(): number {
    const live = new Uint8Array(this.objs.length);
    walkAll(this.g, this.spec, this.lib, (o) => { const id = this.ids.get(o); if (id !== undefined) live[id] = 1; });
    let n = 0;
    for (let id = 0; id < this.objs.length; id++) {
      if (live[id] || this.objs[id] === undefined) continue;
      this.ids.delete(this.objs[id]); this.objs[id] = undefined; this.sh[id] = []; this.keys[id] = null; this.cmps[id] = null;
      this.freeIds.push(id); this.msg.free.push(id); n++;
    }
    return n;
  }
}

export class MirrorView {
  objs: any[] = [];
  ids = new Map<any, number>();
  private keys: (string[] | null)[] = [];
  private kinds: number[] = [];
  private protoOf = new Map<string, object>();
  private makeOf = new Map<string, () => any>();
  constructor(private g: any, private spec: MirrorSpec, reg: ClassReg, private lib: LibIndex, makers?: Record<string, () => any>) {
    for (const k of Object.keys(reg)) this.protoOf.set(k, reg[k].prototype);
    if (makers) for (const k of Object.keys(makers)) this.makeOf.set(k, makers[k]);
  }
  seed(): void {
    walkAll(this.g, this.spec, this.lib, (o, kind, keys) => { const id = this.objs.length; this.objs[id] = o; this.ids.set(o, id); this.kinds[id] = kind; this.keys[id] = keys; });
  }
  private val(tag: number, v: unknown): unknown {
    if (tag === T_PRIM) return v;
    if (tag === T_REF) return this.objs[v as number];
    if (tag === T_LIB) return this.lib.objs[v as number];
    if (tag === T_ENG) return this.g;
    return undefined;
  }
  apply(m: MirrorMsg): void {
    const B = m.born;
    for (let i = 0; i < B.length; i += 4) {
      const id = B[i] as number, kind = B[i + 1] as number, ck = B[i + 2] as string, shape = B[i + 3] as any;
      let o: any;
      if (kind === K_ARR) o = [];
      else if (kind === K_MAP) o = new Map();
      else if (kind === K_SET) o = new Set();
      else if (kind === K_TYPED) { const C = (globalThis as any)[shape[0]]; o = new C(shape[1]); }
      else if (ck === '') o = {};
      else if (ck === '#null') o = Object.create(null);
      else { const mk = this.makeOf.get(ck); if (mk) o = mk(); else { const pr = this.protoOf.get(ck); o = pr ? Object.create(pr) : {}; } }
      const was = this.objs[id]; if (was !== undefined) this.ids.delete(was);
      this.objs[id] = o; this.ids.set(o, id); this.kinds[id] = kind; this.keys[id] = kind === K_OBJ ? shape : null;
    }
    const L = m.lay;
    for (let i = 0; i < L.length; i += 2) {
      const id = L[i] as number, ks = L[i + 1] as string[];
      const o = this.objs[id], old = this.keys[id] || [];
      const keep = new Set(ks);
      for (const k of old) if (!keep.has(k) && o && Object.prototype.hasOwnProperty.call(o, k)) delete o[k];
      this.keys[id] = ks;
    }
    const C = m.ch, NV = m.num, AV = m.any;
    let ni = 0, ai = 0;
    for (let i = 0, e = m.n * 3; i < e; i += 3) {
      const id = C[i], slot = C[i + 1], tag = C[i + 2];
      let v: unknown;
      if (tag === T_PRIM) v = NV[ni++];
      else if (tag === T_REF) v = this.objs[NV[ni++]];
      else if (tag === T_LIB) v = this.lib.objs[NV[ni++]];
      else if (tag === T_ANY) v = AV[ai++];
      else if (tag === T_ENG) v = this.g;
      else continue;
      const o = this.objs[id];
      if (o === undefined) continue;
      if (this.kinds[id] === K_OBJ) o[this.keys[id]![slot]] = v;
      else if (slot === -1) o.length = v as number;
      else o[slot] = v;
    }
    const W = m.whole;
    for (let i = 0; i < W.length; i += 2) {
      const id = W[i] as number, c = W[i + 1] as any;
      const o = this.objs[id];
      if (o === undefined) continue;
      const kind = this.kinds[id];
      if (kind === K_TYPED) { if (o.length === c.length) o.set(c); continue; }
      if (kind === K_MAP) { o.clear(); for (let k = 0; k < c.length; k += 4) o.set(this.val(c[k], c[k + 1]), this.val(c[k + 2], c[k + 3])); }
      else { o.clear(); for (let k = 0; k < c.length; k += 2) o.add(this.val(c[k], c[k + 1])); }
    }
    for (const id of m.free) { const o = this.objs[id]; if (o !== undefined) this.ids.delete(o); this.objs[id] = undefined; this.keys[id] = null; }
  }
}

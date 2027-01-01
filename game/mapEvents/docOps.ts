import type {
  AreaGroup, TankGroup, EntityForm, EntityType, Id, MapEventsDoc, Named, PlacedEntity, Ref, Row, Rule, SpawnCard, SpawnGroup, StatusDef, TimerDef, VarDef, WaveOverride, WavePlan, ZoneLike, Num,
} from './doc';
import { DEFAULT_PLACE_RULE, SIDE_WORDS, newEventsDoc, shiftShape, flipShape } from './doc';
import { kindOf, darkStepHides, botsSayHides, TEXT_TOKENS, type Family, type Field, type KindDef } from './registry';
import { evalNum } from './num';
import { WALL_RULES } from '../wallTypes';
import { SMALL_FIX } from '../smallFixSwitch';
import { colourWordShown } from './colourWord';
import { BOSS_FAMILIES, bossCardWord } from '../bossPlayWords';
import { BECOME_DREADS } from '../dreadForgeWords';
export function zoneRectRowKey(more: readonly { gx: number; gy: number; cw: number; ch: number }[], k: number): string {
  const m = more[k];
  if (SMALL_FIX.R1017 === 0) return `${m.gx},${m.gy}`;
  let copy = 0;
  for (let i = 0; i < k; i++) { const o = more[i]; if (o.gx === m.gx && o.gy === m.gy && o.cw === m.cw && o.ch === m.ch) copy++; }
  return `${m.gx},${m.gy},${m.cw},${m.ch}#${copy}`;
}

export type Path = readonly (string | number)[];

export function getAt(root: unknown, path: Path): unknown {
  let v: unknown = root;
  for (const k of path) { if (v === null || typeof v !== 'object') return undefined; v = (v as Record<string | number, unknown>)[k]; }
  return v;
}
export function setAt<T>(root: T, path: Path, value: unknown): T {
  if (path.length === 0) return value as T;
  const [k, ...rest] = path;
  const here = (root ?? (typeof k === 'number' ? [] : {})) as Record<string | number, unknown>;
  const child = setAt(here[k], rest, value);
  if (child === here[k] && (value !== undefined || k in here)) return root;
  if (Array.isArray(here)) { const a = here.slice(); a[k as number] = child; return a as unknown as T; }
  const o = { ...here };
  if (child === undefined) delete o[k]; else o[k] = child;
  return o as unknown as T;
}
export function insertAt<T>(root: T, listPath: Path, index: number, value: unknown): T {
  const list = (getAt(root, listPath) as unknown[] | undefined) ?? [];
  const a = list.slice();
  a.splice(index < 0 || index > a.length ? a.length : index, 0, value);
  return setAt(root, listPath, a);
}
export function removeAt<T>(root: T, listPath: Path, index: number): T {
  const list = (getAt(root, listPath) as unknown[] | undefined) ?? [];
  if (index < 0 || index >= list.length) return root;
  const a = list.slice();
  a.splice(index, 1);
  return setAt(root, listPath, a);
}
export function moveAt<T>(root: T, listPath: Path, from: number, to: number): T {
  const list = (getAt(root, listPath) as unknown[] | undefined) ?? [];
  if (from === to || from < 0 || from >= list.length || to < 0 || to >= list.length) return root;
  const a = list.slice();
  const [x] = a.splice(from, 1);
  a.splice(to, 0, x);
  return setAt(root, listPath, a);
}

export function withIds<T>(doc: MapEventsDoc | undefined, build: (id: () => Id, base: MapEventsDoc) => T): { doc: MapEventsDoc; value: T } {
  const base = doc ?? newEventsDoc();
  let next = base.nextId;
  const value = build(() => next++, base);
  return { doc: { ...base, nextId: next }, value };
}

function defaultOf(f: Field): unknown {
  switch (f.t) {
    case 'num': case 'int': case 'bool': case 'enum': case 'text': return f.def;
    case 'target': return f.def;
    default: return undefined;
  }
}
export function makeRow(id: Id, family: Family, word: string): Row {
  const d = kindOf(family, word);
  const a: Record<string, unknown> = {};
  if (d) for (const k of Object.keys(d.fields)) { const v = defaultOf(d.fields[k]); if (v !== undefined) a[k] = v; }
  return { id, k: word, a };
}

export function freeName(prefix: string, taken: readonly { name?: string }[]): string {
  const names = new Set(taken.map(t => t.name));
  if (!names.has(prefix)) return prefix;
  for (let i = 2; ; i++) if (!names.has(`${prefix} ${i}`)) return `${prefix} ${i}`;
}
export type NamedList = 'types' | 'placed' | 'plans' | 'rules' | 'sequences' | 'vars' | 'timers' | 'statuses' | 'signals' | 'tags' | 'folders' | 'areaGroups' | 'tankGroups';

export function indexOfId(doc: MapEventsDoc | undefined, list: NamedList, id: Id): number {
  const a = doc?.[list] as { id: Id }[] | undefined;
  return a ? a.findIndex(x => x.id === id) : -1;
}
export function renameThing(doc: MapEventsDoc, list: NamedList, id: Id, name: string): MapEventsDoc {
  const i = indexOfId(doc, list, id);
  return i < 0 ? doc : setAt(doc, [list, i, 'name'], name);
}
export function removeThing(doc: MapEventsDoc, list: NamedList, id: Id): MapEventsDoc {
  return removeAt(doc, [list], indexOfId(doc, list, id));
}

export function addRule(doc: MapEventsDoc | undefined, name: string, whenWord?: string, folder?: Id): { doc: MapEventsDoc; id: Id } {
  const r = withIds(doc, (id, base) => {
    const rule: Rule = { id: id(), name: freeName(name, base.rules ?? []), when: whenWord ? [makeRow(id(), 'trigger', whenWord)] : [], cond: [], then: [] };
    if (folder !== undefined) rule.folder = folder;
    return rule;
  });
  return { doc: { ...r.doc, rules: [...(r.doc.rules ?? []), r.value] }, id: r.value.id };
}
export function addRowAt(doc: MapEventsDoc, listPath: Path, family: Family, word: string, index = -1): { doc: MapEventsDoc; id: Id } {
  const r = withIds(doc, id => makeRow(id(), family, word));
  return { doc: insertAt(r.doc, listPath, index, r.value), id: r.value.id };
}
export function setRowField(doc: MapEventsDoc, rowPath: Path, field: string, value: unknown): MapEventsDoc {
  return setAt(doc, [...rowPath, 'a', field], value);
}
export function changeRowKind(doc: MapEventsDoc, rowPath: Path, family: Family, word: string): MapEventsDoc {
  const old = getAt(doc, rowPath) as Row;
  const fresh = makeRow(old.id, family, word);
  const d = kindOf(family, word);
  const was = SMALL_FIX.G845 !== 0 ? kindOf(family, old.k) : undefined;
  if (d) for (const k of Object.keys(old.a)) if (d.fields[k] && (SMALL_FIX.G845 === 0 || sameWordMeaning(was?.fields[k], d.fields[k], old.a[k]))) fresh.a[k] = old.a[k];
  if (SMALL_FIX.G843 !== 0) { if (old.note !== undefined) fresh.note = old.note; if (old.off) fresh.off = true; }
  return setAt(doc, rowPath, fresh);
}
function sameWordMeaning(from: Field | undefined, to: Field, v: unknown): boolean {
  if (!from) return true;
  if (from.t !== to.t) return false;
  switch (to.t) {
    case 'ref': case 'refs': return (from as { of: unknown }).of === to.of;
    case 'enum': return typeof v === 'string' && to.of.includes(v);
    case 'int': return typeof v === 'number' && v >= to.min && v <= to.max;
    case 'num': return SMALL_FIX.G966 === 0 || typeof v !== 'number' || ((to.min === undefined || v >= to.min) && (to.max === undefined || v <= to.max));
    case 'target': return !to.only || (!!v && typeof v === 'object' && to.only.includes((v as { w: string }).w));
    default: return true;
  }
}
export function duplicateRule(doc: MapEventsDoc, id: Id): { doc: MapEventsDoc; id: Id } {
  const i = indexOfId(doc, 'rules', id);
  if (i < 0) return { doc, id };
  const r = withIds(doc, (take, base) => {
    const copy = ownParams(base.rules![i], reId(base.rules![i], take) as Rule);
    copy.name = freeName(copy.name, base.rules!);
    delete copy.shipped; delete copy.shortcut;
    return copy;
  });
  return { doc: insertAt(r.doc, ['rules'], i + 1, r.value), id: r.value.id };
}
function ownParams(orig: Rule, copy: Rule): Rule {
  if (SMALL_FIX.G873 === 0 || !Array.isArray(orig.params) || !Array.isArray(copy.params)) return copy;
  const map = new Map<number, number>();
  orig.params.forEach((q, k) => { const c = copy.params![k]; if (q && c && typeof q.id === 'number' && q.id !== c.id) map.set(q.id, c.id); });
  if (map.size === 0) return copy;
  const walk = (x: unknown): unknown => {
    if (typeof x === 'string') return x.replace(/\{(\d+)\}/g, (m, d: string) => { const n = map.get(Number(d)); return n !== undefined ? `{${n}}` : m; });
    if (x === null || typeof x !== 'object') return x;
    if (Array.isArray(x)) return x.map(walk);
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(x as object)) out[k] = walk((x as Record<string, unknown>)[k]);
    return out;
  };
  const out = walk(copy) as Rule;
  out.name = copy.name;
  return out;
}
function reId(v: unknown, take: () => Id): unknown {
  if (v === null || typeof v !== 'object') return v;
  if (Array.isArray(v)) return v.map(x => reId(x, take));
  const o = v as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(o)) out[k] = reId(o[k], take);
  if (typeof o.id === 'number' && typeof o.n !== 'string') out.id = take();
  return out;
}

const _pasteTokens = new WeakMap<object, Map<number, string>>();
const _pasteKinds = new WeakMap<object, Map<number, string>>();
const _docLine = new WeakMap<object, object>();
const _pasteFrom = new WeakMap<object, { line: object; nextId: number }>();
function docLineOf(doc: object): object { let t = _docLine.get(doc); if (t === undefined) { t = {}; _docLine.set(doc, t); } return t; }
export function carryDocLine(from: object | undefined, to: object | undefined): void {
  if (SMALL_FIX.G1046 === 0 || from === undefined || to === undefined || from === to || _docLine.has(to)) return;
  _docLine.set(to, docLineOf(from));
}
function kindsOf(doc: MapEventsDoc | undefined, zones: readonly ZoneLike[]): Map<number, string> {
  const m = new Map<number, string>();
  if (doc) {
    const lists: [string, unknown][] = [['types', doc.types], ['placed', doc.placed], ['plans', doc.plans], ['rules', doc.rules], ['sequences', doc.sequences], ['vars', doc.vars],
      ['timers', doc.timers], ['statuses', doc.statuses], ['signals', doc.signals], ['tags', doc.tags], ['folders', doc.folders], ['areaGroups', doc.areaGroups], ['tankGroups', doc.tankGroups]];
    for (const [k, list] of lists) if (Array.isArray(list)) for (const t of list as { id: number }[]) if (!m.has(t.id)) m.set(t.id, k);
    for (const t of doc.types ?? []) for (const f of t.forms) if (!m.has(f.id)) m.set(f.id, 'forms');
  }
  for (const z of zones) if (typeof z.uid === 'number' && !m.has(z.uid)) m.set(z.uid, 'zones');
  return m;
}
const TOKEN_RE = /\{(\d+)\}/g;
const NAME_TOKEN_RE = /\{name:(\d+)\}/g;
function tokenNamesOf(doc: MapEventsDoc | undefined): Map<number, string> {
  const m = new Map<number, string>();
  if (doc) for (const list of [doc.vars, doc.timers, doc.tags, doc.types]) if (Array.isArray(list)) for (const t of list as { id: number; name: string }[]) m.set(t.id, t.name);
  return m;
}
function eachString(v: unknown, f: (s: string) => string): unknown {
  if (typeof v === 'string') return f(v);
  if (v === null || typeof v !== 'object') return v;
  if (Array.isArray(v)) return v.map(x => eachString(x, f));
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(v as object)) out[k] = eachString((v as Record<string, unknown>)[k], f);
  return out;
}
export function copyForPaste<T>(v: T, doc: MapEventsDoc | undefined, zones: readonly ZoneLike[]): T {
  const copy = JSON.parse(JSON.stringify(v)) as T;
  if (SMALL_FIX.G839 !== 0 && copy !== null && typeof copy === 'object') {
    const names = tokenNamesOf(doc), seen = new Map<number, string>();
    eachString(copy, s => {
      for (const m of s.matchAll(TOKEN_RE)) { const n = names.get(Number(m[1])); if (n !== undefined) seen.set(Number(m[1]), n); }
      if (SMALL_FIX.R1179N !== 0) for (const m of s.matchAll(NAME_TOKEN_RE)) { const n = names.get(Number(m[1])); if (n !== undefined) seen.set(Number(m[1]), n); }
      return s;
    });
    if (seen.size) _pasteTokens.set(copy as unknown as object, seen);
  }
  if (SMALL_FIX.G1047 !== 0 && copy !== null && typeof copy === 'object') _pasteKinds.set(copy as unknown as object, kindsOf(doc, zones));
  if (SMALL_FIX.G1046 !== 0 && doc !== undefined && copy !== null && typeof copy === 'object') _pasteFrom.set(copy as unknown as object, { line: docLineOf(doc), nextId: doc.nextId ?? 0 });
  if (!SMALL_FIX.GH500) return copy;
  const byId = namesOf(doc, zones);
  const walk = (x: unknown): void => {
    if (x === null || typeof x !== 'object') return;
    if (Array.isArray(x)) { for (const y of x) walk(y); return; }
    const o = x as Record<string, unknown>;
    if (typeof o.id === 'number' && typeof o.n === 'string' && !('k' in o)) { const now = byId(o.id); if (now !== undefined) o.n = now; return; }
    for (const k of Object.keys(o)) walk(o[k]);
  };
  walk(copy);
  return copy;
}
function relink(v: unknown, doc: MapEventsDoc, zones: readonly ZoneLike[], take?: () => Id): unknown {
  const toks = SMALL_FIX.G839 !== 0 && v !== null && typeof v === 'object' ? _pasteTokens.get(v as object) : undefined;
  const kinds = SMALL_FIX.G1047 !== 0 && v !== null && typeof v === 'object' ? _pasteKinds.get(v as object) : undefined;
  const from = SMALL_FIX.G1046 !== 0 && v !== null && typeof v === 'object' ? _pasteFrom.get(v as object) : undefined;
  const same = from !== undefined && _docLine.get(doc) === from.line && (doc.nextId ?? 0) >= from.nextId;
  if (toks) {
    const here = tokenNamesOf(doc), byNameHere = new Map<string, number>();
    for (const [id, n] of here) if (!byNameHere.has(n)) byNameHere.set(n, id);
    v = eachString(v, s => s.replace(TOKEN_RE, (m, d: string) => {
      const n = toks.get(Number(d));
      if (n === undefined || here.get(Number(d)) === n || (same && here.has(Number(d)))) return m;
      const id = byNameHere.get(n);
      return id !== undefined ? `{${id}}` : `{${n}}`;
    }));
    if (SMALL_FIX.R1179N !== 0) {
      const tagHere = new Map<string, number>();
      if (Array.isArray(doc.tags)) for (const t of doc.tags) if (!tagHere.has(t.name)) tagHere.set(t.name, t.id);
      v = eachString(v, s => (s.includes('{name:') ? s.replace(NAME_TOKEN_RE, (m, d: string) => {
        const n = toks.get(Number(d));
        if (n === undefined || here.get(Number(d)) === n || (same && here.has(Number(d)))) return m;
        const id = tagHere.get(n);
        return id !== undefined ? `{name:${id}}` : `{name:${n}}`;
      }) : s));
    }
  }
  const byId = namesOf(doc, zones);
  const byName = new Map<string, number>();
  for (const list of [doc.types, doc.placed, doc.plans, doc.rules, doc.sequences, doc.vars, doc.timers, doc.statuses, doc.signals, doc.tags, doc.folders, doc.areaGroups, doc.tankGroups]) {
    if (Array.isArray(list)) for (const t of list as { id: number; name: string }[]) if (!byName.has(t.name)) byName.set(t.name, t.id);
  }
  for (const z of zones) if (typeof z.uid === 'number' && z.name && !byName.has(z.name)) byName.set(z.name, z.uid);
  const here = kinds ? kindsOf(doc, zones) : null;
  const byKindName = kinds ? new Map<string, Map<string, number>>() : null;
  if (byKindName) {
    const add = (k: string, name: string, id: number) => { let m = byKindName.get(k); if (!m) { m = new Map(); byKindName.set(k, m); } if (!m.has(name)) m.set(name, id); };
    const lists: [string, unknown][] = [['types', doc.types], ['placed', doc.placed], ['plans', doc.plans], ['rules', doc.rules], ['sequences', doc.sequences], ['vars', doc.vars],
      ['timers', doc.timers], ['statuses', doc.statuses], ['signals', doc.signals], ['tags', doc.tags], ['folders', doc.folders], ['areaGroups', doc.areaGroups], ['tankGroups', doc.tankGroups]];
    for (const [k, list] of lists) if (Array.isArray(list)) for (const t of list as { id: number; name: string }[]) add(k, t.name, t.id);
    for (const t of doc.types ?? []) for (const f of t.forms) add('forms', f.name, f.id);
    for (const z of zones) if (typeof z.uid === 'number' && z.name) add('zones', z.name, z.uid);
  }
  const walk = (x: unknown): unknown => {
    if (x === null || typeof x !== 'object') return x;
    if (Array.isArray(x)) return x.map(walk);
    const o = x as Record<string, unknown>;
    if (typeof o.id === 'number' && typeof o.n === 'string' && !('k' in o)) {
      const kind = kinds ? kinds.get(o.id) : undefined;
      if (same) { const now = byId(o.id); if (now !== undefined && (kind === undefined || here === null || here.get(o.id) === kind)) return now === o.n ? o : { ...o, n: now }; }
      if (byId(o.id) === o.n && (kind === undefined || here!.get(o.id) === kind)) return o;
      const found = kind !== undefined ? byKindName!.get(kind)?.get(o.n) : byName.get(o.n);
      if (found !== undefined) return { ...o, id: found };
      if (SMALL_FIX.GH500 && take && byId(o.id) !== undefined) return { ...o, id: take() };
      return o;
    }
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(o)) out[k] = walk(o[k]);
    return out;
  };
  return walk(v);
}
export function pasteRule(doc: MapEventsDoc | undefined, zones: readonly ZoneLike[], rule: Rule, at = -1): { doc: MapEventsDoc; id: Id } {
  const r = withIds(doc, (take, base) => {
    const linked = relink(rule, base, zones, take) as Rule;
    const copy = ownParams(linked, reId(linked, take) as Rule);
    copy.name = freeName(copy.name, base.rules ?? []);
    delete copy.shipped; delete copy.shortcut; delete copy.folder;
    return copy;
  });
  return { doc: insertAt(r.doc, ['rules'], at, r.value), id: r.value.id };
}
export function pastePlan(doc: MapEventsDoc | undefined, zones: readonly ZoneLike[], plan: WavePlan): { doc: MapEventsDoc; id: Id } {
  const r = withIds(doc, (take, base) => {
    const linked = relink(plan, base, zones, take) as WavePlan;
    const copy = reId(linked, take) as WavePlan;
    if (SMALL_FIX.G837 !== 0 && copy.cells?.length) {
      const map = new Map<number, number>();
      const pair = (a: unknown, b: unknown): void => {
        if (a === null || typeof a !== 'object' || b === null || typeof b !== 'object') return;
        if (Array.isArray(a)) { a.forEach((x, k) => pair(x, (b as unknown[])[k])); return; }
        const o = a as Record<string, unknown>, p = b as Record<string, unknown>;
        if (typeof o.id === 'number' && typeof p.id === 'number' && typeof o.n !== 'string') map.set(o.id, p.id);
        for (const k of Object.keys(o)) if (k !== 'cells') pair(o[k], p[k]);
      };
      pair(linked, copy);
      copy.cells = copy.cells.map(c => ({ ...c, g: map.get(c.g) ?? c.g }));
    }
    copy.name = freeName(copy.name, base.plans ?? []);
    return copy;
  });
  return { doc: { ...r.doc, plans: [...(r.doc.plans ?? []), r.value] }, id: r.value.id };
}
export function pasteLine(doc: MapEventsDoc, zones: readonly ZoneLike[], listPath: Path, line: SpawnGroup): MapEventsDoc {
  const r = withIds(doc, (take, base) => reId(relink(line, base, zones, take), take) as SpawnGroup);
  return insertAt(r.doc, listPath, -1, r.value);
}
const copyStep = (): number => SMALL_FIX.R1357 !== 0 ? 0 : 1;
export function duplicatePlaced(doc: MapEventsDoc, id: Id): { doc: MapEventsDoc; id: Id } {
  const i = indexOfId(doc, 'placed', id);
  if (i < 0) return { doc, id };
  const r = withIds(doc, (take, base) => {
    const p = base.placed![i], d = copyStep();
    const copy = { ...p, id: take(), name: freeName(p.name, base.placed!), cx: p.cx + d, cy: p.cy + d } as PlacedEntity;
    if (SMALL_FIX.G838 !== 0 && p.spots) copy.spots = p.spots.map(s => ({ ...s, cx: s.cx + d, cy: s.cy + d }));
    return copy;
  });
  return { doc: insertAt(r.doc, ['placed'], i + 1, r.value), id: r.value.id };
}
function _hisCopy<Z extends ZoneLike>(z: Z): Z {
  if (SMALL_FIX.C640 === 0) return z;
  const o = { ...z } as Z & { modeBase?: boolean; modeName?: string; modeRockClear?: boolean };
  delete o.modeBase; delete o.modeName; delete o.modeRockClear;
  return o;
}
export function duplicateZone(root: MapEventsDoc, index: number, zonesKey = '@zones'): { doc: MapEventsDoc; id: Id } {
  const zones = (root as Record<string, unknown>)[zonesKey] as (ZoneLike & { behaviors?: Row[] })[];
  const z = zones[index];
  if (!z) return { doc: root, id: -1 };
  const nextZoneId = zones.reduce((m, q) => Math.max(m, q.id), 0) + 1;
  const r = withIds(root, take => {
    const copy = _hisCopy(reId(z, take) as ZoneLike);
    const names = new Set(zones.map(q => q.name));
    let name = z.name ?? 'Area';
    for (let i = 2; names.has(name); i++) name = `${z.name ?? 'Area'} ${i}`;
    const d = copyStep();
    const out: ZoneLike = { ...copy, id: nextZoneId, uid: take(), name, gx: z.gx + d, gy: z.gy + d };
    if (z.more) out.more = z.more.map(m => ({ ...m, gx: m.gx + d, gy: m.gy + d }));
    if (z.shape) out.shape = shiftShape(z.shape, d, d);
    return out;
  });
  return { doc: { ...r.doc, [zonesKey]: [...zones, r.value] } as MapEventsDoc, id: nextZoneId };
}
const FLIPS: readonly [boolean, boolean][] = [[true, false], [false, true], [true, true]];
export function mirrorPlaced(doc: MapEventsDoc, id: Id, w: number, h: number): MapEventsDoc {
  const i = indexOfId(doc, 'placed', id);
  if (i < 0) return doc;
  const p = doc.placed![i];
  const seen = [[p.cx, p.cy]];
  let next = doc;
  for (const [fx, fy] of FLIPS) {
    const cx = fx ? w - p.cx : p.cx, cy = fy ? h - p.cy : p.cy;
    if (seen.some(s => Math.abs(s[0] - cx) < 0.01 && Math.abs(s[1] - cy) < 0.01)) continue;
    seen.push([cx, cy]);
    const r = withIds(next, (take, base) => {
      const copy = { ...p, id: take(), name: freeName(p.name, base.placed!), cx, cy } as PlacedEntity;
      if (SMALL_FIX.G838 !== 0 && p.spots) copy.spots = p.spots.map(s => ({ ...s, cx: fx ? w - s.cx : s.cx, cy: fy ? h - s.cy : s.cy }));
      return copy;
    });
    next = { ...r.doc, placed: [...r.doc.placed!, r.value] };
  }
  return next;
}
export function mirrorZone(root: MapEventsDoc, index: number, w: number, h: number, zonesKey = '@zones'): MapEventsDoc {
  const zones0 = (root as Record<string, unknown>)[zonesKey] as (ZoneLike & { behaviors?: Row[] })[];
  const z = zones0[index];
  if (!z) return root;
  const flip = (q: { gx: number; gy: number; cw: number; ch: number }, fx: boolean, fy: boolean) => ({ ...q, gx: fx ? w - q.gx - q.cw : q.gx, gy: fy ? h - q.gy - q.ch : q.gy });
  const keyOf = (fx: boolean, fy: boolean): string => {
    if (SMALL_FIX.G858 === 0) { const s = flip(z, fx, fy); return `${s.gx},${s.gy}`; }
    const parts = [z, ...(z.more ?? [])].map(q => { const f = flip(q, fx, fy); return `${f.gx},${f.gy},${f.cw},${f.ch}`; }).sort();
    return parts.join(';') + (z.shape ? '|' + JSON.stringify(flipShape(z.shape, w, h, fx, fy)) : '');
  };
  const seen = [keyOf(false, false)];
  let next = root;
  for (const [fx, fy] of FLIPS) {
    const spot = flip(z, fx, fy), key = keyOf(fx, fy);
    if (seen.includes(key)) continue;
    seen.push(key);
    const zones = (next as Record<string, unknown>)[zonesKey] as (ZoneLike & { behaviors?: Row[] })[];
    const nextZoneId = zones.reduce((m, q) => Math.max(m, q.id), 0) + 1;
    const r = withIds(next, take => {
      const copy = _hisCopy(reId(z, take) as ZoneLike);
      const out: ZoneLike = { ...copy, id: nextZoneId, uid: take(), name: freeName(z.name ?? 'Area', zones as { name?: string }[]), gx: spot.gx, gy: spot.gy };
      if (z.more) out.more = z.more.map(m => flip(m, fx, fy));
      if (z.shape) out.shape = flipShape(z.shape, w, h, fx, fy);
      return out;
    });
    next = { ...r.doc, [zonesKey]: [...zones, r.value] } as MapEventsDoc;
  }
  return next;
}
export function tokensToNames(text: string, name: (id: number) => string | undefined): string {
  const t = SMALL_FIX.R1179N !== 0 && text.includes('{name:') ? text.replace(NAME_TOKEN_RE, (m, id: string) => { const n = name(Number(id)); return n !== undefined ? `{name:${n}}` : m; }) : text;
  return t.replace(/\{(\d+)\}/g, (m, id: string) => { const n = name(Number(id)); return n !== undefined ? `{${n}}` : m; });
}
export function tokensToIds(text: string, doc: MapEventsDoc | undefined, was?: string): string {
  if (!doc) return text;
  const by = new Map<string, number>();
  if (SMALL_FIX.G1013 !== 0 && was) {
    const lists = [doc.vars, doc.timers, doc.tags, doc.types];
    for (const m of was.matchAll(/\{(\d+)\}/g)) {
      const id = Number(m[1]);
      for (const list of lists) if (Array.isArray(list)) { const t = (list as { id: number; name: string }[]).find(q => q.id === id); if (t) { if (!by.has(t.name)) by.set(t.name, t.id); break; } }
    }
  }
  for (const list of [doc.vars, doc.timers, doc.tags, doc.types]) if (Array.isArray(list)) for (const t of list as { id: number; name: string }[]) if (!by.has(t.name)) by.set(t.name, t.id);
  if (SMALL_FIX.R1179N !== 0 && text.includes('{name:') && Array.isArray(doc.tags)) {
    const tags = new Map<string, number>();
    for (const t of doc.tags) if (!tags.has(t.name)) tags.set(t.name, t.id);
    text = text.replace(/\{name:([^{}]+)\}/g, (m, w: string) => { const id = tags.get(w); return id !== undefined ? `{name:${id}}` : m; });
  }
  return text.replace(/\{([^{}]+)\}/g, (m, w: string) => { if (SMALL_FIX.G859 !== 0 && BUILT_IN_WORDS.has(w)) return m; const id = by.get(w); return id !== undefined ? `{${id}}` : m; });
}
const BUILT_IN_WORDS: ReadonlySet<string> = new Set<string>(TEXT_TOKENS);

export function fillDown(doc: MapEventsDoc, overridesPath: Path, index: number, n: number): MapEventsDoc {
  const list = getAt(doc, overridesPath) as WaveOverride[];
  const o = list[index];
  const w0 = o?.test?.list?.[0];
  if (w0 === undefined) return doc;
  const taken = new Set(list.flatMap(x => x.test.list ?? []));
  const r = withIds(doc, take => {
    const made: WaveOverride[] = [];
    for (let k = 1; k <= n; k++) if (!taken.has(w0 + k)) { const c = reId(o, take) as WaveOverride; c.test = { list: [w0 + k] }; made.push(c); }
    return made;
  });
  return setAt(r.doc, overridesPath, [...list, ...r.value]);
}
export function ramp(doc: MapEventsDoc, overridesPath: Path, from: number, step: number): MapEventsDoc {
  const list = getAt(doc, overridesPath) as WaveOverride[];
  const w0 = list[from]?.test?.list?.[0];
  if (w0 === undefined) return doc;
  return setAt(doc, overridesPath, list.map(o => {
    const w = o.test.list?.[0];
    if (w === undefined || w <= w0) return o;
    return { ...o, groups: o.groups.map(g => (typeof g.count === 'number' ? { ...g, count: Math.max(0, g.count + step * (w - w0)) } : g)) };
  }));
}

export function addTag(doc: MapEventsDoc | undefined, name: string): { doc: MapEventsDoc; ref: Ref } {
  const r = withIds(doc, (id, base) => ({ id: id(), name: freeName(name, base.tags ?? []) } as Named));
  return { doc: { ...r.doc, tags: [...(r.doc.tags ?? []), r.value] }, ref: { id: r.value.id, n: r.value.name } };
}
export function addNamed(doc: MapEventsDoc | undefined, list: 'signals' | 'folders', name: string): { doc: MapEventsDoc; ref: Ref } {
  const r = withIds(doc, (id, base) => ({ id: id(), name: freeName(name, (base[list] as Named[]) ?? []) } as Named));
  return { doc: { ...r.doc, [list]: [...((r.doc[list] as Named[]) ?? []), r.value] }, ref: { id: r.value.id, n: r.value.name } };
}
export function addTimer(doc: MapEventsDoc | undefined, name: string, seconds: Num = 60): { doc: MapEventsDoc; ref: Ref } {
  const r = withIds(doc, (id, base) => ({ id: id(), name: freeName(name, base.timers ?? []), seconds } as TimerDef));
  return { doc: { ...r.doc, timers: [...(r.doc.timers ?? []), r.value] }, ref: { id: r.value.id, n: r.value.name } };
}
export function addVar(doc: MapEventsDoc | undefined, name: string): { doc: MapEventsDoc; ref: Ref } {
  const r = withIds(doc, (id, base) => ({ id: id(), name: freeName(name, base.vars ?? []), kind: 'number', start: 0, scope: 'match' } as VarDef));
  return { doc: { ...r.doc, vars: [...(r.doc.vars ?? []), r.value] }, ref: { id: r.value.id, n: r.value.name } };
}
export function addStatus(doc: MapEventsDoc | undefined, name: string): { doc: MapEventsDoc; ref: Ref } {
  const r = withIds(doc, (id, base) => ({ id: id(), name: freeName(name, base.statuses ?? []), seconds: 5, effects: [] } as StatusDef));
  return { doc: { ...r.doc, statuses: [...(r.doc.statuses ?? []), r.value] }, ref: { id: r.value.id, n: r.value.name } };
}
export function addTankGroup(doc: MapEventsDoc | undefined, name: string): { doc: MapEventsDoc; ref: Ref } {
  const r = withIds(doc, (id, base) => ({ id: id(), name: freeName(name, base.tankGroups ?? []), tanks: [] } as TankGroup));
  return { doc: { ...r.doc, tankGroups: [...(r.doc.tankGroups ?? []), r.value] }, ref: { id: r.value.id, n: r.value.name } };
}
export function addAreaGroup(doc: MapEventsDoc | undefined, name: string, members: Ref[] = []): { doc: MapEventsDoc; ref: Ref } {
  const r = withIds(doc, (id, base) => ({ id: id(), name: freeName(name, base.areaGroups ?? []), members } as AreaGroup));
  return { doc: { ...r.doc, areaGroups: [...(r.doc.areaGroups ?? []), r.value] }, ref: { id: r.value.id, n: r.value.name } };
}

export function addEntityType(doc: MapEventsDoc | undefined, name: string, tank: string, teamWord = 'againstPlayer', placed = true): { doc: MapEventsDoc; ref: Ref } {
  const r = withIds(doc, (id, base) => ({
    id: id(), name: freeName(name, base.types ?? []), side: { team: teamWord }, stands: placed,
    forms: [{ id: id(), name: 'Form 1', tank }],
  } as EntityType));
  return { doc: { ...r.doc, types: [...(r.doc.types ?? []), r.value] }, ref: { id: r.value.id, n: r.value.name } };
}
export function addForm(doc: MapEventsDoc, typeId: Id, name: string, tank: string): { doc: MapEventsDoc; id: Id } {
  const i = indexOfId(doc, 'types', typeId);
  if (i < 0) return { doc, id: -1 };
  const r = withIds(doc, id => ({ id: id(), name, tank } as EntityForm));
  return { doc: insertAt(r.doc, ['types', i, 'forms'], -1, r.value), id: r.value.id };
}
export function setBecome(doc: MapEventsDoc, typeId: Id, tank: string | null, bothWays = true, name = 'After Death', keepTank = false): MapEventsDoc {
  const i = indexOfId(doc, 'types', typeId);
  if (i < 0) return doc;
  const t = doc.types![i];
  if (tank === null) {
    const forms = t.forms.map(f => { const c = { ...f }; delete c.onDeath; return c; });
    return setAt(doc, ['types', i, 'forms'], forms);
  }
  const first = t.forms[0];
  let next = doc, second = t.forms[1];
  if (!second) { const a = addForm(next, typeId, name, tank); next = a.doc; second = (next.types![i].forms[1]); }
  else if (!(keepTank && SMALL_FIX.G781 !== 0)) next = setAt(next, ['types', i, 'forms', 1, 'tank'], tank);
  next = setAt(next, ['types', i, 'forms', 0, 'onDeath'], { ...(first.onDeath ?? {}), to: second.id, team: first.onDeath?.team ?? 'form' });
  if (bothWays) next = setAt(next, ['types', i, 'forms', 1, 'onDeath'], { ...(second.onDeath ?? {}), to: first.id, team: second.onDeath?.team ?? 'form' });
  else if (SMALL_FIX.G1055 === 0 || second.onDeath?.to === first.id) next = setAt(next, ['types', i, 'forms', 1, 'onDeath'], undefined);
  return next;
}
export function placeEntity(doc: MapEventsDoc, type: Ref, cx: number, cy: number, home?: Ref): { doc: MapEventsDoc; id: Id } {
  const r = withIds(doc, (id, base) => {
    const p: PlacedEntity = { id: id(), name: freeName(type.n || 'Map Entity', base.placed ?? []), type, cx, cy };
    if (home) p.home = home;
    return p;
  });
  return { doc: { ...r.doc, placed: [...(r.doc.placed ?? []), r.value] }, id: r.value.id };
}

export function addPlan(doc: MapEventsDoc | undefined, name: string): { doc: MapEventsDoc; ref: Ref } {
  const r = withIds(doc, (id, base) => ({
    id: id(), name: freeName(name, base.plans ?? []), start: { on: 'match', delay: 5 }, first: 1, last: null, stream: 10, compose: { mode: 'counts' },
    groups: [], advance: { on: 'cleared', break: 10 }, place: DEFAULT_PLACE_RULE, side: { team: 'againstPlayer' },
  } as WavePlan));
  return { doc: { ...r.doc, plans: [...(r.doc.plans ?? []), r.value] }, ref: { id: r.value.id, n: r.value.name } };
}
export function addGroup(doc: MapEventsDoc, plansPath: Path, name: string, cards: Omit<SpawnCard, 'id'>[], count: Num, at: Ref[] | 'plan'): { doc: MapEventsDoc; id: Id } {
  const r = withIds(doc, id => ({
    id: id(), name, cards: cards.map(c => ({ ...c, id: id() })), count, spread: 0, round: 'chance', at, split: 'shared', blocks: true,
  } as SpawnGroup));
  return { doc: insertAt(r.doc, plansPath, -1, r.value), id: r.value.id };
}
export function addCard(doc: MapEventsDoc, cardsPath: Path, card: Omit<SpawnCard, 'id'>): MapEventsDoc {
  const r = withIds(doc, id => ({ ...card, id: id() } as SpawnCard));
  return insertAt(r.doc, cardsPath, -1, r.value);
}

export function typeCell(doc: MapEventsDoc, planIndex: number, groupId: Id, wave: number, raw: string): MapEventsDoc {
  const plan = doc.plans?.[planIndex];
  if (!plan) return doc;
  const g = plan.groups.find(x => x.id === groupId);
  if (!g) return doc;
  const cells = plan.cells ?? [];
  const left = cells.filter(c => !(c.g === groupId && c.w === wave));
  let next = left;
  if (raw.trim() !== '') {
    const n = Number(raw);
    if (!Number.isFinite(n)) return doc;
    const shown = evalNum(g.count, wave);
    if (!(Number.isFinite(shown) && Math.abs(n - shown) < 1e-9)) next = [...left, { w: wave, g: groupId, n }];
  }
  if (next.length === cells.length && next.every((c, i) => c === cells[i])) return doc;
  return setAt(doc, ['plans', planIndex, 'cells'], next.length ? next : undefined);
}

export interface MessageRow { text: string; path: Path; field: string; where: string; rule?: Id; max?: number }
export function messagesOf(doc: MapEventsDoc | undefined, zones: readonly ZoneLike[] = [], zonePath?: (i: number) => Path): MessageRow[] {
  const out: MessageRow[] = [];
  const isRow = isRowLike;
  const steps = (list: unknown[], path: Path, where: string, rule?: Id): void => {
    list.forEach((x, j) => { if (isRow(x)) one(x, 'step', [...path, j], where, rule); });
  };
  const data = (v: unknown, path: Path, field: string, where: string, rule: Id | undefined, depth: number): void => {
    if (depth > 8 || v === null || typeof v !== 'object') return;
    if (Array.isArray(v)) {
      if (v.some(isRow)) { steps(v, path, where, rule); return; }
      if (field === 'lines') { v.forEach((s, n) => { if (typeof s === 'string' && s) out.push({ text: s, path, field: String(n), where: `${where}, in turn`, rule }); }); return; }
      v.forEach((x, n) => data(x, [...path, n], field, where, rule, depth + 1));
      return;
    }
    const o = v as Record<string, unknown>;
    const w = typeof o.at === 'number' && Array.isArray(o.steps) ? `${where}, after ${o.at} s` : where;
    for (const k of Object.keys(o)) data(o[k], [...path, k], k, w, rule, depth + 1);
  };
  const one = (row: Row, family: Family, p: Path, where: string, rule?: Id): void => {
    const def = kindOf(family, row.k);
    if (!def) return;
    for (const k of Object.keys(def.fields)) {
      const f = def.fields[k], v = row.a[k];
      if (f.t === 'text' && typeof v === 'string' && v) out.push({ text: v, path: [...p, 'a'], field: k, where, rule });
      else if (f.t === 'steps' && Array.isArray(v)) steps(v, [...p, 'a', k], where, rule);
      else if (f.t === 'json' && f.lines !== undefined) {
        if (Array.isArray(v) && !(row.k === 'bots.say' && botsSayHides(row.a, k))) v.forEach((s, n) => { if (typeof s === 'string' && s) out.push({ text: s, path: [...p, 'a', k], field: String(n), where: `${where}, a bot by chance`, rule, max: f.lines!.len }); });
      } else if (f.t === 'json') data(v, [...p, 'a', k], k, where, rule, 0);
    }
  };
  if (doc) {
    (doc.rules ?? []).forEach((r, i) => steps(r.then ?? [], ['rules', i, 'then'], r.name, r.id));
    (doc.sequences ?? []).forEach((s, i) => (s.tracks ?? []).forEach((t, ti) => (t.clips ?? []).forEach((c, ci) => {
      if (isRow(c.step)) one(c.step, 'step', ['sequences', i, 'tracks', ti, 'clips', ci, 'step'], s.name);
    })));
    (doc.types ?? []).forEach((t, i) => {
      if (typeof t.killLine === 'string') out.push({ text: t.killLine, path: ['types', i], field: 'killLine', where: t.name });
      t.forms.forEach((f, j) => { if (typeof f.killLine === 'string') out.push({ text: f.killLine, path: ['types', i, 'forms', j], field: 'killLine', where: `${t.name}, ${f.name}` }); });
      if (t.madeLines) for (const k of Object.keys(t.madeLines)) out.push({ text: t.madeLines[k], path: ['types', i, 'madeLines'], field: k, where: `${t.name}, what it makes` });
    });
    const groups = (where: string, list: SpawnGroup[] | undefined, path: Path): void => {
      (list ?? []).forEach((g, k) => { if (typeof g.body?.killLine === 'string') out.push({ text: g.body.killLine, path: [...path, k, 'body'], field: 'killLine', where: `${where}, ${g.name}` }); });
    };
    (doc.plans ?? []).forEach((pl, i) => {
      groups(pl.name, pl.groups, ['plans', i, 'groups']);
      (pl.specials ?? []).forEach((s, j) => groups(`${pl.name}, ${s.name}`, s.groups, ['plans', i, 'specials', j, 'groups']));
      if (SMALL_FIX.G844 !== 0) (pl.overrides ?? []).forEach((o, j) => groups(`${pl.name}, Exact Wave ${j + 1}`, o.groups, ['plans', i, 'overrides', j, 'groups']));
    });
  }
  if (zonePath) zones.forEach((z, i) => (z.behaviors ?? []).forEach((b, j) => { if (isRow(b)) one(b, 'behavior', [...zonePath(i), 'behaviors', j], z.name ?? 'Custom Area'); }));
  return out;
}

export function tankWordsOf(doc: MapEventsDoc | undefined, zones: readonly ZoneLike[] = []): string[] {
  const out = new Set<string>();
  const walk = (v: unknown, depth: number): void => {
    if (depth > 64 || v === null || typeof v !== 'object') return;
    if (Array.isArray(v)) { for (const x of v) walk(x, depth + 1); return; }
    const o = v as Record<string, unknown>;
    for (const k of Object.keys(o)) {
      const c = o[k];
      if (k === 'tank' && typeof c === 'string' && c) out.add(c);
      else if (SMALL_FIX.G860 !== 0 && (k === 'treeSwaps' || k === 'treeAdds') && Array.isArray(c)) {
        for (const e of c as { from?: unknown; to?: unknown; parent?: unknown; tanks?: unknown }[]) {
          if (!e || typeof e !== 'object') continue;
          for (const w of [e.from, e.to, e.parent]) if (typeof w === 'string' && w) out.add(w);
          if (Array.isArray(e.tanks)) for (const w of e.tanks) if (typeof w === 'string' && w) out.add(w);
        }
      }
      else if (k === 'tank' && c && typeof c === 'object' && Array.isArray((c as { list?: unknown[] }).list)) { for (const e of (c as { list: { word?: string }[] }).list) if (e?.word) out.add(e.word); }
      else if (c && typeof c === 'object') walk(c, depth + 1);
    }
  };
  walk(doc, 0);
  for (const z of zones) walk(z.behaviors, 0);
  return [...out];
}

let _namesKey: { doc: MapEventsDoc | undefined; zones: readonly ZoneLike[]; of: (id: number) => string | undefined } | null = null;
export function namesOf(doc: MapEventsDoc | undefined, zones: readonly ZoneLike[]): (id: number) => string | undefined {
  if (_namesKey && _namesKey.doc === doc && _namesKey.zones === zones) return _namesKey.of;
  const m = new Map<number, string>();
  if (doc) {
    for (const list of [doc.types, doc.placed, doc.plans, doc.rules, doc.sequences, doc.vars, doc.timers, doc.statuses, doc.signals, doc.tags, doc.folders, doc.areaGroups, doc.tankGroups]) {
      if (Array.isArray(list)) for (const t of list as { id: number; name: string }[]) m.set(t.id, t.name);
    }
    for (const t of doc.types ?? []) for (const f of t.forms) m.set(f.id, f.name);
  }
  for (const z of zones) if (typeof z.uid === 'number' && z.name) m.set(z.uid, z.name);
  const of = (id: number): string | undefined => m.get(id);
  _namesKey = { doc, zones, of };
  return of;
}
function sideShown(word: string): string { return SIDE_WORDS.find(s => s.word === word)?.shown ?? word; }
function wordOfBodyTest(v: Record<string, unknown> | undefined, name: (id: number) => string | undefined): string {
  if (!v) return 'Anything';
  const spaced = (w: string): string => w.charAt(0).toUpperCase() + w.slice(1).replace(/([a-z])([A-Z])/g, '$1 $2');
  const named = (list: unknown): string[] => (Array.isArray(list) ? list.map(r => (typeof r === 'string' ? spaced(r) : name((r as Ref).id) ?? (r as Ref).n ?? '')).filter(Boolean) : []);
  const sides = (list: unknown): string[] => (SMALL_FIX.G965 !== 0 && Array.isArray(list) ? list.map(r => (typeof r === 'string' ? sideShown(r) : '')).filter(Boolean) : named(list));
  const forms = named(v.forms);
  const words = [...named(v.tags), ...named(v.types), ...(forms.length ? [forms.join(' or ')] : []), ...named(v.groups), ...named(v.tanks), ...sides(v.teams)];
  if (Array.isArray(v.colours)) for (const c of v.colours) words.push(`Colour ${colourWordShown(c)}`);
  if (v.boss === true) words.push('A Boss');
  if (v.player === true) words.push('The Player');
  if (SMALL_FIX.G863 !== 0 && v.boss === false) words.push('No Bosses');
  if (SMALL_FIX.G863 !== 0 && v.player === false) words.push('No Player');
  return words.length ? words.join(', ') : 'Anything';
}
export function wordOfWalls(v: unknown, none = 'No Walls'): string {
  const l = Array.isArray(v) ? v.filter((t): t is number => typeof t === 'number' && WALL_RULES[t] !== undefined) : [];
  return l.length === 0 ? none : l.map(t => WALL_RULES[t].name).join(', ');
}
type Thing = (word: string) => string;
const asIs: Thing = w => w;
const isRowLike = (x: unknown): x is Row => !!x && typeof x === 'object' && typeof (x as Row).k === 'string' && !!(x as Row).a && typeof (x as Row).a === 'object';
const clip = (t: string, n: number): string => (t.length > n ? `${t.slice(0, n - 3).trimEnd()}...` : t);
function sentenceWith(def: KindDef, row: Row, name: (id: number) => string | undefined, thing: Thing = asIs): string {
  const noCount = def.kind === 'count.crossed' && !row.a.tag && !row.a.type && !row.a.team, home = def.fields.homeOf;
  return def.sentence.replace(/\{([a-zA-Z]+)\}/g, (_a, k: string) => (noCount && k === 'tag' ? '...'
    : k === 'area' && !row.a.area && home?.t === 'target' ? `the Home of ${wordOfTarget((row.a.homeOf ?? home.def) as { w: string }, name)}`
      : k === 'to' && def.fields.to === undefined && def.fields.form !== undefined ? wordOfValue(row.a.form, def, 'form', name, thing) || wordOfValue(row.a.tank, def, 'tank', name, thing)
        : wordOfValue(row.a[k], def, k, name, thing))).replace(/ {2,}/g, ' ').trim();
}
function condsWords(v: unknown, name: (id: number) => string | undefined, depth = 0, thing: Thing = asIs): string {
  const l = Array.isArray(v) ? v.filter(isRowLike) : [];
  if (l.length === 0) return '...';
  return l.map(c => condWords(c, name, depth, thing)).join(' and ');
}
function condWords(c: Row, name: (id: number) => string | undefined, depth: number, thing: Thing): string {
  const def = kindOf('cond', c.k);
  if (!def) return 'a test of a newer version';
  const inner = Array.isArray(c.a.list) ? (c.a.list as unknown[]).filter(isRowLike) : [];
  if (c.k === 'not' && inner.length === 1 && inner[0].k === 'body.is') {
    const is = kindOf('cond', 'body.is');
    if (is) return `${wordOfValue(inner[0].a.who ?? (is.fields.who as { def?: unknown }).def, is, 'who', name)} is not ${wordOfValue(inner[0].a.is, is, 'is', name)}`;
  }
  if ((c.k === 'not' || c.k === 'any' || c.k === 'all') && depth < 3) {
    if (inner.length === 0) return c.k === 'not' ? 'not ...' : '...';
    const words = inner.map(x => condWords(x, name, depth + 1, thing));
    if (c.k === 'not') return `not (${words.join(' and ')})`;
    return words.length === 1 ? words[0] : `(${words.join(c.k === 'any' ? ' or ' : ' and ')})`;
  }
  return sentenceWith(def, c, name, thing);
}
const linesOf = (v: unknown): string[] => (Array.isArray(v) ? v.filter((s): s is string => typeof s === 'string' && s.trim() !== '').map(s => s.trim()) : []);
function lineWords(v: unknown): string {
  const l = linesOf(v), more = l.length - 2;
  return l.length === 0 ? '' : `with ${l.slice(0, 2).map(s => `"${clip(s, 24)}"`).join(more > 0 ? ', ' : ' or ')}${more > 0 ? ` or ${more} more` : ''} in it`;
}
function stepWords(s: Row, name: (id: number) => string | undefined, thing: Thing = asIs): string {
  const def = kindOf('step', s.k);
  if (!def) return 'A step of a newer version';
  if (s.k === 'say') { const t = typeof s.a.text === 'string' ? tokensToNames(s.a.text.trim(), name) : ''; return t ? `Says "${clip(t, 44)}"` : 'Says nothing yet'; }
  if (s.k === 'bots.say' && !botsSayHides(s.a, 'lines')) { const l = linesOf(s.a.lines); return l.length === 0 ? 'A bot says nothing yet' : `A bot says "${clip(l[0], 36)}"${l.length > 1 ? ` or ${l.length - 1} more` : ''}`; }
  return clip(tagWords(sentenceWith(def, s, name, thing)), 52);
}
function wordOfValue(v: unknown, def: KindDef, key: string, name: (id: number) => string | undefined, thing: Thing = asIs): string {
  const f = def.fields[key];
  if (f?.t === 'conds') return condsWords(v, name, 0, thing);
  if (f?.t === 'bodytest') { const w = wordOfBodyTest(v as Record<string, unknown> | undefined, name); return f.none !== undefined && w === 'Anything' ? f.none : w; }
  if (f?.t === 'refs') { const list = (v as Ref[] | undefined) ?? []; return list.length ? list.map(r => name(r.id) ?? r.n).join(', ') : '...'; }
  if (f?.t === 'walls') return wordOfWalls(v ?? f.def, f.def.length === 0 ? 'Any Wall' : 'No Walls');
  if (f?.t === 'json' && f.lines !== undefined) return lineWords(v);
  if ((v === undefined || v === null || v === '') && ((f?.t === 'ref' && f.optional) || f?.t === 'team')) return f?.none ?? '';
  if (v === undefined || v === null || v === '') return '...';
  if (f?.t === 'enum') { const i = f.of.indexOf(v as never); return i >= 0 && f.shown ? f.shown[i] : f.strict ? NEWER_WORD : String(v); }
  if (f?.t === 'bool') return v ? 'On' : 'Off';
  if (f?.t === 'text') return `"${String(v)}"`;
  if (f?.t === 'ref') { const r = v as Ref; return name(r.id) ?? r.n ?? '...'; }
  if (f?.t === 'target') return wordOfTarget(v as { w: string; ref?: Ref; word?: string; team?: string }, name, thing);
  if (f?.t === 'tank' && typeof v === 'string') return thing(v);
  if (f?.t === 'cards') { const l = Array.isArray(v) ? v as SpawnCard[] : []; return l.length === 0 ? '...' : wordOfCards(l, thing); }
  if (f?.t === 'place') { const p = v as { w?: string; areas?: Ref[] | 'plan' }; return p.w === 'in' && !(Array.isArray(p.areas) && p.areas.length) ? '...' : p.w === 'point' ? 'A Point' : wordOfPlace(p, name) || '...'; }
  if (f?.t === 'rows') return kindOf('order', (v as Row).k)?.label ?? '...';
  if (f?.t === 'wavetest') return wordOfWaves(v as { from?: number; to?: number; every?: number; list?: number[] }) || '...';
  if (SMALL_FIX.R1047 !== 0 && f?.t === 'team' && typeof v === 'string') return sideShown(v);
  if (typeof v === 'number') return String(v);
  if (typeof v === 'string') return v;
  if (typeof v === 'object' && 'ramp' in (v as object)) { const q = (v as { ramp: { base?: number; per?: number } }).ramp; return `${q.per ?? 0} x wave${q.base ? ` + ${q.base}` : ''}`; }
  if (typeof v === 'object' && 'r' in (v as object)) { const q = (v as { r: [number, number] }).r; return `${q[0]} to ${q[1]}`; }
  if (typeof v === 'object' && 'f' in (v as object)) return String((v as { f: string }).f).replace(/\{(\d+)\}/g, (m, id: string) => name(Number(id)) ?? m);
  if (typeof v === 'object' && 'curve' in (v as object)) return 'a curve';
  return '...';
}
const TARGET_WORDS: Record<string, string> = { subject: 'It', other: 'What Hit It', killer: 'Its Killer', self: 'This One', lastSpawned: 'What This Spawned', player: 'The Player', allPlayers: 'Every Player', allTanks: 'Every Tank', leader: 'The Top Score', followers: 'Its Followers', homeMates: 'Everything Of Its Home',
  mates: 'All Of Its Side', foes: 'All Of The Other Sides', nobody: 'Nobody' };
export const NEWER_WORD = 'Something Of A Newer Version';
export const leaderWord = (team: string | undefined): string => `The Leader Of ${team === undefined || team === '' ? 'Its Side' : sideShown(team)}`;
export function wordOfTarget(t: { w: string; ref?: Ref; word?: string; team?: string; colour?: unknown; of?: unknown; n?: unknown; how?: string } | undefined, name: (id: number) => string | undefined, thing: (word: string) => string = w => w): string {
  if (!t) return '...';
  if (t.w === 'sideLeader') return leaderWord(t.team);
  if (t.w === 'tank') return `Every ${t.word ? thing(t.word) : '...'}`;
  if (t.w === 'pick') {
    const n = typeof t.n === 'number' && t.n !== 1 ? `${t.n} ` : '', of = wordOfTarget(t.of as { w: string } | undefined, name, thing);
    return t.how === 'nearest' ? `The ${n}Nearest Of: ${of}` : t.how === 'lowestHealth' ? `The ${n}Weakest Of: ${of}` : `${n || 'One '}By Chance Of: ${of}`;
  }
  if (t.w === 'colour') return `Everything Coloured ${colourWordShown(t.colour)}`;
  if (TARGET_WORDS[t.w]) return TARGET_WORDS[t.w];
  if (t.ref) return `${t.w === 'tag' ? 'All Of ' : t.w === 'type' ? 'All Of ' : t.w === 'inArea' ? 'Everything In ' : ''}${name(t.ref.id) ?? t.ref.n}`;
  if (t.word) return t.word;
  if (t.team) return SMALL_FIX.G965 !== 0 ? sideShown(t.team) : t.team;
  return t.w;
}
export function sentenceOf(family: Family, row: Row, doc: MapEventsDoc | undefined, zones: readonly ZoneLike[], thing: Thing = asIs): string {
  const def = kindOf(family, row.k);
  if (!def) return 'Made in a newer version';
  const name = namesOf(doc, zones);
  if (family === 'behavior' && row.k === 'kill') {
    const does = row.a.does ?? 'instant';
    if (does === 'instant') return 'Destroys anything not on its Whitelist';
    if (does === 'pct') return `Takes ${wordOfValue(row.a.pct, def, 'pct', name)} % of its health a second from anything not on its Whitelist`;
  }
  return sentenceWith(def, row, name, thing);
}

export interface Fact { key: string; text: string }
const FACTS_MAX = 6;
const STEP_WORDS_MAX = 2;
const SPAWN_MODE_WORD: Record<string, string> = { timer: 'On A Timer', replace: 'Replaces The Dead', maxAlive: 'Keeps Some Alive', waves: 'In Waves', signal: 'On A Signal' };
const cut = (t: string): string => (t.length > 60 ? `${t.slice(0, 58)}...` : t);
const wordOfWaves = (t: { from?: number; to?: number; every?: number; list?: number[] }): string =>
  (t.list?.length ? `Waves ${t.list.join(', ')}` : [t.from ? `From Wave ${t.from}` : '', t.to ? `To Wave ${t.to}` : '', t.every ? `Every ${t.every}` : ''].filter(Boolean).join(', '));
const wordOfPlace = (p: { w?: string; areas?: Ref[] | 'plan' }, name: (id: number) => string | undefined): string =>
  (p.w === 'in' ? (Array.isArray(p.areas) && p.areas.length ? p.areas.map(r => name(r.id) ?? r.n ?? '').filter(Boolean).join(', ') : 'No Place') : p.w === 'point' ? 'At A Point' : p.w === 'homeOf' ? 'Its Home Area' : '');
export const wordOfCards = (cards: readonly SpawnCard[], thing: (word: string) => string): string => {
  if (cards.length === 0) return 'Nothing Yet';
  if (cards.length > 1) return `${cards.length} Kinds`;
  const c = cards[0];
  if (c.boss) return bossCardWord(c.boss);
  return c.type?.n ?? thing(c.tank ?? c.shape ?? '');
};
export const tagWords = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
export function factsOf(family: Family, row: Row, doc: MapEventsDoc | undefined, zones: readonly ZoneLike[], thing: (word: string) => string = w => w): Fact[] {
  const def = kindOf(family, row.k);
  if (!def) return [];
  const name = namesOf(doc, zones);
  const out: Fact[] = [];
  const add = (key: string, text: string): void => { if (text) out.push({ key, text: cut(text) }); };
  const refName = (r: Ref | undefined): string => (r ? name(r.id) ?? r.n ?? '' : '');
  if (family === 'behavior' && row.k === 'spawn') {
    const a = (row.a.settings && typeof row.a.settings === 'object' ? row.a.settings : row.a) as Record<string, unknown>;
    const mode = (a.mode as string) ?? 'timer';
    const word = (v: unknown, d: unknown): string => wordOfValue(v ?? d, { ...def, fields: {} }, '', name);
    add('mode', SPAWN_MODE_WORD[mode] ?? mode);
    if (mode === 'waves') add('plan', refName(a.plan as Ref | undefined) || 'No Wave Plan');
    if (mode === 'timer') { add('every', `Every ${word(a.every, 30)} s`); add('per', `${word(a.perSpawn, 1)} Each Time`); }
    if (mode === 'replace') add('delay', `After ${word(a.delay, 5)} s`);
    if (mode === 'maxAlive') add('alive', `${word(a.maxAlive, 1)} Alive`);
    if (mode === 'signal') { add('signal', refName(a.signal as Ref | undefined) || 'No Signal'); add('per', `${word(a.perSpawn, 1)} Each Time`); }
    if (mode !== 'waves') {
      const cards = (a.cards as SpawnCard[] | undefined) ?? [];
      add('cards', wordOfCards(cards, thing));
    }
    return out;
  }
  for (const k of Object.keys(def.fields)) {
    if (out.length >= FACTS_MAX) break;
    const f = def.fields[k], v = row.a[k], label = f.label ?? k;
    if (family === 'step' && row.k === 'darkness' && darkStepHides(row.a, k)) continue;
    if (family === 'step' && row.k === 'bots.say') {
      if (botsSayHides(row.a, k) || k === 'from') continue;
      if (k === 'to') {
        const std = (w: string): unknown => (def.fields[w] as { def: Num }).def, now = (w: string): unknown => row.a[w] ?? std(w);
        if (now('from') !== std('from') || now('to') !== std('to')) add(k, `After ${wordOfValue(now('from'), def, 'from', name)} To ${wordOfValue(now('to'), def, 'to', name)} s`);
        continue;
      }
    }
    if (family === 'behavior' && row.k === 'kill' && ((k === 'dps' && (row.a.does === 'pct' || row.a.does === 'instant')) || (k === 'pct' && row.a.does !== 'pct') || (k === 'foodPct' && (row.a.food === undefined || row.a.food === 'none')))) continue;
    if (family === 'behavior' && row.k === 'stay' && k === 'repeatEvery' && !(Array.isArray(row.a.lines) && (row.a.lines as unknown[]).some(l => typeof l === 'string' && l))) continue;
    switch (f.t) {
      case 'num': { if (f.quiet && (v === undefined || v === f.def)) break;
        const u = f.unit ? (/^[/%]/.test(f.unit) ? f.unit : ` ${f.unit}`) : ''; add(k, `${label}: ${wordOfValue(v ?? f.def, def, k, name)}${u}`); break; }
      case 'int': add(k, `${label}: ${typeof v === 'number' ? v : f.def}`); break;
      case 'bool': { const on = v === undefined ? f.def : !!v; if (on !== f.def) add(k, on ? label : `${label}: Off`); break; }
      case 'enum': { const w = typeof v === 'string' ? v : f.def; if (w !== f.def) add(k, wordOfValue(w, def, k, name)); break; }
      case 'ref': add(k, refName(v as Ref | undefined) || (f.optional ? '' : `No ${label}`)); break;
      case 'refs': { const l = (v as Ref[] | undefined) ?? []; if (l.length) add(k, l.length === 1 ? refName(l[0]) : `${label}: ${l.length}`); break; }
      case 'target': if (f.quiet && (v === undefined || JSON.stringify(v) === JSON.stringify(f.def))) break; add(k, wordOfTarget((v as never) ?? f.def, name, thing)); break;
      case 'text': { const t = typeof v === 'string' ? v.trim() : ''; if (t && t !== f.def) add(k, `"${tokensToNames(t, name)}"`); break; }
      case 'bodytest': { const w = wordOfBodyTest(v as Record<string, unknown> | undefined, name); if (w !== 'Anything') add(k, w); break; }
      case 'tank': if (typeof v === 'string' && v) add(k, thing(v)); break;
      case 'team': if (typeof v === 'string' && v) add(k, SIDE_WORDS.find(s => s.word === v)?.shown ?? v); break;
      case 'wavetest': { const t = v as { from?: number; to?: number; every?: number; list?: number[] } | undefined; if (t) add(k, wordOfWaves(t)); break; }
      case 'rows': { const o = v as Row | undefined; if (o) add(k, kindOf('order', o.k)?.label ?? ''); break; }
      case 'place': { const p = v as { w?: string; areas?: Ref[] | 'plan' } | undefined; if (p) add(k, wordOfPlace(p, name)); break; }
      case 'cards': add(k, wordOfCards((v as SpawnCard[] | undefined) ?? [], thing)); break;
      case 'conds': { const l = Array.isArray(v) ? v.filter(isRowLike) : []; if (l.length) add(k, `${label}: ${tagWords(condsWords(l, name, 0, thing))}`); break; }
      case 'steps': {
        const l = Array.isArray(v) ? v.filter(isRowLike) : [];
        const room = FACTS_MAX - out.length;
        if (l.length === 0 || room <= 0) break;
        const shown = l.length <= Math.min(STEP_WORDS_MAX, room) ? l.length : Math.min(STEP_WORDS_MAX, room - 1);
        if (shown < 1) { add(k, `${label}: ${l.length} Steps`); break; }
        for (let n = 0; n < shown; n++) add(`${k}${n}`, n === 0 ? `${label}: ${stepWords(l[n], name, thing)}` : stepWords(l[n], name, thing));
        if (l.length > shown) add(`${k}More`, l.length - shown === 1 ? '1 More Step' : `${l.length - shown} More Steps`);
        break;
      }
      case 'words': case 'teams': case 'nums': case 'ints': { const n = Array.isArray(v) ? v.length : 0; if (n) add(k, `${label}: ${n}`); break; }
      case 'json': {
        const l = Array.isArray(v) ? v as unknown[] : [];
        if (l.length === 0) break;
        const ats = l.map(x => (x && typeof x === 'object' ? (x as { at?: unknown }).at : undefined));
        if (ats.every(t => typeof t === 'number')) { add(k, `${label}: ${ats.join(', ')} s`); break; }
        if (l.length === 1 && typeof l[0] === 'string' && l[0]) { add(k, `${label}: "${clip(l[0], 44)}"`); break; }
        add(k, `${label}: ${l.length}`);
        break;
      }
      case 'walls': add(k, wordOfWalls(v ?? f.def, f.def.length === 0 ? 'Any Wall' : 'No Walls')); break;
    }
  }
  return out;
}

let _usedKey: { doc: MapEventsDoc | undefined; zones: readonly ZoneLike[]; of: Map<unknown, number> } | null = null;
export function usedBy(doc: MapEventsDoc | undefined, zones: readonly ZoneLike[], id: Id): number {
  if (!_usedKey || _usedKey.doc !== doc || _usedKey.zones !== zones) {
    const of = new Map<unknown, number>();
    const walk = (v: unknown, depth: number): void => {
      if (depth > 64 || v === null || typeof v !== 'object') return;
      if (Array.isArray(v)) { for (const x of v) walk(x, depth + 1); return; }
      const o = v as Record<string, unknown>;
      if (o.id !== undefined && typeof o.n === 'string') of.set(o.id, (of.get(o.id) ?? 0) + 1);
      for (const k of Object.keys(o)) {
        const c = o[k];
        if (c && typeof c === 'object') walk(c, depth + 1);
        else if (SMALL_FIX.G827 !== 0 && typeof c === 'string' && c.includes('{')) {
          for (const m of c.matchAll(TOKEN_RE)) { const t = Number(m[1]); of.set(t, (of.get(t) ?? 0) + 1); }
          if (SMALL_FIX.R1179N !== 0) for (const m of c.matchAll(NAME_TOKEN_RE)) { const t = Number(m[1]); of.set(t, (of.get(t) ?? 0) + 1); }
        }
      }
    };
    walk(doc, 0);
    for (const z of zones) walk(z.behaviors, 0);
    _usedKey = { doc, zones, of };
  }
  return _usedKey.of.get(id) ?? 0;
}

export function usedByNames(doc: MapEventsDoc | undefined, zones: readonly ZoneLike[], id: Id): string[] {
  const holds = (v: unknown, depth: number): boolean => {
    if (depth > 64 || v === null || typeof v !== 'object') return false;
    if (Array.isArray(v)) return v.some(x => holds(x, depth + 1));
    const o = v as Record<string, unknown>;
    if (o.id === id && typeof o.n === 'string') return true;
    return Object.keys(o).some(k => holds(o[k], depth + 1) || (SMALL_FIX.G827 !== 0 && typeof o[k] === 'string' && ((o[k] as string).includes(`{${id}}`)
      || (SMALL_FIX.R1179N !== 0 && (o[k] as string).includes(`{name:${id}}`)))));
  };
  const out: string[] = [];
  const lists = SMALL_FIX.G828 !== 0 ? [doc?.rules, doc?.types, doc?.plans, doc?.placed, doc?.sequences, doc?.statuses, doc?.areaGroups, doc?.tankGroups] : [doc?.rules, doc?.types, doc?.plans, doc?.placed];
  for (const list of lists as ({ name: string }[] | undefined)[]) for (const t of list ?? []) if (holds(t, 0)) out.push(t.name);
  for (const z of zones) if (holds(z.behaviors, 0)) out.push(z.name ?? 'Custom Area');
  if (SMALL_FIX.R1018 !== 0 && holds(doc?.match, 0)) out.push('Match Rules');
  return out;
}

export function overviewLines(doc: MapEventsDoc | undefined): string[] {
  const out: string[] = [];
  if (!doc) return out;
  for (const p of doc.plans ?? []) {
    const end = p.last === null || p.last === undefined ? 'endless' : `to wave ${p.last}`;
    const next = p.advance?.on === 'cleared' ? 'a new wave when all that holds the next wave is gone' : p.advance?.on === 'timer' ? 'a new wave by the clock' : 'a new wave by its own rule';
    out.push(`Waves: ${p.name}, ${end}, ${next}. ${p.groups.length} lines, ${(p.specials ?? []).length} special waves.`);
  }
  const stands = (doc.placed ?? []).length;
  if (stands) out.push(`Map Entities: ${stands} on the map, of ${(doc.types ?? []).length} Entity Types.`);
  if ((doc.rules ?? []).length) out.push(`Map Events: ${doc.rules!.length}.`);
  const m = doc.match;
  if (m) {
    const off: string[] = [];
    if (m.ambientBosses === false) off.push('bosses');
    if (m.ambientSentries === false) off.push('sentries');
    if (m.ambientSentinels === false) off.push('sentinels');
    if (m.ambientCrashers === false) off.push('crashers');
    if (m.food === false) off.push('food');
    if (off.length) out.push(`This match has none of its own ${off.join(', ')}.`);
    if (m.maxTanksAlive !== undefined) out.push(`Max Tanks Alive: ${m.maxTanksAlive}.`);
    if (m.teamShare) { const w: string[] = []; for (let i = 0; i < 4; i++) { const v = m.teamShare[(['team1', 'team2', 'team3', 'team4'] as const)[i]]; if (v !== undefined && v < 100) w.push(`${SIDE_WORDS[i].shown} ${v} %`); } if (w.length) out.push(`Team sizes: ${w.join(', ')}.`); }
    if (m.killsTurnSides) out.push('A kill turns the victim to the killer\'s side.');
    if (m.clans) out.push(`Clans: ${m.clans.min} to ${m.clans.max}.`);
    if (m.shrink) out.push(`The arena closes in after ${m.shrink.after} s, over ${m.shrink.minutes} min, to ${m.shrink.to} %.`);
    if (m.forge) out.push('Every tank is a Dreadnought.');
    else if (m.dreadnoughts !== undefined) out.push(`Dreadnoughts among the bots: ${m.dreadnoughts} %.`);
    if (m.travellers) out.push(`Tanks at first: ${m.travellers.min} to ${m.travellers.max}.`);
    if (m.peaceful) out.push('Peaceful: nobody can hurt anyone.');
    if (m.dreadTiers) out.push(`Dreadnoughts arrive on tiers ${m.dreadTiers.min} to ${m.dreadTiers.max}.`);
    if (m.dreadsAlwaysUpgrade !== undefined) out.push(m.dreadsAlwaysUpgrade ? 'Dreadnought bots take every tier at once.' : 'Dreadnought bots upgrade as other bots.');
    if (m.sameTeamOnReturn === false) out.push('A player who comes back is on a new team.');
    if (m.startAged) out.push(`It starts as if ${m.startAged} minutes had passed.`);
    if (m.botsNeverFlee) out.push('Bots never flee: they fight to the end.');
    if (m.spectateAfterDeath) out.push('A player who cannot come back may spectate.');
    if (m.botsNoSmashers) out.push('Bots never choose a smasher tank.');
    if (m.noLuckWish) out.push('No bot wishes its side good luck at the start.');
    if (m.bossPlay) {
      const b = m.bossPlay, fast: string[] = [], tiers: string[] = [];
      for (const f of BOSS_FAMILIES) {
        const s = b.speed?.[f.id], t = b.tiers?.[f.id];
        if (s) fast.push(`${f.label} ${s} %`);
        if (t) tiers.push(`${f.label} ${t}`);
      }
      if (fast.length) out.push(`Tanks that become a boss are faster: ${fast.join(', ')}.`);
      if (tiers.length) out.push(`Levels for each boss tier: ${tiers.join(', ')}.`);
      if (b.noLegionary) out.push('Nobody can become a Legionary.');
      if (b.noGrowth) out.push('A tank that becomes a boss keeps that boss\'s own size and points.');
    }
    if (m.bossReturn) out.push(`A bot that went through a portal to another realm may come back as a boss after about ${m.bossReturn.minutes} minutes.`);
    if (m.playersFaster) out.push(`Players move ${m.playersFaster} % faster.`);
    if (m.becomeBoss === BECOME_DREADS) out.push('Every tank that arrives becomes an iStrong Old Dreadnought.');
    else if (m.becomeBoss) out.push(`Every tank that arrives becomes a boss: ${BOSS_FAMILIES.find(f => f.id === m.becomeBoss)?.label ?? m.becomeBoss}.`);
    if (m.dreadPlay) out.push(`An iStrong Old Dreadnought starts at level ${m.dreadPlay.first} and gets an upgrade every ${m.dreadPlay.every} levels.`);
    if (m.newEachVisit) out.push('Every visit is new: nothing of this match is kept.');
    if (m.samePortalBots) out.push('Only the bots that used the same portal as the player come along.');
    if (m.respawnLeadsTo) out.push('A player who died here respawns in another mode.');
  }
  return out;
}

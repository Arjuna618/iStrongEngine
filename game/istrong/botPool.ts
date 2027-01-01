import { matchTreeGroups, matchTreeStep, matchTreeChange } from '../evolutionTree';
import { REALM_ON, REALM_TREE_ROOT, realmEnv, realmIsDread, realmRowOf, realmRowReady, realmRowsStep } from './realmStore';
import { dreadGunsOf } from './realmDreads';
import { REALM_IS_HEAD, REALM_KEY_HEAD, realmArRoot } from './realm';
import { REALM_BOSS_HEAD } from './realmPages';
import { isSmasherStatNames } from '../../types';
import type { StatNamesType } from '../../types';
import { botStopSeed, botStopNext, botStopValue } from '../botStop';
import { SMALL_FIX } from '../smallFixSwitch';
export type BotPath = readonly string[];

export interface BotPoolAsk {
  count: number;
  seed: number;
  noSmashers: boolean;
  firstNoSmasher?: boolean;
  buildAll: boolean;
  climb?: boolean;
}

const STOP_AT_END = 0.9;
const STOP_BACK = 3;
const SPAWN_FIRST = 2;
const RECHECK_KEYS = 64;

interface Walk { path: string[]; r: number; }
interface PoolSet {
  ask: BotPoolAsk;
  ways: string[][];
  walk: Walk | null;
  made: number;
  over: boolean;
  spawnAt: number;
  allAt: number;
  keyAt: number;
  climbD: number;
  climbW: number;
  climbOver: boolean;
  checkWay: number;
  checkKey: number;
  cand: string[];
  apart: string[];
  failed: Set<string>;
  one: string[];
  tail: number[];
  from: number[];
  to: number[];
  at: number[];
  hold: number[];
  far: number[];
  held: boolean;
  used: boolean[];
  renewed: number;
  rest: number;
}
let _set: PoolSet | null = null;

function newSet(ask: BotPoolAsk): PoolSet {
  const count = Number.isFinite(ask.count) ? Math.max(0, Math.floor(ask.count)) : 0;
  const seed = Number.isFinite(ask.seed) ? ask.seed : 0;
  return {
    ask: { count, seed, noSmashers: ask.noSmashers === true, firstNoSmasher: ask.firstNoSmasher === true, buildAll: ask.buildAll === true, climb: ask.climb === true },
    ways: [], walk: null, made: 0, over: count === 0, spawnAt: 0, allAt: 0, keyAt: 0, climbD: 0, climbW: 0, climbOver: false, checkWay: 0, checkKey: 0, cand: [], apart: [], failed: new Set<string>(), one: [''],
    tail: [], from: [], to: [], at: [], hold: [], far: [], held: false, used: [], renewed: 0, rest: 0,
  };
}

const libraryIn = (): boolean => realmEnv().fileOf(realmArRoot()) !== null;

export function realmBaseFileOf(key: string): string | null {
  if (typeof key !== 'string') return null;
  if (key.startsWith(REALM_KEY_HEAD)) {
    const at = key.indexOf('~', REALM_KEY_HEAD.length);
    const f = at < 0 ? key.slice(REALM_KEY_HEAD.length) : key.slice(REALM_KEY_HEAD.length, at);
    return f === '' ? null : f;
  }
  if (key.startsWith(REALM_IS_HEAD)) { const f = key.slice(REALM_IS_HEAD.length); return f === '' ? null : f; }
  if (realmIsDread(key)) return dreadGunsOf(key)?.[0] ?? null;
  return null;
}

export function realmKeyIsSmasher(key: string): boolean {
  const f = realmEnv().fileOf(realmBaseFileOf(key) ?? key);
  if (!f || f.type !== 'Tank' || !f.data) return false;
  const d = f.data as unknown as { statNamesType?: StatNamesType; isSmasher?: boolean };
  return isSmasherStatNames(d.statNamesType, d.isSmasher);
}

function offered(u: string): boolean {
  if (u.startsWith(REALM_KEY_HEAD) || u.startsWith(REALM_BOSS_HEAD) || realmIsDread(u)) return realmRowOf(u) !== null;
  return realmEnv().fileOf(realmBaseFileOf(u) ?? u) !== null;
}

function offerInto(key: string, path: readonly string[], noSmashers: boolean, out: string[]): number {
  out.length = 0;
  const entries = matchTreeGroups(key);
  if (entries) for (let i = 0; i < entries.length; i++) {
    const ups = entries[i].upgrades;
    for (let j = 0; j < ups.length; j++) {
      const u = ups[j];
      if (u === REALM_TREE_ROOT || u === key || out.indexOf(u) >= 0 || path.indexOf(u) >= 0) continue;
      if (!offered(u)) continue;
      if (noSmashers && realmKeyIsSmasher(u)) continue;
      out.push(u);
    }
  }
  return out.length;
}

export function botPoolOffer(key: string, noSmashers: boolean): string[] | null {
  if (!REALM_ON || !libraryIn() || !matchTreeStep(key, 0)) return null;
  const out: string[] = [];
  offerInto(key, [], noSmashers, out);
  return out;
}

function spawnFrom(s: PoolSet, way: readonly string[]): number { return s.ask.buildAll ? 0 : Math.max(0, way.length - 1 - STOP_BACK); }
function spawnTo(s: PoolSet, way: readonly string[]): number { return s.ask.buildAll ? Math.min(way.length, SPAWN_FIRST) : way.length; }

function buildKeys(s: PoolSet, wayAt: number, from: number, to: number, ms: number): boolean | 'dropped' {
  const way = s.ways[wayAt];
  const end = performance.now() + ms;
  if (s.keyAt < from) s.keyAt = from;
  let ran = false;
  while (s.keyAt < to) {
    const k = way[s.keyAt];
    if (realmRowReady(k)) { s.keyAt++; continue; }
    if (ran && performance.now() >= end) return false;
    ran = true;
    s.one[0] = k;
    let done = false;
    try { done = realmRowsStep(s.one, Math.max(0, end - performance.now())); }
    catch (e) {
      console.error('[iStrong bots] a tank of a bot\'s way cannot be built: ' + k, e);
      s.ways.splice(wayAt, 1);
      s.keyAt = 0;
      return 'dropped';
    }
    if (!done) return false;
    s.keyAt++;
  }
  s.keyAt = 0;
  return true;
}

function walkStep(s: PoolSet, ms: number): void {
  let w = s.walk;
  if (w === null) {
    if (s.ways.length >= s.ask.count) { s.over = true; return; }
    w = s.walk = { path: [], r: botStopSeed(s.ask.seed + '~' + s.made) };
  }
  const at = w.path.length > 0 ? w.path[w.path.length - 1] : REALM_TREE_ROOT;
  if (!matchTreeStep(at, ms)) return;
  const n = offerInto(at, w.path, s.ask.noSmashers || (s.ask.firstNoSmasher === true && w.path.length === 0), s.cand);
  if (n === 0) {
    s.walk = null;
    s.made++;
    if (w.path.length === 0) { s.over = true; return; }
    Object.freeze(w.path);
    s.ways.push(w.path);
    return;
  }
  w.r = botStopNext(w.r);
  const c = SMALL_FIX.R1204W !== 0 ? apartInto(s, w.path, n) : s.cand, m = c === s.cand ? n : c.length;
  w.path.push(c[Math.min(m - 1, Math.floor(botStopValue(w.r) * m))]);
}

function apartInto(s: PoolSet, path: readonly string[], n: number): string[] {
  if (s.ways.length === 0) return s.cand;
  const out = s.apart;
  out.length = 0;
  for (let i = 0; i < n; i++) if (!heldByAWay(s.ways, s.cand[i])) out.push(s.cand[i]);
  if (out.length > 0) return out;
  for (let i = 0; i < n; i++) if (!takenNextOn(s.ways, path, s.cand[i])) out.push(s.cand[i]);
  return out.length > 0 ? out : s.cand;
}
function heldByAWay(ways: readonly string[][], key: string): boolean {
  for (let i = 0; i < ways.length; i++) if (ways[i].indexOf(key) >= 0) return true;
  return false;
}
function takenNextOn(ways: readonly string[][], path: readonly string[], key: string): boolean {
  for (let i = 0; i < ways.length; i++) {
    const w = ways[i];
    if (w.length <= path.length || w[path.length] !== key) continue;
    let same = true;
    for (let j = 0; j < path.length && same; j++) if (w[j] !== path[j]) same = false;
    if (same) return true;
  }
  return false;
}

const WAY_AHEAD = 3;
function sideBySide(a: BotPoolAsk): boolean { return SMALL_FIX.R1286 !== 0 && (a.buildAll || a.climb === true); }
function sideAdd(s: PoolSet, way: string[], tail: number): void { s.ways.push(way); s.tail.push(tail); s.from.push(0); s.to.push(s.held && s.ask.buildAll ? WAY_AHEAD : Infinity); s.at.push(0); s.used.push(false); }
function sideOpen(s: PoolSet, i: number): boolean { return s.at[i] < s.to[i] && (s.tail[i] >= 0 || s.at[i] < s.ways[i].length); }
function sideStep(s: PoolSet, ms: number): boolean {
  if (!s.over) {
    for (; s.made < s.ask.count; s.made++) sideAdd(s, [], botStopSeed(s.ask.seed + '~' + s.made));
    s.over = true;
  }
  let w = -1, low = 0;
  for (let i = 0; i < s.ways.length; i++) if (sideOpen(s, i)) { const a = s.at[i] - s.from[i]; if (w < 0 || a < low) { w = i; low = a; } }
  if (w < 0) return true;
  const way = s.ways[w], at = s.at[w];
  if (at < way.length) {
    const k = way[at];
    if (!realmRowReady(k)) {
      s.one[0] = k;
      try { if (!realmRowsStep(s.one, ms)) return false; }
      catch (e) {
        console.error('[iStrong bots] a tank of a bot\'s way cannot be built: ' + k, e);
        way.length = at; s.tail[w] = -1;
        if (at === 0) sideDrop(s, w);
        return false;
      }
    }
    s.at[w] = at + 1;
    while (s.spawnAt < s.ways.length && s.at[s.spawnAt] > 0) s.spawnAt++;
    return false;
  }
  const last = at > 0 ? way[at - 1] : REALM_TREE_ROOT;
  if (!matchTreeStep(last, ms)) return false;
  const n = offerInto(last, way, s.ask.noSmashers || (s.ask.firstNoSmasher === true && at === 0), s.cand);
  if (n === 0) { s.tail[w] = -1; if (at === 0) sideDrop(s, w); return false; }
  const r = botStopNext(s.tail[w]);
  s.tail[w] = r;
  const c = SMALL_FIX.R1204W !== 0 ? apartInto(s, way, n) : s.cand, m = c === s.cand ? n : c.length;
  way.push(c[Math.min(m - 1, Math.floor(botStopValue(r) * m))]);
  return false;
}
function sideDrop(s: PoolSet, i: number): void {
  s.ways.splice(i, 1); s.tail.splice(i, 1); s.from.splice(i, 1); s.to.splice(i, 1); s.at.splice(i, 1); s.used.splice(i, 1);
  if (i < s.spawnAt) s.spawnAt--;
}
function sideCheck(s: PoolSet): boolean {
  if (s.ways.length === 0) return true;
  if (++s.checkWay >= s.ways.length) s.checkWay = 0;
  const i = s.checkWay, way = s.ways[i], to = Math.min(s.at[i], way.length);
  for (let k = s.from[i]; k < to; k++) if (!realmRowReady(way[k])) { s.at[i] = k; return false; }
  return true;
}
const RENEW_REST = 1;
function renew(s: PoolSet, sec: number): void {
  let free = -1, busy = false;
  for (let i = 0; i < s.ways.length; i++) {
    const h = s.hold[i];
    if (h >= 0) s.used[i] = true;
    else if (!s.used[i]) { if (s.at[i] === 0) busy = true; }
    else if (free < 0) free = i;
  }
  if (s.rest > 0) s.rest -= sec;
  if (free < 0 || busy || s.rest > 0 || !s.over) return;
  sideDrop(s, free);
  if (SMALL_FIX.G1587 !== 0 && s.ways.length >= s.ask.count) return;
  sideAdd(s, [], botStopSeed(s.ask.seed + '~n' + s.renewed++));
  s.rest = RENEW_REST;
}
export function botPoolUsed(way: BotPath): boolean {
  const s = _set;
  return s !== null && SMALL_FIX.R1372 !== 0 && s.used[s.ways.indexOf(way as string[])] === true;
}
export function botPoolRenewed(): number { return _set === null ? 0 : _set.renewed; }
export function botPoolHolds(begin: boolean, sec = 0): void {
  const s = _set;
  if (s === null || !sideBySide(s.ask)) return;
  if (begin) { s.held = true; for (let i = 0; i < s.ways.length; i++) { s.hold[i] = -1; s.far[i] = -1; } return; }
  for (let i = 0; i < s.ways.length; i++) {
    const h = s.hold[i], from = h < 0 ? 0 : Math.min(h, s.ways[i].length);
    if (from < s.from[i] || from > s.at[i]) s.at[i] = from;
    s.from[i] = from;
    s.to[i] = h === Infinity ? from : s.ask.buildAll ? Math.max(from, SMALL_FIX.C166 !== 0 ? s.far[i] : 0) + WAY_AHEAD : Infinity;
  }
  if (SMALL_FIX.R1372 !== 0) renew(s, sec);
}
export function botPoolHold(way: BotPath, next: number): void {
  const s = _set;
  if (s === null) return;
  const i = s.ways.indexOf(way as string[]);
  if (i < 0 || i >= s.hold.length) return;
  s.hold[i] = s.hold[i] < 0 ? next : Math.min(s.hold[i], next);
  if (next !== Infinity && next > s.far[i]) s.far[i] = next;
}
export function botPoolOpen(way: BotPath): boolean {
  const s = _set;
  if (s === null || SMALL_FIX.R1286 === 0) return false;
  const i = s.ways.indexOf(way as string[]);
  return i >= 0 && i < s.tail.length && s.tail[i] >= 0;
}
export function botPoolAllOut(): boolean {
  const s = _set;
  return s !== null && sideBySide(s.ask) && REALM_ON ? s.over && s.spawnAt >= s.ways.length : botPoolReady();
}

export function botPoolStart(ask: BotPoolAsk): void { _set = newSet(ask); }
const LEFT_MAX = 4;
let _left: unknown[][] = [];
export function botPoolLeave(): void {
  if (_set !== null && _set.over) { const a = _set.ask; _left = _left.filter((v) => !sameAsk(v[0] as BotPoolAsk, a)); _left.push(MC_ISTRONG_BOTPOOL_MODULE.get() as unknown[]); if (_left.length > LEFT_MAX) _left.shift(); }
  _set = null;
}
export function botPoolReturn(ask: BotPoolAsk): void {
  const n = newSet(ask), k = _left.find((v) => sameAsk(v[0] as BotPoolAsk, n.ask));
  if (k === undefined) _set = n; else MC_ISTRONG_BOTPOOL_MODULE.set(k);
}
export function botPoolForget(): void { if (_left.length !== 0) _left = []; }
const sameAsk = (a: BotPoolAsk, b: BotPoolAsk): boolean => a.count === b.count && a.seed === b.seed && a.noSmashers === b.noSmashers && !!a.firstNoSmasher === !!b.firstNoSmasher && a.buildAll === b.buildAll && a.climb === b.climb;

export function botPoolStep(ms: number): boolean {
  const s = _set;
  if (s === null) return true;
  if (!REALM_ON) { s.over = true; return true; }
  if (!libraryIn()) return false;
  const end = performance.now() + ms;
  let first = true;
  for (;;) {
    if (!first && performance.now() >= end) return false;
    first = false;
    const left = Math.max(0, end - performance.now());
    if (sideBySide(s.ask)) { if (sideStep(s, left)) return sideCheck(s); continue; }
    if (s.spawnAt < s.ways.length) {
      const way = s.ways[s.spawnAt];
      const r = buildKeys(s, s.spawnAt, spawnFrom(s, way), spawnTo(s, way), left);
      if (r === true) s.spawnAt++;
      else if (r === false) return false;
      continue;
    }
    if (!s.over) { walkStep(s, left); continue; }
    if (s.ask.buildAll && s.allAt < s.ways.length) {
      const r = buildKeys(s, s.allAt, 0, s.ways[s.allAt].length, left);
      if (r === true) s.allAt++;
      else if (r === false) return false;
      else if (s.spawnAt > s.ways.length) s.spawnAt = s.ways.length;
      continue;
    }
    if (s.ask.climb && !s.ask.buildAll && !s.climbOver) {
      if (s.climbW >= s.ways.length) {
        s.climbW = 0; s.climbD++;
        let deeper = false;
        for (let i = 0; i < s.ways.length && !deeper; i++) if (s.climbD < spawnFrom(s, s.ways[i])) deeper = true;
        if (!deeper) s.climbOver = true;
        continue;
      }
      if (s.climbD >= spawnFrom(s, s.ways[s.climbW])) { s.climbW++; continue; }
      const r = buildKeys(s, s.climbW, s.climbD, s.climbD + 1, left);
      if (r === true) s.climbW++;
      else if (r === false) return false;
      else if (s.spawnAt > s.ways.length) s.spawnAt = s.ways.length;
      continue;
    }
    return recheck(s, end);
  }
}

function recheck(s: PoolSet, end: number): boolean {
  if (s.ways.length === 0) return true;
  let w0 = -1, k0 = -1;
  for (let n = 0; n < RECHECK_KEYS; n++) {
    if (s.checkWay >= s.ways.length) { s.checkWay = 0; s.checkKey = 0; }
    const way = s.ways[s.checkWay];
    const from = s.ask.buildAll || s.ask.climb ? 0 : spawnFrom(s, way);
    if (s.checkKey < from) s.checkKey = from;
    if (s.checkKey >= way.length) { s.checkWay++; s.checkKey = 0; continue; }
    if (SMALL_FIX.G1493 !== 0) { if (w0 < 0) { w0 = s.checkWay; k0 = s.checkKey; } else if (s.checkWay === w0 && s.checkKey === k0) break; }
    const k = way[s.checkKey];
    if (!realmRowReady(k) && !(SMALL_FIX.R1200 !== 0 && s.failed.has(k))) {
      s.one[0] = k;
      try { if (!realmRowsStep(s.one, Math.max(0, end - performance.now()))) return false; }
      catch (e) {
        console.error('[iStrong bots] a tank of a bot\'s way cannot be built again: ' + k, e);
        if (SMALL_FIX.R1200 === 0) return true;
        s.failed.add(k);
      }
    }
    s.checkKey++;
  }
  return true;
}

export function botPoolReady(): boolean {
  const s = _set;
  if (s === null) return false;
  if (!REALM_ON) return true;
  if (sideBySide(s.ask)) {
    if (!s.over || !libraryIn()) return false;
    const n = s.ask.buildAll ? SPAWN_FIRST : Infinity;
    for (let i = 0; i < s.ways.length; i++) if (s.at[i] - s.from[i] < n && sideOpen(s, i)) return false;
    return true;
  }
  return s.over && s.spawnAt >= s.ways.length && (s.ways.length === 0 || libraryIn());
}
export function botPoolReadyCount(): number {
  const s = _set;
  return s === null ? 0 : Math.min(s.spawnAt, s.ways.length);
}
export function botWayLive(way: readonly string[], k: number): boolean {
  if (SMALL_FIX.R1253 !== 0) {
    for (let i = 0; i <= k && i < way.length; i++) {
      const to = way[i];
      if (to.startsWith(REALM_KEY_HEAD) || to.startsWith(REALM_BOSS_HEAD) || realmIsDread(to)) continue;
      const now = matchTreeChange(i === 0 ? REALM_TREE_ROOT : way[i - 1]);
      if (now === undefined) continue;
      let found = false;
      for (let a = 0; a < now.length && !found; a++) found = now[a].upgrades.indexOf(to) >= 0;
      if (!found) return false;
    }
    return true;
  }
  for (let i = 1; i <= k && i < way.length; i++) {
    const entries = matchTreeGroups(way[i - 1]);
    if (!entries) continue;
    let found = false;
    for (let a = 0; a < entries.length && !found; a++) { const ups = entries[a].upgrades; for (let b = 0; b < ups.length; b++) if (ups[b] === way[i]) { found = true; break; } }
    if (!found) return false;
  }
  return true;
}
export function botPoolKeyReady(key: string): boolean {
  if (!REALM_ON || typeof key !== 'string' || !libraryIn()) return false;
  return realmRowReady(key) && offered(key);
}
export function botPoolTake(r: number): BotPath | null {
  const s = _set;
  if (s === null || s.spawnAt <= 0) return null;
  const n = Math.min(s.spawnAt, s.ways.length);
  if (n <= 0) return null;
  const v = Number.isFinite(r) ? Math.min(Math.max(r, 0), 1) : 0;
  return s.ways[Math.min(n - 1, Math.floor(v * n))];
}
export function botWayBarred(way: BotPath): boolean {
  const s = _set;
  return s !== null && s.ask.firstNoSmasher === true && way.length > 0 && realmKeyIsSmasher(way[0]);
}
export function botPoolAdopt(way: BotPath, taken: Set<BotPath> | null = null): BotPath {
  const s = _set;
  if (s === null) return way;
  if (taken !== null) for (const w of s.ways) if (!taken.has(w) && w.length === way.length && w.every((k, i) => k === way[i])) { taken.add(w); return w; }
  for (const w of s.ways) if (w.length === way.length && w.every((k, i) => k === way[i])) return w;
  const own = [...way];
  if (sideBySide(s.ask)) { sideAdd(s, own, botStopSeed(s.ask.seed + '~a' + s.ways.length)); return own; }
  s.ways.push(own);
  return own;
}
export function botPoolPart(way: BotPath, at: number): BotPath {
  const s = _set;
  if (s === null || !sideBySide(s.ask) || at < 1) return way;
  const own = way.slice(0, Math.min(at, way.length));
  sideAdd(s, own, botStopSeed(s.ask.seed + '~p' + s.ways.length));
  return own;
}
export function botPathStop(path: BotPath, r: number): number {
  const last = path.length - 1;
  if (last <= 0) return 0;
  const v = Number.isFinite(r) ? Math.min(Math.max(r, 0), 1) : 0;
  if (v < STOP_AT_END) return last;
  const back = 1 + Math.min(STOP_BACK - 1, Math.floor(((v - STOP_AT_END) / (1 - STOP_AT_END)) * STOP_BACK));
  return Math.max(0, last - back);
}
export function botPoolClear(): void { _set = null; }

export function botPoolWays(): readonly BotPath[] { return _set === null ? [] : _set.ways; }

export const MC_ISTRONG_BOTPOOL_MODULE = {
  name: 'istrongBotPool',
  get: (): unknown => (_set === null ? null : sideBySide(_set.ask) ? [_set.ask, _set.ways, _set.walk, _set.made, _set.over, _set.tail, ...(SMALL_FIX.R1372 !== 0 ? [_set.renewed, _set.used] : [])] : [_set.ask, _set.ways, _set.walk, _set.made, _set.over]),
  set: (v: unknown): void => {
    if (!Array.isArray(v) || (v.length !== 5 && v.length !== 6 && v.length !== 8) || !v[0] || typeof v[0] !== 'object') { _set = null; return; }
    const s = newSet(v[0] as BotPoolAsk);
    const ways = Array.isArray(v[1]) ? (v[1] as unknown[]) : [];
    if (sideBySide(s.ask)) {
      const tail = Array.isArray(v[5]) ? (v[5] as unknown[]) : [];
      for (let i = 0; i < ways.length; i++) {
        const w = ways[i], t = tail[i];
        if (Array.isArray(w) && w.every((k) => typeof k === 'string')) sideAdd(s, (w as string[]).slice(), typeof t === 'number' ? t : -1);
      }
      if (v.length === 8 && SMALL_FIX.R1372 !== 0) {
        if (typeof v[6] === 'number') s.renewed = v[6];
        if (Array.isArray(v[7]) && s.ways.length === ways.length) for (let i = 0; i < ways.length; i++) s.used[i] = v[7][i] === true;
      }
      s.made = typeof v[3] === 'number' ? v[3] : s.ways.length;
      s.over = v[4] === true;
      _set = s;
      return;
    }
    for (const w of ways) if (Array.isArray(w) && w.every((k) => typeof k === 'string')) s.ways.push(Object.freeze((w as string[]).slice()) as string[]);
    const walk = v[2] as Walk | null;
    s.walk = walk && Array.isArray(walk.path) && typeof walk.r === 'number' ? { path: walk.path.slice(), r: walk.r } : null;
    s.made = typeof v[3] === 'number' ? v[3] : s.ways.length;
    s.over = v[4] === true;
    _set = s;
  },
};

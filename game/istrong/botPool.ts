import { matchTreeGroups, matchTreeStep } from '../evolutionTree';
import { REALM_ON, REALM_TREE_ROOT, realmEnv, realmRowOf, realmRowReady, realmRowsStep } from './realmStore';
import { REALM_IS_HEAD, REALM_KEY_HEAD, realmArRoot } from './realm';
import { REALM_BOSS_HEAD } from './realmPages';
import { isSmasherStatNames } from '../../types';
import type { StatNamesType } from '../../types';
import { botStopSeed, botStopNext, botStopValue } from '../botStop';

export type BotPath = readonly string[];

export interface BotPoolAsk {
  count: number;
  seed: number;
  noSmashers: boolean;
  buildAll: boolean;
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
  checkWay: number;
  checkKey: number;
  cand: string[];
  one: string[];
}
let _set: PoolSet | null = null;

function newSet(ask: BotPoolAsk): PoolSet {
  const count = Number.isFinite(ask.count) ? Math.max(0, Math.floor(ask.count)) : 0;
  const seed = Number.isFinite(ask.seed) ? ask.seed : 0;
  return {
    ask: { count, seed, noSmashers: ask.noSmashers === true, buildAll: ask.buildAll === true },
    ways: [], walk: null, made: 0, over: count === 0, spawnAt: 0, allAt: 0, keyAt: 0, checkWay: 0, checkKey: 0, cand: [], one: [''],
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
  return null;
}

export function realmKeyIsSmasher(key: string): boolean {
  const f = realmEnv().fileOf(realmBaseFileOf(key) ?? key);
  if (!f || f.type !== 'Tank' || !f.data) return false;
  const d = f.data as unknown as { statNamesType?: StatNamesType; isSmasher?: boolean };
  return isSmasherStatNames(d.statNamesType, d.isSmasher);
}

function offered(u: string): boolean {
  if (u.startsWith(REALM_KEY_HEAD) || u.startsWith(REALM_BOSS_HEAD)) return realmRowOf(u) !== null;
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
  const n = offerInto(at, w.path, s.ask.noSmashers, s.cand);
  if (n === 0) {
    s.walk = null;
    s.made++;
    if (w.path.length === 0) { s.over = true; return; }
    Object.freeze(w.path);
    s.ways.push(w.path);
    return;
  }
  w.r = botStopNext(w.r);
  w.path.push(s.cand[Math.min(n - 1, Math.floor(botStopValue(w.r) * n))]);
}

export function botPoolStart(ask: BotPoolAsk): void { _set = newSet(ask); }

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
    return recheck(s, end);
  }
}

function recheck(s: PoolSet, end: number): boolean {
  if (s.ways.length === 0) return true;
  for (let n = 0; n < RECHECK_KEYS; n++) {
    if (s.checkWay >= s.ways.length) { s.checkWay = 0; s.checkKey = 0; }
    const way = s.ways[s.checkWay];
    const from = s.ask.buildAll ? 0 : spawnFrom(s, way);
    if (s.checkKey < from) s.checkKey = from;
    if (s.checkKey >= way.length) { s.checkWay++; s.checkKey = 0; continue; }
    const k = way[s.checkKey];
    if (!realmRowReady(k)) {
      s.one[0] = k;
      try { if (!realmRowsStep(s.one, Math.max(0, end - performance.now()))) return false; }
      catch (e) { console.error('[iStrong bots] a tank of a bot\'s way cannot be built again: ' + k, e); return true; }
    }
    s.checkKey++;
  }
  return true;
}

export function botPoolReady(): boolean {
  const s = _set;
  if (s === null) return false;
  if (!REALM_ON) return true;
  return s.over && s.spawnAt >= s.ways.length && (s.ways.length === 0 || libraryIn());
}
export function botPoolReadyCount(): number {
  const s = _set;
  return s === null ? 0 : Math.min(s.spawnAt, s.ways.length);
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
  get: (): unknown => (_set === null ? null : [_set.ask, _set.ways, _set.walk, _set.made, _set.over]),
  set: (v: unknown): void => {
    if (!Array.isArray(v) || v.length !== 5 || !v[0] || typeof v[0] !== 'object') { _set = null; return; }
    const s = newSet(v[0] as BotPoolAsk);
    const ways = Array.isArray(v[1]) ? (v[1] as unknown[]) : [];
    for (const w of ways) if (Array.isArray(w) && w.every((k) => typeof k === 'string')) s.ways.push(Object.freeze((w as string[]).slice()) as string[]);
    const walk = v[2] as Walk | null;
    s.walk = walk && Array.isArray(walk.path) && typeof walk.r === 'number' ? { path: walk.path.slice(), r: walk.r } : null;
    s.made = typeof v[3] === 'number' ? v[3] : s.ways.length;
    s.over = v[4] === true;
    _set = s;
  },
};

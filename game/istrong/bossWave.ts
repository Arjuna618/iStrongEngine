import { REALM_ON, realmBossSource, realmBossWalkStep, realmEnv, realmGroups, realmGroupsStep, realmRowOf, realmRowReady, realmRowsStep } from './realmStore';
import { bossRealmFamily, bossRealmForm, bossRealmRoots, bossRealmSentryUps, bossRealmStep, bossRootsWarmGen } from './realmBosses';
import { bossTotal } from './bossPower';
import { realmArRoot } from './realm';
import { botStopSeed, botStopNext, botStopValue } from '../botStop';
import type { BossFamily, BossKind } from '../bossPlayWords';
import type { PackData } from './packBuild';
import { SMALL_FIX } from '../smallFixSwitch';
export interface BossAsk {
  family: BossFamily;
  kind: BossKind | '';
  tier: number;
  aim: number;
  turn: number;
  order: string;
}

const WALKS = 3, NEAR = 4, CLOSE = 0.14;
const FAR = 0.25, WALKS_FAR = 5;
const WALKS_DEEP = 6, SHORT = 0.04, DEEP_TIER = 10;
const WAY_END = 70;
const DONE_MAX = 400;

interface Want { ask: BossAsk; rank: number; gen: Generator<void, string, void> | null; }
const _wants = new Map<string, Want>();
const _found = new Map<string, string>();
const _powerOf = new Map<string, number>();
let _now = '';
let _ms = 1;
const _one: string[] = [''];

export function bossWaveOf(id: string, a: BossAsk, rank = 0): string | null {
  const k = _found.get(id);
  if (k === '') return '';
  if (k !== undefined && realmRowReady(k)) return k;
  const w = _wants.get(id);
  if (w === undefined) { _wants.set(id, { ask: a, rank, gen: null }); _now = ''; }
  else if (rank < w.rank) { w.rank = rank; _now = ''; }
  return null;
}
export function bossWaveTaken(id: string): void { _found.delete(id); }
export function bossWaveIdle(): boolean { return _wants.size === 0; }
export function bossWaveClear(): void { _wants.clear(); _found.clear(); _now = ''; }

export function bossWaveTier(key: string, kind: BossKind | ''): number {
  return Math.max(1, bossRealmStep(key) + (kind === 'legionary' ? -2 : kind === 'elite' ? 0 : 1));
}
const formOf = (key: string): { code: string; form: string } => bossRealmForm(key) ?? { code: '', form: '' };
function takes(kind: BossKind | '', key: string): boolean {
  const f = formOf(key);
  if (kind === '') return true;
  if (kind === 'sentinel') return f.code === 'S';
  if (f.code !== 'E') return false;
  return kind === 'sentry' ? f.form === 's' : kind === 'legionary' ? f.form === 'g' : f.form === 'e' || f.form === 'd';
}
function through(family: BossFamily, kind: BossKind | '', key: string): boolean {
  if (bossRealmFamily(key) !== family) return false;
  const f = formOf(key);
  if (kind === '') return true;
  if (kind === 'sentinel') return f.code === 'S';
  if (f.code !== 'E' || f.form === 'own') return false;
  return kind === 'legionary' || f.form !== 'g';
}

function* make(id: string, a: BossAsk): Generator<void, string, void> {
  const src = realmBossSource();
  yield* bossRootsWarmGen(a.family, src);
  let r = botStopSeed(id);
  const draw = (n: number): number => { r = botStopNext(r); return Math.min(n - 1, Math.floor(botStopValue(r) * n)); };
  const roots = bossRealmRoots(a.family, src).filter((k) => (a.kind === '' ? true : a.kind === 'sentinel' ? formOf(k).code === 'S' : formOf(k).code === 'E'));
  if (roots.length === 0) return '';
  let first = '';
  if (a.turn >= 0) {
    const l = roots.slice();
    let q = botStopSeed(a.order);
    for (let i = l.length - 1; i > 0; i--) { q = botStopNext(q); const j = Math.min(i, Math.floor(botStopValue(q) * (i + 1))); const t = l[i]; l[i] = l[j]; l[j] = t; }
    first = l[a.turn % l.length];
  }
  let best = '', off = Infinity;
  const seen: string[] = [], shortOf = (tier: number): number => Math.max(0, Math.min(a.tier, DEEP_TIER) - tier);
  for (let n = 0; a.aim > 0 ? off > CLOSE && (n < WALKS || (off > FAR && n < WALKS + WALKS_FAR)) : off > 0 && n < WALKS_DEEP; n++) {
    let at = first || roots[draw(roots.length)], take = '', from = first ? [] : roots, beside: string[] = [];
    const line: string[] = [];
    while (line.length < WAY_END) {
      line.push(at);
      if (takes(a.kind, at)) {
        const t = bossWaveTier(at, a.kind);
        if (take === '' || t <= a.tier) { take = at; beside = from; }
        if (t >= a.tier) break;
      }
      const kids: string[] = [];
      if (a.kind === 'sentry') { for (const u of bossRealmSentryUps(at, src)) kids.push(u); }
      else if (SMALL_FIX.R1294 !== 0) {
        let l = realmBossWalkStep(at, _ms);
        while (l === null) { yield; l = realmBossWalkStep(at, _ms); }
        for (const u of l) if (kids.indexOf(u) < 0 && line.indexOf(u) < 0 && through(a.family, a.kind, u)) kids.push(u);
      }
      else {
        while (!realmGroupsStep(at, undefined, _ms)) yield;
        const g = realmGroups(at, undefined);
        if (g) for (const e of g) for (const u of e.upgrades) if (kids.indexOf(u) < 0 && line.indexOf(u) < 0 && through(a.family, a.kind, u)) kids.push(u);
      }
      if (kids.length === 0) break;
      from = kids;
      at = kids[draw(kids.length)];
      yield;
    }
    if (take === '') continue;
    const tier = bossWaveTier(take, a.kind), short = shortOf(tier);
    if (a.aim <= 0) { if (short < off) { off = short; best = take; } continue; }
    const more = beside.filter((k) => k !== take && takes(a.kind, k) && bossWaveTier(k, a.kind) === tier);
    for (let c = 0; c < NEAR && off > CLOSE; c++) {
      if (c > 0) { if (more.length === 0) break; take = more.splice(draw(more.length), 1)[0]; }
      if (seen.indexOf(take) >= 0) continue;
      seen.push(take);
      let p = _powerOf.get(take);
      if (p === undefined) {
        _one[0] = take;
        while (!realmRowsStep(_one, _ms)) { yield; _one[0] = take; }
        const row = realmRowOf(take);
        if (row === null) continue;
        p = bossTotal(take, row.fileData.data as unknown as PackData);
        if (_powerOf.size > 4000) _powerOf.clear();
        _powerOf.set(take, p);
      }
      const d = p > 0 ? Math.abs(Math.log(p / a.aim)) + SHORT * short : 1e9;
      if (d < off) { off = d; best = take; }
      yield;
    }
  }
  if (best !== '') { _one[0] = best; while (!realmRowsStep(_one, _ms)) { yield; _one[0] = best; } }
  return best;
}

function choose(): string {
  let id = '', rank = Infinity;
  for (const [k, w] of _wants) if (w.rank < rank) { id = k; rank = w.rank; }
  return id;
}
export function bossWaveStep(ms: number): boolean {
  if (_wants.size === 0) return true;
  if (!REALM_ON) { for (const id of _wants.keys()) _found.set(id, ''); _wants.clear(); return true; }
  if (realmEnv().fileOf(realmArRoot()) === null) return false;
  const until = performance.now() + ms;
  do {
    _ms = Math.max(0, until - performance.now());
    if (_now === '' || !_wants.has(_now)) _now = choose();
    const id = _now, w = _wants.get(id) as Want;
    if (w.gen === null) w.gen = make(id, w.ask);
    let key: string | null = null;
    try { const s = w.gen.next(); if (s.done === true) key = s.value; }
    catch (e) { console.error('[iStrong bosses] a boss of a wave cannot be made: ' + id, e); key = ''; }
    if (key !== null) {
      if (_found.size >= DONE_MAX) _found.delete(_found.keys().next().value as string);
      _found.set(id, key); _wants.delete(id); _now = '';
    }
  } while (_wants.size > 0 && performance.now() < until);
  return _wants.size === 0;
}

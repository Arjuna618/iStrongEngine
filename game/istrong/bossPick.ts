import { REALM_ON, realmBossSource, realmBossWalkStep, realmEnv, realmGroups, realmGroupsStep, realmRowOf, realmRowReady, realmRowsStep } from './realmStore';
import { bossRealmRoots, bossRealmForm, bossRealmFormTier, bossRealmTier, bossRootsWarmGen } from './realmBosses';
const _rootWarm = new Map<string, Generator<void, void, void>>();
import { SMALL_FIX } from '../smallFixSwitch';
import { realmArRoot } from './realm';
import { botStopSeed, botStopNext, botStopValue } from '../botStop';

export interface IstrongBossCategory {
  id: string;
  label: string;
}

export const ISTRONG_BOSS_CATEGORIES: readonly IstrongBossCategory[] = Object.freeze([
  { id: 'elites', label: 'Elites' },
  { id: 'deltas', label: 'Deltas' },
  { id: 'mysticals', label: 'Mysticals' },
  { id: 'rogues', label: 'Rogues' },
  { id: 'nesters', label: 'Nesters' },
  { id: 'rammers', label: 'Rammers' },
  ...(SMALL_FIX.R1264A !== 0 ? [{ id: 'terrestrials', label: 'Terrestrials' }, { id: 'celestial', label: 'Celestials' }, { id: 'eternals', label: 'Eternals' }]
    : [{ id: 'celestials', label: 'Celestials' }]),
]);

export const ISTRONG_GAR_CATEGORIES: readonly { id: string; weight: number }[] = Object.freeze([
  { id: 'elites', weight: 10 },
  { id: 'mysticals', weight: 5 },
  { id: 'deltas', weight: 5 },
  { id: 'rogues', weight: 3 },
  { id: 'nesters', weight: 2 },
]);

interface CatRule { family: string; take: readonly string[] | null; through: readonly string[] | null; floor: number; leave: readonly string[]; }
const RULES: Readonly<Record<string, CatRule>> = {
  elites: { family: 'elites', take: ['l', 'e'], through: ['s', 'l'], floor: bossRealmFormTier('l', false), leave: [] },
  deltas: { family: 'elites', take: ['d'], through: ['s', 'l', 'e'], floor: bossRealmFormTier('d', false), leave: [] },
  mysticals: { family: 'mysticals', take: null, through: null, floor: 0, leave: [] },
  rogues: { family: 'rogues', take: null, through: null, floor: 0, leave: ['genghis', 'julius', 'napoleon'] },
  nesters: { family: 'nesters', take: null, through: null, floor: 0, leave: [] },
  rammers: { family: 'rammers', take: null, through: null, floor: 0, leave: [] },
  celestials: { family: 'celestials', take: null, through: null, floor: 0, leave: [] },
  terrestrials: { family: 'terrestrials', take: null, through: null, floor: 0, leave: [] },
  celestial: { family: 'celestials', take: null, through: null, floor: 0, leave: [] },
  eternals: { family: 'eternals', take: null, through: null, floor: 0, leave: [] },
};
const RULES_EO: Readonly<Record<string, CatRule>> = {
  elites: { family: 'elites', take: ['e'], through: ['s', 'e'], floor: bossRealmFormTier('e', true), leave: [] },
  deltas: { family: 'elites', take: ['d'], through: ['s', 'e', 'd'], floor: bossRealmFormTier('d', true), leave: [] },
};
function ruleOf(category: string): CatRule | undefined {
  if (!Object.prototype.hasOwnProperty.call(RULES, category)) return undefined;
  return SMALL_FIX.R1187EO !== 0 && Object.prototype.hasOwnProperty.call(RULES_EO, category) ? RULES_EO[category] : RULES[category];
}

const QUEUE = 2;
const GIVE_UP_WALKS = 100;

interface CatState {
  id: string;
  weight: number;
  rule: CatRule;
  r: number;
  roots: string[] | null;
  ready: string[];
  walk: string[] | null;
  pick: string | null;
  misses: number;
}
interface PickSet { seed: number; cats: CatState[]; total: number; one: string[]; }
let _picks: PickSet | null = null;

const formOf = (key: string): string => bossRealmForm(key)?.form ?? '';
function mayWalk(rule: CatRule, key: string): boolean {
  const f = formOf(key);
  if (f === '' || rule.leave.indexOf(f) >= 0) return false;
  return (rule.take === null || rule.take.indexOf(f) >= 0) || (rule.through === null || rule.through.indexOf(f) >= 0);
}
export function bossPickMayTake(category: string, key: string): boolean {
  const rule = ruleOf(category);
  if (rule === undefined) return false;
  const f = formOf(key);
  if (f === '' || rule.leave.indexOf(f) >= 0 || (rule.take !== null && rule.take.indexOf(f) < 0)) return false;
  return bossRealmTier(key) >= rule.floor;
}
export function bossPickFamily(category: string): string {
  return Object.prototype.hasOwnProperty.call(RULES, category) ? RULES[category].family : '';
}

function draw(c: CatState, n: number): number {
  c.r = botStopNext(c.r);
  return Math.min(n - 1, Math.floor(botStopValue(c.r) * n));
}

function catStep(c: CatState, s: PickSet, ms: number): void {
  if (c.ready.length > 0 && !realmRowReady(c.ready[0])) {
    s.one[0] = c.ready[0];
    try { realmRowsStep(s.one, ms); }
    catch (e) { console.error('[iStrong bosses] a boss of the boss spawns cannot be built again: ' + c.ready[0], e); c.ready.shift(); }
    return;
  }
  if (c.pick !== null) {
    s.one[0] = c.pick;
    let done = false;
    try { done = realmRowsStep(s.one, ms); }
    catch (e) { console.error('[iStrong bosses] a boss of the boss spawns cannot be built: ' + c.pick, e); c.pick = null; return; }
    if (!done) return;
    if (realmRowOf(c.pick) !== null) c.ready.push(c.pick);
    c.pick = null;
    return;
  }
  if (c.roots === null) {
    if (SMALL_FIX.G1453 !== 0) {
      let w = _rootWarm.get(c.rule.family);
      if (w === undefined) { w = bossRootsWarmGen(c.rule.family, realmBossSource()); _rootWarm.set(c.rule.family, w); }
      const end = performance.now() + ms;
      let done = false;
      try { do { done = w.next().done === true; } while (!done && performance.now() < end); }
      catch (e) { console.error('[iStrong bosses] the first bosses of a family cannot be measured: ' + c.rule.family, e); done = true; }
      if (!done) return;
      _rootWarm.delete(c.rule.family);
    }
    const all = bossRealmRoots(c.rule.family, realmBossSource());
    c.roots = all.filter((k) => mayWalk(c.rule, k));
    return;
  }
  if (c.roots.length === 0) return;
  if (c.walk === null) { c.walk = [c.roots[draw(c, c.roots.length)]]; return; }
  const at = c.walk[c.walk.length - 1];
  const f = formOf(at);
  let next: string | null = null;
  if (c.rule.through === null || c.rule.through.indexOf(f) >= 0) {
    const all = SMALL_FIX.R1294 !== 0 ? realmBossWalkStep(at, ms) : null;
    if (SMALL_FIX.R1294 !== 0 ? all === null : !realmGroupsStep(at, undefined, ms)) return;
    const g = all ? null : realmGroups(at, undefined);
    const kids: string[] = [];
    if (all) for (const u of all) if (c.walk.indexOf(u) < 0 && mayWalk(c.rule, u)) kids.push(u);
    if (g) for (const e of g) for (const u of e.upgrades) if (kids.indexOf(u) < 0 && c.walk.indexOf(u) < 0 && mayWalk(c.rule, u)) kids.push(u);
    if (kids.length > 0) next = kids[draw(c, kids.length)];
  }
  if (next !== null) { c.walk.push(next); return; }
  const line = c.walk;
  c.walk = null;
  const takes = line.filter((k) => bossPickMayTake(c.id, k));
  if (takes.length === 0) {
    if (++c.misses >= GIVE_UP_WALKS) { console.error('[iStrong bosses] no boss of the category ' + c.id + ' found in ' + GIVE_UP_WALKS + ' walks'); c.roots = []; }
    return;
  }
  c.misses = 0;
  c.pick = takes[draw(c, takes.length)];
}

export function bossPickStart(cats: readonly { id: string; weight: number }[], seed: number): void {
  const s: PickSet = { seed: Number.isFinite(seed) ? seed : 0, cats: [], total: 0, one: [''] };
  for (const c of cats) {
    if (!c || !Object.prototype.hasOwnProperty.call(RULES, c.id) || s.cats.some((x) => x.id === c.id)) continue;
    const w = Number.isFinite(c.weight) ? Math.max(0, c.weight) : 0;
    s.cats.push({ id: c.id, weight: w, rule: ruleOf(c.id) as CatRule, r: botStopSeed(s.seed + '~' + c.id), roots: null, ready: [], walk: null, pick: null, misses: 0 });
    s.total += w;
  }
  _picks = s;
  _rootWarm.clear();
}
export function bossPickStep(ms: number): boolean {
  const s = _picks;
  if (s === null || !REALM_ON) return true;
  if (realmEnv().fileOf(realmArRoot()) === null) return false;
  const end = performance.now() + ms;
  let first = true;
  for (;;) {
    let c: CatState | null = null;
    for (const x of s.cats) {
      if (x.weight <= 0 || (x.roots !== null && x.roots.length === 0)) continue;
      if (x.ready.length < QUEUE || x.pick !== null || !realmRowReady(x.ready[0])) { c = x; break; }
    }
    if (c === null) return true;
    if (!first && performance.now() >= end) return false;
    first = false;
    catStep(c, s, Math.max(0, end - performance.now()));
  }
}
export function bossPickTake(r: number): { key: string; category: string } | null {
  const s = _picks;
  if (s === null || s.total <= 0) return null;
  let x = (Number.isFinite(r) ? Math.min(Math.max(r, 0), 1) : 0) * s.total;
  let c: CatState | null = null;
  for (const k of s.cats) { if (k.weight <= 0) continue; c = k; if (x < k.weight) break; x -= k.weight; }
  if (c === null || c.ready.length === 0 || !realmRowReady(c.ready[0])) return null;
  return { key: c.ready.shift() as string, category: c.id };
}
export function bossPickClear(): void { _picks = null; _rootWarm.clear(); }
export function bossPickQueued(category: string): string[] {
  const c = _picks?.cats.find((x) => x.id === category);
  return c ? c.ready.slice() : [];
}

export const MC_ISTRONG_BOSSPICK_MODULE = {
  name: 'istrongBossPick',
  get: (): unknown => (_picks === null ? null : [_picks.seed, _picks.cats.map((c) => [c.id, c.weight, c.r, c.ready.slice(), c.walk === null ? null : c.walk.slice(), c.pick, c.misses])]),
  set: (v: unknown): void => {
    if (!Array.isArray(v) || v.length !== 2 || !Array.isArray(v[1])) { _picks = null; return; }
    bossPickStart((v[1] as unknown[][]).map((c) => ({ id: String(c[0]), weight: Number(c[1]) })), Number(v[0]));
    const s = _picks as PickSet | null;
    if (s === null) return;
    for (const c of v[1] as unknown[][]) {
      const x = s.cats.find((k) => k.id === c[0]);
      if (!x) continue;
      if (typeof c[2] === 'number') x.r = c[2];
      if (Array.isArray(c[3])) x.ready = (c[3] as unknown[]).filter((k): k is string => typeof k === 'string');
      x.walk = Array.isArray(c[4]) ? (c[4] as unknown[]).filter((k): k is string => typeof k === 'string') : null;
      x.pick = typeof c[5] === 'string' ? c[5] : null;
      x.misses = typeof c[6] === 'number' ? c[6] : 0;
    }
  },
};

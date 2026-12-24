import { matchTreeGroups, matchTreeStep } from '../evolutionTree';
import { REALM_ON, realmBossSource, realmEnv, realmIsDread, realmRowOf, realmRowReady, realmRowsStep } from './realmStore';
import { bossRootsWarmGen } from './realmBosses';
import { dreadLeavesRoom, dreadStepsLeft } from './realmDreads';
import { SMALL_FIX } from '../smallFixSwitch';
import { REALM_BOSS_CARD_HEAD, REALM_OLD_DREADS } from './realmPages';
import { BECOME_DREADS } from '../dreadForgeWords';
import { realmArRoot } from './realm';
import { botStopSeed, botStopNext, botStopValue } from '../botStop';
import { isLegionaryKey } from '../bossPlay';

const WAY_END = 40;
const DONE_MAX = 200;

interface Walk { id: string; family: string; noLegionary: boolean; r: number; path: string[]; round: ((key: string) => boolean) | null; }
const _asks: Walk[] = [];
const _done = new Map<string, readonly string[]>();
const _want: string[] = [];
const _failed = new Set<string>();
const _warm = new Map<string, Generator<void, void, void> | null>();
const _one: string[] = [''];

export function bossWayOf(id: string, family: string, noLegionary: boolean, round: ((key: string) => boolean) | null = null): readonly string[] | null {
  const d = _done.get(id + '~' + family);
  if (d !== undefined) return d;
  for (const a of _asks) if (a.id === id && a.family === family) return null;
  _asks.push({ id, family, noLegionary, r: botStopSeed(id + '~boss~' + family), path: [], round });
  return null;
}
export function bossWayWant(key: string): void { if (!_failed.has(key) && _want.indexOf(key) < 0) _want.push(key); }
export function bossWayFailed(key: string): boolean { return _failed.has(key); }
export function bossWayIdle(): boolean { return _asks.length === 0 && _want.length === 0; }
export function bossWayTaken(id: string, family: string): void { _done.delete(id + '~' + family); }
export function bossWayClear(): void { _asks.length = 0; _done.clear(); _want.length = 0; _failed.clear(); }

function end(a: Walk): void {
  _asks.shift();
  if (_done.size >= DONE_MAX) _done.clear();
  _done.set(a.id + '~' + a.family, Object.freeze(a.path));
}
function walkStep(a: Walk, ms: number): void {
  const dread = a.family === BECOME_DREADS, card = dread ? REALM_OLD_DREADS : REALM_BOSS_CARD_HEAD + a.family;
  let w = dread ? null : _warm.get(a.family);
  if (w === undefined) { w = bossRootsWarmGen(a.family, realmBossSource()); _warm.set(a.family, w); }
  if (w !== null) {
    const until = performance.now() + ms;
    let over = false;
    try { do { over = w.next().done === true; } while (!over && performance.now() < until); }
    catch (e) { console.error('[iStrong bosses] the first bosses of a family cannot be measured: ' + a.family, e); over = true; }
    if (over) _warm.set(a.family, null);
    return;
  }
  const at = a.path.length > 0 ? a.path[a.path.length - 1] : card;
  if (!matchTreeStep(at, ms)) return;
  const l = matchTreeGroups(at), kids: string[] = [];
  if (l && a.path.length < WAY_END) for (const g of l) for (const u of g.upgrades) {
    if (kids.indexOf(u) >= 0 || a.path.indexOf(u) >= 0 || (a.noLegionary && isLegionaryKey(u)) || (!realmIsDread(u) && realmRowOf(u) === null)) continue;
    kids.push(u);
  }
  if (kids.length === 0) { end(a); return; }
  const room = dread && a.round !== null ? kids.filter((u) => dreadLeavesRoom(u) && !a.round!(u)) : kids, some = room.length > 0 ? room : kids;
  let from = some;
  if (dread && SMALL_FIX.R1331T !== 0) { const most = Math.max(...some.map(dreadStepsLeft)); from = some.filter((u) => dreadStepsLeft(u) === most); }
  a.r = botStopNext(a.r);
  a.path.push(from[Math.min(from.length - 1, Math.floor(botStopValue(a.r) * from.length))]);
}
export function bossWayStep(ms: number): boolean {
  if (bossWayIdle()) return true;
  if (!REALM_ON) { while (_asks.length > 0) end(_asks[0]); _want.length = 0; return true; }
  if (realmEnv().fileOf(realmArRoot()) === null) return false;
  const until = performance.now() + ms;
  do {
    const left = Math.max(0, until - performance.now());
    if (_want.length > 0) {
      _one[0] = _want[0];
      let built = true;
      if (!realmRowReady(_one[0])) {
        try { built = realmRowsStep(_one, left); }
        catch (e) { console.error('[iStrong bosses] a tank of a bot that became a boss cannot be built: ' + _one[0], e); _failed.add(_one[0]); }
      }
      if (built) _want.shift();
      continue;
    }
    if (_asks.length === 0) return true;
    const a = _asks[0];
    try { walkStep(a, left); }
    catch (e) { console.error('[iStrong bosses] the way of a bot that became a boss cannot be made: ' + a.family, e); end(a); }
  } while (performance.now() < until);
  return bossWayIdle();
}

import { SMALL_FIX } from './smallFixSwitch';

export interface TripBot {
  name: string; tank: string; team: string; xp: number; draws: [number, number, number, number];
  tier?: number; way?: readonly string[];
}
export interface MatchRecord {
  key: string; seed: number; roomMin: number; realLeft: number; playerTeam: number; bots: TripBot[];
  poolRow?: number;
  counts?: readonly number[];
}
export interface JourneyBot {
  name: string; tank: string; team: string; xp: number; dread: boolean;
  at: string; until: number; next: string; nextFor: number; frozen: number;
  via?: string; tier?: number; way?: readonly string[];
  boss?: string;
}

export const TRAVEL_MAX_MATCHES = 24;
export const TRAVEL_MAX_JOURNEYS = 300;
export const TRAVEL_MAX_BOTS = 80;
export const STAY_HUB_MS: readonly [number, number] = [20000, 180000];
export const STAY_MODE_MS: readonly [number, number] = [5 * 60000, 40 * 60000];
export function isHub(key: string): boolean { return key === 'nexus' || key === 'forge'; }

export const TRAVEL_TANK_MAX = 1200;
const WAY_MAX = 40;
const okWay = (w: unknown): w is readonly string[] => Array.isArray(w) && w.length > 0 && w.length <= WAY_MAX && w.every(k => okStr(k, TRAVEL_TANK_MAX));
const climbOf = (b: { tier?: number; way?: readonly string[] }): { tier?: number; way?: readonly string[] } => (okNum(b.tier) && b.tier > 0 && okWay(b.way) ? { tier: b.tier, way: b.way } : {});
const nameMax = (): number => (SMALL_FIX.R1331T !== 0 ? 160 : 40);
const okStr = (s: unknown, max = 64): s is string => typeof s === 'string' && s.length > 0 && s.length <= max;
const okNum = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);

export const isHomeBoss = (j: { boss?: string; next?: string }): boolean => j.boss !== undefined && (SMALL_FIX.C126 === 0 || !j.next);

export class TravelLedger {
  private readonly matches = new Map<string, MatchRecord>();
  readonly journeys: JourneyBot[] = [];
  visit = 0;

  remember(r: MatchRecord): void {
    if (!okStr(r.key) || !okNum(r.seed) || !okNum(r.realLeft)) return;
    const bots = r.bots.filter(b => okStr(b.name, nameMax()) && okStr(b.tank, TRAVEL_TANK_MAX) && okStr(b.team, 16) && okNum(b.xp) && b.draws.length === 4 && b.draws.every(okNum)).slice(0, TRAVEL_MAX_BOTS)
      .map(b => ({ name: b.name, tank: b.tank, team: b.team, xp: b.xp, draws: b.draws, ...climbOf(b) }));
    this.matches.delete(r.key);
    this.matches.set(r.key, { key: r.key, seed: r.seed, roomMin: okNum(r.roomMin) ? Math.max(0, r.roomMin) : 0, realLeft: r.realLeft, playerTeam: okNum(r.playerTeam) ? r.playerTeam : 0, bots,
      ...(okNum(r.poolRow) ? { poolRow: r.poolRow } : {}),
      ...(Array.isArray(r.counts) && r.counts.length === 5 && r.counts.every(n => okNum(n) && n >= 0) ? { counts: r.counts.map(n => Math.min(200, Math.round(n))) } : {}) });
    while (this.matches.size > TRAVEL_MAX_MATCHES) { const first = this.matches.keys().next().value; if (first === undefined) break; this.matches.delete(first); }
  }
  recall(key: string): MatchRecord | undefined {
    const r = this.matches.get(key);
    if (!r) return undefined;
    if (!okNum(r.seed) || !Array.isArray(r.bots)) { this.matches.delete(key); return undefined; }
    return r;
  }
  get size(): number { return this.matches.size; }

  depart(b: Omit<JourneyBot, 'at' | 'until' | 'next' | 'nextFor' | 'frozen' | 'boss'>, to: string, now: number, rand: () => number, pickNext: () => string, home?: { ms: number; key: string; boss: string }): void {
    if (!okStr(b.name, nameMax()) || !okStr(to)) return;
    this.dropJourney(b.name);
    const hub = isHub(to);
    const stay = hub ? STAY_HUB_MS : STAY_MODE_MS;
    const until = now + stay[0] + rand() * (stay[1] - stay[0]);
    const next = hub ? pickNext() : '';
    const nextFor = hub ? STAY_MODE_MS[0] + rand() * (STAY_MODE_MS[1] - STAY_MODE_MS[0]) : 0;
    const { tier, way, via, ...who } = b;
    this.journeys.push({ ...who, at: to, until, next, nextFor, frozen: NaN, ...(okStr(via) ? { via } : {}), ...climbOf({ tier, way }) });
    if (home !== undefined && okNum(home.ms)) { const j = this.journeys[this.journeys.length - 1]; j.until = now + home.ms; if (okStr(home.key) && okStr(home.boss, 24)) { j.next = home.key; j.nextFor = STAY_MODE_MS[0] + rand() * (STAY_MODE_MS[1] - STAY_MODE_MS[0]); j.boss = home.boss; } }
    if (this.journeys.length > TRAVEL_MAX_JOURNEYS) this.journeys.splice(0, this.journeys.length - TRAVEL_MAX_JOURNEYS);
  }
  advance(now: number): void {
    for (let i = this.journeys.length - 1; i >= 0; i--) {
      const j = this.journeys[i];
      if (!Number.isNaN(j.frozen)) continue;
      while (now >= j.until) {
        if (j.next) { const from = j.at; j.at = j.next; j.until = j.until + j.nextFor; j.next = ''; j.nextFor = 0; if (from === 'forge') j.dread = true; continue; }
        this.journeys.splice(i, 1);
        break;
      }
    }
  }
  inMatch(key: string): JourneyBot[] { return this.journeys.filter(j => j.at === key && Number.isNaN(j.frozen)); }
  freeze(key: string, now: number, only?: ReadonlySet<string>): void { for (const j of this.journeys) if (j.at === key && Number.isNaN(j.frozen) && (only === undefined || only.has(j.name))) j.frozen = Math.max(0, j.until - now); }
  thaw(key: string, now: number): void { for (const j of this.journeys) if (j.at === key && !Number.isNaN(j.frozen)) { j.until = now + j.frozen; j.frozen = NaN; } }
  dropJourney(name: string): void { for (let i = this.journeys.length - 1; i >= 0; i--) if (this.journeys[i].name === name) this.journeys.splice(i, 1); }
  takeBoss(key: string): JourneyBot | null {
    for (let i = 0; i < this.journeys.length; i++) { const j = this.journeys[i]; if (j.at === key && isHomeBoss(j) && Number.isNaN(j.frozen)) { this.journeys.splice(i, 1); return j; } }
    return null;
  }
  frozenIn(key: string): JourneyBot[] { return this.journeys.filter(j => j.at === key && !Number.isNaN(j.frozen)); }
  clear(): void { this.matches.clear(); this.journeys.length = 0; }
}

export function openingOf(visit: number, portalId: number, openedAt: number): string { return `${visit}:${portalId}:${Math.round(openedAt)}`; }

export function survives(b: TripBot, roomMin: number, awayMin: number, lifeOf: (u: number) => number, freshShare: number): boolean {
  const d = b.draws;
  if (d[0] < freshShare) return awayMin < lifeOf(d[1]) * 0.25;
  const life = lifeOf(d[1]);
  const age = Math.min(roomMin, life);
  return age + awayMin <= life;
}

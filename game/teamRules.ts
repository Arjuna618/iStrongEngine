import type { GameModeConfig, TeamRules, TeamRow, TeamRowKey, TeamBehaviorWord } from '../types';
import { isFfaStyleMode, groupSizeForMode, syncTeamLooks, kindMode } from '../types';
import { SMALL_FIX } from './smallFixSwitch';
import { cmMapOf } from '../utils/colorMap';
import { setTeamTable, SIDE_COUNT, SIDE_FFA, SIDE_BOSSES, SIDE_SHAPES, SIDE_DREADS, REL_FRIEND, REL_FOE, REL_WAITS } from './teamTable';

export const TEAM_ROW_KEYS: readonly TeamRowKey[] = ['t1', 't2', 't3', 't4', 'ffa', 'bosses', 'shapes'];
export const TEAM_BEHAVIORS: readonly TeamBehaviorWord[] = ['friendly', 'everyone', 'neutral', 'allied'];
export const TEAM_BEHAVIOR_LABELS: Record<TeamBehaviorWord, string> = {
  friendly: 'Friendly To Own Team', everyone: 'Attacks Everyone', neutral: 'Neutral Until Attacked', allied: 'Allied With Chosen Teams',
};
const SIDE_OF_KEY: Record<TeamRowKey, number> = { t1: 1, t2: 2, t3: 3, t4: 4, ffa: SIDE_FFA, bosses: SIDE_BOSSES, shapes: SIDE_SHAPES };
export const SQUAD_MIN = 2;
export const SQUAD_MAX = 10;
const NAME_MAX = 32;

export function modeHasTeamRows(gm: Pick<GameModeConfig, 'mode'>): boolean {
  return gm.mode !== 'sandbox';
}

export function teamRowKeysOf(gm: Pick<GameModeConfig, 'mode' | 'teams' | 'playsAs' | 'preset'>): TeamRowKey[] {
  const keys: TeamRowKey[] = [];
  if (isFfaStyleMode(kindMode(gm))) keys.push('ffa');
  else {
    const n = gm.mode === 'old-dreadnoughts' ? 2 : Math.max(2, Math.min(4, Math.round(gm.teams || 2)));
    for (let i = 1; i <= n; i++) keys.push(('t' + i) as TeamRowKey);
  }
  keys.push('bosses', 'shapes');
  return keys;
}

export function defaultTeamRow(key: TeamRowKey): TeamRow {
  if (key === 'ffa') return { behavior: 'everyone' };
  if (key === 'shapes') return { behavior: 'allied', allies: ['bosses'] };
  return { behavior: 'friendly' };
}

export function teamRowOf(gm: Pick<GameModeConfig, 'teamRules'>, key: TeamRowKey): TeamRow {
  return gm.teamRules?.rows?.[key] ?? defaultTeamRow(key);
}

export function teamRowRulesChanged(gm: Pick<GameModeConfig, 'teamRules'>, key: TeamRowKey): boolean {
  const row = gm.teamRules?.rows?.[key];
  if (!row) return false;
  const d = defaultTeamRow(key);
  if (row.behavior !== d.behavior) return true;
  if (row.behavior !== 'allied') return false;
  const a = row.allies ?? [], b = d.allies ?? [];
  if (a.length !== b.length) return true;
  for (let i = 0; i < a.length; i++) if (!b.includes(a[i])) return true;
  return false;
}

export function allyShownOn(gm: Pick<GameModeConfig, 'teamRules'>, key: TeamRowKey, other: TeamRowKey): boolean {
  if ((teamRowOf(gm, key).allies ?? []).includes(other)) return true;
  if (SMALL_FIX.G1277 === 0) return false;
  const o = teamRowOf(gm, other);
  return teamRowRulesChanged(gm, other) && o.behavior === 'allied' && (o.allies ?? []).includes(key);
}
export function allyRowsWith(gm: Pick<GameModeConfig, 'teamRules'>, key: TeamRowKey, other: TeamRowKey, on: boolean): Partial<Record<TeamRowKey, TeamRow>> {
  const rows: Partial<Record<TeamRowKey, TeamRow>> = { ...(gm.teamRules?.rows ?? {}) };
  const own = teamRowOf(gm, key);
  const cur = (own.allies ?? []).filter(x => x !== other);
  rows[key] = { ...own, allies: on ? [...cur, other] : cur };
  if (!on && SMALL_FIX.G1277 !== 0 && teamRowRulesChanged(gm, other)) {
    const o = teamRowOf(gm, other);
    if (o.behavior === 'allied' && (o.allies ?? []).includes(key)) rows[other] = { ...o, allies: (o.allies ?? []).filter(x => x !== key) };
  }
  return rows;
}

let _builtRules: unknown = null;
let _builtMode = '';
let _builtTeams = -1;
let _builtOn = -1;
const _scratch = new Uint8Array(SIDE_COUNT * SIDE_COUNT);

export function syncTeamRules(gm: GameModeConfig): void {
  const on = SMALL_FIX.TT893 !== 0 ? 1 : 0;
  const src = on && gm.teamRules && modeHasTeamRows(gm) ? gm.teamRules : null;
  if (src === _builtRules && gm.mode === _builtMode && gm.teams === _builtTeams && on === _builtOn) return;
  _builtRules = src; _builtMode = gm.mode; _builtTeams = gm.teams; _builtOn = on;
  let shown = 15;
  if (SMALL_FIX.G1305 !== 0 && src !== null) { shown = 0; for (const k of teamRowKeysOf(gm)) if (k === 't1') shown |= 1; else if (k === 't2') shown |= 2; else if (k === 't3') shown |= 4; else if (k === 't4') shown |= 8; }
  syncTeamLooks(src, shown);
  if (src === null) { setTeamTable(null, false); return; }
  const keys = teamRowKeysOf(gm);
  let any = false;
  for (const k of keys) if (teamRowRulesChanged(gm, k)) { any = true; break; }
  if (!any) { setTeamTable(null, false); return; }
  const rel = _scratch;
  const dreads = SMALL_FIX.R746D !== 0;
  rel.fill(0);
  for (const ka of keys) {
    if (!teamRowRulesChanged(gm, ka)) continue;
    const a = SIDE_OF_KEY[ka], beh = teamRowOf(gm, ka).behavior;
    for (const kb of keys) {
      const b = SIDE_OF_KEY[kb];
      rel[a * SIDE_COUNT + b] = a === b
        ? (beh === 'everyone' ? REL_FOE : beh === 'neutral' && ka === 'ffa' ? REL_WAITS : REL_FRIEND)
        : (beh === 'neutral' ? REL_WAITS : REL_FOE);
    }
    if (dreads) rel[a * SIDE_COUNT + SIDE_DREADS] = beh === 'neutral' ? REL_WAITS : REL_FOE;
  }
  for (const ka of keys) {
    if (!teamRowRulesChanged(gm, ka)) continue;
    const row = teamRowOf(gm, ka);
    if (row.behavior !== 'allied' || !Array.isArray(row.allies)) continue;
    const a = SIDE_OF_KEY[ka];
    for (const kb of row.allies) {
      if (!keys.includes(kb as TeamRowKey) || kb === ka) continue;
      const b = SIDE_OF_KEY[kb as TeamRowKey];
      rel[a * SIDE_COUNT + b] = REL_FRIEND;
      rel[b * SIDE_COUNT + a] = REL_FRIEND;
    }
  }
  setTeamTable(rel, isFfaStyleMode(kindMode(gm)), dreads);
}

export function squadSizeOf(gm: Pick<GameModeConfig, 'mode' | 'squads' | 'playsAs' | 'preset'>): number {
  if (SMALL_FIX.TT893 !== 0 && gm.squads && isFfaStyleMode(kindMode(gm))) {
    if (!gm.squads.on) return 0;
    const s = Math.round(gm.squads.size);
    return s < SQUAD_MIN ? SQUAD_MIN : s > SQUAD_MAX ? SQUAD_MAX : s;
  }
  return groupSizeForMode(kindMode(gm));
}
export function squadsOn(gm: Pick<GameModeConfig, 'mode' | 'squads' | 'playsAs' | 'preset'>): boolean {
  return squadSizeOf(gm) > 0;
}

export function cleanTeamRules(raw: unknown): TeamRules | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const rows0 = (raw as { rows?: unknown }).rows;
  if (!rows0 || typeof rows0 !== 'object' || Array.isArray(rows0)) return undefined;
  const rows: Partial<Record<TeamRowKey, TeamRow>> = {};
  let n = 0;
  for (const k of TEAM_ROW_KEYS) {
    const r = (rows0 as Record<string, unknown>)[k];
    if (!r || typeof r !== 'object' || Array.isArray(r)) continue;
    const o = r as Record<string, unknown>;
    const behavior = TEAM_BEHAVIORS.includes(o.behavior as TeamBehaviorWord) ? (o.behavior as TeamBehaviorWord) : defaultTeamRow(k).behavior;
    const out: TeamRow = { behavior };
    if (typeof o.name === 'string' && o.name.trim() !== '') out.name = o.name.slice(0, NAME_MAX);
    if (typeof o.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(o.color)) out.color = o.color;
    const m = cmMapOf(o.colorMap);
    if (m !== undefined) out.colorMap = m;
    if (typeof o.colorFree === 'string' && /^#[0-9a-fA-F]{6}$/.test(o.colorFree)) out.colorFree = o.colorFree;
    if (Array.isArray(o.allies)) {
      const a = o.allies.filter((x): x is TeamRowKey => typeof x === 'string' && TEAM_ROW_KEYS.includes(x as TeamRowKey) && x !== k);
      if (a.length > 0) out.allies = Array.from(new Set(a));
    }
    rows[k] = out;
    n++;
  }
  return n > 0 ? { rows } : undefined;
}

export function cleanSquads(raw: unknown): { on: boolean; size: number } | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const o = raw as Record<string, unknown>;
  const size = typeof o.size === 'number' && Number.isFinite(o.size) ? Math.max(SQUAD_MIN, Math.min(SQUAD_MAX, Math.round(o.size))) : SQUAD_MIN;
  return { on: o.on === true, size };
}

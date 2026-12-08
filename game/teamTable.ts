export const SIDE_NONE = 0;
export const SIDE_FFA = 5;
export const SIDE_BOSSES = 6;
export const SIDE_SHAPES = 7;
export const SIDE_DREADS = 8;
export const SIDE_COUNT = 9;

export const REL_DEFAULT = 0, REL_FRIEND = 1, REL_FOE = 2, REL_WAITS = 3;

const _rel = new Uint8Array(SIDE_COUNT * SIDE_COUNT);
let _on = false;
let _ffaStyle = false;
let _dreads = false;
export function teamTableOn(): boolean { return _on; }

export function setTeamTable(rel: Uint8Array | null, ffaStyle: boolean, dreads = false): void {
  if (rel === null) { _on = false; _rel.fill(0); _ffaStyle = false; _dreads = false; return; }
  _rel.set(rel);
  _ffaStyle = ffaStyle;
  _dreads = dreads;
  _on = true;
}

export function sideOf(team: string | null | undefined, behavior: string | null | undefined, camp: number): number {
  if (camp === 1) return SIDE_BOSSES;
  if (camp === 2) return SIDE_SHAPES;
  if (camp !== 0) return SIDE_NONE;
  if (team === 'player') return _ffaStyle && (behavior === 'FFA' || behavior == null) ? SIDE_FFA : SIDE_NONE;
  if (team === 'team5') return _dreads ? SIDE_DREADS : SIDE_NONE;
  if (team === 'sentry') return SIDE_NONE;
  if (behavior === 'Team1') return 1;
  if (behavior === 'Team2') return 2;
  if (behavior === 'Team3') return 3;
  if (behavior === 'Team4') return 4;
  if (team === 'team1') return 1;
  if (team === 'team2') return 2;
  if (team === 'team3') return 3;
  if (team === 'team4') return 4;
  if (behavior === 'FFA' && _ffaStyle) return SIDE_FFA;
  return SIDE_NONE;
}

export function playerSideOf(playerTeam: string | null | undefined): number {
  const s = sideOf(playerTeam, null, 0);
  if (s !== SIDE_NONE) return s;
  return _ffaStyle ? SIDE_FFA : SIDE_NONE;
}

export function teamRel(a: number, b: number): number {
  if (!_on || a <= 0 || b <= 0 || a >= SIDE_COUNT || b >= SIDE_COUNT) return REL_DEFAULT;
  return _rel[a * SIDE_COUNT + b];
}

export function teamWordsAllied(a: string | null, b: string | null): boolean {
  if (!_on) return false;
  const sa = sideOf(a, null, 0), sb = sideOf(b, null, 0);
  return sa >= 1 && sa <= 4 && sb >= 1 && sb <= 4 && sa !== sb && _rel[sa * SIDE_COUNT + sb] === REL_FRIEND;
}

export function teamRelPair(a: number, b: number): number {
  const ab = teamRel(a, b);
  if (ab !== REL_DEFAULT) return ab;
  return teamRel(b, a);
}

import type { TeamId, AIBehavior } from '../types';
import { SMALL_FIX } from './smallFixSwitch';
import { teamTableOn, teamRel, teamRelPair, sideOf, SIDE_BOSSES, REL_FRIEND, REL_DEFAULT, REL_FOE } from './teamTable';
export function shouldSkipTeamCollision(
  teamA: TeamId, behaviorA: AIBehavior | null, groupA: number,
  teamB: TeamId, behaviorB: AIBehavior | null, groupB: number,
  campA = 0, campB = 0, guardA = false, guardB = false,
): boolean {
  if (((campA | campB) & 5) === 4) return true;
  if (teamTableOn()) {
    if (groupA !== 0 && groupA === groupB) return true;
    const sa = sideOf(teamA, behaviorA, campA), sb = sideOf(teamB, behaviorB, campB);
    const r = teamRelPair(sa, sb);
    if (r === REL_FRIEND) return true;
    if (r === REL_FOE && guardSparesOwnSide(sa, sb, guardA, guardB)) return true;
    if (r !== REL_DEFAULT) return false;
  }
  if (campA === 1 && campB === 1 && SMALL_FIX.R972 !== 0) return true;
  if (groupA !== 0 && groupA === groupB) return true;
  if (behaviorA === 'FFA' || behaviorB === 'FFA') return false;
  if (behaviorA === 'Neutral' || behaviorB === 'Neutral') return false;
  return teamA === teamB;
}

export function guardSparesOwnSide(sa: number, sb: number, guardA: boolean, guardB: boolean): boolean {
  return (guardA || guardB) && SMALL_FIX.CH093G !== 0 && sa === sb && sa >= 1 && sa <= 4 && teamRel(sa, sa) === REL_FOE;
}

export function bossCampMates(campA: number, campB: number): boolean {
  if (campA === 1 && campB === 1 && teamTableOn()) {
    const r = teamRel(SIDE_BOSSES, SIDE_BOSSES);
    if (r !== REL_DEFAULT) return r === REL_FRIEND;
  }
  return campA === 1 && campB === 1 && SMALL_FIX.R972 !== 0;
}

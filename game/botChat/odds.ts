const clamp = (x: number, a: number, b: number): number => (x < a ? a : x > b ? b : x);
const logit = (p: number): number => Math.log(p / (1 - p));
const share = (x: number): number => 1 / (1 + Math.exp(-x));

export const ODDS = {
  SCORE: 1.25,
  DNA: 1.1,
  PUSH: [0, 1.8, 3.5, 6.5, 9],
  FIRST: 0.97, MORE: 0.85,
  DREAD_FROM: 0.1, DREAD_MOST: 0.5, DREAD_DNA: 0.5, DREAD_LOW: 0.2,
  DREAD_ASKS: 0.04,
  PEACE: 0.3, PEACE_TRUST: 0.35, PEACE_AGGR: 0.2, PEACE_BEG: 0.1, PEACE_STRONG: 0.15, PEACE_LO: 0.12, PEACE_HI: 0.75,
  GRUDGE: 0.2,
  INSULT: 0.35,
} as const;

export function lean(trust: number, helps: number, aggression: number): number {
  return clamp(1.1 * (trust - 0.5) + 0.7 * (helps - 0.5) - 0.8 * (aggression - 0.5), -1, 1);
}

export function teamOdds(his: number, its: number, l: number, friends: number, dread: boolean): number {
  const up = Math.log(Math.max(his, 1) / Math.max(its, 1));
  let x = dread ? (up > 0 ? ODDS.SCORE : ODDS.DREAD_LOW) * up + ODDS.DREAD_DNA * ODDS.DNA * l + logit(ODDS.DREAD_FROM / ODDS.DREAD_MOST) : ODDS.SCORE * up + ODDS.DNA * l;
  if (friends > 0) x = Math.min(x, logit(ODDS.MORE)) - ODDS.PUSH[Math.min(friends, ODDS.PUSH.length - 1)];
  else x = clamp(x, -logit(ODDS.FIRST), logit(ODDS.FIRST));
  return share(x) * (dread ? ODDS.DREAD_MOST : 1);
}

export function peaceOdds(trust: number, aggression: number, rel: number, begs: boolean, wag: number, grudge: boolean): number {
  let p = ODDS.PEACE + ODDS.PEACE_TRUST * trust - ODDS.PEACE_AGGR * aggression + (begs ? ODDS.PEACE_BEG : 0) + ODDS.PEACE_STRONG * clamp((rel - 1) / 0.5, 0, 1);
  p = Math.max(clamp(p, ODDS.PEACE_LO, ODDS.PEACE_HI), Math.min(wag, 0.9));
  return grudge ? p * ODDS.GRUDGE : p;
}

export const MOOD = { WHATEVER: 0, MAD: 1, SCARED: 2 } as const;
export function insultMood(courage: number, aggression: number, rel: number, u: number): number {
  const scared = 0.06 + 0.66 * clamp((rel - 0.85) / 0.6, 0, 1) * (1 - 0.75 * courage);
  if (u < scared) return MOOD.SCARED;
  return u < scared + (1 - scared) * (0.3 + 0.5 * aggression) ? MOOD.MAD : MOOD.WHATEVER;
}

import type { BossCard, Id, Num, PlaceRule, Ref, Row, SpawnCard, SpawnGroup, WavePlan, WaveTest } from '../doc';
import { bossShares } from '../../statShares';
import { SMALL_FIX } from '../../smallFixSwitch';
import { ASGARD_ROOMS } from './asgardPlan';

export interface AsgardWaveRefs {
  id: () => Id;
  ref: (t: { id: Id; name?: string }) => Ref;
  row: (k: string, a: Record<string, unknown>) => Row;
  signals: readonly Ref[];
  floors: readonly Ref[];
  first: number;
}

export const ASGARD_BREAK = 6;
const ARRIVE = 3;
const SIGHT = 7000;
const AWAY: PlaceRule = { how: 'random', awayFromPlayers: { base: 900, perSize: 1 }, onFull: 'ignoreGap' };
const FOES = { team: 'team2', camp: 'boss' as const };

const ROUNDS = (pct: number): Record<string, number> => (SMALL_FIX.R1305 !== 0 ? { bulletHealth: pct, bulletPenetration: pct } : {});
export const ASGARD_SHARES: Record<number, Record<string, number>> = {
  6: { maxHealth: 70, shieldCapacity: 70, shieldRegen: 70, ...ROUNDS(45) },
  7: SMALL_FIX.R1305 !== 0 ? { maxHealth: 55, shieldCapacity: 55, shieldRegen: 55, ...ROUNDS(40) } : { maxHealth: 60, shieldCapacity: 60, shieldRegen: 60 },
  8: SMALL_FIX.R1305 !== 0 ? { maxHealth: 40, shieldCapacity: 40, shieldRegen: 40, ...ROUNDS(40) } : { maxHealth: 50, shieldCapacity: 50, shieldRegen: 50 },
  9: { maxHealth: 40, shieldCapacity: 40, shieldRegen: 40, bulletHealth: 60, bulletPenetration: 60 },
  10: { maxHealth: 50, shieldCapacity: 50, shieldRegen: 50, bulletHealth: 70, bulletPenetration: 70 },
};
const sharesOf = (k: number): Record<string, number> => ({ ...bossShares(), ...(ASGARD_SHARES[k] ?? {}) });

export function asgardWaves(R: AsgardWaveRefs): (WavePlan | null)[] {
  const plan = (k: number, waves: number, groups: SpawnGroup[]): WavePlan => ({
    id: R.id(), name: `${ASGARD_ROOMS[k].name} Waves`, start: { on: 'signal', delay: R.first, signal: R.signals[k] }, first: 1, last: waves, stream: ARRIVE, groups,
    advance: { on: 'cleared', break: ASGARD_BREAK }, place: AWAY, side: FOES, canGrow: false,
  });
  const line = (k: number, name: string, cards: SpawnCard[], count: Num, test?: WaveTest, body: SpawnGroup['body'] = {}): SpawnGroup => ({
    id: R.id(), name, cards, count, round: 'floor', test, at: [R.floors[k]], split: 'shared', blocks: true, side: FOES, place: AWAY,
    body: { brain: 'full', sight: SIGHT, neverFlees: true, onLeaderboard: false, onMinimap: true, ...body },
  });
  const crashers = (name: string, words: readonly [string, number][], count: Num, from?: number): SpawnGroup => ({ ...line(0, name, shapes(words), count, from ? { from } : undefined), shapesHold: true });
  const shapes = (words: readonly [string, number][]): SpawnCard[] => words.map(([shape, weight]) => ({ id: R.id(), shape, weight }));
  const bosses = (k: number, name: string, boss: BossCard, count: Num): SpawnGroup => {
    const small = boss.kind === 'sentry' || boss.kind === 'sentinel';
    const smallBody: SpawnGroup['body'] = { ...(SMALL_FIX.R1264X !== 0 ? { stats: bossShares() } : {}), ...(SMALL_FIX.R1264Z !== 0 ? { presses: true } : {}) };
    return line(k, name, [{ id: R.id(), boss, weight: 1 }], count, undefined, small ? smallBody : { bossTier: true, stats: sharesOf(k) });
  };
  const by = (...v: number[]): Num => ({ curve: v.map((y, i) => [i + 1, y] as [number, number]) });
  const f = (formula: string): Num => ({ f: formula });
  const out: (WavePlan | null)[] = ASGARD_ROOMS.map(() => null);

  out[0] = plan(0, 5, SMALL_FIX.C147 !== 0 ? [
    crashers('Small Crashers', [['crasherEgg', 3], ['crasherTriangle', 2]], by(32, 44, 56, 57, 66)),
    crashers('Square Crashers', [['crasherSquare', 1]], by(8, 18, 22, 24, 30)),
    crashers('Pentagon Crashers', [['crasherPentagon', 1]], by(0, 0, 6, 15, 21), 3),
    crashers('Hexagon Crashers', [['crasherHexagon', 1]], by(0, 0, 0, 9, 15), 4),
  ] : [
    crashers('Small Crashers', [['crasherEgg', 3], ['crasherTriangle', 2]], by(20, 26, 32, 38, 44)),
    crashers('Square Crashers', [['crasherSquare', 1]], by(0, 8, 12, 16, 20), 2),
    crashers('Pentagon Crashers', [['crasherPentagon', 1]], by(0, 0, 6, 10, 14), 3),
    crashers('Hexagon Crashers', [['crasherHexagon', 1]], by(0, 0, 0, 6, 10), 4),
  ]);
  const tierOf = (tier: readonly number[], count: readonly number[]): Num => by(...tier.map((t, i) => t + 2 * (count[i] - 1)));
  const sentries = [1, 1, 2, 2, 3], sentinels = [1, 1, 2, 2, 3];
  out[1] = plan(1, 5, [bosses(1, 'Sentries', { category: 'elites', kind: 'sentry', tier: tierOf([1, 2, 3, 4, 5], sentries), power: by(105, 135, 220, 270, 370) }, by(...sentries))]);
  out[2] = plan(2, 5, [bosses(2, 'Sentinels', { category: 'elites', kind: 'sentinel', tier: tierOf([1, 2, 2, 3, 3], sentinels), everyType: true }, by(...sentinels))]);
  out[3] = plan(3, 5, [bosses(3, 'Elites', { category: 'elites', kind: 'elite', tier: by(1, 2, 3, 4, 99), power: by(300, 340, 390, 440, 520) }, 1)]);

  out[4] = plan(4, 10, [bosses(4, 'Mysticals', { category: 'mysticals', tier: f('wave + 1'), power: SMALL_FIX.R1308 !== 0 ? by(300, 345, 390, 435, 480, 525, 570, 615, 660, 700) : by(300, 380, 460, 560, 660, 770, 880, 1000, 1120, 1250), everyType: true },
    f('rnd(1 + (wave >= 5) + (wave >= 9), 2 + (wave >= 4) + (wave >= 6) + (wave >= 8))'))]);
  out[5] = plan(5, 10, [bosses(5, 'Nesters', { category: 'nesters', tier: f('wave + 1'), power: by(360, 400, 440, 480, 520, 560, 600, 700, 810, 930) },
    f('rnd(1 + (wave >= 8), 2 + (wave >= 4))'))]);
  out[6] = plan(6, 10, [bosses(6, 'Rogues', { category: 'rogues', tier: f('wave >= 10 ? 99 : wave + 1'), power: by(430, 480, 540, 600, 660, 720, 770, 820, 870, 920) },
    f('rnd(1, 2 + (wave >= 5 && wave < 10))'))]);
  out[7] = plan(7, 10, [bosses(7, 'Terrestrials', { category: 'terrestrials', tier: f('wave + 1'), power: by(470, 530, 590, 650, 720, 790, 870, 960, 1050, 1150) },
    f('rnd(1 + (wave >= 8), 2 + (wave >= 5))'))]);
  out[8] = plan(8, 10, [bosses(8, 'Celestials', { category: 'celestials', tier: f('wave + 1'), power: by(800, 900, 1000, 1120, 1250, 1380, 1520, 1680, 1840, 2000) },
    f('rnd(1 + (wave >= 9), 2 + (wave >= 5))'))]);
  out[9] = plan(9, 5, [bosses(9, 'Eternals', { category: 'eternals', tier: by(4, 8, 14, 22, 99), power: by(1050, 1200, 1350, 1500, 1640) }, 1)]);
  const legion = (n: number, tier: number, pct: number): SpawnGroup => {
    const s = sharesOf(10);
    for (const k of Object.keys(s)) s[k] = Math.round(s[k] * pct / 90);
    return { ...bosses(10, `Legionary ${n}`, { category: 'elites', kind: 'legionary', tier, power: 1900 }, 1), test: { list: [n] }, body: { brain: 'full', sight: SIGHT, neverFlees: true, onLeaderboard: false, onMinimap: true, bossTier: true, stats: s } };
  };
  out[10] = plan(10, 3, [legion(1, 2, 90), legion(2, 4, 100), legion(3, 99, 110)]);
  return out;
}

import type { BodyTest, EntityType, Id, MapEventsDoc, MatchRules, Named, Place, PlacedEntity, Ref, Row, Rule, StatusDef, VarDef, WavePlan, ZoneLike } from '../doc';
import { EVENTS_DOC_VERSION } from '../doc';
import { MAP_TANK_HEAD, SHAPE_HEAD } from '../thingWord';
import { BUTTON_TANK } from './halloweenTanks.generated';
import { MAZE_TYPE_CUSTOM } from '../../../types';
import type { MapConfig } from '../../../types';
import { CM } from '../../../utils/colorMap';
import { ASGARD_FORGE_HEAD, ASGARD_KEY, ASGARD_PRESET, ASGARD_REGIONS, EVOLUTION_OVERLAY, EVOLUTION_WORLD_KEY, asgardForgeKey } from '../../asgardWords';
import type { AsgardRegion } from '../../asgardWords';
import { BOSS_FAMILIES, BOSS_RETURN_OF_HIS, BOSS_SPEED_OF_HIS, BOSS_TIERS_START, PLAYERS_FASTER_OF_HIS } from '../../bossPlayWords';
import { BECOME_DREADS, DREAD_FORGE_KEY, DREAD_FORGE_NAME, DREAD_FORGE_PRESET, DREAD_FORGE_SLOT, DREAD_PLAY_OF_HIS, type BecomeWord } from '../../dreadForgeWords';
import { REALM_OLD_DREADS } from '../../istrong/realmPages';
import { ASGARD_PLAN, asgardLayout, joinSquares } from './asgardPlan';
import type { PlanButton, PlanRect } from './asgardPlan';
import { asgardWaves } from './asgardWaves';
import { botsSay } from './objectives';
import { SMALL_FIX } from '../../smallFixSwitch';

export const ASGARD = {
  FLOOR_OPACITY: 0.14, SAND_OPACITY: 0.2, FORGE_OPACITY: 0.28,
  BUTTON_SIZE: 120, BUTTON_OUT: 0.005,
  DOOR_CRUSH_PCT: 300,
  WARN_SECONDS: 2,
  CHAMPION: { NAME: 'Asgard Champion', TANK: 'ir~b2ca5d15b2981841~bbb8c5f50df385dec~cautoDouble~r8b79083ef8a77e64~S1~Ab02c59eda0b90b93~T6d62d0310632c0ac', LEVEL: 150, SIZE: 191, SLOT: CM.HEXAGONS, X: 2.95, Y: 10.6, SPEAKS_AFTER: 2.4 },
  CONFIRM_SECONDS: 10,
  ALLIES_SECONDS: 6, MOUTH_SECONDS: 1,
  FIRST_WAVE_SECONDS: 4,
  FORGE_REACH: 620, HOME_REACH: 420,
  GUN_SIZE: 60,
  OPEN_MS: 90000, AWAY_MS: 30000, FIRST_MS: 10000,
  BOT_ODDS: 80,
  SMART: 45,
  FORGE_SIDE: 12,
} as const;

export const DREAD_PORTAL = {
  OPEN_MS: 90000, AWAY_MS: 180000, FIRST_MS: 30000, SMART: 35,
  BOT_ODDS: 95,
} as const;

export const ASGARD_LINES = {
  friends: 'Bring friends, or a tank of level 25 and more.',
  champion: ['welcome to asgard, traveler', 'every room ahead sends waves of enemies at you', 'clear a room and its reward is yours', 'find the forges, they turn you into a mighty boss', 'then go home to istrong evolution and show them'],
  door: 'This is the door to Asgard. There is no way back: become a boss yourself at the end or lose your life. Will you choose to enter?',
  doorOpen: 'The door to Asgard is open.',
  noWayBack: 'The door shut behind you.',
  fightFirst: 'Defeat every enemy in this room first.',
  wave: 'Wave {wave} has started!',
  waveOver: 'Wave {wave} is cleared. The next one starts in {seconds} seconds.',
  roomOver: 'You cleared the room. The next door can be opened.',
  wayOpen: 'The door is open.',
  ally: 'Now fighting at your side: {allies}.',
  bless: SMALL_FIX.R1311 !== 0 ? 'The gods bless you with: {loot}' : 'The Gods bless you with: {loot}',
  godsWait: 'The gods are waiting, and they don\'t like waiting.',
  godsAngry: 'The gods are really pissed off now, you better take that loot while you can.',
  godsTake: 'Okay, now you had it. The gods are taking back their blessings.',
} as const;

export const ASGARD_LOOT = {
  PENTAGONS: [[2, 3], [3, 4], [4, 5]], BETAS: [[1, 1], [1, 2], [2, 3]],
  COLOURS: [['shiny', 'Shiny'], ['legendary', 'Legendary'], ['rainbow', 'Rainbow']],
  SOLIDS: [['cube', 'Cube'], ['dodecahedron', 'Dodecahedron'], ['icosahedron', 'Icosahedron']],
  SOLID_HEALTH: [3000, 6000],
  EACH_ALLY: 0.8,
  WAYS: [null, [0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2], 'solid'] as readonly (null | readonly [number, number] | 'solid')[],
  FIRST_SECONDS: 2, AFTER_SECONDS: 2, NAG_SECONDS: 10,
  HURT_SECONDS: 0.6,
  AWAY: 120,
} as const;
function pastDoorA(w: { doorA: PlanRect; corridor: PlanRect }): PlanRect {
  const c = w.corridor, a = w.doorA;
  if (c.gx > a.gx) return { gx: c.gx + 2, gy: c.gy, cw: c.cw - 2, ch: c.ch };
  if (c.gx + c.cw <= a.gx) return { gx: c.gx, gy: c.gy, cw: c.cw - 2, ch: c.ch };
  if (c.gy > a.gy) return { gx: c.gx, gy: c.gy + 2, cw: c.cw, ch: c.ch - 2 };
  return { gx: c.gx, gy: c.gy, cw: c.cw, ch: c.ch - 2 };
}
const wayOf = (door: PlanRect, past: PlanRect): number => (past.gx >= door.gx + door.cw ? 0 : past.gx + past.cw <= door.gx ? 180 : past.gy >= door.gy + door.ch ? 90 : -90);
function mouthOf(door: PlanRect, past: PlanRect): PlanRect {
  const w = wayOf(door, past);
  if (w === 0 || w === 180) return { gx: w === 0 ? past.gx : past.gx + past.cw - 1, gy: door.gy, cw: 1, ch: door.ch };
  return { gx: door.gx, gy: w === 90 ? past.gy : past.gy + past.ch - 1, cw: door.cw, ch: 1 };
}
const lineWon = (r: AsgardRegion, last: boolean): string => (last ? `You won the ${r.one} challenge! The ${r.forge} is yours.` : `You won the ${r.one} challenge! Enter the ${r.forge} now, or keep going for a stronger forge.`);
const lineForge = (r: AsgardRegion, last: boolean): string => (last ? `Enter the ${r.forge}? Press again to open it.` : `Enter the ${r.forge} now, or keep going for a stronger forge? Press again to open it.`);

export interface AsgardWorld {
  map: Partial<MapConfig> & { name: string; mazeType: number; gridCells: number; mapScale: number; enableMaze: boolean; enableRocks: boolean; enablePortals: boolean; enableSpawnAreas: boolean; bossesCanGrow: boolean };
  mapAreas: { nextId: number; zones: ZoneLike[] };
  events: MapEventsDoc;
}

const bossPlayOf = (legionary: boolean): MatchRules['bossPlay'] => (legionary
  ? { speed: { ...BOSS_SPEED_OF_HIS }, noGrowth: true }
  : { speed: { ...BOSS_SPEED_OF_HIS }, tiers: { ...BOSS_TIERS_START }, noLegionary: true, noGrowth: true });

function maker() {
  let next = 1, zoneId = 1;
  const id = (): Id => next++;
  const ref = (t: { id: Id; name?: string }): Ref => ({ id: t.id, n: t.name ?? '' });
  const row = (k: string, a: Record<string, unknown>): Row => ({ id: id(), k, a });
  const named = (name: string): Named => ({ id: id(), name });
  const zones: ZoneLike[] = [];
  const zone = (name: string, r: PlanRect, look: Partial<ZoneLike>, behaviors: Row[]): ZoneLike => {
    const z = { id: zoneId++, uid: id(), name, gx: r.gx, gy: r.gy, cw: r.cw, ch: r.ch, team: 0, kind: 'cosmetic', behaviors, opacity: 0, ...look } as ZoneLike;
    zones.push(z);
    return z;
  };
  const zref = (z: ZoneLike): Ref => ({ id: z.uid!, n: z.name ?? '' });
  const SUB = { w: 'subject' as const };
  return {
    id, ref, row, named, zones, zone, zref, SUB,
    last: () => next,
    lastZone: () => zoneId,
    isF: (expr: string): Row => row('cmp', { a: { f: expr }, op: 'ne', b: 0 }),
    set: (x: VarDef, value: number | string): Row => row('var.set', { var: ref(x), value: typeof value === 'number' ? value : { f: value } }),
    vr: (name: string, start = 0): VarDef => ({ id: id(), name, kind: 'number', start, scope: 'match' }),
    v: (x: { id: Id }) => `{${x.id}}`,
    iff: (cond: Row[], then: Row[], els: Row[] = []): Row => row('if', { cond, then, else: els }),
    say: (text: string, to: 'all' | 'subject' = 'all'): Row => row('say', { to, text }),
    forEach: (who: unknown, steps: Row[]): Row => row('forEach', { who, wait: true, do: steps }),
    tagT: (t: Named) => ({ w: 'tag' as const, ref: ref(t) }),
    placeIn: (z: ZoneLike, how: 'center' | 'random' = 'random'): Place => ({ w: 'in', areas: [zref(z)], rule: { how, onFull: 'ignoreGap' } }),
    shut: (z: ZoneLike, on: boolean): Row => row('area.behaviors', { area: zref(z), kind: 'door', on }),
    inside: (who: unknown, z: ZoneLike): Row => row('in.area', { who, area: zref(z) }),
    wait: (s: number): Row => row('wait', { seconds: s }),
    rule: (folder: Named, name: string, when: Row[], cond: Row[], then: Row[], more: Partial<Rule> = {}): Rule => ({ id: id(), name, folder: folder.id, when, cond, then, ...more } as Rule),
  };
}
type Maker = ReturnType<typeof maker>;

function gunType(M: Maker): EntityType {
  return {
    id: M.id(), name: 'Anti Tank Machine Gun', side: { team: 'ffa', camp: 'boss' }, stands: true, canDie: false, seenByBots: false, showName: false, onLeaderboard: false, onMinimap: false,
    forms: [{ id: M.id(), name: 'Gun', tank: 'antiTankMachineGun', size: ASGARD.GUN_SIZE, colour: { use: 'slot', slot: CM.RED } }],
  };
}

export function buildAsgardWorld(): AsgardWorld {
  const C = ASGARD, L = ASGARD_LINES, G = asgardLayout(), M = maker();
  const { id, ref, row, named, zone, zref, SUB, isF, set, vr, v, iff, say, forEach, tagT, placeIn, shut, inside, wait, rule } = M;
  const last = ASGARD_REGIONS.length - 1;
  const him = { player: true } satisfies BodyTest;

  const sand = { colorMap: CM.NEUTRAL, opacity: C.SAND_OPACITY };
  zone('Entrance Hall', G.hall, sand, []);
  const floors = G.rooms.map(r => zone(r.name, r.rect, { colorMap: ASGARD_REGIONS[r.region].slot, opacity: C.FLOOR_OPACITY }, []));
  const corridorZ = G.rooms.map((r, k) => zone(`Corridor ${k + 1}`, r.way.corridor, sand, []));
  const forgeRooms = G.rooms.map(r => (r.forgeAt ? zone(`${ASGARD_REGIONS[r.region].forge} Room`, r.forgeAt.room, { colorMap: ASGARD_REGIONS[r.region].slot, opacity: C.FORGE_OPACITY }, []) : null));
  const forgeWay = G.rooms.map(r => (r.forgeAt ? zone(`${ASGARD_REGIONS[r.region].forge} Corridor`, r.forgeAt.corridor, { colorMap: ASGARD_REGIONS[r.region].slot, opacity: C.FLOOR_OPACITY }, []) : null));
  const doorRow = () => [row('door', { crush: C.DOOR_CRUSH_PCT, light: 0, lightShut: 0 })];
  const doorA = G.rooms.map((r, k) => zone(`Door ${k + 1}`, r.way.doorA, {}, doorRow()));
  const doorB = G.rooms.map((r, k) => zone(`Door ${k + 1} Far End`, r.way.doorB, {}, doorRow()));
  const forgeDoor = G.rooms.map(r => (r.forgeAt ? zone(`${ASGARD_REGIONS[r.region].forge} Door`, r.forgeAt.door, {}, doorRow()) : null));
  const insideZ = G.rooms.map(r => zone(`Inside ${r.name}`, r.inside, {}, []));
  const arrive = G.rooms.map(r => zone(`Entry Of ${r.name}`, r.arrive, {}, []));
  const airlockZ = G.rooms.map((r, k) => (ASGARD_LOOT.WAYS[k] ? zone(`Airlock ${k + 1}`, pastDoorA(r.way), {}, []) : null));
  const forgeIn = G.rooms.map(r => (r.forgeAt ? zone(`In The ${ASGARD_REGIONS[r.region].forge}`, r.forgeAt.room, {}, []) : null));
  G.eyes.forEach((e, n) => zone(`Eye Wall ${n + 1}`, e, {}, [row('wallType', { type: '6' })]));
  const H = G.hall;
  const near = SMALL_FIX.R1333 !== 0;
  zone('Arrival', { gx: H.gx + 1, gy: H.gy + H.ch - (near ? 3 : 4), cw: near ? 1 : 2, ch: near ? 1 : 3 }, {}, [row('spawnPlace', { teams: ['team1'], enabledAtStart: true })]);
  const waiting = zone('Waiting Place', { gx: H.gx + 4, gy: H.gy + 4, cw: 3, ch: 5 }, {}, []);
  const meeting = zone('Meeting Place', { gx: H.gx + 4, gy: H.gy + 1, cw: H.cw - 4, ch: H.ch - 2 }, {}, []);

  const doorsWait = SMALL_FIX.C146 !== 0;
  const mouth = (name: string, door: PlanRect, past: PlanRect): ZoneLike => zone(`Mouth Of ${name}`, mouthOf(door, past), {}, []);
  const roomMouth = doorsWait ? G.rooms.map(r => mouth(r.name, r.way.doorB, r.rect)) : [];
  const airMouth = doorsWait ? G.rooms.map((r, k) => (ASGARD_LOOT.WAYS[k] ? mouth(`Airlock ${k + 1}`, r.way.doorA, r.way.corridor) : null)) : [];
  const forgeMouth = doorsWait ? G.rooms.map(r => (r.forgeAt ? mouth(`The ${ASGARD_REGIONS[r.region].forge}`, r.forgeAt.door, r.forgeAt.corridor) : null)) : [];

  const tWaiting = named('Waiting'), tAlly = named('Ally'), tLoot = named('Loot Of The Gods');
  const status = (name: string, effects: Row[]): StatusDef => ({ ...named(name), seconds: null, effects });
  const sWaiting = status('Waiting', [row('tag', { tag: ref(tWaiting) })]), sAlly = status('Ally', [row('tag', { tag: ref(tAlly) })]);
  const vRoom = vr('Room'), vCleared = vr('Rooms Cleared'), vAsked = vr('Door Asked'), vWay = vr('Ways Open'), vForge = vr('Forge Open');
  const vLootP = vr('Loot Pentagons'), vLootB = vr('Loot Beta Pentagons'), vLootS = vr('Loot 3D Shape');
  const vNag = SMALL_FIX.R1306 !== 0 ? vr('Gods Waited') : null;
  const vOut = doorsWait ? vr('Allies Outside') : null, vWait = doorsWait ? vr('Door Waits') : null, vForgeOut = doorsWait ? vr('Allies Outside A Forge') : null, vForgeWait = doorsWait ? vr('Forge Door Waits') : null;

  const btnTank = { id: id(), name: 'Button', data: BUTTON_TANK };
  const buttonLike = { side: { team: 'neutral' }, brain: 'none' as const, stands: true, canDie: false, seenByBots: false, onLeaderboard: false, onMinimap: false, showName: false, worth: 'none' as const, crashersIgnore: true, countsAsKill: false, inWalls: true, seenThroughWalls: false };
  const btnForm = (name: string, slot: number) => ({ id: id(), name, tank: MAP_TANK_HEAD + btnTank.id, size: C.BUTTON_SIZE, colour: { use: 'slot' as const, slot } });
  const btnType: EntityType[] = ASGARD_REGIONS.map(r => ({ id: id(), name: `${r.one} Button`, ...buttonLike, forms: [btnForm('Locked', CM.BARRELS), btnForm('Ready', r.slot)] }));
  const gun = gunType(M);
  const byPlayers = SMALL_FIX.C148 !== 0;
  const giftType: EntityType[][] = SMALL_FIX.R1310 !== 0 ? ASGARD_LOOT.SOLIDS.map(([word, label]) => ASGARD_LOOT.SOLID_HEALTH.slice(0, byPlayers ? 1 : 2).map((health, i) => ({
    id: id(), name: `${label} Of The Gods${i === 0 ? '' : ' For Allies'}`, side: { team: 'neutral', camp: 'shape' }, brain: 'none', stands: false, onLeaderboard: false, onMinimap: false, countsAsKill: false, showName: false, contact: 'shape',
    forms: [{ id: id(), name: label, tank: SHAPE_HEAD + word }], shape: { health },
  } as EntityType))) : [];
  const placed: PlacedEntity[] = [];
  const putButton = (name: string, b: PlanButton, region: number, ready: boolean): PlacedEntity => {
    const o = C.BUTTON_OUT, t = btnType[region];
    const cx = b.face === 'left' ? b.gx - o : b.face === 'right' ? b.gx + 1 + o : b.gx + 0.5, cy = b.face === 'top' ? b.gy - o : b.face === 'bottom' ? b.gy + 1 + o : b.gy + 0.5;
    const p: PlacedEntity = { id: id(), name, type: ref(t), cx, cy, startForm: t.forms[ready ? 1 : 0].id };
    placed.push(p);
    return p;
  };
  const wayBtn = G.rooms.map((r, k) => putButton(`Door ${k + 1} Button`, r.way.button, r.region, k === 0));
  const forgeBtn = G.rooms.map(r => (r.forgeAt ? putButton(`${ASGARD_REGIONS[r.region].forge} Button`, r.forgeAt.button, r.region, false) : null));
  for (const [gx, gy] of G.guns) placed.push({ id: id(), name: 'Anti Tank Machine Gun', type: ref(gun), cx: gx + 0.5, cy: gy + 0.5 });
  const wake = (b: PlacedEntity, region: number): Row => row('become', { who: { w: 'entity', ref: ref(b) }, form: ref(btnType[region].forms[1]) });

  const sGo = G.rooms.map(r => named(`Waves Of ${r.name}`));
  const plans: (WavePlan | null)[] = asgardWaves({ id, ref, row, signals: sGo.map(s => ref(s)), floors: floors.map(z => zref(z)), first: C.FIRST_WAVE_SECONDS });

  const fHall = named('The Entrance'), fDoors = named('Doors'), fWaves = named('Waves'), fForges = named('Forges'), fAir = named('Airlocks');
  const rules: Rule[] = [];

  const met = (): Row => row('any', { list: [isF(`${v(vRoom)} + ${v(vWay)} > 0`), inside({ w: 'player' }, meeting)] });
  rules.push(rule(fHall, 'A Friend Is Born Again', [row('bot.joined', { who: { teams: ['team1'] } satisfies BodyTest })], [row('friend.is', { who: SUB }), met()], [
    row('status.add', { who: SUB, status: ref(sAlly) }),
    row('setTeam', { who: SUB, team: 'player', follow: true }),
  ]));
  rules.push(rule(fHall, 'A Bot Waits At The Entrance', [row('bot.joined', { who: { teams: ['team1'] } satisfies BodyTest })], [row('not', { list: [row('all', { list: [row('friend.is', { who: SUB }), met()] })] })], [
    row('teleport', { who: SUB, to: placeIn(waiting) }),
    row('status.add', { who: SUB, status: ref(sWaiting) }),
    row('bot.interest', { who: SUB, do: 'stay', area: zref(waiting), until: 'never', giveUp: 3600 }),
  ]));
  rules.push(rule(fHall, 'He Meets The Bots Of His Portal', [row('area.entered', { area: zref(meeting), who: him })], [row('alive', { who: tagT(tWaiting) })], [
    forEach(tagT(tWaiting), [
      row('status.remove', { who: SUB, status: ref(sWaiting) }), row('status.add', { who: SUB, status: ref(sAlly) }),
      row('bot.interest', { who: SUB, do: 'forget' }),
      row('setTeam', { who: SUB, team: 'player', follow: true }),
    ]),
    say(L.ally.replace('{allies}', `{name:${tAlly.id}}`)),
  ]));

  const sayAlive = (text: string): Row => (SMALL_FIX.R1311 !== 0 ? iff([row('alive', { who: { w: 'player' } })], [say(text)]) : say(text));
  const askTwice = (n: number, text: string, open: Row[]): Row => iff([isF(`${v(vAsked)} == ${n}`)], [set(vAsked, 0), ...open],
    [set(vAsked, n), say(text), wait(C.CONFIRM_SECONDS), iff([isF(`${v(vAsked)} == ${n}`)], [set(vAsked, 0)])]);
  const pressRule = { run: 'restart' as const, perSubject: false };
  if (SMALL_FIX.R1312 !== 0) rules.push(rule(fHall, 'A Warning At The Door', [row('match.started', {})], [], [wait(C.WARN_SECONDS), say(L.friends)]));

  const allIn = (w: { at: ZoneLike; past: ZoneLike[]; mouth: ZoneLike; way: number; to: ZoneLike; clock: VarDef; outside: VarDef; over?: string }, then: Row[]): Row[] => {
    const he = (): Row => inside({ w: 'player' }, w.at), add = (x: VarDef): Row => row('var.add', { var: ref(x), value: 1 });
    const out = (): Row => row('not', { list: [row('any', { list: w.past.map(z => inside(SUB, z)) })] }), n = v(w.clock);
    return [set(w.clock, 0), row('repeat', { times: 100000, do: [
      ...(w.over ? [iff([isF(w.over)], [row('run.stop', {})])] : []),
      set(w.outside, 0),
      forEach(tagT(tAlly), [iff([row('any', { list: [out(), row('all', { list: [isF(`${n} < ${C.MOUTH_SECONDS * 5}`), inside(SUB, w.mouth)] })] })], [add(w.outside)])]),
      iff([row('all', { list: [he(), isF(`${v(w.outside)} == 0 || ${n} >= ${C.ALLIES_SECONDS * 5}`)] })], [
        set(w.outside, 0),
        forEach(tagT(tAlly), [iff([out()], [row('teleport', { who: SUB, to: placeIn(w.to) })], [iff([inside(SUB, w.mouth)], [row('body.throw', { who: SUB, way: 'angle', angle: w.way, cells: 1 }), add(w.outside)])])]),
        iff([isF(`${v(w.outside)} > 0`)], [wait(0.35)], [wait(0.1)]),
        ...then, row('run.stop', {}),
      ]),
      iff([he()], [add(w.clock)], [set(w.clock, 0)]),
      wait(0.2),
    ] })];
  };

  const L2 = ASGARD_LOOT, lootAt = (k: number): Place => ({ w: 'in', areas: [zref(corridorZ[k])], rule: { how: 'random', awayFromPlayers: { base: L2.AWAY, perSize: 1 }, onFull: 'wait' } });
  const lootOf = (k: number, word: string, n: string): Row => row('spawn', { what: [{ id: id(), shape: word, weight: 1 }], count: { f: n }, at: lootAt(k), tags: [ref(tLoot)] });
  const forAll = (n: string): string => (byPlayers ? `round(${n} * (1 + ${L2.EACH_ALLY} * ${v(tAlly)}))` : n);
  const giftOf = (k: number, i: number): Row[] => {
    if (giftType.length === 0) return [lootOf(k, L2.SOLIDS[i][0], byPlayers ? v(vLootP) : '1')];
    const one = (t: EntityType): Row => row('spawn', { what: [{ id: id(), type: ref(t), weight: 1 }], count: byPlayers ? { f: v(vLootP) } : 1, at: lootAt(k), tags: [ref(tLoot)] });
    if (byPlayers) return [one(giftType[i][0])];
    return [iff([isF(`${v(tAlly)} == 0`)], [one(giftType[i][0])], [one(giftType[i][1])])];
  };
  const left = (): Row => isF(`${v(tLoot)} > 0`), gone = (): Row => isF(`${v(tLoot)} == 0`);
  const airlock = (k: number, air: ZoneLike): Rule => {
    const w = L2.WAYS[k]!;
    let gifts: Row[];
    if (w === 'solid') {
      const told = (label: string): Row => (byPlayers
        ? iff([isF(`${v(vLootP)} == 1`)], [say(L.bless.replace('{loot}', `1 ${label}`))], [say(L.bless.replace('{loot}', `${v(vLootP)} ${label}s`))])
        : say(L.bless.replace('{loot}', `1 ${label}`)));
      gifts = [set(vLootS, 'floor(rnd(0, 3))'), ...(byPlayers ? [set(vLootP, forAll('1'))] : []), ...L2.SOLIDS.map(([, label], i) => iff([isF(`${v(vLootS)} == ${i}`)], [...giftOf(k, i), told(label)]))];
    } else {
      const [cw, label] = L2.COLOURS[w[0]], [p0, p1] = L2.PENTAGONS[w[1]], [b0, b1] = L2.BETAS[w[1]];
      const pents = `${v(vLootP)} ${label} Pentagons`;
      gifts = [
        set(vLootP, forAll(`floor(rnd(${p0}, ${p1 + 1}))`)), set(vLootB, forAll(`floor(rnd(${b0}, ${b1 + 1}))`)),
        lootOf(k, `${cw}Pentagon`, v(vLootP)), lootOf(k, `${cw}BetaPentagon`, v(vLootB)),
        iff([isF(`${v(vLootB)} == 1`)], [say(L.bless.replace('{loot}', `${pents}, 1 ${label} Beta Pentagon`))], [say(L.bless.replace('{loot}', `${pents}, ${v(vLootB)} ${label} Beta Pentagons`))]),
      ];
    }
    const nag = (line: string, then: Row[]): Row => iff([left()], [say(line), row('waitUntil', { timeout: L2.NAG_SECONDS, cond: [gone()] }), ...then]);
    const onward = (): Row[] => [wait(L2.AFTER_SECONDS), shut(doorB[k], false), say(L.wayOpen)];
    const hurt = (): Row => row('hurt.lately', { who: tagT(tLoot), seconds: L2.HURT_SECONDS });
    const waitForHim = (n: VarDef): Row => row('repeat', { times: 100000, do: [
      row('waitUntil', { timeout: L2.NAG_SECONDS, cond: [row('any', { list: [gone(), hurt()] })] }),
      iff([gone()], [...onward(), row('run.stop', {})]),
      iff([hurt()], [set(n, 0), wait(L2.HURT_SECONDS / 2)], [
        row('var.add', { var: ref(n), value: 1 }),
        iff([isF(`${v(n)} == 1`)], [say(L.godsWait)]), iff([isF(`${v(n)} == 2`)], [say(L.godsAngry)]),
        iff([isF(`${v(n)} == 3`)], [say(L.godsTake), row('kill', { who: tagT(tLoot) })]),
      ]),
    ] });
    const way = G.rooms[k].way, shutIn = (then: Row[]): Row[] => (doorsWait
      ? allIn({ at: air, past: [corridorZ[k]], mouth: airMouth[k]!, way: wayOf(way.doorA, way.corridor), to: air, clock: vWait!, outside: vOut! }, then)
      : [forEach(tagT(tAlly), [iff([row('not', { list: [inside(SUB, air)] })], [row('teleport', { who: SUB, to: placeIn(air) })])]), wait(0.1), ...then]);
    return rule(fAir, `Airlock ${k + 1}`, [row('area.entered', { area: zref(air), who: him })], [isF(`${v(vWay)} == ${k + 1}`)], shutIn([
      shut(doorA[k], true),
      wait(L2.FIRST_SECONDS),
      ...gifts,
      wait(0.5),
      ...(vNag !== null ? [set(vNag, 0), waitForHim(vNag)] : [
        row('waitUntil', { timeout: L2.NAG_SECONDS, cond: [gone()] }),
        nag(L.godsWait, [nag(L.godsAngry, [iff([left()], [say(L.godsTake), row('kill', { who: tagT(tLoot) })])])]),
        ...onward(),
      ]),
    ]), { once: true });
  };

  G.rooms.forEach((r, k) => {
    const region = ASGARD_REGIONS[r.region], plan = plans[k];
    const air = airlockZ[k], open = air ? [shut(doorA[k], false), set(vWay, k + 1)] : [shut(doorA[k], false), shut(doorB[k], false), set(vWay, k + 1)];
    rules.push(rule(fDoors, `Door ${k + 1}`, [row('entity.touched', { who: him, one: ref(wayBtn[k]) })], [isF(`${v(vWay)} < ${k + 1}`)], k === 0
      ? [askTwice(1, L.door, [...open, say(L.doorOpen)])]
      : [iff([isF(`${v(vCleared)} >= ${k}`)], [...open, say(L.wayOpen)], [say(L.fightFirst)])], pressRule));
    const inRoom = (then: Row[]): Row[] => (doorsWait
      ? allIn({ at: insideZ[k], past: [floors[k]], mouth: roomMouth[k], way: wayOf(r.way.doorB, r.rect), to: arrive[k], clock: vWait!, outside: vOut! }, then)
      : [forEach(tagT(tAlly), [iff([row('not', { list: [inside(SUB, insideZ[k])] })], [row('teleport', { who: SUB, to: placeIn(arrive[k]) })])]), wait(0.1), ...then]);
    rules.push(rule(fDoors, `In ${r.name}`, [row('area.entered', { area: zref(insideZ[k]), who: him })], [isF(`${v(vRoom)} == ${k}`)], [
      set(vRoom, k + 1),
      ...inRoom([shut(doorA[k], true), shut(doorB[k], true),
      ...(k > 0 && forgeDoor[k - 1] ? [shut(forgeDoor[k - 1]!, true)] : []),
      ...(k === 0 ? [say(L.noWayBack)] : []),
      ...(plan ? [row('signal', { signal: ref(sGo[k]), who: SUB })] : []),
      ]),
    ], { run: 'single', perSubject: false }));
    if (air) rules.push(airlock(k, air));
    if (plan === null) return;
    const planRef = ref(plan), lastOfRegion = !!r.forgeAt, more = k + 1 < G.rooms.length && plans[k + 1] !== null;
    rules.push(rule(fWaves, `Nobody Leaves ${r.name}`, [row('area.left', { area: zref(floors[k]), who: { teams: ['team2'] } satisfies BodyTest })], [], [row('teleport', { who: SUB, to: placeIn(floors[k]) })]));
    rules.push(rule(fWaves, `A Wave Of ${r.name}`, [row('wave.started', { plan: planRef })], [], [say(L.wave)]));
    rules.push(rule(fWaves, `A Wave Of ${r.name} Is Cleared`, [row('wave.cleared', { plan: planRef, test: { to: (plan.last ?? 1) - 1 } })], [], [say(L.waveOver)]));
    rules.push(rule(fWaves, `${r.name} Is Cleared`, [row('plan.finished', { plan: planRef })], [], [
      set(vCleared, k + 1),
      ...(more ? [wake(wayBtn[k + 1], G.rooms[k + 1].region)] : []),
      ...(lastOfRegion ? [wake(forgeBtn[k]!, r.region), sayAlive(lineWon(region, r.region === last))] : [sayAlive(L.roomOver)]),
    ]));
    if (!lastOfRegion) return;
    rules.push(rule(fForges, `${region.forge} Door`, [row('entity.touched', { who: him, one: ref(forgeBtn[k]!) })], [isF(`${v(vForge)} != ${k + 1}`)], [
      iff([isF(`${v(vCleared)} >= ${k + 1}`)], [
        askTwice(-(k + 1), lineForge(region, r.region === last), [set(vForge, k + 1), shut(forgeDoor[k]!, false), say(L.wayOpen)]),
      ], [say(L.fightFirst)]),
    ], pressRule));
    rules.push(rule(fForges, `In The ${region.forge}`, [row('area.entered', { area: zref(forgeIn[k]!), who: him })], [isF(`${v(vForge)} == ${k + 1}`)], doorsWait
      ? allIn({ at: forgeIn[k]!, past: [forgeIn[k]!, forgeWay[k]!], mouth: forgeMouth[k]!, way: wayOf(r.forgeAt!.door, r.forgeAt!.corridor), to: forgeIn[k]!, clock: vForgeWait!, outside: vForgeOut!, over: `${v(vRoom)} > ${k + 1}` }, [shut(forgeDoor[k]!, true)])
      : [
      forEach(tagT(tAlly), [iff([row('not', { list: [inside(SUB, forgeIn[k]!)] })], [row('teleport', { who: SUB, to: placeIn(forgeIn[k]!) })])]),
      wait(0.1),
      shut(forgeDoor[k]!, true),
    ], { once: true }));
  });

  const fBots = named('Bots'), toHim = { w: 'player' } as const;
  rules.push(
    rule(fBots, 'Bots Talk: The First Room', [row('area.entered', { area: zref(insideZ[0]), who: him })], [], [botsSay(row, tagT(tAlly), 'asgard#in', 2, 75, [1, 2.5], toHim)], { once: true }),
    rule(fBots, 'Bots Talk: A Wave Comes', [row('wave.started', {})], [], [botsSay(row, tagT(tAlly), 'asgard#wave', 1, 60, [0.4, 2.2], toHim)]),
    rule(fBots, 'Bots Talk: A Wave Is Beaten', [row('wave.cleared', {})], [], [botsSay(row, tagT(tAlly), 'asgard#clear', 1, 60, [0.4, 2.2], toHim)]),
  );

  let champion: EntityType | null = null;
  if (SMALL_FIX.R1333 !== 0) {
    const K = C.CHAMPION, d = G.rooms[0].way.doorA, cx = H.gx + K.X, cy = H.gy + K.Y;
    champion = {
      id: id(), name: K.NAME, names: [K.NAME], showName: true, side: { team: 'team1' }, brain: 'none', aiOff: true, talks: 'asgardGuard', stands: true, canDie: false, pushable: false, seenByBots: false, crashersIgnore: true,
      onLeaderboard: false, onMinimap: false, countsAsKill: false, worth: 'none', level: K.LEVEL, forms: [{ id: id(), name: K.NAME, tank: K.TANK, size: K.SIZE, colour: { use: 'slot', slot: K.SLOT } }],
    };
    const it: PlacedEntity = { id: id(), name: K.NAME, type: ref(champion), cx, cy, angle: Math.round(Math.atan2(d.gy + d.ch / 2 - cy, d.gx - cx) * 180 / Math.PI) };
    placed.push(it);
    rules.push(rule(fHall, 'The Asgard Champion Greets Him', [row('match.started', {})], [], [
      wait(K.SPEAKS_AFTER),
      ...L.champion.map(t => row('bots.say', { who: { w: 'entity', ref: ref(it) }, what: 'lines', lines: [t], most: 1, chance: 100, from: 0, to: 0 })),
    ]));
  }

  let mid = 1;
  const mapId = () => mid++;
  const walls = [...G.walls, ...G.eyes].map(w => ({ id: mapId(), gx: w.gx, gy: w.gy, cw: w.cw, ch: w.ch }));
  const home = { id: mapId(), gx: H.gx + 2, gy: H.gy + 2, staticPos: true };
  const forges = G.rooms.flatMap(r => (r.forgeAt ? [{ region: ASGARD_REGIONS[r.region], p: { id: mapId(), gx: r.forgeAt.room.gx + (r.forgeAt.room.cw >> 1), gy: r.forgeAt.room.gy + (r.forgeAt.room.ch >> 1), staticPos: true } }] : []));

  const events = {
    v: EVENTS_DOC_VERSION, nextId: 0,
    meta: { title: 'Asgard', seed: 'match', shipped: ASGARD_PRESET },
    match: {
      ambientBosses: false, ambientSentries: false, ambientSentinels: false, ambientCrashers: false, food: false,
      newEachVisit: true, samePortalBots: true, respawnLeadsTo: EVOLUTION_WORLD_KEY, bossPlay: bossPlayOf(false), dreadPlay: { ...DREAD_PLAY_OF_HIS }, playersFaster: PLAYERS_FASTER_OF_HIS,
      treeSwaps: [{ from: 'healer' }],
    },
    tags: [tWaiting, tAlly, tLoot], statuses: [sWaiting, sAlly], vars: [vRoom, vCleared, vAsked, vWay, vForge, vLootP, vLootB, vLootS, ...(vNag !== null ? [vNag] : []), ...(vOut !== null ? [vOut, vWait!, vForgeOut!, vForgeWait!] : [])], signals: sGo, folders: [fHall, fDoors, fAir, fWaves, fForges, fBots],
    types: [...btnType, gun, ...giftType.flat(), ...(champion !== null ? [champion] : [])], tanks: [btnTank], placed, plans: plans.filter((p): p is WavePlan => p !== null), rules,
  } as unknown as MapEventsDoc;
  events.nextId = M.last();

  return {
    map: {
      name: 'Asgard', mazeType: MAZE_TYPE_CUSTOM, gridCells: G.gridCells, gridCellsY: G.gridCellsY, mapScale: ASGARD_PLAN.MAP_SCALE,
      enableMaze: false, enableRocks: false, enablePortals: true, enableSpawnAreas: false, bossesCanGrow: false, bossStrengthEveryWay: false,
      customMap: { nextId: mid, walls, rocks: [], zones: M.zones as never, portals: [home, ...forges.map(f => f.p)] },
      portalKinds: [
        { portalId: home.id, kind: 'blackHole', toMode: EVOLUTION_WORLD_KEY, reach: C.HOME_REACH, theme: true, themeUseMap: true, themeMap: CM.BLUE },
        ...forges.map(f => ({ portalId: f.p.id, kind: 'blackHole' as const, toMode: asgardForgeKey(f.region.id), reach: C.FORGE_REACH, theme: true, themeUseMap: true, themeMap: f.region.slot })),
      ],
      portalBotOdds: [home, ...forges.map(f => f.p)].map(p => ({ portalId: p.id, odds: 0 })),
    },
    mapAreas: { nextId: 1, zones: [] },
    events,
  };
}

interface ForgeRoom { name: string; slot: number; card: string; shipped: string; welcome: string; becomes: BecomeWord; boss: MatchRules['bossPlay']; }
export function buildAsgardForgeWorld(region: AsgardRegion): AsgardWorld {
  const family = BOSS_FAMILIES.find(f => f.id === region.family)!;
  return buildForgeRoom({ name: region.forge, slot: region.slot, card: `menu_irb_${family.id}`, shipped: ASGARD_FORGE_HEAD + region.id, becomes: family.id, boss: bossPlayOf(region.id === 'legionary'),
    welcome: `Welcome to the ${region.forge}. Choose the boss you become, then go home through the portal.` });
}
export function buildDreadForgeWorld(): AsgardWorld {
  return buildForgeRoom({ name: DREAD_FORGE_NAME, slot: DREAD_FORGE_SLOT, card: REALM_OLD_DREADS, shipped: DREAD_FORGE_PRESET, becomes: BECOME_DREADS, boss: bossPlayOf(false),
    welcome: `Choose the two guns of your dreadnought, then go home through the portal.` });
}
function buildForgeRoom(R: ForgeRoom): AsgardWorld {
  const M = maker(), C = ASGARD, MG = ASGARD_PLAN.MARGIN, S = C.FORGE_SIDE, N = S + 2 + 2 * MG;
  const { id, ref, row, named, zone, say, rule, SUB, vr, v, isF, set } = M;
  const floor: PlanRect = { gx: MG + 1, gy: MG + 1, cw: S, ch: S };
  zone(R.name, floor, { colorMap: R.slot, opacity: C.FORGE_OPACITY }, [row('peace', {})]);
  zone('Arrival', { gx: floor.gx + 1, gy: floor.gy + 1, cw: S - 2, ch: 2 }, {}, [row('spawnPlace', { teams: ['team1'], enabledAtStart: true })]);
  const inFloor = (x: number, y: number) => x >= floor.gx && x < floor.gx + S && y >= floor.gy && y < floor.gy + S;
  const near = (x: number, y: number) => x >= floor.gx - 1 && x <= floor.gx + S && y >= floor.gy - 1 && y <= floor.gy + S;
  let mid = 1;
  const walls = joinSquares((x, y) => near(x, y) && !inFloor(x, y), N, N).map(w => ({ id: mid++, gx: w.gx, gy: w.gy, cw: w.cw, ch: w.ch }));
  const home = { id: mid++, gx: floor.gx + (S >> 1), gy: floor.gy + (S >> 1), staticPos: true };
  const gun = gunType(M), placed: PlacedEntity[] = [];
  for (const [cx, cy] of [[2, 2], [N - 2, 2], [2, N - 2], [N - 2, N - 2], [N / 2, 2], [N / 2, N - 2], [2, N / 2], [N - 2, N / 2]]) placed.push({ id: id(), name: 'Anti Tank Machine Gun', type: ref(gun), cx, cy });
  const fForge = named('The Forge'), vOpen = vr('Way Home Open'), card = R.card;
  const rules: Rule[] = [
    rule(fForge, 'Welcome', [row('match.started', {})], [], [row('portal.open', { portal: 1, do: 'close' }), M.wait(1), say(R.welcome)]),
    rule(fForge, 'His Allies Go With Him', [row('bot.joined', { who: { teams: ['team1'] } satisfies BodyTest })], [], [row('setTeam', { who: SUB, team: 'player', follow: true })]),
    rule(fForge, 'The Way Home Opens', [row('time.every', { every: 0.5, first: 2, times: 0 })],
      [isF(`${v(vOpen)} == 0`), row('not', { list: [row('body.is', { who: { w: 'player' }, is: { tanks: [card] } satisfies BodyTest })] })],
      [set(vOpen, 1), row('portal.open', { portal: 1, do: 'open' }), say('The portal home is open.')]),
  ];
  const events = {
    v: EVENTS_DOC_VERSION, nextId: 0,
    meta: { title: R.name, seed: 'match', shipped: R.shipped },
    match: {
      ambientBosses: false, ambientSentries: false, ambientSentinels: false, ambientCrashers: false, food: false, peaceful: true,
      newEachVisit: true, samePortalBots: true, respawnLeadsTo: EVOLUTION_WORLD_KEY, becomeBoss: R.becomes, bossPlay: R.boss, dreadPlay: { ...DREAD_PLAY_OF_HIS }, playersFaster: PLAYERS_FASTER_OF_HIS,
      treeSwaps: [{ from: 'healer' }],
    },
    vars: [vOpen], folders: [fForge], types: [gun], placed, rules,
  } as unknown as MapEventsDoc;
  events.nextId = M.last();
  return {
    map: {
      name: R.name, mazeType: MAZE_TYPE_CUSTOM, gridCells: N, gridCellsY: N, mapScale: ASGARD_PLAN.MAP_SCALE,
      enableMaze: false, enableRocks: false, enablePortals: true, enableSpawnAreas: false, bossesCanGrow: false, bossStrengthEveryWay: false,
      customMap: { nextId: mid, walls, rocks: [], zones: M.zones as never, portals: [home] },
      portalKinds: [{ portalId: home.id, kind: 'blackHole', toMode: EVOLUTION_WORLD_KEY, reach: C.HOME_REACH, theme: true, themeUseMap: true, themeMap: R.slot }],
      portalBotOdds: [{ portalId: home.id, odds: 0 }],
    },
    mapAreas: { nextId: 1, zones: [] },
    events,
  };
}

export function buildEvolutionWorld(): { events: MapEventsDoc; mapAreas: { nextId: number; zones: ZoneLike[] }; map: Partial<MapConfig> } {
  const C = ASGARD;
  if (SMALL_FIX.R1331 !== 0) {
    const D = DREAD_PORTAL;
    return {
      events: { v: EVENTS_DOC_VERSION, nextId: 1, meta: { title: 'iStrong Evolution', seed: 'match', shipped: EVOLUTION_OVERLAY }, match: { bossPlay: bossPlayOf(false), bossReturn: { ...BOSS_RETURN_OF_HIS }, dreadPlay: { ...DREAD_PLAY_OF_HIS }, playersFaster: PLAYERS_FASTER_OF_HIS } } as unknown as MapEventsDoc,
      mapAreas: { nextId: 1, zones: [] },
      map: {
        enablePortals: true, portalCount: 2, bossStrengthEveryWay: false,
        portalKinds: [
          { portalId: 0, kind: 'blackHole', toMode: ASGARD_KEY, theme: true, themeUseMap: true, themeMap: CM.NEUTRAL },
          { portalId: 1, kind: 'blackHole', toMode: DREAD_FORGE_KEY, theme: true, themeUseMap: true, themeMap: DREAD_FORGE_SLOT, who: 'normal' },
        ],
        portalLevels: [{ portalId: 1, requireLevel: DREAD_PLAY_OF_HIS.first }],
        portalBotOdds: [{ portalId: 0, odds: C.BOT_ODDS }, { portalId: 1, odds: D.BOT_ODDS }],
        portalTimings: [
          { portalId: 0, timed: true, appearDuration: C.OPEN_MS, disappearDuration: C.AWAY_MS, initialDelay: C.FIRST_MS, smart: C.SMART },
          { portalId: 1, timed: true, appearDuration: D.OPEN_MS, disappearDuration: D.AWAY_MS, initialDelay: D.FIRST_MS, smart: D.SMART },
        ],
      },
    };
  }
  return {
    events: { v: EVENTS_DOC_VERSION, nextId: 1, meta: { title: 'iStrong Evolution', seed: 'match', shipped: EVOLUTION_OVERLAY }, match: { bossPlay: bossPlayOf(false), bossReturn: { ...BOSS_RETURN_OF_HIS }, playersFaster: PLAYERS_FASTER_OF_HIS } } as unknown as MapEventsDoc,
    mapAreas: { nextId: 1, zones: [] },
    map: {
      enablePortals: true, portalCount: 1, bossStrengthEveryWay: false,
      portalKinds: [{ portalId: 0, kind: 'blackHole', toMode: ASGARD_KEY, theme: true, themeUseMap: true, themeMap: CM.NEUTRAL }],
      portalBotOdds: [{ portalId: 0, odds: C.BOT_ODDS }],
      portalTimings: [{ portalId: 0, timed: true, appearDuration: C.OPEN_MS, disappearDuration: C.AWAY_MS, initialDelay: C.FIRST_MS, smart: C.SMART }],
    },
  };
}

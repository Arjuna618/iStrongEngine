import type { EntityType, Id, MapEventsDoc, Named, Place, PlacedEntity, Ref, Row, Rule, StatusDef, VarDef, ZoneLike } from '../doc';
import { EVENTS_DOC_VERSION } from '../doc';
import { MAP_TANK_HEAD } from '../thingWord';
import { BUTTON_TANK } from './halloweenTanks.generated';
import { CAGED_CLOSER_TANK } from './colosseumTanks.generated';
import { botsSay } from './objectives';
import { MAZE_TYPE_CUSTOM } from '../../../types';
import type { MapConfig } from '../../../types';
import { CM } from '../../../utils/colorMap';
import { SMALL_FIX } from '../../smallFixSwitch';
export const COLOSSEUM = {
  CELLS: 8, CELL_W: 5, CELL_H: 4,
  ARENA_W: 47, ARENA_H: 23,
  CHAMBER_H: 7, WING: 8,
  ROOM_W: 11,
  CAGE_W: 6, CAGE_TOP: 8, CAGE_H: 7,
  MARGIN: 14,
  WALL: 2, BAND: 2,
  EYE: 2,
  EYE_PCT: 25,
  ARENA_OPACITY: 0.2, CELL_OPACITY: 0.3, CHAMBER_OPACITY: 0.12, DENT_OPACITY: 0.3, CAGE_OPACITY: 0.15, WORM_OPACITY: 0.3,
  DENT_W: 3,
  STEP_PAUSE: 0.6,
  BUTTON_SIZE: 36, BUTTON_OUT: 0.005,
  DOOR_CRUSH_PCT: 300,
  READY_SECONDS: 12,
  CONFIRM_SECONDS: 8,
  STALL_SECONDS: 15,
  THROW_CELLS: 12,
  WORM_REACH: 165, EXIT_REACH: 20,
  MASTER_POINTS: 40,
  SQUARES_MIN: 4, SQUARES_ODDS: [3, 8, 14, 23, 26, 19, 7],
  WALK_OUT_SECONDS: 10,
  WALK_OUT_SIGHT: 10,
  CLEAN_SECONDS: 15, CLOSER_BACK_SECONDS: 20,
  WORM_CLOSE_SECONDS: 1,
  END_SECONDS: 3,
  ODDS_FIRST_TWO: 0.3675, ODDS_THIRD: 0.85,
  BOT_STALL_SECONDS: 150,
} as const;

export const COLOSSEUM_LINES = {
  ready: 'All gladiators are in their cells. Open two doors to begin.',
  notReady: 'The gladiators are not ready yet.',
  allEmpty: 'Every cell is empty.',
  cellEmpty: 'This cell is empty.',
  waitRound: 'Wait until this round is over.',
  waitClean: 'Wait, the arena is being cleaned.',
  yourDoor: 'Your door is open. Fight!',
  champion: 'You are the champion. Wait for your next opponent.',
  thrown: 'You were thrown into the arena!',
  prepare: 'Prepare for the boss fight',
  noOne: 'Round {round} is over, no one won',
  askClean: 'This will kill contestants in the arena, are you sure?',
  cleaning: 'Cleaning arena, hold tight',
  nobodyToClean: 'There is no one to clear',
  cleaned: 'The arena is clean.',
  ultimateWaits: 'The ultimate gladiator waits for you. Use the wormhole.',
  greedy: 'Don\'t be greedy! Kill the previous one to spawn a new one',
  tooEarly: 'You can\'t use the wormhole before the last round was settled',
  askWorm: 'This will unlock the wormhole into the arena, are you sure?',
  wormOpen: 'Wormhole is now open',
  openWorm: 'The Arena Master may now open the wormhole.',
  masterWon: 'The Arena Master has won!',
  masterByDefault: 'No gladiator is left. The Arena Master has won!',
  nobodyStands: 'No one is left standing.',
  arenaClosing: 'Arena closed: No players may join!',
  arenaClosed: 'Arena closed.',
} as const;

export interface ColosseumWorld {
  map: Partial<MapConfig> & { name: string; mazeType: number; gridCells: number; mapScale: number; enableMaze: boolean; enableRocks: boolean; enablePortals: boolean; enableSpawnAreas: boolean; bossesCanGrow: boolean };
  mapAreas: { nextId: number; zones: ZoneLike[] };
  events: MapEventsDoc;
}

export function colosseumLayout() {
  const C = COLOSSEUM;
  const cellTop = -(C.CELL_H + 1);
  const roof0 = cellTop - C.BAND, roof1 = cellTop - 1;
  const ch1 = roof0 - 1, ch0 = ch1 - C.CHAMBER_H + 1;
  const chT1 = ch0 - 1, chT0 = ch0 - C.WALL;
  const lwIn = -(C.WALL + C.WING), rwIn = C.ARENA_W + C.WALL + C.WING - 1;
  const roomX1 = lwIn - 1, roomX0 = roomX1 - C.ROOM_W + 1;
  const bkX = roomX1;
  const lwOut = roomX0 - C.WALL, rwOut = rwIn + C.WALL;
  const dentX0 = lwIn + C.EYE + C.WALL, dentX1 = dentX0 + C.DENT_W - 1;
  const dentY0 = chT1 - C.DENT_W + 1, dentBack = dentY0 - C.WALL;
  const rbX = dentX1 + C.WALL + 1;
  const bottom = C.ARENA_H + C.WALL - 1;
  const ox = C.MARGIN - lwOut, oy = C.MARGIN - dentBack;
  return {
    cellTop, roof0, roof1, ch0, ch1, chT0, chT1, lwIn, rwIn, lwOut, rwOut, bkX, roomX0, roomX1, dentX0, dentX1, dentY0, dentBack, rbX, bottom, ox, oy,
    gridCells: ox + rwOut + 1 + C.MARGIN, gridCellsY: oy + bottom + 1 + C.MARGIN,
    cellX: (k: number) => k * (C.CELL_W + 1),
    btnX: (k: number) => k * (C.CELL_W + 1) + C.EYE + ((C.CELL_W + 1 - C.EYE) >> 1),
    cageX: C.ARENA_W + C.WALL,
  };
}

export function buildColosseumWorld(): ColosseumWorld {
  const C = COLOSSEUM, L = COLOSSEUM_LINES;
  const G = colosseumLayout();
  const { cellTop, roof0, roof1, ch0, ch1, chT0, chT1, lwIn, rwIn, lwOut, rwOut, bkX, roomX0, dentX0, dentX1, dentY0, dentBack, rbX, ox, oy } = G;
  let next = 1;
  const id = (): Id => next++;
  const ref = (t: { id: Id; name?: string }): Ref => ({ id: t.id, n: t.name ?? '' });
  const row = (k: string, a: Record<string, unknown>): Row => ({ id: id(), k, a });
  const named = (name: string): Named => ({ id: id(), name });
  const SUB = { w: 'subject' };

  const wallSq = new Set<number>(), eyeSq = new Set<number>();
  const key = (x: number, y: number) => (x + 1000) * 4096 + (y + 1000);
  const W = (x0: number, y0: number, x1: number, y1: number, into = wallSq) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) into.add(key(x, y)); };
  const AW = C.ARENA_W, AH = C.ARENA_H, T = C.WALL, E = C.EYE, cageY0 = C.CAGE_TOP, cageY1 = C.CAGE_TOP + C.CAGE_H - 1, cageX0 = G.cageX, cageX1 = G.cageX + C.CAGE_W - 1;
  W(lwOut, chT0, rwOut, chT1);
  W(lwOut, chT0, lwOut + T - 1, roof1); W(rwOut - T + 1, chT0, rwOut, roof1);

  W(lwOut, roof0, -1, roof1); W(AW, roof0, rwOut, roof1);
  W(-T, roof0, -1, G.bottom); W(AW, roof0, AW + T - 1, G.bottom);
  W(-T, AH, AW + T - 1, G.bottom);
  W(0, roof0, AW - 1, roof1);
  for (let k = 0; k < C.CELLS - 1; k++) { const x = G.cellX(k) + C.CELL_W; W(x, cellTop, x, -1); }
  for (let x = dentX0 - T; x <= dentX1 + T; x++) for (let y = chT0; y <= chT1; y++) wallSq.delete(key(x, y));
  const dentFrame: [number, number, number, number][] = [
    [dentX0 - T, dentBack, T, chT1 - dentBack + 1], [dentX1 + 1, dentBack, T, chT1 - dentBack + 1], [dentX0, dentBack, C.DENT_W, T],
  ];
  for (let y = cageY0; y <= cageY1; y++) for (let x = AW; x < AW + T; x++) wallSq.delete(key(x, y));
  W(cageX0, cageY0 - T, cageX1 + T, cageY0 - 1); W(cageX0, cageY1 + 1, cageX1 + T, cageY1 + T); W(cageX1 + 1, cageY0, cageX1 + T, cageY1);
  const eyeAt: [string, number, number][] = [
    ...Array.from({ length: C.CELLS }, (_, k): [string, number, number] => [`Eye Wall ${k + 1}`, G.cellX(k), roof0]),
    ['Clean Eye Wall', rwOut - E + 1, ch0], ['Wormhole Eye Wall', lwIn, chT0], ['Rainbow Eye Wall', rbX + 2, chT0],
  ];
  for (const [, x0, y0] of eyeAt) for (let x = x0; x < x0 + E; x++) for (let y = y0; y < y0 + E; y++) { wallSq.delete(key(x, y)); eyeSq.add(key(x, y)); }
  const blocks: { gx: number; gy: number; cw: number; ch: number }[] = [];
  const toBlocks = (sq: Set<number>): void => {
    const ys = new Map<number, number[]>();
    for (const s of sq) { const x = Math.floor(s / 4096) - 1000, y = (s % 4096) - 1000; (ys.get(y) ?? ys.set(y, []).get(y)!).push(x); }
    const open = new Map<string, { gx: number; gy: number; cw: number; ch: number }>();
    for (const y of [...ys.keys()].sort((a, b) => a - b)) {
      const xs = ys.get(y)!.sort((a, b) => a - b);
      const runs: [number, number][] = [];
      for (const x of xs) { const last = runs[runs.length - 1]; if (last && last[1] === x - 1) last[1] = x; else runs.push([x, x]); }
      const now = new Map<string, { gx: number; gy: number; cw: number; ch: number }>();
      for (const [x0, x1] of runs) {
        const k = x0 + ':' + x1, b = open.get(k);
        if (b && b.gy + b.ch === oy + y) { b.ch++; now.set(k, b); } else { const nb = { gx: ox + x0, gy: oy + y, cw: x1 - x0 + 1, ch: 1 }; blocks.push(nb); now.set(k, nb); }
      }
      open.clear(); for (const [k, b] of now) open.set(k, b);
    }
  };
  toBlocks(wallSq); toBlocks(eyeSq);
  for (const [x, y, w, h] of dentFrame) blocks.push({ gx: ox + x, gy: oy + y, cw: w, ch: h });

  let zoneId = 1;
  const zone = (name: string, x: number, y: number, cw: number, ch: number, look: Partial<ZoneLike>, behaviors: Row[]): ZoneLike =>
    ({ id: zoneId++, uid: id(), name, gx: ox + x, gy: oy + y, cw, ch, team: 0, kind: 'cosmetic', behaviors, opacity: 0, ...look });
  const zref = (z: ZoneLike): Ref => ({ id: z.uid!, n: z.name ?? '' });
  const arena = zone('Arena', 0, 0, AW, AH, { colorMap: CM.NEUTRAL, opacity: C.ARENA_OPACITY }, []);
  const cells = Array.from({ length: C.CELLS }, (_, k) => zone(`Cell ${k + 1}`, G.cellX(k), cellTop, C.CELL_W, C.CELL_H, { colorMap: CM.ROGUES, opacity: C.CELL_OPACITY },
    [row('spawnPlace', { teams: ['team2'], enabledAtStart: true })]));
  const doors = Array.from({ length: C.CELLS }, (_, k) => zone(`Door ${k + 1}`, G.cellX(k), -1, C.CELL_W, 1, {}, [row('door', { crush: C.DOOR_CRUSH_PCT, light: 0, lightShut: 0 })]));
  const mouths = Array.from({ length: C.CELLS }, (_, k) => zone(`Doorway ${k + 1}`, G.cellX(k), -1, C.CELL_W, 3, {}, []));
  const eyes = eyeAt.map(([name, x, y]) => zone(name, x, y, E, E, {}, [row('wallType', { type: '6' })]));
  const chamber = zone('Master Chamber', roomX0, ch0, rwIn - roomX0 + 1, C.CHAMBER_H, { colorMap: CM.BLUE, opacity: C.CHAMBER_OPACITY }, []);
  const masterSpawn = zone('Master Spawn', 0, ch0 + 1, AW, 3, {}, [row('spawnPlace', { teams: ['team1'], enabledAtStart: true })]);
  const wk = Math.round((AW / 2 - E / 2) / (C.CELL_W + 1));
  const watch = zone('Watch Spot', G.cellX(wk), ch1 - 1, E, 2, {}, []);
  const watchStep = zone('Watch Step', G.cellX(wk) - 1, ch1 - 3, E + 2, 2, {}, []);
  const pads = Array.from({ length: C.CELLS }, (_, k) => zone(`Pad ${k + 1}`, G.btnX(k) - 1, ch1, 2, 1, {}, []));
  const steps = Array.from({ length: C.CELLS }, (_, k) => zone(`Step ${k + 1}`, G.btnX(k) - 2, ch1 - 3, 4, 2, {}, []));
  const rainbowPad = zone('Rainbow Pad', rbX, ch0, 1, 1, {}, []);
  const rainbowStep = zone('Rainbow Step', rbX - 1, ch0 + 3, 3, 2, {}, []);
  const dent = zone('Rainbow Dent', dentX0, dentY0, dentX1 - dentX0 + 1, chT1 - dentY0 + 1, { colorMap: CM.SHIELD_BARS, colorFx: 'rainbow', opacity: C.DENT_OPACITY }, [row('solid', { who: { player: false } })]);
  const dentExit = zone('Dent Exit', dentX0, ch0 + 3, C.DENT_W, 2, {}, []);
  const blackPad = zone('Black Pad', bkX, ch0, 1, 1, {}, []);
  const blackStep = zone('Black Step', bkX - 1, ch0 + 3, 3, 2, {}, []);
  const worm = zone('Wormhole', roomX0, ch0, C.ROOM_W, C.CHAMBER_H, { colorMap: CM.GRID, opacity: 0 }, []);
  const wormMid = zone('Wormhole Middle', roomX0 + (C.ROOM_W >> 1) - 1, ch0 + (C.CHAMBER_H >> 1) - 1, 3, 3, {}, []);
  const cleanPad = zone('Clean Pad', rwIn, ch0 + 3, 1, 1, {}, []);
  const cleanStep = zone('Clean Step', rwIn - 4, ch0 + 2, 2, 3, {}, []);
  const portal = zone('Arena Portal', Math.floor(AW / 2) - 1, Math.floor(AH / 2) - 1, 3, 3, { colorMap: CM.GRID, opacity: 0 }, []);
  const cage = zone('Cage', cageX0, cageY0, C.CAGE_W, C.CAGE_H, { colorMap: CM.NEUTRAL, opacity: C.CAGE_OPACITY }, []);
  const cageDeep = zone('Cage Back', cageX0 + 3, cageY0 + 1, C.CAGE_W - 3, C.CAGE_H - 2, {}, []);
  const floor = zone('Arena Floor', 1, 3, AW - 2, AH - 7, {}, []);
  const gates = Array.from({ length: C.CELLS }, (_, k) => zone(`Gate ${k + 1}`, G.cellX(k) + 1, 3, 3, 2, {}, []));
  const cageDoor = zone('Cage Door', AW, cageY0, T, C.CAGE_H, {}, [row('door', { crush: C.DOOR_CRUSH_PCT, light: 0, lightShut: 0 })]);

  const tCaged = named('Caged'), tGlad = named('Gladiator'), tA = named('Fighter A'), tB = named('Fighter B'), tMaster = named('Arena Master'), tRainbow = named('Rainbow Square'), tOut = named('Walking Out');
  const status = (name: string, effects: Row[]): StatusDef => ({ ...named(name), seconds: null, effects });
  const sCaged = status('Caged', [row('leftAlone', {}), row('invulnerable', {}), row('noFire', {}), row('tag', { tag: ref(tCaged) })]);
  const sGlad = status('Gladiator', [row('tag', { tag: ref(tGlad) })]);
  const sA = status('Fighter A', [row('tag', { tag: ref(tA) })]);
  const sB = status('Fighter B', [row('tag', { tag: ref(tB) })]);
  const sMaster = status('Arena Master', [row('tag', { tag: ref(tMaster) })]);
  const sOut = status('Walking Out', [row('tag', { tag: ref(tOut) }), row('leftAlone', {}), row('sightBy', { pct: C.WALK_OUT_SIGHT }), row('noFire', {})]);
  const vr = (name: string, start = 0): VarDef => ({ id: id(), name, kind: 'number', start, scope: 'match' });
  const vPhase = vr('Phase'), vRound = vr('Round'), vRoundOn = vr('Round On'), vOpened = vr('Doors Opened'), vNeed = vr('Doors Needed', 2), vPicks = vr('Doors Picked');
  const vWaitOver = vr('Wait Over'), vCleaning = vr('Cleaning'), vAskClean = vr('Clean Asked'), vAskWorm = vr('Wormhole Asked'), vWorm = vr('Wormhole Open'), vTaken = vr('Cells Taken');
  const vK = vr('Cell'), vFound = vr('Found'), vGot = vr('Released'), vWon = vr('Challenger Won'), vBoss = vr('Boss Round'), vWinner = vr('Winner'), vHis = vr('His Cell'), vSquares = vr('Squares Left'), vAskSq = vr('Square Asked');
  const vCell = Array.from({ length: C.CELLS }, (_, k) => vr(`Cell ${k + 1} Holds`));
  const vDoor = Array.from({ length: C.CELLS }, (_, k) => vr(`Door ${k + 1} Open`));

  const v = (x: { id: Id }) => `{${x.id}}`;
  const nameOf = (t: Named) => `{name:${t.id}}`;
  const isF = (expr: string): Row => row('cmp', { a: { f: expr }, op: 'ne', b: 0 });
  const set = (x: VarDef, value: number | string): Row => row('var.set', { var: ref(x), value: typeof value === 'number' ? value : { f: value } });
  const add = (x: VarDef, n: number): Row => row('var.add', { var: ref(x), value: n });
  const iff = (cond: Row[], then: Row[], els: Row[] = []): Row => row('if', { cond, then, else: els });
  const say = (text: string, to: 'all' | 'subject' = 'all'): Row => row('say', { to, text });
  const forEach = (who: unknown, steps: Row[]): Row => row('forEach', { who, wait: true, do: steps });
  const tagT = (t: Named) => ({ w: 'tag', ref: ref(t) });
  const isPlayer = (): Row => row('body.is', { who: SUB, is: { player: true } });
  const hasTag = (t: Named): Row => row('body.is', { who: SUB, is: { tags: [ref(t)] } });
  const placeIn = (z: ZoneLike, how: 'center' | 'random' = 'center'): Place => ({ w: 'in', areas: [zref(z)], rule: { how, onFull: 'ignoreGap' } });
  const stay = (z: ZoneLike, who: unknown = SUB, giveUp = 600): Row => row('bot.interest', { who, do: 'stay', area: zref(z), until: 'never', giveUp });
  const hunt = (thing: unknown, who: unknown = SUB): Row => row('bot.interest', { who, do: 'destroy', thing, until: 'never', giveUp: 600 });
  const door = (z: ZoneLike, shut: boolean): Row => row('area.behaviors', { area: zref(z), kind: 'door', on: shut });
  const empty = (z: ZoneLike): Row => row('not', { list: [row('alive', { who: { w: 'inArea', ref: zref(z) } })] });
  const inside = (who: unknown, z: ZoneLike): Row => row('in.area', { who, area: zref(z) });
  const wait = (s: number): Row => row('wait', { seconds: s });
  const waitFor = (timeout: number, cond: Row[]): Row => row('waitUntil', { timeout, cond });
  const paint = (z: ZoneLike, opacity: number): Row => row('area.paint', { area: zref(z), slot: CM.GRID, opacity });
  const WORM_N = 1, EXIT_N = 2;
  const portalDo = (n: number, open: boolean): Row => row('portal.open', { portal: n, do: open ? 'open' : 'close' });
  const fighters = `${v(tA)} + ${v(tB)}`;
  const cellK = '(' + vCell.map((c, k) => `(${v(vK)} == ${k + 1}) * ${v(c)}`).join(' + ') + ')';
  const team1 = { teams: ['team1'] };

  const btnTank = { id: id(), name: 'Button', data: BUTTON_TANK };
  const closerTank = { id: id(), name: 'Caged Arena Closer', data: CAGED_CLOSER_TANK };
  const fEmpty = named('Empty'), fReady = named('Ready'), fLocked = named('Locked');
  const fBlack = named('Wormhole'), fRainbow = named('Rainbow Square'), fClean = named('Clean The Arena');
  const btn = (f: Named, slot: number) => ({ id: f.id, name: f.name, tank: MAP_TANK_HEAD + btnTank.id, size: C.BUTTON_SIZE, colour: { use: 'slot' as const, slot } });
  const buttonLike = { side: { team: 'neutral' }, brain: 'none' as const, stands: true, canDie: false, seenByBots: false, onLeaderboard: false, onMinimap: false, showName: false, worth: 'none' as const, crashersIgnore: true, countsAsKill: false, inWalls: true };
  const cellButton: EntityType = { id: id(), name: 'Cell Button', ...buttonLike, forms: [btn(fEmpty, CM.BARRELS), btn(fReady, CM.GREEN), btn(fLocked, CM.RED)] };
  const masterButton: EntityType = { id: id(), name: 'Master Button', ...buttonLike, forms: [btn(fBlack, CM.GRID), { ...btn(fRainbow, CM.SHIELD_BARS), colour: { use: 'fx', fx: 'rainbow' } }, btn(fClean, CM.NEUTRAL)] };
  const closerType: EntityType = {
    id: id(), name: 'Arena Closer', side: { team: 'team1' }, brain: 'full', stands: false, canDie: false, seenByBots: false, onLeaderboard: false, onMinimap: false,
    showName: true, names: ['Arena Closer'], crashersIgnore: true, worth: 'none',
    forms: [{ id: id(), name: 'Closer', tank: MAP_TANK_HEAD + closerTank.id, colour: { use: 'slot', slot: CM.NEUTRAL } }],
  };
  const atmgType: EntityType = {
    id: id(), name: 'Anti Tank Machine Gun', side: { team: 'ffa', camp: 'boss' }, stands: true, canDie: false, seenByBots: false, showName: false, onLeaderboard: false, onMinimap: false,
    forms: [{ id: id(), name: 'Gun', tank: 'antiTankMachineGun', colour: { use: 'slot', slot: CM.RED } }],
  };
  const placed: PlacedEntity[] = [];
  const out = C.BUTTON_OUT;
  const put = (p: PlacedEntity): PlacedEntity => { placed.push(p); return p; };
  const cellBtns = cells.map((z, k) => put({ id: id(), name: `Cell ${k + 1} Button`, type: ref(cellButton), cx: ox + G.btnX(k), cy: oy + roof0 - out, home: zref(pads[k]), startForm: fEmpty.id }));
  const rainbowBtn = put({ id: id(), name: 'Rainbow Square Button', type: ref(masterButton), cx: ox + rbX + 0.5, cy: oy + ch0 + out, home: zref(rainbowPad), startForm: fRainbow.id });
  const blackBtn = put({ id: id(), name: 'Wormhole Button', type: ref(masterButton), cx: ox + bkX + 0.5, cy: oy + ch0 + out, home: zref(blackPad), startForm: fBlack.id });
  const cleanBtn = put({ id: id(), name: 'Clean Button', type: ref(masterButton), cx: ox + rwIn + 1 - out, cy: oy + ch0 + 3.5, home: zref(cleanPad), startForm: fClean.id });
  const closerSpot = { cx: ox + cageX0 + C.CAGE_W / 2, cy: oy + cageY0 + C.CAGE_H / 2 };
  placed.push({ id: id(), name: 'Arena Closer', type: ref(closerType), cx: closerSpot.cx, cy: closerSpot.cy, home: zref(cage) });
  const GC = G.gridCells, GCY = G.gridCellsY;
  for (const [cx, cy] of [[1.5, 1.5], [GC - 1.5, 1.5], [1.5, GCY - 1.5], [GC - 1.5, GCY - 1.5]]) placed.push({ id: id(), name: 'Anti Tank Machine Gun', type: ref(atmgType), cx, cy });
  const closerT = { w: 'type', ref: ref(closerType) };

  const fPlace = named('The Place'), fCells = named('Cells'), fRounds = named('Rounds'), fButtons = named('Buttons'), fFinal = named('The Final'), fBot = named('The Bot Master');
  const rule = (folder: Named, name: string, when: Row[], cond: Row[], then: Row[], more: Partial<Rule> = {}): Rule => ({ id: id(), name, folder: folder.id, when, cond, then, ...more } as Rule);
  const action = (folder: Named, name: string, more: Partial<Rule> = {}): Rule => rule(folder, name, [], [], [], more);
  const call = (r: Rule, waitIt = true): Row => row('call', { rule: ref(r), wait: waitIt, args: [] });
  const aBegin = action(fRounds, 'Round Begins');
  const aBack = action(fRounds, 'Buttons Back');
  const aEnd = action(fFinal, 'The End', { run: 'single', perSubject: false, outlives: true });
  const aByDefault = action(fFinal, 'The Master Wins By Default');
  const aClean = action(fButtons, 'Clean The Arena', { run: 'single', perSubject: false, outlives: true });
  const aPick = action(fBot, 'Pick A Door');

  const lineBegins = `Round ${v(vRound)} has begun, ${nameOf(tA)} vs ${nameOf(tB)}`;
  const lineLast = `Last round started, the boss ${nameOf(tA)} vs ${nameOf(tB)}`;
  const lineOver = `Round ${v(vRound)} is over, the winner is ${nameOf(tA)}`;
  const lineUltimate = `The ultimate gladiator ${nameOf(tA)}`;

  aBack.then = [forEach({ w: 'type', ref: ref(cellButton) }, [iff([row('body.is', { who: SUB, is: { forms: [ref(fLocked)] } })], [row('become', { who: SUB, form: ref(fReady) })])])];
  aBegin.then = [
    iff([isF(`${fighters} < 2`)], [
      set(vOpened, 0),
      iff([isF(`${v(tCaged)} == 0 && ${fighters} == 1`)], [
        forEach(tagT(tB), [row('status.remove', { who: SUB, status: ref(sB) }), row('status.add', { who: SUB, status: ref(sA) })]),
        say(lineUltimate), say(L.openWorm), set(vPhase, 2),
      ]),
    ], [
      set(vRoundOn, 1), add(vRound, 1), set(vOpened, 0),
      forEach({ w: 'type', ref: ref(cellButton) }, [iff([row('body.is', { who: SUB, is: { forms: [ref(fReady)] } })], [row('become', { who: SUB, form: ref(fLocked) })])]),
      iff([isF(`${v(tCaged)} == 0 && ${v(vNeed)} == 1`)], [set(vBoss, 1), say(lineLast)], [set(vBoss, 0), say(lineBegins)]),
      iff([isF(`${v(tOut)} == 0`)], [forEach(tagT(tA), [hunt(tagT(tB))]), forEach(tagT(tB), [hunt(tagT(tA))])]),
    ]),
  ];
  aEnd.then = [
    wait(C.END_SECONDS),
    iff([isF(`${v(vWinner)} == 1`)],
      [row('match.end', { result: 'win', team: 'team1', then: 'closeArena', closing: L.arenaClosing, closed: L.arenaClosed })],
      [row('match.end', { result: 'lose', team: 'team1', then: 'closeArena', closing: L.arenaClosing, closed: L.arenaClosed })]),
  ];
  aByDefault.then = [iff([isF(`${v(vPhase)} < 4`)], [set(vPhase, 4), say(L.masterByDefault), set(vWinner, 1), call(aEnd, false)])];
  aClean.then = [
    set(vCleaning, 1), say(L.cleaning),
    door(cageDoor, false),
    stay(arena, closerT, 60),
    waitFor(C.CLEAN_SECONDS, [isF(`${fighters} == 0`)]),
    row('kill', { who: tagT(tA), share: 100 }), row('kill', { who: tagT(tB), share: 100 }),
    set(vRoundOn, 0), set(vOpened, 0),
    stay(cageDeep, closerT, 120),
    waitFor(C.CLOSER_BACK_SECONDS, [inside(closerT, cageDeep)]),
    iff([row('not', { list: [inside(closerT, cageDeep)] })], [row('teleport', { who: closerT, to: placeIn(cageDeep) })]),
    door(cageDoor, true),
    set(vCleaning, 0),
    call(aBack),
    iff([isF(`${v(tCaged)} == 0`)], [call(aByDefault)], [set(vNeed, `min(2, ${v(tCaged)})`), say(L.cleaned)]),
  ];
  aPick.then = [
    set(vHis, vCell.map((c, k) => `(${v(c)} == 2) * ${k + 1}`).join(' + ')),
    set(vK, 0),
    iff([isF(`${v(vHis)} > 0 && rnd(0, 1) < (${v(vPicks)} < 2 ? ${C.ODDS_FIRST_TWO} : (${v(vPicks)} == 2 ? ${C.ODDS_THIRD} : 1))`)], [set(vK, v(vHis))]),
    iff([isF(`${v(vK)} == 0`)], [
      set(vK, 'floor(rnd(1, 9))'),
      row('repeat', { times: C.CELLS, do: [iff([isF(`${cellK} != 1`)], [set(vK, `${v(vK)} % ${C.CELLS} + 1`)])] }),
      iff([isF(`${cellK} != 1`)], [set(vK, v(vHis))]),
    ]),
  ];

  const rules: Rule[] = [aBegin, aBack, aEnd, aByDefault, aClean, aPick];

  rules.push(rule(fPlace, 'Stronger Eye Walls', [row('match.started', {})], [], [row('walls.strength', { type: 'optical', pct: C.EYE_PCT })]));

  rules.push(rule(fCells, 'A Gladiator Takes A Cell', [row('bot.joined', { who: { teams: ['team2'] } }), row('player.spawned', {})],
    [row('body.is', { who: SUB, is: { teams: ['team2'] } }), isF(`${v(vPhase)} == 0`)], [
      row('status.add', { who: SUB, status: ref(sGlad) }), row('status.add', { who: SUB, status: ref(sCaged) }),
      set(vK, 'floor(rnd(1, 9))'), set(vFound, 0),
      row('repeat', { times: C.CELLS, do: [iff([isF(`${v(vFound)} == 0`)], [
        iff([isF(`${cellK} == 0`)], [
          set(vFound, 1),
          ...cells.map((z, k) => iff([isF(`${v(vK)} == ${k + 1}`)], [
            iff([isPlayer()], [set(vCell[k], 2)], [set(vCell[k], 1)]),
            row('teleport', { who: SUB, to: placeIn(z) }),
            row('become', { who: { w: 'entity', ref: ref(cellBtns[k]) }, form: ref(fReady) }),
            add(vTaken, 1),
          ])),
        ], [set(vK, `${v(vK)} % ${C.CELLS} + 1`)]),
      ])] }),
    ], { run: 'queue', perSubject: false }));
  rules.push(rule(fCells, 'The Wait Is Over', [row('time.at', { at: C.READY_SECONDS })], [], [set(vWaitOver, 1)]));
  rules.push(rule(fCells, 'The Tournament Begins',
    [row('var.crossed', { var: ref(vWaitOver), op: 'eq', value: 1 }), row('var.crossed', { var: ref(vTaken), op: 'eq', value: 2 })],
    [isF(`${v(vPhase)} == 0 && ${v(vWaitOver)} == 1 && ${v(vTaken)} >= 2`)], [
      set(vPhase, 1),
      ...cells.map(z => row('area.behaviors', { area: zref(z), kind: 'spawnPlace', on: false })),
      row('respawn.set', { team: 'team2', on: false }),
      set(vNeed, 2), say(L.ready),
    ], { run: 'single', perSubject: false }));
  const masterPoints = (): Row => row('skill.add', { who: SUB, points: C.MASTER_POINTS });
  rules.push(rule(fFinal, 'The Arena Master Comes', [row('player.spawned', {})], [row('body.is', { who: SUB, is: team1 })], [row('status.add', { who: SUB, status: ref(sMaster) }), masterPoints()]));
  const throwDown = (): Row[] => [row('body.throw', { who: SUB, way: 'angle', angle: 90, cells: C.THROW_CELLS }), iff([isPlayer()], [say(L.thrown, 'subject')])];

  cells.forEach((z, k) => {
    rules.push(rule(fButtons, `Press Door ${k + 1}`, [row('entity.touched', { who: team1, one: ref(cellBtns[k]) })], [row('any', { list: [isPlayer(), isF(`${v(vK)} == ${k + 1}`)] })], [
      iff([isF(`${v(vPhase)} == 0`)], [say(L.notReady, 'subject')], [
        iff([isF(`${v(vPhase)} >= 2`)], [say(L.allEmpty, 'subject')], [
          iff([isF(`${v(vCleaning)} == 1`)], [say(L.waitClean, 'subject')], [
            iff([isF(`${v(vCell[k])} == 0`)], [say(L.cellEmpty, 'subject')], [
              iff([isF(`${v(vRoundOn)} == 1`)], [say(L.waitRound, 'subject')], [
                set(vGot, 0),
                forEach({ w: 'inArea', ref: zref(z) }, [iff([hasTag(tGlad)], [
                  row('status.remove', { who: SUB, status: ref(sCaged) }),
                  iff([isF(`${v(tA)} == 0`)], [row('status.add', { who: SUB, status: ref(sA) })], [row('status.add', { who: SUB, status: ref(sB) })]),
                  stay(gates[k]),
                  iff([isPlayer()], [], [row('status.add', { who: SUB, status: ref(sOut) }), row('fork', { do: [wait(C.WALK_OUT_SECONDS), row('status.remove', { who: SUB, status: ref(sOut) })] })]),
                  set(vGot, 1),
                  row('fork', { do: [wait(C.STALL_SECONDS), iff([inside(SUB, z)], throwDown())] }),
                ])]),
                iff([isF(`${v(vGot)} == 1`)], [
                  set(vCell[k], 0), set(vDoor[k], 1),
                  door(doors[k], false),
                  row('become', { who: { w: 'entity', ref: ref(cellBtns[k]) }, form: ref(fEmpty) }),
                  row('say', { to: 'inArea', area: zref(z), text: L.yourDoor }),
                  add(vOpened, 1), add(vPicks, 1),
                  iff([isF(`${v(vOpened)} >= ${v(vNeed)}`)], [call(aBegin)]),
                ], [say(L.cellEmpty, 'subject')]),
              ]),
            ]),
          ]),
        ]),
      ]),
    ]));
  });
  rules.push(rule(fRounds, 'Doors Shut Behind', [row('time.every', { every: 1, first: 1, times: 0 })], [],
    cells.map((z, k) => iff([isF(`${v(vDoor[k])} == 1`), empty(z), empty(mouths[k])], [door(doors[k], true), set(vDoor[k], 0)]))));
  rules.push(rule(fRounds, 'Out On The Floor', [row('area.entered', { area: zref(floor), who: { tags: [ref(tOut)] } })], [], [row('status.remove', { who: SUB, status: ref(sOut) })]));
  rules.push(rule(fRounds, 'The Fight Is On', [row('count.crossed', { tag: ref(tOut), n: 0, dir: 'fallsTo' })], [isF(`${v(vRoundOn)} == 1 && ${fighters} == 2`)], [
    forEach(tagT(tA), [hunt(tagT(tB))]), forEach(tagT(tB), [hunt(tagT(tA))]),
  ], { run: 'single', perSubject: false }));
  rules.push(rule(fRounds, 'No Hiding In A Cell', cells.map(z => row('area.stayed', { area: zref(z), who: { tags: [ref(tA), ref(tB)] }, seconds: C.STALL_SECONDS, clock: 'reset' })), [], throwDown()));
  rules.push(rule(fRounds, 'A Fighter Falls', [row('body.died', { who: { tags: [ref(tA)] } }), row('body.died', { who: { tags: [ref(tB)] } }), row('player.died', { cause: 'any' })], [], [
    iff([isF(`${v(vCleaning)} == 0`)], [
      iff([isF(`${v(vPhase)} == 3`)], [
        iff([isF(`${v(tA)} == 0 && ${v(tMaster)} > 0`)], [set(vPhase, 4), say(L.masterWon), set(vWinner, 1), call(aEnd, false)]),
      ], [
        iff([isF(`${v(vRoundOn)} == 1`)], [
          iff([isF(`${fighters} == 1`)], [
            set(vRoundOn, 0), set(vWon, v(tB)),
            iff([isF(`${v(vWon)} == 1`)], [forEach(tagT(tB), [row('status.remove', { who: SUB, status: ref(sB) }), row('status.add', { who: SUB, status: ref(sA) })])]),
            row('heal', { who: { w: 'inArea', ref: zref(arena) }, amount: 100, share: true }),
            forEach(tagT(tA), [stay(floor)]),
            iff([isF(`${v(tCaged)} == 0`)], [
              iff([isF(`${v(vBoss)} == 1`)], [iff([isF(`${v(vWon)} == 1`)], [say(`The new boss is ${nameOf(tA)}`)], [say(`The boss ${nameOf(tA)} has won`)])], [say(lineOver)]),
              say(lineUltimate), say(L.openWorm), set(vPhase, 2),
            ], [
              say(lineOver),
              forEach(tagT(tA), [iff([isPlayer()], [say(L.champion, 'subject')])]),
              set(vNeed, 1), call(aBack),
              iff([isF(`${v(tCaged)} == 1`)], [say(L.prepare)]),
            ]),
          ], [
            iff([isF(`${fighters} == 0`)], [
              set(vRoundOn, 0),
              iff([isF(`${v(tCaged)} == 0`)], [call(aByDefault)], [say(L.noOne.replace('{round}', v(vRound))), set(vNeed, `min(2, ${v(tCaged)})`), call(aBack)]),
            ]),
          ]),
        ], [
          iff([isF(`${fighters} == 0`)], [
            set(vOpened, 0),
            iff([isF(`${v(tCaged)} == 0`)], [call(aByDefault)], [set(vNeed, `min(2, ${v(tCaged)})`)]),
          ]),
        ]),
      ]),
    ]),
  ], { run: 'queue', perSubject: false, outlives: true }));

  rules.push(rule(fButtons, 'Clean Button', [row('entity.touched', { who: team1, one: ref(cleanBtn) })], [], [
    iff([isF(`${v(vPhase)} >= 2`)], [say(L.ultimateWaits, 'subject')], [
      iff([isF(`${v(vCleaning)} == 1`)], [say(L.cleaning, 'subject')], [
        iff([isF(`${fighters} == 0`)], [say(L.nobodyToClean, 'subject')], [
          iff([isF(`${v(vAskClean)} == 0`)], [set(vAskClean, 1), say(L.askClean, 'subject')], [set(vAskClean, 0), call(aClean, false)]),
        ]),
      ]),
    ]),
  ]));
  rules.push(rule(fButtons, 'Clean Asked', [row('var.crossed', { var: ref(vAskClean), op: 'eq', value: 1 })], [], [wait(C.CONFIRM_SECONDS), set(vAskClean, 0)], { run: 'restart', perSubject: false }));
  const rainbowSquare = (): Row => row('spawn', { what: [{ id: id(), shape: 'rainbowSquare', weight: 1 }], count: 1, at: placeIn(dent), tags: [ref(tRainbow)] });
  rules.push(rule(fButtons, 'Rainbow Square Button', [row('entity.touched', { who: team1, one: ref(rainbowBtn) })], [], [
    iff([isF(`${v(tRainbow)} > 0`)], [say(L.greedy, 'subject')], [
      iff([isPlayer()], [rainbowSquare()], [iff([isF(`${v(vAskSq)} == 1`)], [set(vAskSq, 0), rainbowSquare()])]),
    ]),
  ]));

  rules.push(rule(fFinal, 'Wormhole Shut', [row('match.started', {})], [], [portalDo(WORM_N, false), portalDo(EXIT_N, false)]));
  rules.push(rule(fFinal, 'Wormhole Button', [row('entity.touched', { who: team1, one: ref(blackBtn) })], [], [
    iff([isF(`${v(vPhase)} < 2`)], [say(L.tooEarly, 'subject')], [
      iff([isF(`${v(vPhase)} == 2`)], [
        iff([isF(`${v(vWorm)} == 1`)], [say(L.wormOpen, 'subject')], [
          iff([isF(`${v(vAskWorm)} == 0`)], [set(vAskWorm, 1), say(L.askWorm, 'subject')], [
            set(vAskWorm, 0), set(vWorm, 1), portalDo(WORM_N, true), portalDo(EXIT_N, true), paint(worm, C.WORM_OPACITY), paint(portal, C.WORM_OPACITY), say(L.wormOpen),
          ]),
        ]),
      ]),
    ]),
  ]));
  rules.push(rule(fFinal, 'Wormhole Asked', [row('var.crossed', { var: ref(vAskWorm), op: 'eq', value: 1 })], [], [wait(C.CONFIRM_SECONDS), set(vAskWorm, 0)], { run: 'restart', perSubject: false }));
  rules.push(rule(fFinal, 'Through The Wormhole', [row('area.entered', { area: zref(arena), who: { tags: [ref(tMaster)] } })], [isF(`${v(vWorm)} == 1 && ${v(vPhase)} == 2`)], [
    set(vPhase, 3),
    row('respawn.set', { team: 'team1', on: false }),
    iff([isPlayer()], [row('body.grace', { who: SUB })]),
    say(`The final fight: ${nameOf(tMaster)} vs ${nameOf(tA)}`),
    forEach(tagT(tA), [hunt(tagT(tMaster))]),
    wait(C.WORM_CLOSE_SECONDS),
    set(vWorm, 0), portalDo(WORM_N, false), portalDo(EXIT_N, false), paint(worm, 0), paint(portal, 0),
  ], { run: 'single', perSubject: false, outlives: true }));
  rules.push(rule(fFinal, 'The Master Falls', [row('body.died', { who: { tags: [ref(tMaster)] } }), row('player.died', { cause: 'any' })], [isF(`${v(vPhase)} == 3 && ${v(tMaster)} == 0`)], [
    set(vPhase, 4),
    iff([isF(`${v(tA)} > 0`)], [say(`${nameOf(tA)} has defeated the Arena Master!`)], [say(L.nobodyStands)]),
    set(vWinner, 2), call(aEnd, false),
  ], { run: 'single', perSubject: false }));

  const goTo = (z: ZoneLike): Row[] => [stay(z, SUB, 30), waitFor(10, [inside(SUB, z)])];
  const backTo = (z: ZoneLike): Row[] => [...goTo(z), wait(C.STEP_PAUSE)];
  const toWatch = (): Row[] => [iff([row('not', { list: [inside(SUB, watch)] })], goTo(watchStep)), stay(watch, SUB, 3600)];
  rules.push(rule(fBot, 'The Bot Master', [row('bot.joined', { who: team1 })], [], [
    row('status.add', { who: SUB, status: ref(sMaster) }), masterPoints(),
    row('repeat', { times: 100000, do: [
      iff([isF(`${v(vPhase)} == 1 && ${v(vCleaning)} == 0 && ${v(vRoundOn)} == 0 && ${v(tCaged)} > 0 && ${v(vOpened)} < ${v(vNeed)}`)], [
        call(aPick),
        ...goTo(watchStep),
        ...steps.map((z, k) => iff([isF(`${v(vK)} == ${k + 1}`)], [...goTo(z), stay(pads[k], SUB, 30)])),
        waitFor(20, [isF(`${cellK} == 0 || ${v(vRoundOn)} == 1 || ${v(vPhase)} != 1 || ${v(vCleaning)} == 1`)]),
        ...steps.map((z, k) => iff([isF(`${v(vK)} == ${k + 1}`)], goTo(z))),
        ...toWatch(), wait(1.5),
      ], [
        iff([isF(`${v(vPhase)} == 1 && ${v(vRoundOn)} == 1`)], [
          ...toWatch(),
          waitFor(C.BOT_STALL_SECONDS, [isF(`${v(vRoundOn)} == 0 || ${v(vPhase)} != 1`)]),
          iff([isF(`${v(vRoundOn)} == 1 && ${v(vPhase)} == 1 && ${v(vCleaning)} == 0`)], [
            ...goTo(watchStep),
            ...goTo(cleanStep), stay(cleanPad, SUB, 30), waitFor(20, [isF(`${v(vAskClean)} == 1 || ${v(vCleaning)} == 1`)]),
            ...backTo(cleanStep), stay(cleanPad, SUB, 30), waitFor(20, [isF(`${v(vCleaning)} == 1`)]),
            ...goTo(cleanStep), ...toWatch(), waitFor(60, [isF(`${v(vCleaning)} == 0`)]),
          ]),
        ], [
          iff([isF(`${v(vPhase)} == 2`)], [
            iff([isF(`${v(vWorm)} == 0`)], [
              row('pick', { options: C.SQUARES_ODDS.map((w, i) => ({ weight: w, do: [set(vSquares, C.SQUARES_MIN + i)] })) }),
              ...goTo(watchStep),
              row('repeat', { times: C.SQUARES_MIN + C.SQUARES_ODDS.length - 1, do: [iff([isF(`${v(vSquares)} > 0 && ${v(vPhase)} == 2`)], [
                add(vSquares, -1),
                ...goTo(rainbowStep), set(vAskSq, 1), stay(rainbowPad, SUB, 30), waitFor(20, [isF(`${v(tRainbow)} > 0`)]), set(vAskSq, 0),
                hunt({ w: 'pick', of: tagT(tRainbow), n: 1, how: 'nearest' }), waitFor(90, [isF(`${v(tRainbow)} == 0`)]), ...goTo(dentExit),
              ])] }),
              row('repeat', { times: 3, do: [iff([isF(`${v(vWorm)} == 0 && ${v(vPhase)} == 2`)], [
                ...goTo(blackStep), stay(blackPad, SUB, 30), waitFor(20, [isF(`${v(vAskWorm)} == 1 || ${v(vWorm)} == 1`)]),
                ...backTo(blackStep), stay(blackPad, SUB, 30), waitFor(20, [isF(`${v(vWorm)} == 1`)]),
              ])] }),
            ]),
            iff([isF(`${v(vWorm)} == 1 && ${v(vPhase)} == 2`)], [stay(wormMid, SUB, 30), waitFor(20, [isF(`${v(vPhase)} >= 3`)])]),
            wait(0.5),
          ], [
            iff([isF(`${v(vPhase)} == 3`)], [
              stay(arena, SUB, 3600),
              forEach(tagT(tA), [iff([isPlayer()], [], [hunt(SUB, tagT(tMaster))])]),
              waitFor(0, [isF(`${v(vPhase)} >= 4`)]),
            ], [...toWatch(), wait(1)]),
          ]),
        ]),
      ]),
    ] }),
  ], { run: 'restart' }));

  if (SMALL_FIX.R1195A !== 0) rules.push(rule(fCells, 'His Cell Is Freed', [row('player.died', { cause: 'any' })], [],
    cellBtns.map((b, k) => iff([isF(`${v(vCell[k])} == 2`)], [
      set(vCell[k], 0), add(vTaken, -1),
      row('become', { who: { w: 'entity', ref: ref(b) }, form: ref(fEmpty) }),
    ])), { run: 'queue', perSubject: false, outlives: true }));

  rules.push(rule(fCells, 'Bots Talk: Waiting In The Cells', [row('count.crossed', { tag: ref(tOut), n: 0, dir: 'fallsTo' }), row('time.every', { every: { r: [20, 40] }, first: { r: [6, 14] }, times: 0 })],
    [isF(`${v(tCaged)} > 0`)], [botsSay(row, { w: 'tag', ref: ref(tCaged) }, 'cells', 2, 60, [0.3, 2.5])]));

  const zones: ZoneLike[] = [arena, ...cells, ...doors, ...mouths, ...eyes, chamber, masterSpawn, watch, watchStep, ...pads, ...steps, rainbowPad, rainbowStep, dent, blackPad, blackStep, worm, cleanPad, cleanStep, portal, cage, cageDeep, cageDoor, floor, ...gates, dentExit, wormMid];
  let mid = 1;
  const walls = blocks.map(b => ({ id: mid++, ...b }));
  const customZones = zones.map(z => ({ ...z, id: mid++ })) as unknown as NonNullable<MapConfig['customMap']>['zones'];
  const wormPortal = { id: mid++, gx: ox + roomX0 + (C.ROOM_W >> 1), gy: oy + ch0 + (C.CHAMBER_H >> 1), staticPos: true };
  const exitPortal = { id: mid++, gx: ox + Math.floor(AW / 2), gy: oy + Math.floor(AH / 2), staticPos: true };

  const events: MapEventsDoc = {
    v: EVENTS_DOC_VERSION,
    nextId: 1,
    meta: { title: 'Colosseum', seed: 'match', shipped: 'colosseum' },
    match: {
      ambientBosses: false, ambientSentries: false, ambientSentinels: false, ambientCrashers: false, food: false, teamBots: 'mode', respawn: 'spawnPlacesOnly',
      botsNeverFlee: true,
      spectateAfterDeath: true,
      treeSwaps: [{ from: 'healer' }],
      botsNoSmashers: true,
    },
    tags: [tCaged, tGlad, tA, tB, tMaster, tRainbow, tOut],
    statuses: [sCaged, sGlad, sA, sB, sMaster, sOut],
    vars: [vPhase, vRound, vRoundOn, vOpened, vNeed, vPicks, vWaitOver, vCleaning, vAskClean, vAskWorm, vWorm, vTaken, vK, vFound, vGot, vWon, vBoss, vWinner, vHis, vSquares, vAskSq, ...vCell, ...vDoor],
    folders: [fPlace, fCells, fRounds, fButtons, fFinal, fBot],
    types: [cellButton, masterButton, closerType, atmgType],
    tanks: [btnTank, closerTank],
    placed,
    rules,
  } as MapEventsDoc;
  events.nextId = next;

  return {
    map: {
      name: 'Colosseum', mazeType: MAZE_TYPE_CUSTOM, gridCells: GC, gridCellsY: GCY, mapScale: 1,
      enableMaze: false, enableRocks: false, enablePortals: true, enableSpawnAreas: false, bossesCanGrow: false,
      customMap: { nextId: mid, walls, rocks: [], zones: customZones, portals: [wormPortal, exitPortal] },
      portalKinds: [
        { portalId: wormPortal.id, kind: 'wormhole', exitAreaId: '', exitPortalId: exitPortal.id, bothWays: false, reach: C.WORM_REACH, reachSquare: true },
        { portalId: exitPortal.id, kind: 'wormhole', exitAreaId: '', exitPortalId: -1, bothWays: false, reach: C.EXIT_REACH, pull: 0, shapes: 'push', rounds: 'push' },
      ],
      portalBotOdds: [{ portalId: wormPortal.id, odds: 100 }],
    },
    mapAreas: { nextId: 1, zones: [] },
    events,
  };
}

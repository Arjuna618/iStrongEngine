import { VIEW_NAMES } from './viewNames';
import type { MirrorSpec } from './mirror';
import { SMALL_FIX } from '../smallFixSwitch';

const NAMES: ReadonlySet<string> = new Set(VIEW_NAMES);

export const PAGE_ONLY: readonly string[] = ['designHistory', 'webglRenderer'];

export const PAGE_OWN: readonly string[] = [
  'webglRenderer', 'dpr', 'hudScale', 'mouseX', 'mouseY', 'width', 'height', 'lbShownMax', 'dbgHudPage', 'ceShift', 'ceAlt',
  'ceCtrl', 'isMapDesignerActive', 'mapEditor', 'ce', 'mapDesignerCamX', 'mapDesignerCamY', 'mapDesignerZoom', '_seenOk', '_seenCamX',
  '_seenCamY', '_seenZoom', '_seenW', '_seenH', '_fsInterp', 'designHistory', 'crashGuardOn', '_fsAheadMs',
  '_specShownFrom', '_specShownAt', '_specShownLast', '_specSeenTo',
  '_mcHoldTrip',
  ...(SMALL_FIX.MC1121 !== 0 ? ['leaderboardBottomCss', 'chromeScale', 'topBarOverCanvas', 'isTurretPlacementEnabled', 'isTankToolActive'] : []),
];

const PAGE_KEYS: ReadonlySet<string> = new Set(['boxOpen', 'boxSince']);
const IP_MARKS: ReadonlySet<string> = new Set(['_ipJump', '_ipWarp', '_ipWX', '_ipWY']);

const INDEX_KEYS = SMALL_FIX.CH062 !== 0;
function indexKey(k: string): boolean {
  const n = k.length;
  if (n === 0) return false;
  for (let i = 0; i < n; i++) { const c = k.charCodeAt(i); if (c < 48 || c > 57) return false; }
  return true;
}

export function makeViewSpec(engine: object, restProtos: readonly object[], fixedProtos: readonly object[] = []): MirrorSpec {
  const skip = new Set<string>(PAGE_OWN);
  for (let i = 0; i < CALLBACKS.length; i++) skip.add(CALLBACKS[i]);
  for (const k of Object.keys(engine)) if (!NAMES.has(k)) skip.add(k);
  return {
    skipMembers: skip,
    skipKey: (k: string) => ((k.charCodeAt(0) === 95 && k.charCodeAt(1) === 105 && k.charCodeAt(2) === 112) && !IP_MARKS.has(k)) || (!NAMES.has(k) && !(INDEX_KEYS && indexKey(k))) || PAGE_KEYS.has(k),
    restProtos: new Set(restProtos),
    fixedProtos: new Set(fixedProtos),
  };
}

export const CALLS_VIEW: ReadonlySet<string> = new Set([
  'enemyKeepsOwnColor', 'liveColorSlotOf', 'enemyColorTeamIndex', 'playerColorTeamIndex', 'liveBotById', 'shownScoreStartOf',
  'playerSpectateShown', 'isArenaCloser', 'mmEveryoneSees', 'getPlayerTeam', 'mevKindWord', 'resolveTankDisplayName', 'gameNow',
  'getMapLimit', 'getMapLimitY', 'spectatedTank', 'setInterpTankReach', 'interpBegin', 'interpEnd', 'playerBodyColorTeamIndex',
  'getStatMultiplier', 'ceSubActive', 'shrinkBox', 'minimapScattered', 'mmTeamRule', 'mmPlayerIsDread', 'tripCurtain',
  'maxRarityTestMultiplier', 'mevOfHud', 'playerTankDisplayName', 'mevLbTeamRows', 'getPlayerDisplayName', 'playerTankColorTeamIndex',
  'chatCanOpen', 'projectCaptureBlocked', 'playerShownName', 'areSkillsMaxed', 'isCustomMapActive', 'mmPictureOf', 'debugAccess',
  'tripBuilding', 'fixedStepSetAhead', 'getMouseWorldX', 'getMouseWorldY', 'getEffectiveMouseWorldX', 'getEffectiveMouseWorldY',
  'pointerWorldX', 'pointerWorldY', 'getTankLibraryMap', 'getLayerForTurret', 'respawnCooldownRemainingMs', 'respawnRefusedWhy',
  'respawnShownLevelNow', 'respawnLeadsAway', 'tripRuns',
  'deathKillerName', 'getTankExportData', 'mapEventsRunning', 'matchClosedForGood', 'matchEndTitle', 'mevWaveReached',
  'playerLayerTeamIndex', 'shownLevelOf',
  'canBecomeSpectator', 'isSpectator', 'spectateAfterDeathOn', 'spectatorWasOut',
  'enemyLayerTeamIndex', 'wornSlotOfTank', 'wallDrawAlpha', 'wallTintSlot', 'fogLight', 'fogWalls', 'shadowShapeNearness',
  'portalModeName', 'portalModePlayersText', 'tankKindWordOf', 'enemyStatNamesType', 'playerAutoTurretRange',
  'getEntityPosition', 'getEntityRenderRadius', 'spawnerHolding',
  '_plHitBeh',
  'playerTankIsDread',
  '_cameraXOfPlayer', '_cameraYOfPlayer',
]);

export const PAUSE_QUESTIONS: ReadonlySet<string> = new Set([
  'getStrengthTierName', 'previewEditPlayerStats', 'enemyTankLibraryItemId', 'libraryItemOfId', 'libraryItemOfKey', 'tankLibraryKeyForItemId',
  'enemyColorTeamIndexOnTank', 'enemyGodMode', 'getDebugMaxSettableLevel', 'debugFovMin', 'debugFovMax',
  'spawnerTeams', 'spawnerPlayerTeam', 'spawnerStatsPreview', 'spawnerXpOfLevel', 'spawnerLevelOfXp', 'spawnerMaxLevel', 'spawnerTankCountCap',
  'playerAreaShapeBudget', 'countActiveSentries', 'countActiveSentinels', 'sentryBudget', 'shapeSpawnPreviewStats',
  'darknessInUse',
]);

if (SMALL_FIX.MC1116 !== 0) (CALLS_VIEW as Set<string>).add('endMapEditStroke');

export const CALLS_BOTH: ReadonlySet<string> = new Set([
  'handleMouseMove', 'chatOpen', 'noteSeenView', 'resize', 'updateState', 'spectateTank', 'setPaused', 'pushMessage',
  'releaseHeldKeys', 'chatClose',
  'setMoveTurn',
  'setSteer',
  'setFarSight',
  'noteSeenGround',
  'setFovShare',
]);
if (SMALL_FIX.R1159 !== 0) (CALLS_BOTH as Set<string>).add('_adminRankTo');
if (SMALL_FIX.R1184 !== 0) (CALLS_BOTH as Set<string>).add('stopSpectating');
if (SMALL_FIX.G1462 !== 0) (CALLS_BOTH as Set<string>).add('closeClassTree');

export const CALLS_WORKER: ReadonlySet<string> = new Set([
  'respawnPlayer',
  'becomeSpectator',
  'matchSeen',
  'upgradeStat', 'evolveToTank', 'dismissEvolutionMenu',
  'spawnerClick', 'spawnerCancelHeld', 'spawnerTurn',
  'handleMouseDown', 'handleMouseUp', 'handleMouseRightDown', 'handleMouseRightUp',
]);

export const CALLS_SPLIT: ReadonlyMap<string, (v: any, args: unknown[], ending?: boolean) => unknown> = new Map([
  ['chatSubmit', (v: any, args: unknown[]): unknown => { v.chat.closeBox(args[1] as number); return undefined; }],
  ['handleInput', (v: any, args: unknown[], ending?: boolean): unknown => {
    const type = args[0], code = String(args[1]);
    if (v._spHeld !== null && type === 'keydown' && code === 'Escape') return true;
    const taken = type === 'keydown' ? v.admin.keyTaken(code, args[2] === true, args[3] === true) : false;
    if (SMALL_FIX.G1329B !== 0 && !(SMALL_FIX.G1329C !== 0 && ending === true) && !taken && type === 'keydown' && args[2] !== true && (code === 'BracketLeft' || code === 'BracketRight')) {
      const s = v.state;
      if (s.isTestMode && (!s.tankSpawning || SMALL_FIX.R1370 !== 0) && !s.paused && (s.debugMode || SMALL_FIX.G1329 !== 0)) v.dbgHudPage += code === 'BracketRight' ? 1 : -1;
    }
    return taken;
  }],
]);

export const INTERP_MARKS: readonly string[] = ['pJumpAt', 'pJumpOut', 'wStamp', 'wX', 'wY', 'wOut'];

export const CALLBACKS: readonly string[] = [
  'onStateChange', 'onMessage', 'onLbShownMax', 'onLeaderboardUpdate', 'onRecycleAllEnemies', 'onEnemyRecycled', 'onRequestExit',
  'onBeforeMatch',
];

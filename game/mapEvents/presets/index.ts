import type { MapEventsDoc, ZoneLike } from '../doc';
import { buildSiegeWorld, SIEGE_MAPS } from './siege';
import { buildHalloweenWorld } from './halloween';
import { buildColosseumWorld } from './colosseum';
import { buildAsgardForgeWorld, buildAsgardWorld, buildDreadForgeWorld } from './asgard';
import { ASGARD_PRESET, forgeRegionOf } from '../../asgardWords';
import { DREAD_FORGE_NAME, DREAD_FORGE_PRESET } from '../../dreadForgeWords';
import type { SiegeMapId } from './siege';
import { shippedOverlayWorld } from './overlays';
import { SMALL_FIX } from '../../smallFixSwitch';

export interface PresetWorld {
  map: { name: string; mazeType: number; gridCells: number; mapScale: number; enableMaze: boolean; enableRocks: boolean; enablePortals: boolean; enableSpawnAreas: boolean; bossesCanGrow: boolean; [more: string]: unknown };
  mapAreas: { nextId: number; zones: ZoneLike[] };
  events: MapEventsDoc;
}

const siegeMapOf = (preset: string): SiegeMapId | null => {
  const m = preset.startsWith('siege-') ? preset.slice(6) : '';
  return Object.prototype.hasOwnProperty.call(SIEGE_MAPS, m) ? m as SiegeMapId : null;
};

export function buildPresetWorld(preset: string | undefined, mode?: { world?: string; teams?: number }): PresetWorld | null {
  if (!preset) return null;
  if (preset === 'halloween') return buildHalloweenWorld() as unknown as PresetWorld;
  if (preset === 'colosseum') return buildColosseumWorld() as unknown as PresetWorld;
  if (preset === ASGARD_PRESET) return buildAsgardWorld() as unknown as PresetWorld;
  const forge = forgeRegionOf(preset);
  if (forge) return buildAsgardForgeWorld(forge) as unknown as PresetWorld;
  if (preset === DREAD_FORGE_PRESET && SMALL_FIX.R1331 !== 0) return buildDreadForgeWorld() as unknown as PresetWorld;
  const siege = siegeMapOf(preset);
  if (siege) return buildSiegeWorld(siege);
  if (SMALL_FIX.G732 !== 0 && mode && mode.world) {
    const word = preset.startsWith('domination-') ? 'domination' : preset.startsWith('assault-') ? 'assault' : preset;
    const w = shippedOverlayWorld(word, mode.world, mode.teams);
    return w ? (w as unknown as PresetWorld) : null;
  }
  return null;
}

const _shipped = new Map<string, PresetWorld | null>();
export function shippedCacheSize(): number { return _shipped.size; }
export function shippedFormOf(doc: MapEventsDoc | undefined, list: 'rules' | 'types' | 'plans', id: number, mode?: { world?: string; teams?: number }): unknown {
  const word = doc?.meta?.shipped;
  if (!word) return undefined;
  const key = SMALL_FIX.G732 !== 0 && mode ? word + '|' + (mode.world ?? '') + '|' + (mode.teams ?? '') : word;
  let w = _shipped.get(key);
  if (w === undefined) { w = buildPresetWorld(word, mode); if (w !== null || SMALL_FIX.G1052 === 0) _shipped.set(key, w); }
  const was = (w?.events[list] as { id: number }[] | undefined)?.find(x => x.id === id);
  const now = (doc[list] as { id: number }[] | undefined)?.find(x => x.id === id);
  return was && JSON.stringify(was) !== JSON.stringify(now) ? was : undefined;
}

export function presetTitle(preset: string | undefined): string | undefined {
  if (!preset) return undefined;
  if (preset === 'halloween') return 'Halloween';
  if (preset === 'colosseum') return 'Colosseum';
  if (preset === ASGARD_PRESET) return 'Asgard';
  const forge = forgeRegionOf(preset);
  if (forge) return forge.forge;
  if (preset === DREAD_FORGE_PRESET) return DREAD_FORGE_NAME;
  const siege = siegeMapOf(preset);
  return siege ? `Siege ${SIEGE_MAPS[siege].title}` : undefined;
}
export function presetWholeName(preset: string | undefined): string {
  if (SMALL_FIX.R1264J === 0 || !preset) return '';
  if (preset === ASGARD_PRESET) return 'iStrong Asgard';
  if (preset === DREAD_FORGE_PRESET) return DREAD_FORGE_NAME;
  const forge = forgeRegionOf(preset);
  return forge ? forge.forge : '';
}

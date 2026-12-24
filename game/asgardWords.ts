import type { BossFamily } from './bossPlayWords';

export interface AsgardRegion {
  readonly id: 'elites' | 'mysticals' | 'nesters' | 'rogues' | 'terrestrials' | 'celestials' | 'eternals' | 'legionary';
  readonly family: BossFamily;
  readonly one: string;
  readonly forge: string;
  readonly slot: number;
}

export const ASGARD_REGIONS: readonly AsgardRegion[] = Object.freeze([
  { id: 'elites', family: 'elites', one: 'Elite', forge: 'Elite Forge', slot: 5 },
  { id: 'mysticals', family: 'mysticals', one: 'Mystical', forge: 'Mystical Forge', slot: 13 },
  { id: 'nesters', family: 'nesters', one: 'Nester', forge: 'Nester Forge', slot: 14 },
  { id: 'rogues', family: 'rogues', one: 'Rogue', forge: 'Rogue Forge', slot: 17 },
  { id: 'terrestrials', family: 'terrestrials', one: 'Terrestrial', forge: 'Terrestrial Forge', slot: 1 },
  { id: 'celestials', family: 'celestials', one: 'Celestial', forge: 'Celestial Forge', slot: 0 },
  { id: 'eternals', family: 'eternals', one: 'Eternal', forge: 'Eternal Forge', slot: 6 },
  { id: 'legionary', family: 'elites', one: 'Legionary', forge: 'Legionary Forge', slot: 5 },
] as const);

export const ASGARD_PRESET = 'asgard', ASGARD_FORGE_HEAD = 'asgard-forge-';
const KEY_HEAD = 'growth-arms-';
export const ASGARD_KEY = KEY_HEAD + ASGARD_PRESET;
export const asgardForgeKey = (id: AsgardRegion['id']): string => KEY_HEAD + ASGARD_FORGE_HEAD + id;
export function forgeRegionOf(preset: string | undefined): AsgardRegion | null {
  if (!preset || !preset.startsWith(ASGARD_FORGE_HEAD)) return null;
  const id = preset.slice(ASGARD_FORGE_HEAD.length);
  return ASGARD_REGIONS.find(r => r.id === id) ?? null;
}
export const EVOLUTION_WORLD_KEY = 'istrong-evolution';
export const EVOLUTION_OVERLAY = 'istrong-evolution';
export const ASGARD_LARGEST = 480;

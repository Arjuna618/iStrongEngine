import type { ModuleState } from './handover';
import { MC_GAMELOGIC_MODULE } from '../GameLogic';
import { MC_NAVEXACT_MODULE } from '../NavExact';
import { MC_TANKDEBUFFS_MODULE } from '../tankDebuffs';
import { MC_MAPSYSTEM_MODULE } from '../MapSystem';
import { MC_BOTNAMES_MODULE } from '../BotNames';
import { MC_GROWTHRULES_MODULE } from '../growthRules';
import { MC_SHAPEREGISTRY_MODULE } from '../ShapeRegistry';
import { MC_EVOLUTIONTREE_MODULE } from '../evolutionTree';
import { MC_SOLIDARRAS_MODULE } from '../../utils/solidArras';
import { MC_ISTRONG_BOTPOOL_MODULE } from '../istrong/botPool';
import { MC_ISTRONG_BOSSPICK_MODULE } from '../istrong/bossPick';
import { SMALL_FIX } from '../smallFixSwitch';

export const WORLD_MODULES: readonly ModuleState[] = [
  MC_GAMELOGIC_MODULE, MC_NAVEXACT_MODULE, MC_TANKDEBUFFS_MODULE, MC_MAPSYSTEM_MODULE, MC_BOTNAMES_MODULE, MC_GROWTHRULES_MODULE,
  ...(SMALL_FIX.CH069 !== 0 ? [MC_SOLIDARRAS_MODULE] : []),
  MC_SHAPEREGISTRY_MODULE, MC_EVOLUTIONTREE_MODULE,
  MC_ISTRONG_BOTPOOL_MODULE, MC_ISTRONG_BOSSPICK_MODULE,
];

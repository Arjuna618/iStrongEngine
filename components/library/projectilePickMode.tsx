import React from 'react';
import type { CustomProjectileDesign, ProjectileTypeConfig, FoodShapeLook } from '../../types';
import type { ShapeDefinition } from '../../game/ShapeRegistry';
import { designFits } from '../../game/roundLayers';
import { LAYER_CAP_REASON, LAYER_CAP_HELP } from '../shared/labels';
import { isCarriedDesign } from '../shared/projectileDesignPick';
import { tankInNames } from './libraryPickTanks';
import type { LibMode } from './libraryModes';
import type { LibEntry } from './catalog';
import type { LibraryItem } from '../../types';
import { SwapText } from '../kit/Collapse';
import { SMALL_FIX } from '../../game/smallFixSwitch';
import { cmMapOf } from '../../utils/colorMap';
export function designPickPatch(design: CustomProjectileDesign): Partial<ProjectileTypeConfig> {
  return {
    customProjectileDesignName: design.name,
    customProjectileDesign: design,
    shape: design.shape,
    size: design.size,
    useMuzzleSize: design.useMuzzleSize,
    color: design.color,
    ...(SMALL_FIX.G1341 !== 0 ? { colorMap: design.color && design.color === design.bodyColor ? cmMapOf(design.bodyColorMap) : undefined } : null),
    useTankColor: design.useTankColor,
    trapDepth: design.trapDepth ?? 0,
    trapCurved: design.trapCurved ?? false,
    tankAsProjectile: undefined,
    tankAsProjectileCycle: undefined,
    cycleProjectilesEnabled: false,
    foodShape: undefined,
    foodShapeOwnLook: undefined,
  };
}

export function tankPickPatch(pt: ProjectileTypeConfig, name: string, cycleEnabled: boolean, fragmentMode: boolean): Partial<ProjectileTypeConfig> {
  const tankColour: Partial<ProjectileTypeConfig> = { color: 'inherit', useTankColor: true, colorMap: undefined };
  if (cycleEnabled) {
    const cycleList = pt.tankAsProjectileCycle ?? [];
    const newList = cycleList.includes(name)
      ? cycleList.filter(n => n !== name)
      : [...cycleList, name];
    return {
      tankAsProjectileCycle: newList,
      tankAsProjectile: newList.length > 0 ? newList[0] : undefined,
      ...(SMALL_FIX.G1341T !== 0 && !cycleList.includes(name) ? tankColour : null),
      customProjectileDesignName: undefined,
      customProjectileDesign: null,
      foodShape: undefined, foodShapeOwnLook: undefined,
    };
  }
  const newVal = pt.tankAsProjectile === name ? undefined : name;
  return {
    tankAsProjectile: newVal,
    tankAsProjectileCycle: undefined,
    ...(SMALL_FIX.G1341T !== 0 && newVal !== undefined ? tankColour : null),
    customProjectileDesignName: undefined,
    customProjectileDesign: null,
    foodShape: undefined, foodShapeOwnLook: undefined,
    ...(fragmentMode ? { cycleProjectilesEnabled: false } : {}),
  };
}

export function foodLookOfShape(def: ShapeDefinition): FoodShapeLook {
  const solid = def.isPolyhedron ? def.baseShape : '';
  const sides = solid !== '' ? 0 : (Number.isInteger(def.sides) && def.sides >= 3 && def.sides <= 16 ? def.sides : 0);
  const look: FoodShapeLook = {
    id: def.id, name: def.displayName, sides, nested: solid !== '' ? 0 : (def.labyLevel ?? 0),
    color: def.defaultColor, opacity: typeof def.opacity === 'number' ? def.opacity : 1,
    anim: def.isAnimatedColor && def.animationType !== 'none' ? def.animationType : '',
  };
  if (def.colorMap !== undefined) look.colorMap = def.colorMap;
  if (def.isCrasher) look.crasher = true;
  if (solid !== '') look.solid = solid;
  return look;
}

export function shapePickPatch(def: ShapeDefinition): Partial<ProjectileTypeConfig> {
  const look = foodLookOfShape(def);
  return {
    foodShape: look,
    foodShapeOwnLook: true,
    shape: look.sides,
    trapDepth: 0,
    trapCurved: false,
    customProjectileDesignName: undefined,
    customProjectileDesign: null,
    tankAsProjectile: undefined,
    tankAsProjectileCycle: undefined,
    cycleProjectilesEnabled: false,
  };
}

export interface ProjectilePickArgs {
  pt: ProjectileTypeConfig;
  roundLayer: number;
  cycleEnabled: boolean;
  cycleCount: number;
  selectedTankNames: ReadonlySet<string>;
  hasTankSelection: boolean;
  hasCPDSelection: boolean;
  handleTankSelect: (name: string) => void;
  pickDesign: (design: CustomProjectileDesign) => boolean;
  onDone: () => void;
  chosenTankCollection?: string;
  library?: readonly { id?: string; fileData: { data: unknown } }[];
  wordOf?: (item: LibraryItem) => string;
  isTankPicked?: (e: LibEntry) => boolean;
  pickShape?: (def: ShapeDefinition) => void;
}

export function projectilePickMode(a: ProjectilePickArgs): LibMode {
  return {
    place: 'projectile', title: 'Choose a Projectile',
    subtitle: a.cycleEnabled ? 'Click tanks to add them to the cycle, or pick a projectile' : (a.pickShape ? 'A tank, a projectile or a food shape this gun fires' : 'A tank or a projectile this gun fires'),
    kinds: a.pickShape ? ['tank', 'projectile', 'shape'] : ['tank', 'projectile'], startKind: 'projectile',
    presetFilter: a.chosenTankCollection ? { kind: 'tank', picks: [['collection', a.chosenTankCollection]] } : undefined,
    isChosen: (e) => e.kind === 'tank' ? (a.isTankPicked ? a.isTankPicked(e) : tankInNames(e, a.selectedTankNames))
      : e.kind === 'shape' ? (!!a.pt.foodShape && a.pt.foodShape.id === e.id)
      : (e.kind === 'projectile' && !!e.item && isCarriedDesign(a.pt.customProjectileDesignName, a.pt.customProjectileDesign, e.item.fileData.data as CustomProjectileDesign, a.library ?? [])),
    chosenSection: { title: 'Active' },
    lockOf: (e) => (e.kind === 'projectile' && e.item && !designFits(a.roundLayer, e.item.fileData.data as CustomProjectileDesign)
      ? LAYER_CAP_REASON + '. ' + LAYER_CAP_HELP : null),
    actionsOf: (e) => {
      if (e.kind === 'tank' && e.item) {
        const on = a.isTankPicked ? a.isTankPicked(e) : tankInNames(e, a.selectedTankNames);
        return [{ id: 'tank', label: on ? 'Remove' : (a.cycleEnabled ? 'Add to the Cycle' : 'Choose'), run: () => { a.handleTankSelect(a.wordOf ? a.wordOf(e.item!) : e.item!.name); return !a.cycleEnabled && !on; } }];
      }
      if (e.kind === 'projectile' && e.item) {
        const d = e.item.fileData.data as CustomProjectileDesign;
        return [{ id: 'design', label: 'Choose', run: () => {
          if (!designFits(a.roundLayer, d)) return false;
          a.pickDesign(d);
          return true;
        } }];
      }
      if (e.kind === 'shape' && e.shape && a.pickShape) {
        const def = e.shape;
        return [{ id: 'shape', label: 'Choose', run: () => { a.pickShape!(def); return true; } }];
      }
      return [];
    },
    footer: a.cycleEnabled ? (close) => (
      <div className="flex items-center gap-3 px-5 py-3">
        <span className="text-[12px] text-[var(--text-tertiary)] mr-auto"><SwapText>{`${a.cycleCount} ${a.cycleCount === 1 ? 'tank' : 'tanks'} in the cycle`}</SwapText></span>
        <button type="button" onClick={() => close(a.onDone)} className="k-btn k-btn-primary k-btn-lg min-w-[112px]">Done</button>
      </div>
    ) : undefined,
  };
}

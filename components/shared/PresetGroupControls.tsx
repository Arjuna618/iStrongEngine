import React from 'react';
import type { GameLogic } from '../../game/GameLogic';
import { renderSlider } from './uiHelpers';
import { SMALL_FIX } from '../../game/smallFixSwitch';
import {
  presetXformShown, presetXformWithDistance, presetXformWithTurn, presetXformClean,
  PRESET_SIZE_MIN, PRESET_SIZE_MAX, type PresetXform,
} from '../../utils/presetGroupXform';

export const PresetGroupControls: React.FC<{ logic: GameLogic }> = ({ logic }) => {
  const xf = presetXformClean(logic.state.presetPreviewXform);
  const v = presetXformShown(xf);
  const set = (p: Partial<PresetXform>) => logic.setPresetPreviewXform(p);
  const span = (n: number) => Math.max(2, Math.ceil(Math.abs(n)));
  const name = logic.presetPreviewName;
  const reach = React.useRef<{ name: string | null; x: number; y: number; d: number }>({ name: null, x: 2, y: 2, d: 2 });
  if (reach.current.name !== name) reach.current = { name, x: 2, y: 2, d: 2 };
  const grow = (k: 'x' | 'y' | 'd', n: number): number => { const s = span(n); if (SMALL_FIX.G1114 === 0) return s; if (s > reach.current[k]) reach.current[k] = s; return reach.current[k]; };
  const sx = grow('x', v.x), sy = grow('y', v.y), sd = grow('d', v.distance);
  return (
    <>
      <p className="k-hint">{name ? `${name}: ` : ''}These move, turn and size all its parts together until you place it.</p>
      {renderSlider('X Offset', v.x, (x) => set({ x }), -sx, sx, 'any', false, 'Moves the whole custom turret along its own direction.')}
      {renderSlider('Y Offset', v.y, (y) => set({ y }), -sy, sy, 'any', false, 'Moves the whole custom turret sideways.')}
      {renderSlider('Distance From Center', v.distance, (d) => logic.setPresetPreviewXform(presetXformWithDistance(xf, d)), 0, sd, 'any', false,
        'Moves the whole custom turret out from the center of the body, along the way it is turned.')}
      {renderSlider('Turret Orientation', v.turnDeg, (deg) => logic.setPresetPreviewXform(presetXformWithTurn(xf, deg)), 0, SMALL_FIX.G1117 !== 0 ? 359 : 360, 1, false,
        'Turns the whole custom turret around the body (degrees). Its parts keep their places on it.')}
      {renderSlider('Size', v.size, (size) => set({ size }), PRESET_SIZE_MIN, PRESET_SIZE_MAX, 'any', false,
        'Makes all its parts bigger or smaller together, so it keeps its look. 1 is the size it was made at.')}
    </>
  );
};

import React from 'react';
import type { MapPaint } from '../../types';
import { ColorMapControl, ColorMapSwitch } from './ColorMapField';
import type { ColorMapValue } from './colorMapRules';
import { SliderRow } from './mapDesignerControls';
import { CM_USE, CM_FREE, cmHex } from '../../utils/colorMap';
import { PAINT_DEFAULT_SLOT } from '../../game/MapSystem';
import { SMALL_FIX } from '../../game/smallFixSwitch';
import { SelectRow } from '../kit/kit';
import { COLOR_FX, COLOR_FX_SHOWN, colorFxOf } from '../../utils/colorFx';

const HEX = /^#[0-9a-fA-F]{6}$/;

export function paintValue(p: MapPaint | null | undefined): ColorMapValue {
  if (p && typeof p.slot === 'number' && p.slot >= 0) return { color: cmHex(p.slot, false, CM_USE.GENERAL), colorMap: p.slot, colorFree: p.hex && HEX.test(p.hex) ? p.hex : undefined };
  if (p && p.hex && HEX.test(p.hex)) return { color: p.hex, colorMap: CM_FREE, colorFree: undefined };
  return { color: cmHex(PAINT_DEFAULT_SLOT, false, CM_USE.GENERAL), colorMap: PAINT_DEFAULT_SLOT, colorFree: undefined };
}

function paintOf(v: ColorMapValue, opacity: number, fx?: MapPaint['fx']): MapPaint {
  const named = typeof v.colorMap === 'number' && v.colorMap >= 0;
  const free = named ? v.colorFree : v.color;
  const out: MapPaint = {};
  if (named) out.slot = v.colorMap as number;
  if (free && HEX.test(free)) out.hex = free;
  if (opacity < 1) out.opacity = opacity;
  if (fx) out.fx = fx;
  return out;
}

export const PaintRows: React.FC<{
  what: 'Wall' | 'Rock';
  paint: MapPaint | null | undefined;
  onChange: (p: MapPaint) => void;
  whose: string;
}> = ({ what, paint, onChange, whose }) => {
  const value = paintValue(paint);
  const opacity = paint && typeof paint.opacity === 'number' && Number.isFinite(paint.opacity) ? Math.max(0.05, Math.min(1, paint.opacity)) : 1;
  const thing = what === 'Wall' ? 'walls' : 'rocks';
  const fx = paint ? colorFxOf(paint.fx) : undefined;
  return (
    <div className="space-y-2">
      <ColorMapControl value={value} use={CM_USE.GENERAL} onChange={v => onChange(paintOf(v, opacity, fx))} label={`${what} Color`}
        help={`The color of ${whose}. With Color Map on it is a named color that follows light and dark mode. The usual one is Walls.`} />
      <ColorMapSwitch value={value} use={CM_USE.GENERAL} compact onChange={v => onChange(paintOf(v, opacity, fx))} />
      {what === 'Wall' && SMALL_FIX.R1179C !== 0 && (
        <SelectRow label="Wall Color Effect" value={fx ?? ''} onChange={v => onChange(paintOf(value, opacity, colorFxOf(v)))}
          options={[{ value: '', label: 'None' }, ...COLOR_FX.map((f, i) => ({ value: f, label: COLOR_FX_SHOWN[i] }))]}
          help={`A food shape's rarity look on ${whose}: Shiny and Legendary wear those shapes' colors, Shadow their dark color and see-through, Rainbow and Trans cycle through their colors in a match. None: the color above.`} />
      )}
      <SliderRow label={`${what} Opacity`} value={SMALL_FIX.G1118 !== 0 && opacity < 1 ? Math.min(99, Math.round(opacity * 100)) : Math.round(opacity * 100)} onChange={v => onChange(paintOf(value, Math.max(5, Math.min(100, v)) / 100, fx))}
        min={5} max={100} step={1} suffix="%" tooltip={`How solid ${whose} look. Under 100 percent you see the ground through them, and ${thing} that touch show a darker line where their edges lie over each other. Only the look changes.`} />
    </div>
  );
};

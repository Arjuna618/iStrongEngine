import { CM } from './colorMap';

export type ColorFx = 'shiny' | 'legendary' | 'shadow' | 'rainbow' | 'trans';
export const COLOR_FX: readonly ColorFx[] = ['shiny', 'legendary', 'shadow', 'rainbow', 'trans'];
export const COLOR_FX_SHOWN: readonly string[] = ['Shiny', 'Legendary', 'Shadow', 'Rainbow', 'Trans'];
export const COLOR_FX_SHADOW_ALPHA = 0.2;

export function colorFxOf(v: unknown): ColorFx | undefined {
  return typeof v === 'string' && (COLOR_FX as readonly string[]).includes(v) ? (v as ColorFx) : undefined;
}
export function colorFxSlot(fx: ColorFx | undefined): number {
  return fx === 'shiny' ? CM.HEALTH_BARS : fx === 'legendary' ? CM.SHIELD_BARS : fx === 'shadow' ? CM.ROGUES : -1;
}
export function colorFxCycle(fx: ColorFx | undefined): number { return fx === 'rainbow' ? 1 : fx === 'trans' ? 2 : 0; }
export function colorFxWord(cycle: number): 'rainbow' | 'trans' { return cycle === 1 ? 'rainbow' : 'trans'; }

import type React from 'react';

export function sliderFillStyle(val: number, min: number, max: number, center?: number): React.CSSProperties {
  const pct = max > min ? ((val - min) / (max - min)) * 100 : 0;
  if (center === undefined) return { '--slider-pct': `${pct}%` } as React.CSSProperties;
  const c = max > min ? ((center - min) / (max - min)) * 100 : 0;
  return { '--slider-from': `${Math.min(c, pct)}%`, '--slider-pct': `${Math.max(c, pct)}%` } as React.CSSProperties;
}

export type SliderStep = number | 'any';

export function keyKept(raw: number, now: number, unit: number, lo: number, hi: number, step: number): number {
  const from = Math.log(Math.max(1e-9, lo)), steps = Math.round((raw - from) / step) - Math.round((Math.log(Math.max(1e-9, now)) - from) / step);
  if (steps === 0) return now;
  const v = Math.exp(raw), dir = steps > 0 ? 1 : -1;
  if ((Math.round(v / unit) - Math.round(now / unit)) * dir > 0) return v;
  return Math.min(hi, Math.max(lo, (Math.round(now / unit) + dir) * unit));
}

const DOMAIN_PAD = 0.15;

export function sliderDomain(min: number, max: number, val: number, step: SliderStep): { lo: number; hi: number } {
  if (typeof val !== 'number' || !isFinite(val) || (val >= min && val <= max)) return { lo: min, hi: max };
  if (step === 'any') {
    const pad = Math.abs(max - min) * DOMAIN_PAD || Math.abs(val) * DOMAIN_PAD || 1;
    return { lo: val < min ? val - pad : min, hi: val > max ? val + pad : max };
  }
  const s = Math.abs(step) || 1;
  return {
    lo: val < min ? min - Math.ceil((min - val) / s + 1) * s : min,
    hi: val > max ? max + Math.ceil((val - max) / s + 1) * s : max,
  };
}

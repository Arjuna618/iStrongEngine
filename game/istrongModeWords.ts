export const TIER_EVERY_MIN = 1, TIER_EVERY_MAX = 50, TIER_GROW_MAX = 10;

export const ISTRONG_EVOLUTION_TIERS: { readonly every: number; readonly grow: number } = { every: 5, grow: 1 };

export function cleanTankPack(v: unknown): 'arras' | 'istrong' | undefined {
  return v === 'arras' || v === 'istrong' ? v : undefined;
}

export function cleanTierLevels(v: unknown): { every: number; grow: number } | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const o = v as { every?: unknown; grow?: unknown };
  const e = typeof o.every === 'number' && Number.isFinite(o.every) ? Math.round(o.every) : NaN;
  if (!Number.isFinite(e)) return undefined;
  const g = typeof o.grow === 'number' && Number.isFinite(o.grow) ? Math.round(o.grow) : 0;
  return {
    every: Math.max(TIER_EVERY_MIN, Math.min(TIER_EVERY_MAX, e)),
    grow: Math.max(0, Math.min(TIER_GROW_MAX, g)),
  };
}

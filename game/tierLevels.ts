export interface TierLevels { every: number; grow: number; }

export function tierOpenLevel(t: TierLevels | null | undefined, n: number): number {
  if (!t || !(n > 1)) return 0;
  const k = Math.floor(n) - 1;
  const every = Math.max(0, Number.isFinite(t.every) ? t.every : 0);
  const grow = Math.max(0, Number.isFinite(t.grow) ? t.grow : 0);
  return every * k + (grow * k * (k - 1)) / 2;
}

export function tierOpenAt(t: TierLevels | null | undefined, taken: number, level: number): boolean {
  return level >= tierOpenLevel(t, taken + 1);
}

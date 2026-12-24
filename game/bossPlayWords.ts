export type BossFamily = 'elites' | 'mysticals' | 'nesters' | 'rogues' | 'rammers' | 'terrestrials' | 'celestials' | 'eternals';

export const BOSS_FAMILIES: readonly { readonly id: BossFamily; readonly label: string }[] = Object.freeze([
  { id: 'elites', label: 'Elites' }, { id: 'mysticals', label: 'Mysticals' }, { id: 'nesters', label: 'Nesters' }, { id: 'rogues', label: 'Rogues' },
  { id: 'rammers', label: 'Rammers' }, { id: 'terrestrials', label: 'Terrestrials' }, { id: 'celestials', label: 'Celestials' }, { id: 'eternals', label: 'Eternals' },
] as const);

export interface BossPlayRules {
  speed?: Partial<Record<BossFamily, number>>;
  tiers?: Partial<Record<BossFamily, number>>;
  noLegionary?: boolean;
  noGrowth?: boolean;
}

export interface BossReturnRules { minutes: number; low: number; high: number; level: number; }
export const BOSS_RETURN_OF_HIS: Readonly<BossReturnRules> = Object.freeze({ minutes: 5, low: 5, high: 30, level: 100 });
export const BOSS_RETURN_MINUTES_MAX = 60, BOSS_RETURN_LEVEL_MAX = 1000;
export function bossReturnStrength(r: BossReturnRules, level: number): number { return Math.max(0, Math.min(1, level / Math.max(1, r.level))); }
export function bossReturnChance(r: BossReturnRules, level: number): number { return r.low + (r.high - r.low) * bossReturnStrength(r, level); }
export function bossReturnFamily(r: BossReturnRules, level: number, u: number): BossFamily {
  const l = BOSS_FAMILIES.filter(f => f.id !== 'rammers'), reach = 1 + Math.floor(bossReturnStrength(r, level) * (l.length - 1) + 1e-9);
  return l[Math.min(reach - 1, Math.floor(u * reach))].id;
}

export type BossKind = 'sentry' | 'sentinel' | 'elite' | 'legionary';
export const BOSS_KINDS: readonly { readonly id: BossKind; readonly label: string }[] = Object.freeze([
  { id: 'sentry', label: 'Sentries' }, { id: 'sentinel', label: 'Sentinels' }, { id: 'elite', label: 'Elites And Deltas' }, { id: 'legionary', label: 'Legionaries' },
] as const);
export function bossKindWord(family: BossFamily, v: unknown): BossKind | '' { return family !== 'elites' ? '' : BOSS_KINDS.find(k => k.id === v)?.id ?? 'elite'; }

export function bossCardWord(b: { category?: unknown; kind?: unknown }): string {
  const f = BOSS_FAMILIES.find(x => x.id === b.category);
  if (!f) return 'Random Bosses';
  const k = bossKindWord(f.id, b.kind);
  return 'Random ' + (k === '' || k === 'elite' ? f.label : BOSS_KINDS.find(x => x.id === k)!.label);
}

export function bossFamilyWord(v: unknown): BossFamily | undefined { return BOSS_FAMILIES.find(f => f.id === v)?.id; }

export const BOSS_SPEED_MAX = 300, BOSS_TIER_LEVELS_MAX = 50;

export const PLAYERS_FASTER_MAX = 300, PLAYERS_FASTER_OF_HIS = 30;

export const BOSS_SPEED_OF_HIS: Readonly<Partial<Record<BossFamily, number>>> = Object.freeze({ elites: 70, mysticals: 100, nesters: 60, rogues: 60 });

export const BOSS_TIERS_START: Readonly<Partial<Record<BossFamily, number>>> = Object.freeze({ elites: 7, mysticals: 8, nesters: 8, rogues: 9, terrestrials: 8, celestials: 8, eternals: 2 });

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
function cleanNumbers(v: unknown, max: number): Partial<Record<BossFamily, number>> | undefined {
  if (!isObj(v)) return undefined;
  const out: Partial<Record<BossFamily, number>> = {};
  let any = false;
  for (const f of BOSS_FAMILIES) {
    const n = Object.prototype.hasOwnProperty.call(v, f.id) ? v[f.id] : undefined;
    if (typeof n !== 'number' || !Number.isFinite(n)) continue;
    const k = Math.max(0, Math.min(max, Math.round(n)));
    if (k === 0) continue;
    out[f.id] = k; any = true;
  }
  return any ? out : undefined;
}
export function cleanBossReturn(v: unknown): BossReturnRules | undefined {
  if (!isObj(v)) return undefined;
  const n = (k: keyof BossReturnRules, lo: number, hi: number): number => { const x = v[k]; return typeof x === 'number' && Number.isFinite(x) ? Math.max(lo, Math.min(hi, Math.round(x))) : BOSS_RETURN_OF_HIS[k]; };
  return { minutes: n('minutes', 1, BOSS_RETURN_MINUTES_MAX), low: n('low', 0, 100), high: n('high', 0, 100), level: n('level', 1, BOSS_RETURN_LEVEL_MAX) };
}
export function cleanBossPlay(v: unknown): BossPlayRules | undefined {
  if (!isObj(v)) return undefined;
  const out: BossPlayRules = {};
  const s = cleanNumbers(v.speed, BOSS_SPEED_MAX), t = cleanNumbers(v.tiers, BOSS_TIER_LEVELS_MAX);
  if (s) out.speed = s;
  if (t) out.tiers = t;
  if (v.noLegionary === true) out.noLegionary = true;
  if (v.noGrowth === true) out.noGrowth = true;
  return out;
}

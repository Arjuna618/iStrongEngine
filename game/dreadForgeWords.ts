import type { BossFamily } from './bossPlayWords';

export const BECOME_DREADS = 'oldDreads';
export type BecomeWord = BossFamily | typeof BECOME_DREADS;

export const DREAD_FORGE_PRESET = 'dread-forge', DREAD_FORGE_KEY = 'growth-arms-' + DREAD_FORGE_PRESET;
export const DREAD_FORGE_NAME = 'Dreadnoughts Forge', DREAD_FORGE_SLOT = 4;

export interface DreadPlayRules { first: number; every: number }
export const DREAD_PLAY_OF_HIS: Readonly<DreadPlayRules> = Object.freeze({ first: 40, every: 10 });
export const DREAD_FIRST_MAX = 1000, DREAD_EVERY_MAX = 100;
export function cleanDreadPlay(v: unknown): DreadPlayRules | undefined {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return undefined;
  const o = v as Record<string, unknown>;
  const n = (k: keyof DreadPlayRules, lo: number, hi: number): number => { const x = o[k]; return typeof x === 'number' && Number.isFinite(x) ? Math.max(lo, Math.min(hi, Math.round(x))) : DREAD_PLAY_OF_HIS[k]; };
  return { first: n('first', 0, DREAD_FIRST_MAX), every: n('every', 0, DREAD_EVERY_MAX) };
}
export function dreadStepLevel(r: DreadPlayRules | undefined, rank: number): number { return r === undefined || !(rank > 0) ? 0 : r.first + r.every * rank; }

export type PortalWho = 'normal';
export const PORTAL_WHO: readonly { readonly id: PortalWho; readonly label: string }[] = Object.freeze([{ id: 'normal', label: 'Only Normal Tanks' }] as const);
export const ADMITS_ALL = 0, ADMITS_NORMAL = 1;
export function portalWhoWord(v: unknown): PortalWho | undefined { return PORTAL_WHO.find(w => w.id === v)?.id; }
export function admitsOf(v: unknown): number { return portalWhoWord(v) === 'normal' ? ADMITS_NORMAL : ADMITS_ALL; }
export const BODY_NORMAL = 0, BODY_DREAD = 1, BODY_BOSS = 2;
export function portalAdmits(admits: number, body: number): boolean { return admits === ADMITS_ALL || body === BODY_NORMAL; }

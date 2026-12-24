import { bossRealmFamily, bossRealmForm, bossRealmStep } from './istrong/realmBosses';
import { REALM_BOSS_HEAD } from './istrong/realmPages';
import type { StatShares } from './statShares';
import { BOSS_FAMILIES, BOSS_SPEED_MAX, BOSS_TIER_LEVELS_MAX, type BossFamily, type BossPlayRules } from './bossPlayWords';

const ARRAS_BOSSES: Readonly<Record<BossFamily, readonly string[]>> = {
  elites: ['menu_sentries', 'menu_elites', 'menu_deltas'], mysticals: ['menu_mysticals'], nesters: ['menu_nesters'], rogues: ['menu_rogues'],
  rammers: ['menu_rammers'], terrestrials: ['menu_terrestrials'], celestials: ['menu_celestials'], eternals: ['menu_eternals'],
};
export function bossFamilyOf(key: string, pageOf: (page: string) => readonly string[]): BossFamily | '' {
  if (!key) return '';
  if (key.startsWith(REALM_BOSS_HEAD)) return bossRealmFamily(key) as BossFamily | '';
  for (const f of BOSS_FAMILIES) for (const p of ARRAS_BOSSES[f.id]) if (pageOf(p).indexOf(key) >= 0) return f.id;
  return '';
}

export function bossSpeedOf(r: BossPlayRules | null | undefined, family: BossFamily | ''): number {
  const p = family === '' ? undefined : r?.speed?.[family];
  return typeof p === 'number' && Number.isFinite(p) ? 1 + Math.max(0, Math.min(BOSS_SPEED_MAX, p)) / 100 : 1;
}

export const MADE_BOSS_SHARES: Readonly<Partial<Record<BossFamily, StatShares>>> = Object.freeze({ nesters: { maxHealth: 133, bodyDamage: 133, bulletDamage: 133 } });

export function isLegionaryKey(key: string): boolean {
  if (key === 'legionaryCrasher') return true;
  if (!key.startsWith(REALM_BOSS_HEAD)) return false;
  const f = bossRealmForm(key);
  return !!f && (f.form === 'g' || f.form === 'own');
}

export function isSentryKey(key: string): boolean {
  if (!key.startsWith(REALM_BOSS_HEAD)) return false;
  const f = bossRealmForm(key);
  return !!f && f.code === 'E' && f.form === 's';
}
export function isEliteKey(key: string): boolean {
  if (!key.startsWith(REALM_BOSS_HEAD)) return false;
  const f = bossRealmForm(key);
  return !!f && f.code === 'E' && f.form === 'e';
}
export function firstElitesOf(roots: readonly string[], listOf: (key: string) => readonly string[]): string[] {
  const out: string[] = [];
  for (const r of roots) if (isSentryKey(r)) for (const u of listOf(r)) if (isEliteKey(u) && out.indexOf(u) < 0) out.push(u);
  return out;
}

export function bossCardLevel(r: BossPlayRules | null | undefined, card: string): number {
  if (!r || !card.startsWith(REALM_BOSS_HEAD)) return 0;
  const fam = bossRealmFamily(card) as BossFamily | '';
  const each = fam === '' ? undefined : r.tiers?.[fam];
  if (typeof each !== 'number' || !Number.isFinite(each) || each <= 0) return 0;
  const free = fam === 'elites' && bossRealmForm(card)?.code === 'E' ? 1 : 0;
  return Math.max(0, bossRealmStep(card) - free) * Math.min(BOSS_TIER_LEVELS_MAX, each);
}
export function bossCardOpen(r: BossPlayRules | null | undefined, card: string, level: number): boolean {
  if (!r) return true;
  if (r.noLegionary === true && isLegionaryKey(card)) return false;
  return level >= bossCardLevel(r, card);
}

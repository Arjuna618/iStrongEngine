import { BOOK_TREES } from '../evolutionTrees.generated';
import type { IstrongTreeData } from './istrongTrees.generated';
import { bossRealmFamilies } from './realmBosses';
import { REALM_TABLE } from './realmTableNow';
import { SMALL_FIX } from '../smallFixSwitch';
export const REALM_PAGE_HEAD = 'is-';
export const REALM_TANK_HEAD = 'ir~';

const _driveAuto = new Set<string>();
for (const t of REALM_TABLE.tanks) {
  let flags = 0;
  for (const a of t[3]) if (a >= 0) flags |= REALM_TABLE.atoms[a][8];
  if ((flags & 5) === 5) _driveAuto.add(t[0]);
}
export const realmDriveAuto = (file: string): boolean => _driveAuto.has(file);

function arPage(): IstrongTreeData | null {
  const ar = BOOK_TREES.find((t) => t.page === 'arms-race');
  if (!ar) return null;
  const fileOfKey = new Map<string, string>();
  for (const [i, f] of ar.files) fileOfKey.set(ar.keys[i], f);
  const files: [number, string][] = [];
  const known = new Set(REALM_TABLE.tanks.map((t) => t[0])), at: number[] = [], keys: string[] = [];
  for (const k of ar.keys) { const f = fileOfKey.get(k) ?? k; if (!known.has(f)) { at.push(-1); continue; } at.push(keys.length); files.push([keys.length, f]); keys.push(REALM_PAGE_HEAD + f); }
  const root = at[ar.root], mine = ar.lists.filter((l) => at[l[0]] >= 0).map((l) => [at[l[0]], l[1], ...l.slice(2).map((j) => at[j]).filter((j) => j >= 0)]);
  const out = (i: number): boolean => _driveAuto.has(keys[i].slice(REALM_PAGE_HEAD.length));
  const kept = mine.map((l) => { const n = [l[0], l[1]]; for (let j = 2; j < l.length; j++) if (!out(l[j])) n.push(l[j]); return n; });
  const reach = new Set<number>([root]);
  for (let grew = true; grew;) {
    grew = false;
    for (const l of kept) if (reach.has(l[0])) for (let j = 2; j < l.length; j++) if (!reach.has(l[j])) { reach.add(l[j]); grew = true; }
  }
  const lists = kept.filter((l) => reach.has(l[0]) && l.length > 2);
  return { page: 'istrong-arms-race', root, menu: 'menu_istrong', label: 'Arms Race', own: keys.length, keys, files, lists };
}

export const REALM_BOSSES_ROOT = 'menu_istrongBosses';
export const REALM_BOSS_CARD_HEAD = 'menu_irb_';
export const REALM_BOSS_HEAD = 'rb~';

export const REALM_MENU_CARDS: readonly (readonly [string, string])[] = bossRealmFamilies().map((f) => [REALM_BOSS_CARD_HEAD + f.family, f.label] as const);

function bossPage(): IstrongTreeData | null {
  if (REALM_MENU_CARDS.length === 0) return null;
  const keys = [REALM_BOSSES_ROOT, ...REALM_MENU_CARDS.map((c) => c[0])];
  const list = [0, 1];
  for (let i = 1; i < keys.length; i++) list.push(i);
  return { page: 'istrong-bosses', root: 0, menu: 'menu_istrong', label: 'Bosses', own: keys.length, keys, files: [], lists: [list] };
}

export const REALM_DREADS_ROOT = 'menu_istrongDreads';
export const REALM_OLD_DREADS = 'menu_istrongOldDreads';
function dreadPage(): IstrongTreeData | null {
  if (SMALL_FIX.R1331 === 0) return null;
  return { page: 'istrong-dreads', root: 0, menu: 'menu_istrong', label: 'Dreadnoughts', own: 2, keys: [REALM_DREADS_ROOT, REALM_OLD_DREADS], files: [], lists: [[0, 1, 1]] };
}

export const REALM_TREES: readonly IstrongTreeData[] = (() => { const out: IstrongTreeData[] = []; const a = arPage(); if (a) out.push(a); const b = bossPage(); if (b) out.push(b); const d = dreadPage(); if (d) out.push(d); return out; })();

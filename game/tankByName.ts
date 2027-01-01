import type { LibraryItem } from '../types';
import { SMALL_FIX } from './smallFixSwitch';
import * as TREE_DATA from './evolutionTrees.generated';

export const TANK_NAMES: { OLD_FIRST: number } = { OLD_FIRST: 1 };

export function isCardKeyItem(item: LibraryItem): boolean {
  const id = item.id;
  if (!id) return false;
  const s = id.lastIndexOf('/'), d = id.lastIndexOf('.');
  if (s < 0 || d - s - 1 !== 16) return false;
  for (let i = s + 1; i < d; i++) {
    const c = id.charCodeAt(i);
    if (!((c >= 48 && c <= 57) || (c >= 97 && c <= 102))) return false;
  }
  return true;
}

const _oldNames: ReadonlyMap<string, string> = new Map((TREE_DATA as unknown as { TANK_OLD_NAMES?: readonly (readonly [string, string])[] }).TANK_OLD_NAMES ?? []);

function findByOldName(lib: LibraryItem[], name: string, tanksOnly: boolean): LibraryItem | null {
  const key = _oldNames.get(name);
  return key === undefined ? null : findByFileKey(lib, key, tanksOnly);
}

export function findByShownName(lib: LibraryItem[] | null | undefined, name: string, tanksOnly: boolean): LibraryItem | null {
  if (!lib) return null;
  let card: LibraryItem | null = null;
  for (let i = 0; i < lib.length; i++) {
    const it = lib[i];
    if (it.name !== name) continue;
    if (tanksOnly && it.fileData.type !== 'Tank') continue;
    if (TANK_NAMES.OLD_FIRST === 0 || !isCardKeyItem(it)) return it;
    if (card === null) card = it;
  }
  return card ?? findByOldName(lib, name, tanksOnly);
}

let _realmFind: ((word: string) => LibraryItem | null) | null = null;
export function setRealmFinder(f: ((word: string) => LibraryItem | null) | null): void { _realmFind = f; }

export function findTankByNameOrKey(lib: LibraryItem[] | null | undefined, word: string): LibraryItem | null {
  if (!lib) return null;
  if (SMALL_FIX.R1075 !== 0 && word.startsWith(FILE_ID_HEAD)) return findByFileId(lib, word, true);
  if (_realmFind !== null && word.indexOf('~') > 0) { const r = _realmFind(word); if (r !== null) return r; }
  let card: LibraryItem | null = null;
  const inPath = '/' + word + '.';
  for (let i = 0; i < lib.length; i++) {
    const it = lib[i];
    if (it.fileData.type !== 'Tank') continue;
    if (it.name === word) {
      if (TANK_NAMES.OLD_FIRST === 0 || !isCardKeyItem(it)) return it;
      if (card === null) card = it;
      continue;
    }
    if (it.id.indexOf(inPath) !== -1) return it;
  }
  return card ?? findByOldName(lib, word, true);
}

export const FILE_ID_HEAD = 'file:';
function findByFileId(lib: LibraryItem[], word: string, tanksOnly: boolean): LibraryItem | null {
  const id = word.slice(FILE_ID_HEAD.length);
  for (let i = 0; i < lib.length; i++) { const it = lib[i]; if (it.id === id && (!tanksOnly || it.fileData.type === 'Tank')) return it; }
  return null;
}

export function fileKeyOf(item: LibraryItem): string {
  const id = item.id;
  if (!id || !id.endsWith('.json')) return '';
  const s = id.lastIndexOf('/');
  return s < 0 ? '' : id.slice(s + 1, id.length - 5);
}

function findByFileKey(lib: LibraryItem[], key: string, tanksOnly: boolean): LibraryItem | null {
  if (key === '') return null;
  const inPath = '/' + key + '.json';
  for (let i = 0; i < lib.length; i++) {
    const it = lib[i];
    if (tanksOnly && it.fileData.type !== 'Tank') continue;
    if (it.id.endsWith(inPath)) return it;
  }
  return null;
}

export function pickWordOf(lib: LibraryItem[] | null | undefined, item: LibraryItem, tanksOnly: boolean): string {
  if (SMALL_FIX.BH09 === 0 || !lib) return item.name;
  if (findByShownName(lib, item.name, tanksOnly) === item) return item.name;
  const k = fileKeyOf(item);
  if (k !== '' && findByShownName(lib, k, tanksOnly) === null) return k;
  return SMALL_FIX.R1075 !== 0 ? FILE_ID_HEAD + item.id : item.name;
}

export function pickBarrelWordOf(lib: LibraryItem[] | null | undefined, item: LibraryItem): string {
  if (SMALL_FIX.BH09 === 0 || !lib) return item.name;
  if (findTankByNameOrKey(lib, item.name) === item) return item.name;
  const k = fileKeyOf(item);
  if (k !== '' && findTankByNameOrKey(lib, k) === item) return k;
  return SMALL_FIX.R1075 !== 0 ? FILE_ID_HEAD + item.id : item.name;
}

export function findByShownNameOrFileKey(lib: LibraryItem[] | null | undefined, word: string, tanksOnly: boolean): LibraryItem | null {
  if (SMALL_FIX.R1075 !== 0 && lib && word.startsWith(FILE_ID_HEAD)) return findByFileId(lib, word, tanksOnly);
  const byName = findByShownName(lib, word, tanksOnly);
  if (byName !== null || SMALL_FIX.BH09 === 0 || !lib) return byName;
  return findByFileKey(lib, word, tanksOnly);
}

export function toggledWords(lib: LibraryItem[] | null | undefined, picked: ReadonlySet<string>, word: string): Set<string> {
  const next = new Set(picked), it = findByShownNameOrFileKey(lib, word, false);
  let out = next.delete(word);
  if (it) for (const w of picked) if (findByShownNameOrFileKey(lib, w, false) === it) { next.delete(w); out = true; }
  if (!out) next.add(word);
  return next;
}

export function wordsOfFileInto(lib: LibraryItem[] | null | undefined, item: LibraryItem, tanksOnly: boolean, keyMap: ReadonlyMap<string, LibraryItem> | null, into: Set<string>): void {
  if (findByShownName(lib, item.name, tanksOnly) === item) into.add(item.name);
  const k = fileKeyOf(item);
  const other = k !== '' && keyMap !== null ? keyMap.get(k) : undefined;
  if (k !== '' && (other === undefined || other.id === item.id)) into.add(k);
  if (SMALL_FIX.R1075 !== 0) into.add(FILE_ID_HEAD + item.id);
}

export function shownNameOfWord(lib: LibraryItem[] | null | undefined, word: string, tanksOnly: boolean): string {
  if (SMALL_FIX.BH09 === 0) return word;
  const it = findByShownNameOrFileKey(lib, word, tanksOnly);
  return it ? it.name : word;
}

export interface RealmDislikes {
  names: readonly string[];
  baseNames: readonly string[];
  donors: readonly string[];
  steps: readonly string[];
  pairs: readonly (readonly [string, string])[];
  roundSegs: readonly string[];
}

export const REALM_DISLIKES: RealmDislikes = {
  names: [],
  baseNames: [],
  donors: ['cassowary'],
  steps: [],
  pairs: [],
  roundSegs: [],
};

const _words = new Map<string, readonly string[]>();
export function dislikeWords(name: string): readonly string[] {
  let w = _words.get(name);
  if (!w) { w = name.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean); if (_words.size > 50000) _words.clear(); _words.set(name, w); }
  return w;
}
export function dislikeHits(patterns: readonly string[], name: string): boolean {
  if (patterns.length === 0) return false;
  const have = dislikeWords(name);
  for (const p of patterns) {
    const need = dislikeWords(p);
    if (need.length && need.every((x) => have.indexOf(x) >= 0)) return true;
  }
  return false;
}

import { plainName } from '../../../utils/plainName';
import { asWritten, bits, far, letters, type Word } from './clean';
import { S, known, weightOf } from './match';

export interface Said { i: number; n: number; who: number; word: number; good: number }

const LEET: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't' };
const unleet = (w: string): string => w.replace(/\d/g, (d) => LEET[d] ?? d);
const squeeze = (w: string): string => w.replace(/(.)\1+/g, '$1');

export interface Name { full: string; letters: string; other: string; atoms: number; joins: { from: number; j: string; one: string; has: number }[]; leets: string[] }

export function nameOf(name: string): Name {
  const atoms: string[] = [], runs: string[] = [];
  let a = '', r = '', last = 0;
  const cut = (all: boolean): void => { if (a !== '') atoms.push(a); a = ''; if (all) { if (r !== '') runs.push(r); r = ''; last = 0; } };
  for (const ch of name.length > 60 ? name.slice(0, 60) : name) {
    const c = ch.charCodeAt(0), small = c >= 97 && c <= 122, p = c < 128 ? (small || (c >= 48 && c <= 57) ? ch : c >= 65 && c <= 90 ? String.fromCharCode(c + 32) : '') : plainName(ch);
    if (p === '') { if (c < 128 || !/[\p{M}\u200b-\u200d\u2060\ufe00-\ufe0f\ufeff]/u.test(ch)) cut(true); continue; }
    const k = p >= '0' && p <= '9' ? 3 : small || ch === ch.toLowerCase() ? 1 : 2;
    if ((last === 1 && k === 2) || (last === 3) !== (k === 3)) cut(false);
    a += p; r += p; last = k;
  }
  cut(true);
  if (atoms[0] === 'dr') atoms.push('doctor');
  const full = runs.join('');
  for (const b of [...runs]) { const x = /^x{2,}([a-z].{2,}?)x{2,}$/.exec(b); if (x !== null) { atoms.push(x[1]); runs.push(x[1]); } }
  const joins: Name['joins'] = [];
  for (let i = 0; i < atoms.length; i++) { let j = ''; for (let k = i; k < atoms.length && k < i + 8; k++) { j += atoms[k]; if (j.length > 1) joins.push({ from: i, j, one: squeeze(j), has: letters(j) }); } }
  return { full, other: /[^\x00-\x7f]/.test(name) ? asWritten(name) : '', letters: atoms.filter((w) => w > '9' || w.length > 3).join(''), atoms: atoms.length, joins, leets: runs.filter((w) => /\d/.test(w) && /[a-z]/.test(w)).map(unleet) };
}

function fits(t: string, s: string, has: number, n: Name): number {
  if (t === n.full || t === n.other) return 6;
  if (t.length > 2 && t > '~' && n.other.startsWith(t)) return 3.5;
  if (t.length > 1 && t === n.letters) return 5.5;
  let best = 0, done = -1;
  for (const { from, j, one, has: h } of n.joins) {
    if (from === done) continue;
    if (t === j) { best = Math.max(best, 5); done = from; continue; }
    if (j.length > 2 && s === one) best = Math.max(best, 4);
    const starts = t.length > 2 && j.startsWith(t);
    if (starts) best = Math.max(best, t.length > 3 || j.length < 7 ? 3.5 : 3);
    if (t === j + 's' && known(j) !== undefined) continue;
    if (j.length > 2 && t.length - j.length < 3 && t.length > 3 && j > '9' && t.startsWith(j)) best = Math.max(best, 1.6);
    if (j.length > 4 && t.length > 3 && Math.abs(t.length - j.length) < 2 && bits(h ^ has) < 3) { const d = far(t, j); if (d < 1.1) best = Math.max(best, 2.5 - 0.3 * d); }
  }
  for (const l of n.leets) if (l === t || l === unleet(t)) best = Math.max(best, 4.5); else if (t.length > 2 && l.startsWith(t)) best = Math.max(best, 3);
  return best;
}

export const isCalled = (w: string, P: readonly Name[]): boolean => w.length > 2 && P.some((n) => fits(w, squeeze(w), letters(w), n) >= 3);

const CALLS = new Set('hey hi hello yo ok pls please wait no and so but sup oi bro dude man listen thanks thx sorry bye'.split(' '));
const LAST = new Set('here me us friends friend peace team truce now back doing there old go up off today name you u alone from'.split(' '));

export function farName(text: string, names: readonly string[], means: (w: string) => boolean): { who: number; rest: string; him: string } | null {
  const T = [...text.matchAll(/[\p{L}\p{N}\p{M}]+/gu)];
  let P: Name[] | null = null;
  for (let i = 0; i < T.length; i++) {
    const w = T[i][0], at = T[i].index!, t = plainName(w);
    if (t.length < 3 || known(t) !== undefined || means(t)) continue;
    P ??= names.map(nameOf);
    const s = squeeze(t), has = letters(t);
    let who = -1, g = 3.4;
    for (let k = 0; k < P.length; k++) { const f = fits(t, s, has, P[k]); if (f > g) { g = f; who = k; } }
    if (who < 0) continue;
    const L = T.map((x) => x[0].toLowerCase()), front = L.slice(0, i), end = i === L.length - 1 && i > 0;
    const to = end ? CALLS.has(L[i - 1]) || LAST.has(L[i - 1]) : front.every((x) => CALLS.has(x));
    return { who, rest: to ? (end ? front : L.slice(i + 1)).join(' ') : '', him: text.slice(0, at) + 'him' + text.slice(at + w.length) };
  }
  return null;
}

export function unnamed(text: string, names: readonly string[]): string {
  if (names.length === 0) return text;
  const P = names.map(nameOf);
  let out = '', was = false, gap = '';
  for (const t of text.match(/[\p{L}\p{N}\p{M}]+|[^\p{L}\p{N}\p{M}]+/gu) ?? []) {
    if (!/[\p{L}\p{N}]/u.test(t)) { gap = t; continue; }
    const is = isCalled(plainName(t), P);
    out += is && was ? '' : gap + (is ? 'bob' : t);
    was = is; gap = '';
  }
  return out + gap;
}

export function findNames(W: readonly Word[], P: readonly Name[], asked: boolean): Said[] {
  const out: Said[] = [];
  if (P.length === 0) return out;
  for (let i = 0; i < W.length; i++) {
    let best: Said | null = null, t = '';
    for (let n = 1; n <= 4 && i + n <= W.length && W[i + n - 1].raw !== ''; n++) {
      t += W[i + n - 1].raw;
      if (t.length < 2 && !W[i].at && W[i].t !== S.UNK && W[i].t !== S.FOREIGN) continue;
      const s = squeeze(t), has = letters(t);
      for (let k = 0; k < P.length; k++) {
        let g = fits(t, s, has, P[k]);
        if (g === 0) continue;
        const own = W.slice(i, i + n).map((x) => (known(x.raw) === undefined ? 0 : weightOf(x.raw) >= 1.5 ? 2 : 1)), w = own.includes(0) ? 0 : Math.max(...own);
        if (w > 0 && g < (asked ? 3 : 4)) continue;
        if (n > 1 && g < 5 && !(g >= (own.includes(2) ? 3.5 : 2) && P[k].atoms > 1)) continue;
        if (t.length < 3 && g < 5) continue;
        g += n > 1 ? 1.5 : 0;
        if (best === null || g > best.good) best = { i, n, who: k, word: w, good: g };
      }
    }
    if (best !== null) { out.push(best); i += best.n - 1; }
  }
  return out;
}

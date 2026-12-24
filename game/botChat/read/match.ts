import { MACROS } from './rules';
import { COMMON, FOREIGN, FORMS, GROUPS, VERBS } from './words';

export const S = { SEP: '!', Q: '"', NUM: '#', UNK: '~', FOREIGN: '%', GONE: '\x01' } as const;
export const NAME0 = 0xe000;
const NAME1 = NAME0 + 0x3ff, WORD0 = 0x100, NAMES = `${String.fromCharCode(NAME0)}-${String.fromCharCode(NAME1)}`;
export const isName = (c: number): boolean => c >= NAME0 && c <= NAME1;

const ids = new Map<string, string>(), wordsBy: string[] = [];
function signOf(w: string): string {
  let s = ids.get(w);
  if (s === undefined) { s = String.fromCharCode(WORD0 + wordsBy.length); wordsBy.push(w); ids.set(w, s); }
  return s;
}
export function wordOf(c: number): string {
  if (c >= WORD0 && c - WORD0 < wordsBy.length) return wordsBy[c - WORD0];
  return isName(c) ? '@' + (c - NAME0) : String.fromCharCode(c);
}

const forms = new Map<string, string>(), foreign = new Set<string>(), weight = new Map<string, number>(), groups = new Map<string, Set<string>>();

export const known = (w: string): string | undefined => forms.get(w);
export const sign = (w: string): string => ids.get(w) ?? S.UNK;
export function eachOwn(f: (w: string) => void): void { for (const [w, k] of weight) if (k === 2) f(w); }
export const isForeign = (w: string): boolean => foreign.has(w);
export const weightOf = (w: string): number => weight.get(w) ?? 0;
export function inGroup(c: number, g: string): boolean { return groups.get(g)!.has(String.fromCharCode(c)); }

function inflect(b: string, twice: boolean): [string, string, string] {
  const e = b.endsWith('e') && !b.endsWith('ee'), y = /[^aeiou]y$/.test(b), last = twice ? b[b.length - 1] : '';
  return [(e ? b.slice(0, -1) : b + last) + 'ing', e ? b + 'd' : y ? b.slice(0, -1) + 'ied' : b + last + 'ed', /(s|sh|ch|x|z|o)$/.test(b) ? b + 'es' : y ? b.slice(0, -1) + 'ies' : b + 's'];
}

function groupOf(g: string): Set<string> { let s = groups.get(g); if (s === undefined) { s = new Set(); groups.set(g, s); } return s; }
const lines = (t: string): string[] => t.split('\n').filter((l) => l !== '');

let soft = false;
function own(w: string, g?: string): string {
  const s = signOf(w);
  if (!forms.has(w)) forms.set(w, s);
  if (!soft) weight.set(w, 2); else if (!weight.has(w)) weight.set(w, 1.5);
  if (g !== undefined) groupOf(g).add(s);
  return s;
}

function makeWords(): void {
  for (const l of lines(VERBS)) {
    const [g, ...vs] = l.split(' ');
    for (const v of vs) {
      const [b, ...past] = v.split('/'), twice = b.endsWith('*'), base = twice ? b.slice(0, -1) : b, [ing, ed, s] = inflect(base, twice);
      own(base, g); own(s, g + 'S'); own(ing, g + 'G');
      if (!forms.has(ing.slice(0, -1))) forms.set(ing.slice(0, -1), signOf(ing));
      for (const p of past.length > 0 ? past : [ed]) own(p, g + 'D');
    }
  }
  const G = lines(GROUPS).map((l) => l.split(' '));
  for (const [g, ...ws] of G) for (const w of ws) if (w[0] !== '+') own(w, g);
  for (let i = 0; i < 3; i++) for (const [g, ...ws] of G) for (const w of ws) if (w[0] === '+') for (const s of groupOf(w.slice(1))) groupOf(g).add(s);
  for (const w of COMMON.split(/\s+/)) if (!forms.has(w)) { forms.set(w, signOf(w)); weight.set(w, 1); }
  for (const l of lines(FORMS)) {
    const at = l.indexOf('|'), s = l.slice(0, at).split(' ').map((w) => own(w)).join('');
    for (const x of l.slice(at + 1).split(' ')) { const w = x.replace('*', ''); forms.set(w, s); if (w !== x) weight.set(w, 2); else if (!weight.has(w)) weight.set(w, 1.5); }
  }
  for (const w of FOREIGN.split(/\s+/)) foreign.add(w);
  for (const [w, s] of forms) if (s.length === 1 && w.length > 4 && w.endsWith('ing') && !/th|spr|str|mor|ann|bor|emb|sett|out|disg|dur|stunn|inter|amaz/.test(w)) groupOf('INGS').add(s);
}

const TOKEN = /\{\d*,?\d*\}|[A-Z][A-Z0-9]*|[a-z0-9]+|\(!|[^\s]/g;
const ANY = `[^${S.SEP}${S.Q}${S.GONE}]`, FIXED: Record<string, string> = { '(!': '(?!', '(': '(?:', '.': ANY, ',': S.SEP, SEP: S.SEP, $: `[${S.SEP}${S.Q}]*$`, ';': `(?=[${S.SEP}${S.Q}]|$)`, Q: S.Q, NUM: S.NUM, UNK: S.UNK, FOREIGN: S.FOREIGN, NAME: `[${NAMES}]` };
const joined = new Map<string, string>();
function set(t: string): string {
  let s = joined.get(t);
  if (s !== undefined) return s;
  if (/^[a-z0-9]/.test(t)) { s = own(t); if (soft) return s; }
  else if (!/^[A-Z]/.test(t) || t === 'NAME') s = '';
  else if (FIXED[t] !== undefined) s = FIXED[t];
  else {
    const g = groups.get(t);
    if (g === undefined) throw new Error(`the reader's rules name a group nobody made: ${t}`);
    s = [...g].join('');
  }
  joined.set(t, s);
  return s;
}
const NAMED = new Set(['HIMO', 'OBJ', 'TAIL']);
const SHORT = new RegExp(`\\b(?:${Object.keys(MACROS).join('|')})\\b`, 'g'), tokens = (l: string): string[] => l.replace(SHORT, (g) => MACROS[g]).match(TOKEN) ?? [];
function stretches(s: string): string {
  const C = [...s].sort();
  let o = '';
  for (let i = 0, j = 0; i < C.length; i = j + 1) { for (j = i; j + 1 < C.length && C[j + 1].charCodeAt(0) === C[j].charCodeAt(0) + 1;) j++; o += j - i > 1 ? `${C[i]}-${C[j]}` : C.slice(i, j + 1).join(''); }
  return o;
}
function pieceOf(t: string): string {
  if (t === '_') return `[${stretches(set('GLUE'))}]*`;
  if (t === '<') return `^[${stretches(set('OPEN'))}${NAMES}${S.SEP}]*`;
  if (t === '>') return `[${stretches(set('CLOSE'))}${NAMES}${S.SEP}${S.Q}]*$`;
  if (!/^[A-Za-z0-9]/.test(t)) return t;
  const s = set(t);
  return s.length === 1 ? s : `[${stretches(s)}${NAMED.has(t) ? NAMES : ''}${t === 'TAIL' ? S.SEP : ''}]`;
}
const pieces = new Map<string, string>(Object.entries(FIXED));
function piece(t: string): string {
  let p = pieces.get(t);
  if (p === undefined) pieces.set(t, p = pieceOf(t));
  return p;
}
const often = new Map<string, number>();
function oftenOf(s: string): number {
  let w = often.get(s);
  if (w === undefined) { const common = groups.get('COMMON')!; w = s.length; for (const c of s) if (common.has(c)) w += 40; often.set(s, w); }
  return w;
}
function needOf(T: readonly string[], from: number): { need: string | null; w: number; to: number } {
  let all: string | null = '', allW = 0, best: string | null = null, bestW = 0, i = from;
  for (; i < T.length && T[i] !== ')'; i++) {
    const t = T[i];
    if (t === '|') { all = all === null || best === null ? null : all + best; allW += bestW; best = null; continue; }
    let n: string | null = null, w = 0;
    if (t === '(' || t === '(!') { const r = needOf(T, i + 1); i = r.to; if (t === '(') { n = r.need; w = r.w; } } else if (!NAMED.has(t)) { const s = set(t); if (s !== '') { n = s; w = oftenOf(s); } }
    const q = T[i + 1];
    if (n !== null && q !== '?' && q !== '*' && !(q !== undefined && q.startsWith('{0')) && (best === null || w < bestW)) { best = n; bestW = w; }
  }
  return { need: all === null || best === null ? null : all + best, w: allW + bestW, to: i };
}

export interface Pattern { src: string; re: RegExp | null }
export interface Rule extends Pattern { text: string; wish: string; sure: number; follow: boolean; rank: number }
export interface Change extends Pattern { text: string; to: string }

export class Index<R extends Pattern> {
  private by = new Map<number, number[]>();
  private always: number[] = [];
  readonly all: R[] = [];
  add(r: R, text: string): void {
    soft = text.includes('[');
    const n = needOf(tokens(text.replace(/[[\]]/g, ' ')), 0).need, k = this.all.length;
    soft = false;
    this.all.push(r);
    if (n === null) { this.always.push(k); return; }
    for (let i = 0; i < n.length; i++) { const c = n.charCodeAt(i), l = this.by.get(c); if (l === undefined) this.by.set(c, [k]); else if (l[l.length - 1] !== k) l.push(k); }
  }
  of(t: string): number[] {
    const s = new Set(this.always);
    for (let i = 0; i < t.length; i++) { const l = this.by.get(t.charCodeAt(i)); if (l !== undefined) for (const k of l) s.add(k); }
    return [...s].sort((a, b) => a - b);
  }
}
export const source = (l: string): string => tokens(l).map(piece).join('');
function sourceOf(from: string): string {
  const a = from.indexOf('['), b = from.indexOf(']');
  return a < 0 ? `()${source(from)}` : `(${source(from.slice(0, a))})${source(from.slice(a + 1, b))}(?=${source(from.slice(b + 1))})`;
}
export const reOf = (r: Pattern & { text?: string; to?: string }): RegExp => r.re ??= new RegExp(r.src !== '' ? r.src : (r.to === undefined ? source : sourceOf)(r.text!), 'g');

export function changeOf(l: string): Change {
  const [text, to] = l.split('=>'), a = text.indexOf('['), b = text.indexOf(']');
  if (a >= 0) { for (const t of tokens(text.slice(0, a) + text.slice(b + 1))) set(t); soft = true; for (const t of tokens(text.slice(a + 1, b))) set(t); soft = false; }
  return { text, src: '', re: null, to: to.trim() === '' ? '' : to.trim().split(' ').map((w) => w === ',' ? S.SEP : w === 'NUM' ? S.NUM : own(w)).join('') };
}

let made = false;
export function makeTables(): boolean { if (made) return false; made = true; makeWords(); return true; }

export interface Line { t: string; at: number[] }
export function change(l: Line, c: Change): void {
  const re = reOf(c);
  re.lastIndex = 0;
  let m = re.exec(l.t);
  if (m === null) return;
  let t = '', from = 0;
  const at: number[] = [];
  while (m !== null) {
    const s = m.index + m[1].length, e = m.index + m[0].length;
    t += l.t.slice(from, s) + c.to;
    for (let i = from; i < s; i++) at.push(l.at[i]);
    for (let i = 0; i < c.to.length; i++) at.push(l.at[Math.min(s, l.at.length - 1)]);
    from = e;
    if (e === m.index) re.lastIndex++;
    m = re.exec(l.t);
  }
  l.t = t + l.t.slice(from); l.at = at.concat(l.at.slice(from));
}

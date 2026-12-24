import { PRI } from '../rules';
import { BC_TOPICS, topicAt, type BcTopic } from '../topics';
import { nameLike, tankWords } from './facts';
import { featuresOf, wordsOf } from './features';
import { reach } from './file';
import { framed } from './frames';
import { KIN_ROWS } from './kin';
import { FIRST_NAMES, kindOf, named } from './lexicon';
import { miniClasses, miniWord } from './mini';
import { bits as lettersIn, far, letters, realWords } from '../read/clean';
import { RULES_A_LIST } from '../read/types';
import { SCENE_ROWS } from './scenes';

export const SCENE0 = BC_TOPICS.length;
const LIVELY = /^(?:war\.|tm\.w|hi\.(?:gg|bday)|re\.(?:lol|wow|cool))/;
const _scenes: BcTopic[] = [], _at = new Map<string, number>();
export const TWIN: Readonly<Record<string, string>> = { 'hi.hello': 'hello', 'hi.how': 'howareyou', 'hi.doing': 'doing', 'hi.bye': 'cya', 'hi.thanks': 'welcome', 'hi.sorry': 'itsok', 're.lol': 'laugh', 'hi.gg': 'gg', 'us.whyattack': 'why', 'bot.real': 'areyoubot' };
for (const id of Object.keys(TWIN)) _at.set(id, topicAt(TWIN[id]));
for (const row of SCENE_ROWS.split('\n')) {
  const [id, cases, facts] = row.split('|');
  if (id === '' || id === undefined || TWIN[id] !== undefined) continue;
  _at.set(id, SCENE0 + _scenes.length);
  _scenes.push({ id, title: '', group: 'you', when: '', pri: PRI.TALK, mood: 'calm', heat: LIVELY.test(id) ? 1 : 0, min: 40, cases: [...(cases === '' ? [] : cases.split(' ')), 'why', 'more'], facts: (facts === '' ? [] : facts.split(' ')) as BcTopic['facts'], only: true, talk: true });
}
export const topicOf = (ti: number): BcTopic | undefined => (ti < SCENE0 ? BC_TOPICS[ti] : _scenes[ti - SCENE0]);
export const sceneAt = (id: string): number => _at.get(id) ?? topicAt(id);
export const isScene = (ti: number): boolean => ti >= SCENE0;

interface Mind {
  D: number; names: readonly string[]; cls: Int32Array;
  fH: Uint32Array; fS: Float32Array; fV: Int8Array;
  word: Map<string, number>; wS: Float32Array; wV: Int8Array;
  list: readonly string[]; has: Int32Array;
  O: Float32Array; b: Float32Array;
  banks: Map<number, string>;
  asks: Map<number, string>;
  next: string;
  ends: string;
  worth: readonly string[];
  right: ReadonlySet<string>;
  heart: Heart | null;
}
interface Heart { H: Float64Array; C: Uint16Array; names: readonly string[]; T: Int32Array; sets: readonly (readonly number[])[] }
let _mind: Mind | null = null, _asked = 0;
export const WISHES = ['peace', 'team', 'provoke', 'leave', 'keepup', 'help', 'attack', 'come', 'wait', 'stop', 'move'] as const;
const codeOf = (c: string): number => (c.startsWith('do.') ? -2 - WISHES.indexOf(c.slice(3) as (typeof WISHES)[number]) : c === 'none' ? -1 : sceneAt(c));

export const mindReady = (): boolean => _mind !== null;
export const mindComing = (): boolean => _mind === null && _asked === -1;
export const codeFor = (ti: number, wish: string): number => { const k = ti >= 0 ? ti : WISHES.indexOf(wish as (typeof WISHES)[number]); return ti >= 0 ? k : k < 0 ? -1 : -2 - k; };
export const askName = (code: number): string => _mind?.asks.get(code) ?? '';
export const isWord = (w: string): boolean => _mind !== null && _mind.word.has(w);
export const nextText = (): string => _mind?.next ?? '';
export const endsText = (): string => _mind?.ends ?? '';
export function worthOf(rules: readonly number[] | undefined): number {
  if (_mind === null || rules === undefined || rules.length === 0) return 1;
  let best = -1;
  for (const k of rules) { const L = _mind.worth[Math.floor(k / RULES_A_LIST)], c = L === undefined ? NaN : L.charCodeAt(k % RULES_A_LIST); best = Math.max(best, c >= 48 && c <= 57 ? (c - 48) / 9 : 1); }
  return best;
}
export const isRight = (w: string): boolean => (_mind !== null && _mind.right.has(w)) || miniWord(w) || kindOf(w) !== '';
realWords(isRight);
export const sceneText = (ti: number): string | null => (_mind === null ? null : _mind.banks.get(ti) ?? null);

export async function setMind(buf: ArrayBuffer): Promise<void> {
  const n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))) as { v: number; D: number; F: number; W: number; classes: string[]; at: Record<string, [number, number]> };
  if (head.v !== 3) throw new Error('mind.bin: another version');
  const part = (k: string): ArrayBuffer => buf.slice(head.at[k][0], head.at[k][0] + head.at[k][1]);
  const loose = (k: string): Response => new Response(new Blob([part(k)]).stream().pipeThrough(new DecompressionStream('deflate-raw')));
  const z = JSON.parse(await loose('Z').text()) as { words: string; banks: Record<string, string>; asks?: Record<string, string>; next?: string; ends?: string; worth?: string[]; right?: string; names: string; sets: string }, x = new Uint8Array(await loose('X').arrayBuffer());
  const word = new Map<string, number>(), W = z.words.split(' '), banks = new Map<number, string>(), asks = new Map<number, string>();
  for (let i = 0; i < W.length; i++) word.set(W[i], i);
  for (const id of Object.keys(z.banks)) { const ti = _at.get(id); if (ti !== undefined && isScene(ti)) banks.set(ti, z.banks[id]); }
  for (const [id, t] of Object.entries(z.asks ?? {})) { const c = codeOf(id); if (c !== -1) asks.set(c, t); }
  _mind = { D: head.D, names: head.classes, cls: Int32Array.from(head.classes, codeOf), fH: new Uint32Array(part('fH')), fS: new Float32Array(part('fS')), fV: new Int8Array(part('fV')), word, list: W, has: Int32Array.from(W, letters), wS: new Float32Array(part('wS')), wV: new Int8Array(part('wV')), O: new Float32Array(part('O')), b: new Float32Array(part('b')), banks, asks, next: z.next ?? '', ends: z.ends ?? '', right: new Set((z.right ?? '').split(' ')), worth: z.worth ?? [], heart: heartOf(x, z.names, z.sets) };
}
function heartOf(x: Uint8Array, names: string, sets: string): Heart {
  const n = new DataView(x.buffer, x.byteOffset).getUint32(0, true), H = new Float64Array(n), C = new Uint16Array(n), N = names.split(' ');
  let q = 4, h = 0;
  for (let i = 0; i < n; i++) { let s = 0, d = 0; for (;;) { const c = x[q++]; d += (c & 127) * 2 ** s; s += 7; if (c < 128) break; } H[i] = h += d; }
  for (let i = 0; i < n; i++) C[i] = x[q + i] | (x[q + n + i] << 8);
  return { H, C, names: N, T: Int32Array.from(N, codeOf), sets: sets === '' ? [] : sets.split('|').map((s) => s.split(' ').map(Number)) };
}
export function askMind(): void {
  if (_mind !== null || _asked < 0 || _asked >= 3 || typeof fetch !== 'function') return;
  const tries = _asked + 1;
  _asked = -1;
  void (async () => {
    try {
      const u = reach(new URL('./mind.bin', import.meta.url));
      if (u === null) { _asked = 3; return; }
      const r = await fetch(u);
      if (!r.ok) throw new Error(String(r.status));
      await setMind(await r.arrayBuffer());
    } catch { _asked = tries; }
  })();
}

export interface Judged {
  ti: number; wish: string; p: number;
  ti2: number; wish2: string; p2: number;
}
export const NONE: Judged = { ti: -1, wish: '', p: 0, ti2: -1, wish2: '', p2: 0 };
function place(H: Uint32Array | Float64Array, x: number): number {
  let a = 0, z = H.length - 1;
  while (a <= z) { const m = (a + z) >> 1, v = H[m]; if (v === x) return m; if (v < x) a = m + 1; else z = m - 1; }
  return -1;
}
export function chances(text: string, names: (w: string) => boolean, rules = ''): Float32Array | null {
  const m = _mind;
  if (m === null) return null;
  const f = featuresOf(text, names, rules), D = m.D, h = new Float32Array(D), C = m.cls.length;
  let q = 0;
  for (let i = 0; i < f.at.length; i++) {
    const r = place(m.fH, f.at[i]);
    if (r < 0) continue;
    const w = f.w[i], s = w * m.fS[r], o = r * D;
    q += w * w;
    for (let k = 0; k < D; k++) h[k] += s * m.fV[o + k];
  }
  if (q > 0) { q = 1 / Math.sqrt(q); for (let k = 0; k < D; k++) h[k] *= q; }
  let n = 0;
  for (const w of f.words) if (m.word.has(w) && !names(w)) n++;
  if (n === 0 && q === 0) return null;
  if (n > 0) {
    const u = 1 / Math.sqrt(n);
    for (const w of f.words) { const r = m.word.get(w); if (r === undefined || names(w)) continue; const s = u * m.wS[r], o = r * D; for (let k = 0; k < D; k++) h[k] += s * m.wV[o + k]; }
  }
  const z = new Float32Array(C);
  let top = -1e9, sum = 0;
  for (let c = 0; c < C; c++) { let s = m.b[c]; const o = c * D; for (let k = 0; k < D; k++) s += m.O[o + k] * h[k]; z[c] = s; if (s > top) top = s; }
  for (let c = 0; c < C; c++) { z[c] = Math.exp(z[c] - top); sum += z[c]; }
  for (let c = 0; c < C; c++) z[c] /= sum;
  return z;
}
export const isBob = (w: string): boolean => w === 'bob';
export interface Table {
  T: Int32Array; kin: readonly (readonly number[])[]; at: ReadonlyMap<string, number>;
  only: Int32Array;
}
const FOLLOWS = /\.[a-z]*[A-Z]/;
export function tableOf(names: readonly string[]): Table {
  const at = new Map<string, number>(), kin: number[][] = names.map(() => []);
  names.forEach((c, i) => at.set(c, i));
  for (const row of KIN_ROWS.split('|')) {
    const F = row.trim().split(' ').map((c) => at.get(c) ?? -1).filter((i) => i >= 0);
    for (const a of F) for (const b of F) if (a !== b && kin[a].indexOf(b) < 0) kin[a].push(b);
  }
  return { T: Int32Array.from(names, codeOf), kin, at, only: Int32Array.from([...at.values()].filter((c) => FOLLOWS.test(names[c]))) };
}
export interface Here { sides: boolean; mode: string; wave: boolean; hunted: boolean; low: boolean; goals: ReadonlyMap<string, unknown> | null }
const OFTEN = Math.exp(1.5);
const ONLY: readonly (readonly [RegExp, RegExp])[] = [
  [/^tm\.(?:flag|ihaveflag)$/, /capture|ctf|flag/], [/^tm\.dominator$/, /dominat/], [/^tm\.ball$/, /soccer|football|ball/], [/^tm\.siege$/, /siege|sanctuar|assault|citadel|fortress|blitz/],
  [/^tm\.flagship$/, /mothership|flagship/], [/^tm\.zombie$/, /outbreak|zombie/], [/^tm\.tagged$/, /\btag\b/], [/^tm\.arena$/, /colosseum|arena|gladiator/], [/^tm\.rooms$/, /asgard/],
];
export function leanOf(id: string, h: Here): number {
  for (const [re, mode] of ONLY) if (re.test(id)) return mode.test(h.mode) ? 1 : 0.2;
  if (id === 'tm.wave') return h.wave ? 1 : 0.3;
  if (id.startsWith('tm.')) return h.sides ? 1 : 0.35;
  if (id === 'do.team') return h.sides ? 0.35 : 1;
  return id !== 'he.low' ? 1 : h.hunted || h.low ? 3 : 0.5;
}
let _lean = new Float32Array(0), _leanKey = '', _leanOf: readonly string[] | null = null;
export function weigh(z: Float32Array, names: readonly string[], t: Table, h: Here | null): Float32Array {
  if (h === null && t.only.length === 0) return z;
  const o = Float32Array.from(z), G = h === null ? null : h.goals;
  if (h !== null) {
    const key = h.mode + (h.sides ? 's' : '') + (h.wave ? 'w' : '') + (h.hunted ? 'h' : '') + (h.low ? 'l' : '');
    if (_leanOf !== names || _leanKey !== key) { _lean = Float32Array.from(names, (c) => leanOf(c, h)); _leanOf = names; _leanKey = key; }
    for (let c = 0; c < z.length; c++) o[c] *= _lean[c];
  }
  for (const c of t.only) if (G === null || !G.has(names[c])) o[c] = 0;
  if (G !== null) for (const id of G.keys()) { const c = t.at.get(id); if (c !== undefined && !FOLLOWS.test(id) && !id.startsWith('do.')) o[c] *= OFTEN; }
  let sum = 0;
  for (let c = 0; c < z.length; c++) sum += o[c];
  if (sum > 0) for (let c = 0; c < z.length; c++) o[c] /= sum;
  return o;
}
export function pick(z: ArrayLike<number>, t: Table): Judged {
  const T = t.T, n = z.length;
  let a = 0;
  for (let c = 1; c < n; c++) if (z[c] > z[a]) a = c;
  const K = t.kin[a], deed = T[a] <= -2;
  let b = -1, p = z[a];
  for (let c = 0; c < n; c++) if (c !== a && K.indexOf(c) < 0 && (b < 0 || z[c] > z[b])) b = c;
  for (const c of K) if (!deed || T[c] <= -2) p += z[c];
  const ti = (c: number): number => (c >= 0 && T[c] >= 0 ? T[c] : -1), wi = (c: number): string => (c < 0 ? '' : T[c] <= -2 ? WISHES[-2 - T[c]] : T[c] === -1 ? 'none' : '');
  return { ti: ti(a), wish: wi(a), p: Math.min(1, p), ti2: ti(b), wish2: wi(b), p2: b < 0 ? 0 : z[b] };
}
export function lineCode(W: readonly string[], a = 0, z = W.length): number {
  let h = 0x811c9dc5 | 0, g = 0x2f0b4c47;
  for (let i = a; i < z; i++) { const w = W[i]; for (let k = 0; k < w.length; k++) { const c = w.charCodeAt(k); h = Math.imul(h ^ c, 0x01000193); g = Math.imul(g + c, 0x9e3779b1) ^ (g >>> 15); } h = Math.imul(h ^ 32, 0x01000193); g = Math.imul(g + 32, 0x9e3779b1) ^ (g >>> 15); }
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
  return (h >>> 0) * 32 + (Math.imul(g ^ (g >>> 13), 0x5bd1e995) >>> 27);
}
const BEFORE = new Set('hey yo bro lol ok so man wait um please dude hi haha but and well hello bob oh also btw like anyway hm hmm bruh now then yeah just aw aww awww ah ahh ohh ooh oof wow omg lmao hehe uh'.split(' '));
const BEHIND = new Set('bro lol man pls please dude haha bob tbh rn tho ok here now today then lmao though mate buddy or'.split(' '));
const TAKES = new Set('attack kill shoot get hit destroy hunt ignore protect guard defend save heal ram target against with like hate love about and or is by from to of for than leave know see trust watch meet ask tell call called named name im follow help fight avoid block chase find where wheres vs versus beat join friend not on at after before near behind'.split(' '));
const DOES = new Set('is was has had will wont cant does doesnt did didnt killed shot kills shoots hits hit attacks attacked and or vs says said keeps wants needs looks seems always never got gets hates likes loves helps helped stole steals ran runs left went comes came plays played just'.split(' '));
const COMMON = 4000;
const SELDOM = 0.06;
function slips(w: string): string[] {
  const m = _mind!, n = w.length;
  if (n < 3 || n > 16 || m.word.has(w) || miniWord(w) || m.right.has(w) || w === 'bob' || FIRST_NAMES.has(w) || /[^a-z]/.test(w)) return [];
  const has = letters(w), most = n < 5 ? 0.86 : n < 7 ? 1.06 : n < 9 ? 1.4 : 1.8, out: [number, string][] = [], ea = /ee|ea/.test(w) ? w.replace(/ee|ea/, (x) => (x === 'ee' ? 'ea' : 'ee')) : '';
  for (let i = 0; i < m.list.length && i < COMMON; i++) {
    const x = m.list[i];
    if (Math.abs(x.length - n) > (n < 7 ? 1 : 2) || lettersIn(m.has[i] ^ has) > (n < 7 ? 2 : 4) || x.length < 3) continue;
    const d = x === ea ? 0.3 : far(w, x) + (x[0] !== w[0] ? 0.25 : 0);
    if (d > most) continue;
    const c = d + SELDOM * Math.log2((i + 32) / 32);
    if (out.length < 3 || c < out[out.length - 1][0]) { out.push([c, x]); out.sort((a, b) => a[0] - b[0]); if (out.length > 3) out.pop(); }
  }
  return out.map((o) => o[1]);
}
export function mended(line: string): string {
  if (_mind === null) return line;
  return line.replace(/[a-z]{3,}/gi, (t, at: number) => {
    const w = t.toLowerCase(), W = wordsOf(w);
    if (W.length !== 1 || W[0] !== w || CALLED.test(line.slice(0, at).trim().toLowerCase())) return t;
    return slips(w)[0] ?? t;
  });
}
const TANKS: ReadonlySet<string> = new Set(['tank']);
export function anyTank(Q: readonly string[]): string[] | null {
  const W = tankWords(Q), N = named(W, TANKS);
  if (N.length === 0) return null;
  const out: string[] = [];
  for (let i = 0, k = 0; i < W.length; i++) { if (k < N.length && N[k].at === i) { out.push('@tank'); i += N[k].word.split(' ').length - 1; k++; } else out.push(W[i]); }
  return out;
}
const A_NAME = 'max';
const CALLED = /^(?:(?:.* )?(?:names?(?: is)?|called|named|nicknamed|call (?:me|him|her|it|them)|nickname is)|say (?:hi|hello) to)$/;
export function anyName(W: readonly string[]): string[] | null {
  let i = W.findIndex((w) => FIRST_NAMES.has(w));
  if (i < 0 && W.length > 1 && nameLike(W[W.length - 1]) && CALLED.test(W.slice(0, -1).join(' '))) i = W.length - 1;
  return i < 0 ? null : W.map((w, k) => (k === i ? A_NAME : w));
}
type Look<R> = (A: readonly string[], a: number, z: number) => R | null;
function lookUp<R>(W: readonly string[], at: Look<R>): R | null {
  const look = (A: readonly string[], form = false): R | null => {
    let f = 0, b = 0;
    while (f < 3 && f < A.length - 1 && BEFORE.has(A[f]) && !(A[f] === 'bob' && DOES.has(A[f + 1]))) f++;
    while (b < 3 && b < A.length - 1 - f && BEHIND.has(A[A.length - 1 - b]) && !(A[A.length - 1 - b] === 'bob' && TAKES.has(A[A.length - 2 - b]))) b++;
    for (let k = 0; k <= f + b; k++) for (let i = Math.min(k, f); i >= 0 && k - i <= b; i--) { if (k > 0 && A.length > 2 && A.length - k < 2) continue; const z = A.length - (k - i), F = form ? framed(A.slice(i, z)) : A, g = form ? at(F, 0, F.length) : at(A, i, z); if (g !== null) return g; }
    return null;
  };
  const K = anyTank(W) ?? anyName(W);
  return look(W) ?? (K === null ? null : look(K)) ?? look(W, true) ?? (K === null ? null : look(K, true));
}
export function seek<R>(W: readonly string[], at: Look<R>): R | null {
  const find = (A: readonly string[]): R | null => lookUp(A, at);
  if (W.length === 0) return null;
  const got = find(W);
  if (got !== null || _mind === null) return got;
  const S = W.map((w) => slips(w)), R = W.map((w, i) => S[i][0] ?? w);
  if (!S.some((s) => s.length > 0)) return null;
  const first = find(R);
  if (first !== null) return first;
  for (let i = 0; i < W.length; i++) for (let k = 1; k < S[i].length; k++) { const g = find(R.map((w, j) => (j === i ? S[i][k] : w))); if (g !== null) return g; }
  return null;
}
let _kLine = '', _kMind: Mind | null = null, _kGot: readonly number[] | null = null;
export function known(line: string): readonly number[] | null {
  const m = _mind;
  if (m === null || m.heart === null) return null;
  if (_kMind === m && _kLine === line) return _kGot;
  const W = wordsOf(line), got = seek(W, heartAt) ?? nearly(W)?.k ?? null;
  _kLine = line; _kMind = m; _kGot = got;
  return got;
}
export const heartNames = (): readonly string[] => _mind?.heart?.names ?? [];
export function heartAt(A: readonly string[], a: number, z: number): readonly number[] | null {
  const H = _mind!.heart!, n = H.names.length, r = place(H.H, lineCode(A, a, z));
  return r < 0 ? null : H.C[r] < n ? [H.C[r]] : H.sets[H.C[r] - n];
}
export function nearly(words: readonly string[], most = 0.8): { k: readonly number[]; c: number } | null {
  const m = _mind!;
  if (words.length < 2 || words.length > 12) return null;
  const W = words.map((w) => slips(w)[0] ?? w);
  let best: readonly number[] | null = null, c = most, tie = false;
  for (let i = 0; i < W.length; i++) {
    const w = W[i], q = w.length, has = letters(w);
    if (q < 2 || /[^a-z]/.test(w)) continue;
    for (let j = 0; j < m.list.length && j < COMMON; j++) {
      const x = m.list[j];
      if (x === w || x.length < 2 || Math.abs(x.length - q) > 1 || lettersIn(m.has[j] ^ has) > 2) continue;
      const d = far(w, x) + (x[0] !== w[0] ? 0.25 : 0) + SELDOM * Math.log2((j + 32) / 32);
      if (d >= c + (best === null ? 0 : 0.15)) continue;
      const g = lookUp(W.map((o, h) => (h === i ? x : o)), heartAt);
      if (g === null) continue;
      if (best !== null && g[0] === best[0]) { c = Math.min(c, d); continue; }
      if (d < c - 0.15 || best === null) { tie = false; best = g; c = d; } else { tie = true; if (d < c) { best = g; c = d; } }
    }
  }
  return best === null || tie ? null : { k: best, c };
}
export function meansOf(line: string): readonly string[] { const K = known(line); return K === null ? [] : K.map((k) => _mind!.heart!.names[k]); }
export const byHeart = (line: string): boolean => known(line)?.length === 1;
const HEART = 0.97, HEART_ONE_OF = 0.85;
export function heartSays(K: readonly number[], z: Float32Array | null, names: readonly string[], here: Here | null = null): Judged {
  const H = _mind!.heart!;
  let c = K[0];
  if (K.length > 1) { let top = -1; for (const k of K) { const i = z === null ? -1 : names.indexOf(H.names[k]), p = (i < 0 ? 0 : z![i]) + 1e-4 * (here === null ? 1 : leanOf(H.names[k], here)); if (p > top) { top = p; c = k; } } }
  const t = H.T[c];
  return { ti: t >= 0 ? t : -1, wish: t <= -2 ? WISHES[-2 - t] : t === -1 ? 'none' : '', p: K.length > 1 ? HEART_ONE_OF : HEART, ti2: -1, wish2: '', p2: 0 };
}
export const MIX = 0.25;
let _t1: Table | null = null, _t2: Table | null = null, _at2 = new Int32Array(0), _for: readonly string[] | null = null, _with: Mind | null = null;
export function judged(line: string, rules: string, z2: Float32Array | null, here: Here | null = null): Judged {
  const K = known(line);
  if (K !== null && K.length === 1) return heartSays(K, null, []);
  if (rules !== 'none' && wordsOf(line).length === 0) return NONE;
  const z1 = chances(line, isBob, rules), m = _mind, C2 = miniClasses(), at = (z: Float32Array | null, names: readonly string[], t: Table): Float32Array | null => (z === null ? z : weigh(z, names, t, here));
  if (z2 === null || z2.length !== C2.length) {
    if (z1 === null) return K !== null ? heartSays(K, null, [], here) : NONE;
    if (_t1 === null || _t1.T.length !== z1.length) _t1 = tableOf(m!.names);
    const z = at(z1, m!.names, _t1)!;
    return K !== null ? heartSays(K, z, m!.names, here) : pick(z, _t1);
  }
  if (_for !== C2 || _with !== m) {
    const at = new Map<string, number>();
    if (m !== null) for (let i = 0; i < m.names.length; i++) at.set(m.names[i], i);
    _t2 = tableOf(C2); _at2 = Int32Array.from(C2, (c) => at.get(c) ?? -1); _for = C2; _with = m;
  }
  if (z1 === null) return K !== null ? heartSays(K, at(z2, C2, _t2!), C2, here) : pick(at(z2, C2, _t2!)!, _t2!);
  const z = new Float32Array(C2.length);
  let sum = 0;
  for (let c = 0; c < z.length; c++) { z[c] = _at2[c] < 0 ? z2[c] : Math.exp(MIX * Math.log(z1[_at2[c]] + 1e-7) + (1 - MIX) * Math.log(z2[c] + 1e-7)); sum += z[c]; }
  for (let c = 0; c < z.length; c++) z[c] /= sum;
  return K !== null ? heartSays(K, at(z, C2, _t2!), C2, here) : pick(at(z, C2, _t2!)!, _t2!);
}

import type { Rnd } from './bags';
import { isMany } from './mind/lexicon';

export const BC_MAX_LEN = 60;

export type Mood = 'calm' | 'happy' | 'hype' | 'scared' | 'angry' | 'funny' | 'sad';

export const STYLE = {
  BIG_BOTS: 0.09, BIG_OWN: 0.85, BIG: 0.04,
  SHOUT: 0.012,
  SIGN_BOTS: 0.12, SIGN_OWN: 0.16, SIGN: 0.018,
  SLIP_BOTS: 0.3, SLIP_OWN: 0.13, SLIP: 0.025,
  SHORT_BOTS: 0.55,
  LONG_BOTS: 0.5, LONG: 0.05,
} as const;

export interface BcStyle {
  caps: number;
  signs: number;
  slips: number;
  short: number;
  long: number;
}

export function trait(seed: number, k: number): number {
  let h = (seed ^ Math.imul(k, 0x9E3779B1)) | 0;
  h = Math.imul(h ^ (h >>> 16), 0x7FEB352D);
  h = Math.imul(h ^ (h >>> 15), 0x846CA68B);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

export function styleSeed(name: string): number {
  let h = 0x811c9dc5 | 0;
  for (let i = 0; i < name.length; i++) h = Math.imul(h ^ name.charCodeAt(i), 0x01000193);
  return h | 0;
}

export function styleOf(seed: number): BcStyle {
  const s = trait(seed, 7);
  return {
    caps: trait(seed, 1) < STYLE.BIG_BOTS ? 1 : 0,
    signs: trait(seed, 4) < STYLE.SIGN_BOTS ? 1 : 0,
    slips: trait(seed, 9) < STYLE.SLIP_BOTS ? 1 : 0,
    short: s < 1 - STYLE.SHORT_BOTS ? 0 : 0.35 + 0.65 * (s - 1 + STYLE.SHORT_BOTS) / STYLE.SHORT_BOTS,
    long: trait(seed, 10) < STYLE.LONG_BOTS ? 1 : 0,
  };
}

const SHORT_PHRASES: readonly (readonly [RegExp, string])[] = [
  [/\bi dont know\b/g, 'idk'], [/\bright now\b/g, 'rn'], [/\bnever ?mind\b/g, 'nvm'], [/\bwant to\b/g, 'wanna'], [/\bgoing to\b(?= [a-z])/g, 'gonna'],
];
const SHORT_WORDS: Record<string, string> = {
  you: 'u', are: 'r', your: 'ur', youre: 'ur', please: 'pls', because: 'cuz', though: 'tho', okay: 'ok', really: 'rly', people: 'ppl', something: 'smth', sorry: 'sry', thanks: 'thx',
};

const LONG_WORDS: Record<string, string> = { no: 'nooo', yes: 'yesss', wow: 'wooow', omg: 'omggg', yay: 'yayyy', bro: 'brooo', nice: 'niceee', nah: 'nahhh', wait: 'waaait', help: 'heeelp' };

const KEEP = '\u0001';
const NAMES = new Set(['name', 'me', 'top', 'who']);

const OF_MANY: ReadonlyMap<string, string> = new Map([['is', 'are'], ['isnt', 'arent'], ['was', 'were'], ['makes', 'make'], ['gets', 'get'], ['looks', 'look'], ['sounds', 'sound'], ['feels', 'feel'], ['fits', 'fit'], ['wins', 'win'], ['needs', 'need'], ['has', 'have'], ['goes', 'go']]);
for (const T of [SHORT_WORDS, LONG_WORDS]) Object.setPrototypeOf(T, null);
export function putFacts(line: string, facts: Readonly<Record<string, string>> | null, small = false): string {
  if (line.indexOf('{') < 0) return line;
  return line.replace(/\{(\w+)\}(?: (\w+))?/g, (_m, k: string, w: string | undefined) => {
    const v = String(facts === null ? '' : facts[k] ?? '');
    return KEEP + (small && !NAMES.has(k) ? v.toLowerCase() : v).split(' ').join(KEEP) + (w === undefined ? '' : ' ' + (((k === 'x' || k === 'fav') && isMany(v) ? OF_MANY.get(w) : undefined) ?? w));
  });
}

const strip = (s: string): string => s.split(KEEP).join(' ').replace(/ {2,}/g, ' ').replace(/^ /, '').replace(/ ([!?.,])/g, '$1');

const firstBig = (s: string): string => s.replace(/^(\u0001*)([a-z])/, (_m, a: string, c: string) => a + c.toUpperCase()).replace(/(^|[ \u0001])i(?=$|[ \u0001])/g, '$1I').replace(/(^|[ \u0001])im(?=$|[ \u0001])/g, '$1Im');

export function plainLine(line: string, facts: Readonly<Record<string, string>> | null): string { return strip(putFacts(line, facts)); }

export function bareLine(s: string): string { return s.toLowerCase().replace(/[^a-z0-9]+/g, ''); }

const ASKS = /^(?:(?:and|so|ok|hey|yo|bro|wait|but|um|hm|oh) )*(?:who|whos|what|whats|where|wheres|why|how|hows|when|which|wanna|did|does|do (?:u|you|we|i)|are (?:u|you|we)|is (?:he|it|that|this|there)|can (?:u|you|i|we)|should (?:i|we)|u (?:ok|good|there|sure|mean|want|afk|new|like))\b|\b(?:wbu|hbu|and (?:u|you)|or what|right)$/;
export const asks = (line: string): boolean => ASKS.test(line);

const NO_SLIP = /^(?:from|form|quiet|quite|trial|trail|angel|angle|dairy|diary|bored|board|sever|serve|haha\w*|lol\w*|bro+|gg)$/;
export function slip(s: string, a: number, b: number, no: (w: string) => boolean): string {
  const W = s.split(' '), can: number[] = [];
  for (let i = 0; i < W.length; i++) if (/^[a-z]{4,}$/.test(W[i]) && !NO_SLIP.test(W[i])) can.push(i);
  if (can.length === 0 || W.length < 3) return s;
  const i = can[Math.floor(a * can.length)], w = W[i], n = w.length, k = 1 + Math.floor(((b * 7) % 1) * (n - 2));
  if (b < 0.5) { if (w[k] !== w[k + 1]) W[i] = w.slice(0, k) + w[k + 1] + w[k] + w.slice(k + 2); }
  else if (b < 0.8) { if (n > 4) W[i] = w.slice(0, k) + w.slice(k + 1); }
  else if (w[k] !== w[k + 1] && w[k] !== w[k - 1]) W[i] = w.slice(0, k) + w[k] + w.slice(k);
  const t = W.join(' ');
  return W[i] === w || no(W[i]) || no(t) ? s : t;
}

export function writeLine(line: string, own: BcStyle, _mood: Mood, heat: number, facts: Readonly<Record<string, string>> | null, rnd: Rnd, no: (w: string) => boolean): string {
  const r = [rnd.next(), rnd.next(), rnd.next(), rnd.next(), rnd.next(), rnd.next(), rnd.next(), rnd.next()];
  const shout = heat > 0 && r[1] < STYLE.SHOUT * heat, big = r[0] < (own.caps === 1 ? STYLE.BIG_OWN : STYLE.BIG);
  const base = putFacts(line, facts, !(big || shout));
  if (strip(base).length > BC_MAX_LEN) return '';
  let s = base;
  if (own.short > 0) {
    for (const [re, to] of SHORT_PHRASES) if (r[2] < own.short) s = s.replace(re, to);
    s = s.split(' ').map((w, i) => { const q = SHORT_WORDS[w]; return q !== undefined && ((i * 0.41 + r[2]) % 1) < own.short ? q : w; }).join(' ');
  }
  if (heat > 0 && own.long === 1 && r[3] < STYLE.LONG * heat) {
    const W = s.split(' '), z = W.length - 1, i = LONG_WORDS[W[0]] !== undefined && (z === 0 || W[0] !== 'no') ? 0 : LONG_WORDS[W[z]] !== undefined ? z : -1;
    if (i >= 0) { W[i] = LONG_WORDS[W[i]]; s = W.join(' '); }
  }
  if (r[4] < (own.slips === 1 ? STYLE.SLIP_OWN : STYLE.SLIP)) s = slip(s, r[5], r[6], no);
  if (r[7] < (own.signs === 1 ? STYLE.SIGN_OWN : STYLE.SIGN) && /[a-z0-9\u0001]$/i.test(s)) s += asks(line) ? '?' : heat > 0 || r[5] < 0.6 ? '!' : '';
  s = strip(shout ? s.toUpperCase() : big ? firstBig(s) : s);
  return s.length <= BC_MAX_LEN ? s : strip(base);
}

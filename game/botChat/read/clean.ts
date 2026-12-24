import { plainName } from '../../../utils/plainName';
import { S, eachOwn, inGroup, isForeign, known, sign, weightOf } from './match';

export interface Word { raw: string; t: string; long: boolean; at: boolean; rude?: boolean; slip?: string }

const EMOJI: readonly (readonly [string, string])[] = [
  ['peace', '🏳🕊☮✌😇🤍🫶❤💕💖💗💛💚💙💜🧡🥰😊☺🤗'], ['shake', '🤝🫂👬👭👫👯'], ['angry', '⚔🗡🔪☠💀🖕😡🤬😠👿😈💢👊🔫💣🐔🤡🤺🥊🐥🐓😤👺'],
  ['hi', '👋'], ['haha', '😂🤣😆😹😄😁😅😀😃🥳🎉'], ['yes', '👍👌✅🆗✔'], ['nope', '👎❌🚫🙅✖'], ['praise', '👏🔥💯🏆🫡👑💪⭐🤩'], ['pls', '🙏🥺'], ['what', '❓❔🤔🤨'],
  ['sos', '🆘'], ['sorry', '😔🙇'], ['gn', '😴💤'],
];
const SAYS: readonly (readonly [string, string])[] = [['im sad', '😭😢💔😿😞☹🙁🥲😓😥'], ['omg', '😱🤯😮😲😳🙀'], ['cool', '😎🆒'], ['lol', '💀☠'], ['bruh', '🗿🙄😐😑'], ['im tired', '😴💤🥱'], ['i feel sick', '🤢🤮🤒🤧'], ['im cold', '🥶'],
  ['im hungry', '🍕🍔🍟🌭'], ['good luck', '🍀'], ['i see you', '👀'], ['run', '🏃'], ['happy birthday', '🎂']];
const SIGNS: readonly (readonly [RegExp, string])[] = [
  [/^(?:<\/3+)+$/, 'im sad'], [/^(?:<3+)+$/, 'heart emoji'], [/^(?:[:;=8x]'?-?d+)+$/i, 'lol'], [/^(?:>[:;=]'?-?[([{]+)+$/, 'im angry'],
  [/^(?:>?[:;=]'?-?(?:[)\]}>3]+|p+|P+)|[([{]+-?[:;=]|\^[_.]*\^|c:)+$/, 'smiley'], [/^(?:[:;=]'?-?(?:[([{<]+|c+)|[)\]]+'?-?[:=]|[tT][_.]+[tT]|;[_.]*;|[uU]_+[uU])+$/, 'im sad'],
  [/^(?:[:;=]-?[oO0]+|[oO0][_.]+[oO0])+$/, 'omg'], [/^(?:[:;=]-?[/\\|sS]+|-[_.]+-|>_+<|>\.<|\._+\.)+$/, 'bruh'],
];
export function inWords(text: string): string {
  if (text.length < 24) { const s = text.replace(/\s+/g, ''); if (s.length > 1) for (const [re, w] of SIGNS) if (re.test(s)) return w; }
  if (/[\p{L}\p{N}]/u.test(text)) return '';
  for (const ch of text) for (const [w, l] of SAYS) if (ch !== '\ufe0f' && ch.trim() !== '' && l.includes(ch)) return w;
  return '';
}
let faces: Map<string, string> | null = null;
const face = (ch: string): string | undefined => {
  if (faces === null) { faces = new Map(); for (const [w, l] of EMOJI) for (const c of l) faces.set(c, w); }
  return faces.get(ch);
};
const SMILEY: readonly (readonly [RegExp, string])[] = [[/<3+/g, ' \u0001peace '], [/>:[([]|>_<|>\.</g, ' \u0001angry '], [/(^|\s)[:;=]-?D+(?=\s|$)/g, ' \u0001haha '], [/(^|\s)[:;=]'?-?[)(\][3pPoO/\\|]+(?=\s|$)/g, ' '], [/(^|\s)(\^_*\^|[oO0]_+[oO0]|[tT]_+[tT]|;_;|u_u|-_+-)(?=\s|$)/g, ' ']];

const CYRILLIC = /[\u0400-\u052f]/, GREEK = /[\u0370-\u03ff]/, LATIN = /[a-z\u00c0-\u024f]/i, LETTER = /\p{L}/u, PICTURE = /\p{Extended_Pictographic}/u;

function plain(piece: string, mixed: boolean): string | null {
  if (!mixed && CYRILLIC.test(piece) && !LATIN.test(piece) && !GREEK.test(piece)) return null;
  if (!mixed && GREEK.test(piece) && !LATIN.test(piece) && !CYRILLIC.test(piece)) return null;
  const p = plainName(piece.replace(/ß/g, 'ss'));
  let n = 0;
  for (const ch of piece) if (LETTER.test(ch)) n++;
  return n > 0 && p.length < n * 0.7 ? null : p;
}

const OTHER_SCRIPT = '\u0002';
export const asWritten = (w: string): string => [...w].map((c) => plainName(c) || c.toLowerCase()).join('').replace(/[^\p{L}\p{N}]/gu, '');
function pieces(text: string): string[] {
  let s = text.length > 240 ? text.slice(0, 240) : text;
  s = s.replace(/[\u2018\u2019\u201b\u02bc\u00b4\u0060\u2032\uff07]/g, "'").replace(/[\uff01-\uff5e]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/[\u061f\u00bf]/g, '?').replace(/\u3000/g, ' ');
  s = s.replace(/(^|\s)w\/o(?=\s|$)/gi, '$1without').replace(/(^|\s)w\/(?=\s|\w)/gi, '$1with ');
  for (const [re, to] of SMILEY) s = s.replace(re, to);
  const out: string[] = [];
  let odd = '', word = '';
  const mixed = (CYRILLIC.test(s) && (GREEK.test(s) || /[a-z][\u0400-\u052f]|[\u0400-\u052f][a-z]/i.test(s))) || (GREEK.test(s) && LATIN.test(s) && /[a-z][\u0370-\u03ff]|[\u0370-\u03ff][a-z]/i.test(s));
  const flush = (): void => {
    if (odd !== '') { const p = plain(word, mixed); if (p === null) out.push(OTHER_SCRIPT + asWritten(word)); else if (p !== '') out.push(p); }
    else if (word !== '') { const w = word.toLowerCase().replace(/'/g, ''); if (w !== '') out.push(w); }
    word = ''; odd = '';
  };
  for (const ch of s) {
    const c = ch.codePointAt(0)!;
    if (c === 1) { flush(); word = ''; out.push('\u0001'); continue; }
    if ((c >= 97 && c <= 122) || (c >= 65 && c <= 90) || (c >= 48 && c <= 57) || c === 39) { word += ch; continue; }
    if (c < 128) {
      flush();
      if (c === 63) out.push(S.Q); else if (c === 64) out.push('@'); else if (c === 38 || (c === 43 && out.length > 0)) out.push('and');
      else if (c === 44 || c === 46 || c === 33 || c === 59 || c === 58 || c === 10) out.push(S.SEP);
      continue;
    }
    if ((c >= 0xfe00 && c <= 0xfe0f) || c === 0x200b || c === 0x200c || c === 0x200d || c === 0x2060 || c === 0xfeff || (c >= 0xd800 && c <= 0xdfff) || (c >= 0x1f3fb && c <= 0x1f3ff)) continue;
    const f = face(ch);
    if (f !== undefined) { flush(); out.push('\u0001' + f); continue; }
    if (PICTURE.test(ch) && !LETTER.test(ch) && plainName(ch) === '') { flush(); continue; }
    if (c === 0x2026 || c === 0x2013 || c === 0x2014) { flush(); out.push(S.SEP); continue; }
    if (/\s/.test(ch)) { flush(); continue; }
    word += ch; odd = 'y';
  }
  flush();
  for (let i = 0; i + 1 < out.length; i++) if (out[i] === '\u0001') { out.splice(i, 2, '\u0001' + out[i + 1]); }
  return out;
}

const RUN3 = /(.)\1\1/, RUN2 = /(.)\1/;
function unstretch(w: string): string | undefined {
  const parts = w.match(/(.)\1*/g)!, at: number[] = [];
  for (let i = 0; i < parts.length; i++) if (parts[i].length > 1) at.push(i);
  if (at.length === 0 || at.length > 5) return undefined;
  let best: string | undefined, bw = 0;
  for (let mask = 0; mask < 1 << at.length; mask++) {
    let v = '', k = 0;
    for (let i = 0; i < parts.length; i++) { const c = parts[i][0]; if (parts[i].length > 1) { v += (mask >> k) & 1 ? c : c + c; k++; } else v += parts[i]; }
    const t = known(v);
    if (t !== undefined && (best === undefined || weightOf(v) > bw)) { best = v; bw = weightOf(v); }
  }
  return best;
}
const LEET: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b', '9': 'g' };
function unleet(w: string): string | undefined {
  const a = w.replace(/\d/g, (d) => LETT(d)), b = w.replace(/\d/g, (d) => d === '1' ? 'l' : LETT(d));
  for (const v of [a, b]) { if (known(v) !== undefined) return v; const u = RUN2.test(v) ? unstretch(v) : undefined; if (u !== undefined) return u; }
  return undefined;
}
const LETT = (d: string): string => LEET[d] ?? d;

const SHORT = new Set(['i', 'u', 'r', 'a', 'me', 'my', 'im', 'ur', 'we', 'us', 'go', 'to', 'no', 'on', 'in', 'it', 'is', 'be', 'do', 'so', 'up', 'at', 'of', 'or', 'ya', 'hi', 'he', 'if', 'yo', 'ok', 'gg', 'ez', 'ty']);
const right = (w: string): boolean => SHORT.has(w) || (known(w) !== undefined && weightOf(w) !== 1.5);
function cut(w: string): string[] | undefined {
  const n = w.length;
  if (n < 5 || n > 40) return undefined;
  const cost = new Float64Array(n + 1).fill(1e9), from = new Int16Array(n + 1);
  cost[0] = 0;
  for (let i = 0; i < n; i++) {
    if (cost[i] > 1e8) continue;
    for (let j = i + 1; j <= n && j - i <= 12; j++) {
      const p = w.slice(i, j);
      if (p.length < 3 ? !SHORT.has(p) : !right(p)) continue;
      const k = weightOf(p), c = cost[i] + (p === 'me' ? 0.9 : p.length === 1 ? 1.7 : p.length === 2 ? 1.35 : k === 2 ? 1 : 1.5);
      if (c < cost[j]) { cost[j] = c; from[j] = i; }
    }
  }
  if (cost[n] > n / 2.3) return undefined;
  const out: string[] = [];
  for (let j = n; j > 0; j = from[j]) out.unshift(w.slice(from[j], j));
  return out.some((p) => p.length > 3 && weightOf(p) === 2) || (out.length > 1 && out.every((p) => weightOf(p) > 0) && n > 5) ? out : undefined;
}

function glued(w: string): string[] | undefined {
  if (w.length < 3 || w.length > 9) return undefined;
  let best: string[] | undefined, bk = 0;
  for (let i = 1; i < w.length; i++) {
    const a = w.slice(0, i), b = w.slice(i), sa = SHORT.has(a), sb = SHORT.has(b);
    if (!(sa || sb) || !right(a) || !right(b) || b === 'r' || b === 'a') continue;
    if (!(sa && sb ? w.length === 4 || (i < 3 && 'iu'.includes(sa ? a : b)) : weightOf(sa ? b : a) >= 1.5)) continue;
    const k = Math.max(a.length, b.length) * weightOf(sa ? b : a) - (Math.min(a.length, b.length) === 1 && !'iu'.includes(a) && !'iua'.includes(b) ? 3 : 0);
    if (k > bk) { bk = k; best = [a, b]; }
  }
  return best;
}

const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const keyAt = (c: string): [number, number] => { for (let r = 0; r < 3; r++) { const x = ROWS[r].indexOf(c); if (x >= 0) return [r, x + r * 0.4]; } return [9, 9]; };
const beside = (a: string, b: string): boolean => { const [r, x] = keyAt(a), [q, y] = keyAt(b); return r < 9 && q < 9 && Math.abs(r - q) <= 1 && Math.abs(x - y) <= 1.1; };
const vowel = (c: string): boolean => 'aeiou'.includes(c);
export function far(a: string, b: string): number {
  const n = a.length, m = b.length;
  let p2: number[] = [], p1: number[] = [], row: number[] = [];
  for (let j = 0; j <= m; j++) p1.push(j * 0.8);
  for (let i = 1; i <= n; i++) {
    row = [i * 0.8];
    for (let j = 1; j <= m; j++) {
      const x = a[i - 1], y = b[j - 1];
      let c = p1[j - 1] + (x === y ? 0 : beside(x, y) || (vowel(x) && vowel(y)) ? 0.75 : 1);
      c = Math.min(c, p1[j] + (x === a[i - 2] || x === y ? 0.5 : 0.85), row[j - 1] + (y === b[j - 2] ? 0.45 : vowel(y) ? 0.6 : 0.8));
      if (i > 1 && j > 1 && x === b[j - 2] && a[i - 2] === y) c = Math.min(c, p2[j - 2] + 0.55);
      row.push(c);
    }
    p2 = p1; p1 = row;
  }
  return p1[m];
}
let holes: Map<string, string[]> | null = null, longs: { w: string; has: number }[] = [];
export const letters = (w: string): number => { let m = 0; for (let i = 0; i < w.length; i++) m |= 1 << (w.charCodeAt(i) - 97); return m; };
export const bits = (m: number): number => { let n = 0; for (; m !== 0; m &= m - 1) n++; return n; };
function makeHoles(): void {
  holes = new Map();
  const put = (k: string, w: string): void => { const l = holes!.get(k); if (l === undefined) holes!.set(k, [w]); else if (l[l.length - 1] !== w) l.push(w); };
  eachOwn((w) => {
    if (w.length < 4 || /\d/.test(w)) return;
    put(w, w);
    for (let i = 0; i < w.length; i++) put(w.slice(0, i) + w.slice(i + 1), w);
    if (w.length >= 7) longs.push({ w, has: letters(w) });
  });
}
const isKey = (w: string): boolean => { const t = known(w)!; return t.length === 1 && inGroup(t.charCodeAt(0), 'KEY'); };
let real: (w: string) => boolean = () => false;
export const realWords = (f: (w: string) => boolean): void => { real = (w) => w.length > 3 && !STILL.has(w) && f(w); };
const STILL = new Set('attach cone pleas heel trams'.split(' '));
export const isReal = (w: string): boolean => real(w);
const REAL_MOST = 0.3;
export function mend(w: string): [string, number] | undefined {
  if (w.length < 3 || w.length > 14 || /\d/.test(w)) return undefined;
  if (holes === null) makeHoles();
  const most = w.length === 3 ? 0.6 : w.length === 4 ? 0.8 : w.length < 8 ? 1.05 : 1.8;
  let best: string | undefined, bc = most + 1e-6;
  const look = (c: string): void => {
    let d = far(w, c);
    if (c[0] !== w[0]) d += w.length < 6 ? 0.25 : 0.1;
    if (isKey(c)) d -= 0.25;
    if (d < bc) { bc = d; best = c; }
  };
  for (let i = -1; i < w.length; i++) for (const c of holes!.get(i < 0 ? w : w.slice(0, i) + w.slice(i + 1)) ?? []) look(c);
  if (best === undefined && w.length >= 8) { const has = letters(w); for (const c of longs) if (Math.abs(c.w.length - w.length) <= 2 && bits(c.has ^ has) <= 4) look(c.w); }
  return best === undefined ? undefined : [best, bc];
}

export function nearOnes(w: string, most: number): string[] {
  if (w.length < 3 || w.length > 14 || /\d/.test(w)) return [];
  if (holes === null) makeHoles();
  const D = new Map<string, number>();
  for (let i = -1; i < w.length; i++) for (const c of holes!.get(i < 0 ? w : w.slice(0, i) + w.slice(i + 1)) ?? []) if (c !== w && !D.has(c)) { const k = far(w, c) + (c[0] === w[0] ? 0 : 0.2) - (isKey(c) ? 0.25 : 0); if (k <= most) D.set(c, k); }
  return [...D].sort((a, b) => a[1] - b[1]).slice(0, 6).map((x) => x[0]);
}

const LAUGHS = /^(?:m+[uw]+|b+[wu]*)?(?:[ae]?h+[aeiu]+){2,}h*$|^(?:h+[ae]+h*){2,}$|^j?a?(?:ja){2,}j?$|^k{4,}$|^x+d+$|^l+o+l+(?:o+l+|z+)*$|^lm.?a+o+$|^(?:he){2,}h?$|^ro+fl.*$/;
function read(w: string): { t: string; long: boolean } | null {
  const k = known(w);
  if (k !== undefined) return { t: k, long: false };
  if (LAUGHS.test(w)) return { t: sign('haha'), long: true };
  if (/^wt.$/.test(w)) return { t: sign('omg'), long: false };
  const long = RUN3.test(w), g = w.endsWith('in') ? (known(w + 'g') !== undefined ? w + 'g' : w.length > 5 && !real(w) ? mend(w + 'g')?.[0] : undefined) : undefined;
  if (g !== undefined) return { t: known(g)!, long: false };
  if (/^\d/.test(w)) {
    const v = /^(\d)(?:v|vs|x|on)(\d)([a-z]*)$/.exec(w);
    if (v !== null) { const r = v[3] === '' ? null : read(v[3]); return { t: sign(v[1] !== v[2] ? '2v1' : v[1] === '1' ? '1v1' : 'team') + (r === null ? '' : r.t), long: false }; }
    if (/^\d+$/.test(w)) return { t: w === '2' ? sign('two') : w === '4' ? sign('four') : S.NUM, long: false };
    const u = /^(\d+)([a-z]+)$/.exec(w);
    if (u !== null && /^(?:k|m|x|st|nd|rd|th|s|b)$/.test(u[2])) return { t: S.NUM, long: false };
    const l = unleet(w);
    if (l !== undefined) return { t: known(l)!, long: false };
    if (u !== null && known(u[2]) !== undefined) return { t: S.NUM + known(u[2])!, long: false };
  } else if (/\d/.test(w)) {
    const l = unleet(w);
    if (l !== undefined) return { t: known(l)!, long: false };
    const u = /^([a-z]+)(\d+)$/.exec(w);
    if (u !== null && known(u[1]) !== undefined) return { t: known(u[1])! + S.NUM, long: false };
  }
  const q = /^(why|who|what|where|when|how)(d|re|ll|ve)$/.exec(w);
  if (q !== null) return { t: known(q[1])! + known(q[2] === 'd' ? 'did' : q[2] === 're' ? 'are' : q[2] === 'll' ? 'will' : 'have')!, long: false };
  if (/^go{2,}$/.test(w)) return { t: sign('gooo'), long: true };
  if (/^lets?go{2,}$/.test(w)) return { t: sign('lets') + sign('gooo'), long: true };
  if (/^h+m+$|^m+h+m+$|^m{3,}$/.test(w)) return { t: sign('hmm'), long: false };
  if (/^a{3,}h*$|^a+h{2,}$|^e{4,}k*$|^o{3,}h*$/.test(w)) return { t: sign('aaah'), long: true };
  if (RUN2.test(w)) { const u = unstretch(w); if (u !== undefined) return { t: known(u)!, long }; }
  if (isForeign(w)) return { t: S.FOREIGN, long: false };
  const v = long ? w.replace(/(.)\1\1+/g, '$1') : w, m = mend(v);
  if (real(v) && (m === undefined || m[1] > REAL_MOST)) return null;
  const c = m !== undefined && m[1] < 0.6 && (v.length > 7 || (v.length === 6 && isKey(m[0]))) ? undefined : cut(w) ?? (v === w ? undefined : cut(v)) ?? (m !== undefined && m[1] < 0.6 ? undefined : glued(w) ?? glued(v));
  if (c !== undefined) return { t: c.map((p) => known(p)!).join(''), long };
  return m === undefined ? null : { t: known(m[0])!, long };
}

export function clean(text: string, called: (w: string) => boolean = () => false, rude: (w: string) => boolean = () => false): Word[] {
  const P = pieces(text), out: Word[] = [];
  let words = 0;
  for (const p of P) if (p[0] !== '\u0001' && p !== S.SEP && p !== S.Q && p !== '@') words++;
  for (let i = 0; i < P.length; i++) {
    let p = P[i];
    if (p === S.SEP || p === S.Q) { if (out.length > 0 && !(out[out.length - 1].t === p)) out.push({ raw: '', t: p, long: false, at: false }); else if (p === S.Q && out.length === 0) out.push({ raw: '', t: p, long: false, at: false }); continue; }
    if (p === '@') continue;
    if (p[0] === '\u0001') { if (words === 0 && (out.length === 0 || out[out.length - 1].t !== sign(p.slice(1)))) out.push({ raw: '', t: sign(p.slice(1)), long: false, at: false }); continue; }
    if (p[0] === OTHER_SCRIPT) { out.push({ raw: p.slice(1), t: S.FOREIGN, long: false, at: false }); continue; }
    if (p.length === 1 && (/[^24]/.test(p) || P[i + 1] === 'v') && i + 2 < P.length && P[i + 1].length === 1 && P[i + 2].length === 1) {
      let j = i, w = '';
      while (j < P.length && P[j].length === 1 && /[a-z0-9]/.test(P[j])) w += P[j++];
      if (w.length >= 3 && (known(w) !== undefined || !/^[yrucinabk\d]+$/.test(w))) { const r = read(w); if (r !== null && r.t !== S.NUM) { out.push({ raw: w, t: r.t, long: r.long, at: false }); i = j - 1; continue; } }
    }
    if (known(p) === undefined && !called(p) && rude(p)) { const m = mend(p); out.push({ raw: p, t: S.UNK, long: false, at: false, rude: true, slip: m !== undefined && m[1] <= 0.6 ? known(m[0]) : undefined }); continue; }
    const r = read(p);
    out.push({ raw: p, t: r === null ? S.UNK : r.t, long: r !== null && r.long, at: i > 0 && P[i - 1] === '@' });
  }
  while (out.length > 0 && out[out.length - 1].t === S.SEP) out.pop();
  for (let i = 1; i < out.length; i++) if (/^\d+$/.test(out[i].raw) && Number(out[i].raw) < 45 && out[i - 1].t === sign('level')) out[i].t = sign('few');
  return joinTorn(out, called);
}

function joinTorn(W: Word[], called: (w: string) => boolean): Word[] {
  for (let i = 0; i + 1 < W.length; i++) {
    const a = W[i], b = W[i + 1];
    if (a.raw === '' || b.raw === '' || a.rude || b.rude || (a.t !== S.UNK && b.t !== S.UNK && known(a.raw) !== undefined && known(b.raw) !== undefined)) continue;
    const w = a.raw + b.raw;
    if (w.length < 5 || w.length > 14) continue;
    if (weightOf(w) === 2) { W.splice(i, 2, { raw: w, t: known(w)!, long: false, at: a.at }); continue; }
    if (SHORT.has(a.raw) || SHORT.has(b.raw) || (a.t === S.UNK && called(a.raw)) || (b.t === S.UNK && called(b.raw))) continue;
    const has = Math.max(weightOf(a.raw) === 2 ? a.raw.length : 0, weightOf(b.raw) === 2 ? b.raw.length : 0);
    for (const k of [a.raw.length + 1, a.raw.length - 1]) {
      const x = w.slice(0, k), y = w.slice(k);
      if (Math.max(x.length, y.length) <= has) continue;
      if (x.length > 2 && y.length > 2 && right(x) && right(y) && weightOf(x.length > y.length ? x : y) === 2) { W[i] = { raw: x, t: known(x)!, long: false, at: a.at }; W[i + 1] = { raw: y, t: known(y)!, long: false, at: false }; break; }
    }
  }
  return W;
}

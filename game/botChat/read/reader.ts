import { RegExpMatcher, englishDataset, englishRecommendedTransformers } from 'obscenity';
import { clean, isReal, nearOnes, type Word } from './clean';
import { Index, NAME0, S, change, changeOf, inGroup, isName, known, makeTables, reOf, sign, source, weightOf, wordOf, type Change, type Line, type Pattern, type Rule } from './match';
import { findNames, isCalled, nameOf, type Said } from './names';
import { ASKING, CHANGES, LEAD, RANK, RULES, SMALL, WHO, WHOLE, YN } from './rules';
import { shortWords } from './short';
import { RULES_A_LIST, type ReadWorld, type Reading, type Wish } from './types';
import { SMALL_FIX } from '../../smallFixSwitch';

const changes = new Index<Change>(), LISTS = [RULES, SMALL, WHOLE, WHO, YN].map((text) => ({ text, rules: new Index<Rule>(), lines: [] as string[] }));
const [RULE, REST, ALL, TO_WHO, TO_YN] = [0, 1, 2, 3, 4];
const lead: Pattern = { src: '', re: null }, asking: Pattern = { src: '', re: null };
function tables(): void {
  if (!makeTables()) return;
  for (const l of CHANGES.split('\n')) if (l !== '') { const c = changeOf(l); changes.add(c, c.text); }
  for (const { text, rules, lines } of LISTS) {
    let wish = '', sure = 2, follow = false, rank = 0;
    for (const l of text.split('\n')) {
      if (l === '') continue;
      const h = /^\[(\w+) ?([0-2])?( f)?(?: @(\d+))?\]$/.exec(l);
      if (h !== null) { wish = h[1]; sure = h[2] === undefined ? 0 : Number(h[2]); follow = h[3] !== undefined; rank = h[4] === undefined ? RANK[wish] : Number(h[4]); continue; }
      rules.add({ wish, sure, follow, rank, src: '', text: l, re: null }, l); lines.push(`${wish} ${sure}: ${l}`);
    }
  }
  lead.src = source(LEAD); asking.src = source(ASKING);
}
export const lists = (): typeof LISTS => { tables(); return LISTS; };
export const ruleText = (k: number, list: number): string => lists()[list].lines[k] ?? '';

export interface Judged { wish: string; sure: number; follow: boolean; rank: number; left: number; by: { r: number; from: number; to: number; list: number }[]; line: Line; full: Line; rules: number[] }

function once(l: Line): Line {
  const m = /^(.{2,}?)(?:!*\1)+!*$/.exec(l.t), n = m === null || new Set(m[1]).size < 2 ? l.t.length : m[1].length, one = new Set(l.t).size === 1 && inGroup(l.t.charCodeAt(0), 'CRIES') && !inGroup(l.t.charCodeAt(0), 'NO'), out: Line = { t: '', at: [] };
  for (let i = 0, j = 0; i < n; i = j) {
    while (j < n && l.t[j] === l.t[i]) j++;
    const k = one || j - i > 2 && j - i < n && !inGroup(l.t.charCodeAt(i), 'NO') ? i + 1 : j;
    out.t += l.t.slice(i, k); out.at.push(...l.at.slice(i, k));
  }
  return out;
}
function judge(from: Line, waits: string, part = false): Judged {
  const full: Line = part ? { t: from.t, at: from.at } : once(from);
  if (waits === 'yn' && inGroup(full.t.charCodeAt(0), 'YESNO')) {
    let i = 1;
    while (i < full.t.length && inGroup(full.t.charCodeAt(i), 'FILL')) i++;
    if (i < full.t.length && (inGroup(full.t.charCodeAt(i), 'STARTS') || (i + 1 < full.t.length && inGroup(full.t.charCodeAt(i), 'HARMAX') && !inGroup(full.t.charCodeAt(i + 1), 'ME')))) { full.t = full.t[0] + S.SEP + full.t.slice(1); full.at = [full.at[0], ...full.at]; }
  }
  for (let round = 0; round < 3; round++) { const was = full.t; for (const k of changes.of(full.t)) change(full, changes.all[k]); if (full.t === was) break; }
  const line: Line = { t: '', at: [] }, many = sign('youall'), you = sign('you');
  for (let i = 0; i < full.t.length; i++) { if (inGroup(full.t.charCodeAt(i), 'FILL') || (full.t[i] === many && line.t.endsWith(sign('ru')))) continue; line.t += full.t[i] === many ? you : full.t[i]; line.at.push(full.at[i]); }
  const out: Judged = { wish: 'none', sure: 0, follow: false, rank: 0, left: 0, by: [], line, full, rules: [] };
  if (waits !== '') run(waits === 'who' ? TO_WHO : TO_YN, full, out);
  if (waits === 'yn' && full.t[1] === S.SEP && full.t.length > 2) { const rest = judge({ t: full.t.slice(2), at: full.at.slice(2) }, ''); if (rest.sure > 0 && RANK[rest.wish] >= 50) return rest; }
  if (out.by.length === 0) run(ALL, full, out);
  if (out.by.length === 0) {
    const taken = run(RULE, line, out);
    const a = reOf(asking);
    a.lastIndex = 0;
    const b = reOf(lead);
    b.lastIndex = 0;
    const p = b.exec(line.t)![0].length, m = a.exec(line.t.slice(p));
    const told = p > 0 && isName(line.t.charCodeAt(p - 1)) && inGroup(line.t.charCodeAt(p), 'BE');
    if (m !== null && !told && taken[p] !== true && !out.by.some((b) => LISTS[RULE].rules.all[b.r].rank >= 50 && ownPart(line.t, b.from, b.to))) { out.wish = 'question'; out.sure = 2; out.follow = false; out.rank = RANK.question; out.rules = []; }
    if (!part) pieces(line, out);
  }
  if (out.wish === 'none' && !part) {
    const left = [...full.t];
    for (const b of out.by) for (let i = b.from; i < b.to; i++) { const at = b.list === RULE ? line.at[i] : full.at[i]; for (let k = 0; k < left.length; k++) if (full.at[k] === at) left[k] = S.UNK; }
    run(REST, { t: left.join(''), at: full.at }, out, full.t);
  }
  if (!part && waits === '' && (out.wish === 'none' || out.wish === 'hello' || out.wish === 'yes')) {
    let i = 0;
    while (i < full.t.length && (inGroup(full.t.charCodeAt(i), 'HELLO') || full.t[i] === S.SEP || full.t[i] === sign('ok'))) i++;
    if (i > 0 && full.t.length - i > 1 && full.t[i] !== sign('is')) { const rest = judge({ t: full.t.slice(i), at: full.at.slice(i) }, '', true); if (rest.sure === 2 && rest.rank > RANK.hello && rest.rank < 50 && !ANSWERS.has(rest.wish)) return rest; }
  }
  return out;
}
function pieces(l: Line, out: Judged): void {
  if (out.rank >= 50 || out.wish === 'question') return;
  const some = out.by.length > 0, taken: boolean[] = [], try1 = (a: number, b: number): boolean => {
    if (a > 0 && inGroup(l.t.charCodeAt(a - 1), 'NEGV')) a--;
    if (a > 0 && l.t[a - 1] !== S.SEP && l.t[a - 1] !== S.Q && inGroup(l.t.charCodeAt(a), 'ARTS')) return false;
    const J = judge({ t: l.t.slice(a, l.t[b] === S.Q ? b + 1 : b), at: l.at.slice(a, l.t[b] === S.Q ? b + 1 : b) }, '', true);
    if ((THEIRS.has(J.wish) && before(l.t, a, 'THIRD', true)) || (J.wish !== 'help' && inGroup(l.t.charCodeAt(a), 'GOESON') && out.by.some((h) => h.to === a && LISTS[h.list].rules.all[h.r].rank === 0))) return false;
    if (J.sure < (some ? 2 : 1) || J.left > 0 || J.rank <= out.rank || J.wish === 'question' || (some && (J.rank < 50 || (b - a === 1 && !inGroup(l.t.charCodeAt(a), out.wish === 'none' ? 'INSULT' : a === 0 ? 'PIECE0' : 'PIECE1'))))) return false;
    out.wish = J.wish; out.sure = J.sure; out.rank = J.rank; out.follow ||= J.follow; out.left -= b - a; out.rules = J.rules;
    return true;
  };
  for (const m of out.by) for (let i = m.from; i < m.to; i++) taken[i] = true;
  for (let a = 0; a < l.t.length; a++) {
    let b = a;
    while (b < l.t.length && taken[b] !== true && l.t[b] !== S.SEP && l.t[b] !== S.Q) b++;
    if (b === a) continue;
    if (b - a < l.t.length && (a === 0 || b >= l.t.length - 1 || l.t[a - 1] === S.SEP || l.t[b] === S.SEP) && try1(a, b)) { a = b; continue; }
    for (let k = a + 1; k < b && k < a + 3 && (inGroup(l.t.charCodeAt(k - 1), 'OPEN') || (k > a + 1 && inGroup(l.t.charCodeAt(k - 1), 'YOU'))); k++) if (try1(k, b)) break;
    a = b;
  }
  let z = l.t.length;
  while (z > 0 && (l.t[z - 1] === S.SEP || l.t[z - 1] === S.Q)) z--;
  if (z > 1 && taken[z - 1] !== true && inGroup(l.t.charCodeAt(z - 1), 'LASTS') && !inGroup(l.t.charCodeAt(z - 2), 'NOLAST')) try1(z - 1, z);
}
function ownPart(t: string, from: number, to: number): boolean {
  if (from > 1 && (t[from - 1] === S.SEP || t[from - 1] === S.Q)) return true;
  for (let i = Math.max(2, from); i < to; i++) if (inGroup(t.charCodeAt(i), 'NEWPART') && !inGroup(t.charCodeAt(i - 1), 'LINKS')) return true;
  return false;
}
function run(list: number, l: Line, out: Judged, was = l.t): boolean[] {
  interface Hit { r: number; from: number; to: number }
  const M: Hit[] = [], I = LISTS[list].rules, longer = (a: Hit, b: Hit): number => (b.to - b.from) - (a.to - a.from) || a.r - b.r;
  const look = (k: number, t: string): Hit[] => {
    const re = reOf(I.all[k]), H: Hit[] = [];
    re.lastIndex = 0;
    for (let m = re.exec(t); m !== null; m = re.exec(t)) { if (m[0].length === 0) re.lastIndex++; else H.push({ r: k, from: m.index, to: m.index + m[0].length }); }
    return H;
  };
  for (const k of I.of(l.t)) M.push(...look(k, l.t));
  M.sort(longer);
  let free = l.t, kept: Hit[] = [];
  for (let i = 0; i < M.length; i++) {
    const m = M[i], r = I.all[m.r];
    if ((list === RULE || list === REST) && !inGroup(was.charCodeAt(m.from), 'SUBJ') && ((NEGATED.has(r.wish) && before(was, m.from, 'NEGV')) || (TOLD.has(r.wish) && inGroup(was.charCodeAt(m.from), 'MOVES') && before(was, m.from, 'SUBJ')) || (r.wish === 'attack' && was[m.from - 1] === sign('i') && inGroup(was.charCodeAt(m.from), 'HARMA')) || (THEIRS.has(r.wish) && before(was, m.from, 'THIRD', true)))) continue;
    if (list === RULE && r.rank === 0 && m.from > 0 && inGroup(l.t.charCodeAt(m.from), 'THIRD') && inGroup(l.t.charCodeAt(m.from - 1), 'HARMAX')) continue;
    if (free.slice(m.from, m.to).includes(S.GONE)) {
      const over = kept.filter((x) => x.from < m.to && x.to > m.from);
      if (r.rank < 50 || over.some((x) => I.all[x.r].rank >= 50 || I.all[x.r].rank === 0 || (x.from <= m.from && x.to >= m.to))) {
        if (i < 400) for (const n of look(m.r, free)) if (n.to - n.from < m.to - m.from) { let at = i + 1; while (at < M.length && longer(M[at], n) <= 0) at++; M.splice(at, 0, n); }
        continue;
      }
      kept = kept.filter((x) => !over.includes(x));
    }
    kept.push(m);
    free = l.t;
    for (const x of kept) free = free.slice(0, x.from) + S.GONE.repeat(x.to - x.from) + free.slice(x.to);
  }
  if (list === RULE) kept = kept.filter((m) => I.all[m.r].rank < 50 || I.all[m.r].wish === 'help' || !kept.some((h) => {
    if (I.all[h.r].rank !== 0 || h.to > m.from) return false;
    let i = h.to;
    while (i < m.from && inGroup(l.t.charCodeAt(i), 'GOESON')) i++;
    return i === m.from && (i > h.to || inGroup(l.t.charCodeAt(i), 'GOESON'));
  }));
  const wished: boolean[] = [];
  let best = -1;
  for (const m of kept) {
    const r = I.all[m.r];
    if (r.wish !== 'none') for (let i = m.from; i < m.to; i++) wished[i] = true;
    out.by.push({ ...m, list });
    if (r.follow) out.follow = true;
    if (r.rank > best || (r.rank === best && r.sure > out.sure)) { best = r.rank; if (out.wish !== r.wish) out.rules = []; out.wish = r.wish; out.sure = r.sure; out.rank = r.rank; }
    if (out.wish === r.wish && r.sure === out.sure) out.rules.push(list * RULES_A_LIST + m.r);
  }
  if (list === RULE) for (const c of free) if (c !== S.GONE && c !== S.SEP && c !== S.Q && !isName(c.charCodeAt(0))) out.left++;
  return wished;
}
const ANSWERS = new Set(['yes', 'no', 'you', 'all', 'nobody', 'name']);
const NEGATED = new Set(['team', 'attack', 'come', 'wait', 'help', 'keepup', 'provoke', 'move', 'hello', 'leave']), TOLD = new Set(['leave', 'come', 'wait', 'stop', 'move']), THEIRS = new Set(['team', 'attack', 'keepup', 'areyoubot', 'no', 'leave', 'come', 'bye']);
function before(t: string, from: number, group: string, opens = false): boolean {
  if (inGroup(t.charCodeAt(from), 'NEG')) return false;
  for (let i = from - 1; i >= 0; i--) {
    const c = t.charCodeAt(i);
    if (inGroup(c, group)) return !opens || i === 0 || t[i - 1] === S.SEP || inGroup(t.charCodeAt(i - 1), 'OPEN');
    if (!(inGroup(c, 'AX') || (opens && inGroup(c, 'ADV'))) || inGroup(c, 'STOPS')) return false;
  }
  return false;
}

function asLine(W: readonly Word[], said: readonly Said[]): Line {
  const l: Line = { t: '', at: [] };
  for (let i = 0; i < W.length; i++) {
    const s = said.find((x) => x.i === i);
    if (s !== undefined) { l.t += String.fromCharCode(NAME0 + s.who); l.at.push(i); i += s.n - 1; continue; }
    for (const c of W[i].t) { l.t += c; l.at.push(i); }
  }
  return l;
}

const ACTS = new Set<string>(['peace', 'team', 'provoke', 'leave', 'keepup', 'help', 'attack', 'come', 'wait', 'stop', 'move']);
let matcher: RegExpMatcher | null = null;
export function isRude(text: string): boolean {
  matcher ??= new RegExpMatcher({ ...englishDataset.build(), ...englishRecommendedTransformers });
  return matcher.hasMatch(text);
}

const lastOf = (w: Word): number => w.t.charCodeAt(w.t.length - 1);
const isHim = (W: readonly Word[], s: Said): boolean => s.good >= (s.word === 1 || !inGroup(W[s.i].t.charCodeAt(0), 'SAYS') ? 5 : 5.5) && !inGroup(W[s.i].t.charCodeAt(0), 'SPEAKS');
function mayStand(W: readonly Word[], s: Said, waits: string): boolean {
  if (s.word === 0 || W[s.i].at || (s.n > 1 && s.good >= 7)) return true;
  const a = s.i > 0 ? W[s.i - 1] : null, z = s.i + s.n < W.length ? W[s.i + s.n] : null, c = a === null ? 0 : a.t.charCodeAt(a.t.length - 1), d = z === null ? 0 : z.t.charCodeAt(0);
  if (s.n === 1 && inGroup(W[s.i].t.charCodeAt(0), 'NONAME')) return false;
  if (a === null && z === null) return true;
  if (z !== null && s.n === 1 && (z.t === sign('of') || (inGroup(W[s.i].t.charCodeAt(0), 'LOOKS') && inGroup(d, 'FOEN')))) return false;
  const b = s.i > 1 ? lastOf(W[s.i - 2]) : 0;
  if (a !== null && inGroup(c, 'NOTBEFORE') && !(isHim(W, s) && (inGroup(c, 'ISHIM') || (a.t === sign('not') && !inGroup(b, 'BE')))) && !(a.t === sign('you') && inGroup(b, 'TOYOU')) && !(a.t === sign('it') && inGroup(b, 'MOVES'))) return false;
  const inside = a !== null && z !== null && a.t !== S.SEP && z.t !== S.SEP && z.t !== S.Q && s.n === 1 && inGroup(W[s.i].t.charCodeAt(0), 'SAYS') && !inGroup(c, 'DETS');
  if (isHim(W, s) && !inside) return true;
  if (z !== null && s.n === 1 && inGroup(W[s.i].t.charCodeAt(0), 'AUXW') && inGroup(d, 'AUXN')) return false;
  return a === null || z === null || a.t === S.SEP || z.t === S.SEP || z.t === S.Q || inGroup(c, 'CALLS') || inGroup(c, 'OFHIM') || inGroup(c, 'DO') || (s.word === 1 && (inGroup(d, 'BE') || inGroup(c, 'WANT')));
}
const worth = (j: Judged): number => (j.wish === 'none' ? 0 : j.sure * 10) - 3 * j.left;

export function judged(text: string, w: ReadWorld): { W: Word[]; J: Judged; said: Said[] } {
  tables();
  const P = w.names.map(nameOf), W = clean(text, (x) => isCalled(x, P), isRude), all = findNames(W, P, w.waits === 'who').filter((s) => mayStand(W, s, w.waits)), sure = (s: Said): boolean => s.word === 0 || (s.n > 1 && isHim(W, s)), firm = all.filter(sure), some = all.filter((s) => !sure(s));
  let said = firm, J = judge(asLine(W, firm), w.waits);
  for (const x of some.length > 1 ? [...some.map((s) => [s]), some] : some.length > 0 ? [some] : []) {
    const S1 = [...firm, ...x], J1 = judge(asLine(W, S1), w.waits);
    const at = (i: number, g: string): boolean => i >= 0 && i < W.length && inGroup(W[i].t.charCodeAt(0), g);
    if (x.some((s) => isHim(W, s) && at(s.i - (at(s.i - 1, 'DETS') ? 2 : 1), 'OFHIM'))) { J = J1; said = S1; continue; }
    if (x.length === 1 && x[0].good >= 6 && x[0].n === 1 && J.rank >= 50 && J1.wish === J.wish && !at(x[0].i, 'CRIES') && (x[0].i === 0 || W.slice(x[0].i + 1).every((y) => y.raw === ''))) {
      const J2 = judge(asLine(W.filter((_, i) => i !== x[0].i), []), w.waits);
      if (J2.wish === J.wish && J2.sure === J.sure) { J = J1; said = S1; continue; }
    }
    const call = w.waits === 'who' || x.some((s) => isHim(W, s) || at(s.i, 'VOC') || (s.good >= 5 && J1.wish !== 'none' && (s.word === 1 || at(s.i, 'TITLE')) && (s.i === 0 || s.i + s.n === W.length)) || (s.good >= 5 && (at(s.i - 1, 'GREETS') || at(s.i - 1, 'DO') || at(s.i + s.n, 'GUYS') || (s.i === 0 && at(s.n, 'BE')) || at(s.i - (at(s.i - 1, 'DETS') ? 2 : 1), 'OFHIM') || (s.i === 0 && W.length > s.n && J1.wish !== 'none' && at(0, 'AUXW')) || (s.i === 0 && s.good >= 6 && J1.rank >= 50 && J1.rank > J.rank))));
    if (call || (W.length > x[0].n && x.some((s) => s.n > 1 && (s.word === 1 || s.good >= 7))) ? worth(J1) >= worth(J) : worth(J1) > worth(J) + (x.some((s) => at(s.i, 'SPEAKS')) ? 2 : 0)) { J = J1; said = S1; }
  }
  const loud = !W.some((x) => x.rude) ? [] : ['', sign('noob')].map((t) => judge(asLine(W.map((x) => (x.rude ? { ...x, t } : x)), said), w.waits));
  if (W.length > 1 && W.some((x) => x.slip)) {
    const M = W.map((x) => (x.slip === undefined ? x : { ...x, t: x.slip, rude: false })), K = judge(asLine(M, said), w.waits);
    if (K.wish !== 'none' && (K.left === 0 || (K.wish === 'question' && inGroup(M[1].t.charCodeAt(0), 'BE'))) && !M.some((x) => x.rude) && !(K.rank >= 50 && loud.some((x) => x.wish === K.wish))) return { W: M, J: K, said };
  }
  loud.forEach((K, i) => { if (K.sure > 0 && (J.wish === 'none' || (i === 0 && K.rank >= 50 && K.rank > J.rank))) J = K; });
  if (loud.length > 0) return { W, J, said };
  if (J.wish === 'none' && J.by.length === 0 && w.waits === '') { const again = secondTry(W, said); if (again !== null) J = again; }
  return { W, J, said };
}
function secondTry(W: readonly Word[], said: readonly Said[]): Judged | null {
  let best: Judged | null = null, n = 0;
  for (let i = 0; i < W.length && n < 40; i++) {
    const x = W[i], k = x.t === S.UNK ? 0 : x.t.length === 1 && x.raw !== '' && !x.long ? Math.max(weightOf(x.raw), 1) : 9;
    if (k > 1 || (k === 0 && isReal(x.raw)) || said.some((s) => i >= s.i && i < s.i + s.n)) continue;
    for (const c of nearOnes(x.raw, k === 0 ? 1.05 : 0.8)) {
      n++;
      const J = judge(asLine(W.map((y, j) => (j === i ? { ...y, t: known(c)! } : y)), said), '');
      if (J.sure < 2 || RANK[J.wish] < 50 || !J.by.some((b) => b.list !== REST)) continue;
      if (k > 0 && J.left > 0) J.sure = 1;
      if (best === null || worth(J) > worth(best)) best = J;
    }
  }
  return best;
}

function isAbout(t: string, i: number, about: (c: number) => boolean): boolean {
  let a = i - 1;
  while (a >= 0 && inGroup(t.charCodeAt(a), 'DETS')) a--;
  const c = a >= 0 ? t.charCodeAt(a) : 0, d = i + 1 < t.length ? t.charCodeAt(i + 1) : 0;
  if (a >= 0 && t[a] !== S.SEP) {
    const b = a > 0 ? t.charCodeAt(a - 1) : 0;
    if (inGroup(c, 'OFHIM') && !(b !== 0 && t[a] !== sign('for') && (t[a - 1] === sign('ur') || inGroup(b, 'DETS') || inGroup(b, 'PRAISEA')))) return true;
    if (inGroup(c, 'AND') && b !== 0 && ((isName(b) && about(b)) || (a > 1 && inGroup(b, 'YOU')))) return true;
    if ((inGroup(c, 'BE') && b !== 0 && (inGroup(b, 'YOU') || inGroup(b, 'ME') || inGroup(b, 'DETS'))) || (d !== 0 && t[a] === sign('tell') && t[i + 1] === sign('to'))) return true;
  }
  if (d !== 0 && inGroup(d, 'AND') && i + 2 < t.length && isName(t.charCodeAt(i + 2))) return isAbout(t, i + 2, about);
  return d !== 0 && inGroup(d, 'HEDOES') && !(i + 2 < t.length && (inGroup(t.charCodeAt(i + 2), 'YOU') || t[i + 2] === sign('that')));
}

function notAll(t: string, i: number): boolean {
  const a = i > 0 ? t.charCodeAt(i - 1) : 0, d = i + 1 < t.length ? t.charCodeAt(i + 1) : 0;
  return d === 0 ? a !== 0 && (inGroup(a, 'BE') || inGroup(a, 'AFTERS')) : inGroup(d, 'NOTALL') || (a !== 0 && inGroup(a, 'AFTERS'));
}

export function readLine(text: string, w: ReadWorld): Reading {
  const { W, J, said } = judged(text, w), r: Reading = { wish: J.wish as Wish, sure: J.wish === 'none' ? 0 : J.sure as 0 | 1 | 2, to: [], about: [], all: false, stranger: false, follow: J.follow, please: false, rude: false, plain: '', rules: J.rules };
  const t = J.full.t, put = (l: number[], k: number): void => { if (!r.to.includes(k) && !r.about.includes(k)) l.push(k); };
  const isOf = (c: number): boolean => r.about.includes(c - NAME0), skip: number[] = [];
  for (let i = 0; i < t.length; i++) if (isName(t.charCodeAt(i))) {
    if (i > 0 && t[i - 1] === sign('not') && r.wish !== 'none' && r.to.length + r.about.length > 0) { skip.push(t.charCodeAt(i) - NAME0); continue; }
    put(isAbout(t, i, isOf) ? r.about : r.to, t.charCodeAt(i) - NAME0);
  }
  for (const s of said) if (!skip.includes(s.who)) put(r.about, s.who);
  let calls = true;
  for (let i = 0; i < t.length; i++) {
    const c = t.charCodeAt(i);
    if (t[i] === sign('youall') || (inGroup(c, 'EVERY') && !(i > 0 && inGroup(t.charCodeAt(i - 1), 'HARMD')) && !(t[i] === sign('all') && notAll(t, i))) || (inGroup(c, 'ANYONE') && !(i + 1 < t.length && inGroup(t.charCodeAt(i + 1), 'HEDOES')))) r.all = true;
    if (i === 0 && (((t[0] === sign('who') || t[0] === sign('nobody')) && ACTS.has(r.wish)) || (t[0] === sign('any') && r.wish === 'team'))) r.all = true;
    if (calls && r.wish !== 'help' && inGroup(c, 'CROWD') && ((i > 0 && t[i] !== sign('team')) || (t.length > 1 && (inGroup(t.charCodeAt(1), 'FOLLOW') || inGroup(t.charCodeAt(1), 'HARMA') || inGroup(t.charCodeAt(1), 'MOVES'))))) r.all = true;
    calls &&= inGroup(c, 'HELLO') || t[i] === S.SEP;
  }
  const is = (x: Word, g: string): boolean => inGroup(x.t.charCodeAt(0), g), call = W.findIndex((x) => x.raw !== '' && (is(x, 'EVERY') || !(is(x, 'HELLO') || is(x, 'TAIL'))));
  if (call >= 0 && (is(W[call], 'EVERY') || is(W[call], 'CROWD')) && !J.full.at.includes(call)) r.all = true;
  if (r.wish === 'all' || (r.wish === 'team' && inGroup(t.charCodeAt(t.indexOf(sign('people')) - 1), 'SEEKS'))) r.all = true;
  if (w.waits === 'who' && r.wish === 'you' && r.to.length === 0 && r.about.length > 0) { r.wish = 'name'; r.to = r.about; r.about = []; }
  const words: string[] = [];
  let strange = 0, known = 0;
  for (const x of W) { if (x.raw === '') continue; const u = x.t === S.UNK || x.t === S.FOREIGN; if (u) strange++; else known++; if (u && x.raw > '~') continue; words.push(u ? x.raw : [...x.t].map((c) => wordOf(c.charCodeAt(0))).join(' ')); }
  r.plain = words.join(' ');
  r.please = t.includes(sign('pls')) || t.includes(sign('mercy')) || t.includes(sign('beg'));
  if (W.some((x) => x.rude) || (strange > 0 && !W.some((x) => x.slip) && isRude(text))) {
    r.rude = true;
    if (r.wish === 'none' && (strange + known < 4 || [...t].some((c) => c === sign('ur') || inGroup(c.charCodeAt(0), 'YOU')))) { r.wish = 'provoke'; r.sure = 2; r.rules = []; }
  }
  else if (w.waits === 'who' && r.wish === 'none' && strange > 0 && known < 3) r.stranger = true;
  const was = r.wish;
  if (SMALL_FIX.R1277P !== 0) shortWords(r, text, w.waits);
  if (r.wish !== was) r.rules = [];
  return r;
}

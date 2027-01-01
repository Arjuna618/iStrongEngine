export type CardFileName = (file: string) => string | undefined;

interface Words { t: string[]; k: string[]; g: boolean[]; }
const isPair = (key: string): boolean => key.startsWith('id~');
const topPart = (key: string): string => { const p = key.split('~'); return p[p[3] === '2' ? 4 : 3] ?? ''; };
const BASIC = 'basic';
function wordsOf(name: string, pair = false): Words {
  const w: Words = { t: [], k: [], g: [] };
  const put = (s: string, glued: boolean): void => { w.t.push(s); w.k.push(s.toLowerCase().replace(/[-,]+$/, '')); w.g.push(glued); };
  const re = /[^ -]+-?|-/g;
  for (let m = re.exec(name); m !== null; m = re.exec(name)) {
    const glued = m.index > 0 && name[m.index - 1] !== ' ';
    const d = (pair ? /^(.{2,})(drive-?)$/i : /^(.{2,})(drive)$/i).exec(m[0]);
    if (d) { put(d[1], glued); put(d[2], true); } else put(m[0], glued);
  }
  return w;
}
const likeWord = (a: Words, i: number, b: Words, j: number): number => {
  const x = a.g[i] && TAILS.test(a.k[i]), y = b.g[j] && TAILS.test(b.k[j]);
  return x === y && (!x || a.k[i - 1] === b.k[j - 1]) ? 1001 : 1000;
};
function newWords(hand: Words, card: Words): boolean[] {
  const a = card.k, b = hand.k, n = a.length, m = b.length, L: number[][] = [];
  for (let i = 0; i <= n; i++) {
    L.push(new Array<number>(m + 1).fill(0));
    if (i > 0) for (let j = 1; j <= m; j++) L[i][j] = Math.max(L[i - 1][j], L[i][j - 1], a[i - 1] === b[j - 1] ? L[i - 1][j - 1] + likeWord(card, i - 1, hand, j - 1) : 0);
  }
  const fresh = new Array<boolean>(n).fill(true), left: string[] = [];
  let i = n, j = m;
  while (i > 0 && j > 0) {
    if (a[i - 1] === b[j - 1] && L[i][j] === L[i - 1][j - 1] + likeWord(card, i - 1, hand, j - 1)) { fresh[i - 1] = false; i--; j--; } else if (L[i][j - 1] >= L[i - 1][j]) { left.push(b[j - 1]); j--; } else i--;
  }
  while (j > 0) left.push(b[--j]);
  for (let x = 0; x < n; x++) if (fresh[x]) { const at = left.indexOf(a[x]); if (at >= 0) { left.splice(at, 1); fresh[x] = false; } }
  return fresh;
}

interface Card { name: string; w: Words; on: boolean[]; end: boolean[]; from: number[]; to: number[]; whole: boolean; }
const LEADS = /^(first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth|and)$/;
const TAILS = /^(drive|topped|[0-9]+)$/;

function say(c: Card, i: number): void {
  if (i < 0 || i >= c.on.length || c.on[i]) return;
  for (let x = c.from[i]; x <= c.to[i]; x++) c.on[x] = true;
  if (c.to[i] > c.from[i]) c.end[c.to[i]] = true;
  hold(c);
}
function hold(c: Card): void {
  const w = c.w, n = c.on.length;
  for (let i = 0; i < n; i++) {
    if (!c.on[i]) continue;
    if (w.g[i] && !c.on[i - 1] && TAILS.test(w.k[i])) say(c, i - 1);
    if (i + 1 < n && !c.on[i + 1] && !c.end[i] && (w.g[i + 1] || LEADS.test(w.k[i]))) say(c, i + 1);
  }
}
function cardOf(hand: Words, handKey: string, name: string, key: string, nameOf: CardFileName): Card {
  const w = wordsOf(name, isPair(key)), n = w.k.length, fresh = newWords(hand, w);
  const c: Card = { name, w, on: new Array<boolean>(n).fill(false), end: new Array<boolean>(n).fill(false), from: w.k.map((_, i) => i), to: w.k.map((_, i) => i), whole: false };
  const have = new Set(handKey.replace(/^is-/, '').split(/[~.]/));
  for (const mine of [false, true]) for (const s of key.split(/[~.]/)) {
    if (s === '' || have.has(s) === mine) continue;
    const at = s.indexOf('-'), part = nameOf(s) ?? nameOf(s.slice(1)) ?? (at > 0 ? nameOf(s.slice(at + 1)) : undefined);
    if (part === undefined) continue;
    const p = wordsOf(part).k;
    for (let i = 0; i + p.length <= n; i++) {
      let is = true, one = !mine;
      for (let x = 0; x < p.length && is; x++) { is = w.k[i + x] === p[x]; one = one || fresh[i + x]; }
      if (!is || !one) continue;
      for (let x = i; x < i + p.length; x++) { c.from[x] = i; c.to[x] = i + p.length - 1; }
      if (mine) { for (let x = i; x < i + p.length; x++) c.on[x] = true; c.end[i + p.length - 1] = true; }
    }
  }
  const pair = isPair(handKey) ? handKey.split('~').slice(1, 3) : [], guns = isPair(key) ? key.split('~').slice(1, 3).filter((s) => pair.indexOf(s) < 0) : [], own = guns.length === 1 ? nameOf(guns[0]) : undefined;
  const topped = isPair(key) ? topPart(key) : '', topOwn = topped === '' || topped === BASIC ? undefined : nameOf(topped);
  const head = topped === '' ? 0 : w.k.indexOf('auto', topOwn !== undefined ? wordsOf(topOwn, true).k.length : 0) + 1, topNew = head > 0 && topped !== (isPair(handKey) ? topPart(handKey) : '');
  if (topNew) for (let i = 0; i < n; i++) { fresh[i] = c.on[i] = i < head; c.from[i] = c.to[i] = i; c.end[i] = i === head - 1; }
  if (own !== undefined) {
    const p = wordsOf(own, true).k, m = p.length, is = (at: number): boolean => at >= 0 && p.every((k, x) => w.k[at + x] === k), at = is(n - m) ? n - m : is(head) ? head : -1;
    if (at >= 0) for (let i = 0; i < n; i++) {
      const its = i >= at && i < at + m;
      fresh[i] = c.on[i] = its; c.end[i] = i === at + m - 1;
      if (its) { c.from[i] = at; c.to[i] = at + m - 1; }
    }
  }
  for (let i = 0; i < n; i++) if (fresh[i]) c.on[i] = true;
  c.whole = c.on.indexOf(true) < 0 || (guns.length === 0 && isPair(key) && topPart(key) === (isPair(handKey) ? topPart(handKey) : ''));
  hold(c);
  for (let i = 0; i < n; i++) if (c.on[i] && w.k[i] === 'and' && !(c.on[i - 1] && c.on[i + 1])) c.whole = true;
  return c;
}
function shown(c: Card): string {
  if (c.whole) return c.name;
  let s = '';
  for (let i = 0; i < c.on.length; i++) {
    if (!c.on[i]) continue;
    if (s !== '' && !(c.w.g[i] && c.on[i - 1])) s = s.replace(/-$/, '') + ' ';
    s += c.w.t[i];
  }
  return s.replace(/[-,]+$/, '').replace(/,(?= |$)/g, '');
}
function nextWord(c: Card, o: readonly Card[]): number {
  const last = c.on.lastIndexOf(true) + 1, first = c.on.indexOf(true) - 1;
  const rest = (x: Card): string => x.w.k.slice(x.on.lastIndexOf(true) + 1).join(' ');
  if (last < c.on.length && o.some((x) => rest(x) !== rest(c))) return last;
  if (first >= 0 && o.some((x) => x.w.k[x.on.indexOf(true) - 1] !== c.w.k[first])) return first;
  for (let i = 0; i < c.on.length; i++) if (!c.on[i] && o.some((x) => x.w.k.indexOf(c.w.k[i]) < 0)) return i;
  return -1;
}

export function realmCardWords(handName: string, handKey: string, names: readonly string[], keys: readonly string[], short: readonly boolean[],
  nameOf: CardFileName, out: string[]): void {
  const hand = wordsOf(handName, isPair(handKey)), cards: Card[] = [];
  out.length = 0;
  for (let j = 0; j < names.length; j++) {
    const c = cardOf(hand, handKey, names[j], keys[j], nameOf);
    if (!short[j]) c.whole = true;
    cards.push(c); out.push(shown(c));
  }
  for (let turn = 0; turn < 40; turn++) {
    const by = new Map<string, number[]>();
    for (let j = 0; j < out.length; j++) { const k = out[j].toLowerCase(), l = by.get(k); if (k === '') continue; if (l) l.push(j); else by.set(k, [j]); }
    let like = false;
    for (const l of by.values()) {
      if (l.length < 2) continue;
      const add = l.map((j) => (cards[j].whole ? -1 : nextWord(cards[j], l.filter((x) => x !== j).map((x) => cards[x]))));
      for (let i = 0; i < l.length; i++) {
        const c = cards[l[i]];
        if (c.whole) continue;
        like = true;
        if (add[i] < 0) c.whole = true; else say(c, add[i]);
        out[l[i]] = shown(c);
      }
    }
    if (!like) return;
  }
}

const placeOf = (part: string): string => /^[LKCNM][0-9]+(?=-)/.exec(part)?.[0] ?? part.charAt(0);
export function realmShotStep(hand: string, card: string): string {
  const h = hand.split('~'), c = card.split('~'), pack = h[0] === 'ir', was = pack ? h.slice(2) : [];
  if (c[0] !== 'ir' || c[1] !== (pack ? h[1] : hand.replace(/^is-/, ''))) return '';
  let step = '';
  for (let i = 2; i < c.length; i++) {
    const at = was.indexOf(c[i]);
    if (at >= 0) was.splice(at, 1); else if (step === '') step = c[i]; else return '';
  }
  return /^[CKNML][0-9]+-/.test(step) && (was.length === 0 || (was.length === 1 && placeOf(was[0]) === placeOf(step))) ? step : '';
}

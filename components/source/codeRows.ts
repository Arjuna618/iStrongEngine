export interface Lines { starts: Uint32Array; cols: Uint32Array; count: number }
export interface Rows { starts: Uint32Array; line: Uint32Array; first: Uint32Array; count: number }

export function linesOf(text: string): Lines {
  const n = text.length;
  let breaks = 0;
  for (let i = 0; i < n; i++) if (text.charCodeAt(i) === 10) breaks++;
  const endsWithBreak = n > 0 && text.charCodeAt(n - 1) === 10;
  const count = Math.max(1, endsWithBreak ? breaks : breaks + 1);
  const starts = new Uint32Array(count + 1), cols = new Uint32Array(count);
  let k = 0, from = 0, more = 0;
  for (let i = 0; i < n; i++) {
    const c = text.charCodeAt(i);
    if (c === 9) more += 3;
    else if (c === 10) {
      if (k < count) cols[k] = i - from + more;
      k++;
      if (k <= count) starts[k] = i + 1;
      from = i + 1; more = 0;
    } else if (c >= 0x2e80 && isWide(c)) more++;
  }
  if (from < n && k < count) cols[k] = n - from + more;
  starts[count] = endsWithBreak ? n : n + 1;
  return { starts, cols, count };
}
const isWide = (c: number) => c >= 0x2e80 && (c < 0xd800 || c > 0xdfff) && (c < 0xe000 || c > 0xfaff) && !(c >= 0xfe00 && c <= 0xfe0f) && c !== 0xfeff;

export function lineEndOf(text: string, lines: Lines, i: number): number {
  const s = lines.starts[i];
  let e = Math.min(text.length, lines.starts[i + 1] - 1);
  if (e > s && text.charCodeAt(e - 1) === 13) e--;
  return e;
}

export function columnAt(dl: number, lx: number, x: (c: number) => number, letter: boolean): number {
  if (dl <= 0 || lx <= 0) return 0;
  let lo = 0, hi = dl;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (x(mid) <= lx) lo = mid; else hi = mid - 1; }
  if (letter) return Math.min(lo, dl - 1);
  if (lo < dl && x(lo + 1) - lx < lx - x(lo)) lo++;
  return lo;
}
const isWordCh = (c: number) => (c >= 48 && c <= 57) || (c >= 65 && c <= 90) || (c >= 97 && c <= 122) || c === 95 || c === 36 || c > 127;
const isSpaceCh = (c: number) => c === 32 || c === 9;
export function wordSpan(text: string, p: number, s: number, e: number): [number, number] {
  if (e <= s) return [s, s];
  const at = p < e ? p : e - 1;
  const c = text.charCodeAt(at);
  const same = isWordCh(c) ? isWordCh : isSpaceCh(c) ? isSpaceCh : null;
  if (!same) return [at, at + 1];
  let a0 = at, a1 = at + 1;
  while (a0 > s && same(text.charCodeAt(a0 - 1))) a0--;
  while (a1 < e && same(text.charCodeAt(a1))) a1++;
  return [a0, a1];
}

function rowCut(text: string, s: number, e: number, cols: number): number {
  let w = 0, p = s, space = -1, mark = -1, spaceW = 0, markW = 0, words = false;
  for (; p < e; p++) {
    const c = text.charCodeAt(p);
    w = c === 9 ? (Math.floor(w / 4) + 1) * 4 : w + (c >= 0x2e80 && isWide(c) ? 2 : 1);
    if (w > cols) break;
    if (c === 32 || c === 9) { if (words) { space = p + 1; spaceW = w; } }
    else {
      words = true;
      if (c === 44 || c === 59 || c === 41 || c === 93 || c === 125 || c === 124) { mark = p + 1; markW = w; }
    }
  }
  if (p >= e) return e;
  let q = p;
  while (q < e && q - p < cols && (text.charCodeAt(q) === 32 || text.charCodeAt(q) === 9)) q++;
  if (q > p && words) return q;
  if (space > s && spaceW >= cols * 0.4) return space;
  if (mark > s && markW >= cols * 0.4) return mark;
  if (space > s) return space;
  const h = text.charCodeAt(p);
  if (p - 1 > s && h >= 0xdc00 && h <= 0xdfff) p--;
  return Math.max(s + 1, p);
}

export function rowsOf(text: string, lines: Lines, cols: number): Rows {
  const wide = Math.max(8, Math.floor(cols)), first = new Uint32Array(lines.count + 1);
  let size = lines.count + 1024, starts = new Uint32Array(size), line = new Uint32Array(size), n = 0;
  const add = (at: number, i: number) => {
    if (n === size) {
      size *= 2;
      const a = new Uint32Array(size), b = new Uint32Array(size);
      a.set(starts); b.set(line); starts = a; line = b;
    }
    starts[n] = at; line[n] = i; n++;
  };
  for (let i = 0; i < lines.count; i++) {
    const s = lines.starts[i];
    first[i] = n;
    add(s, i);
    if (lines.cols[i] <= wide) continue;
    const e = lineEndOf(text, lines, i);
    for (let p = rowCut(text, s, e, wide); p < e; p = rowCut(text, p, e, wide)) add(p, i);
  }
  first[lines.count] = n;
  return { starts, line, first, count: n };
}

export function rowEndOf(text: string, lines: Lines, rows: Rows, r: number): number {
  const i = rows.line[r];
  return r + 1 < rows.first[i + 1] ? rows.starts[r + 1] : lineEndOf(text, lines, i);
}

export function lastAt(list: Uint32Array, count: number, pos: number): number {
  let lo = 0, hi = count - 1;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (list[mid] <= pos) lo = mid; else hi = mid - 1; }
  return lo;
}

export interface WallBox { x0: number; y0: number; x1: number; y1: number; r: number; g: number; b: number; a: number }

export const CELL = 1200, PAST = 4;
export const FACE_VERT = 10;
export const LINE_INST = 13;

const STEP = 90, LINE_STEP = 30, TOUCH = 0.75, OVER = 1.1;

export class WallMesh {
  faces = new Float32Array(4096); nf = 0;
  lines = new Float32Array(4096); nl = 0;
  quad(nx: number, ny: number, nz: number, w: WallBox): void {
    if ((this.nf + 6) * FACE_VERT > this.faces.length) { const d = new Float32Array(this.faces.length * 2); d.set(this.faces); this.faces = d; }
    const d = this.faces;
    for (let i = 0, o = this.nf * FACE_VERT; i < 6; i++, o += FACE_VERT) {
      const q = (i < 3 ? i : i === 3 ? 0 : i - 2) * 3;
      d[o] = V[q]; d[o + 1] = V[q + 1]; d[o + 2] = V[q + 2]; d[o + 3] = nx; d[o + 4] = ny; d[o + 5] = nz; d[o + 6] = w.r; d[o + 7] = w.g; d[o + 8] = w.b; d[o + 9] = w.a;
    }
    this.nf += 6;
  }
  line(way: number, w: WallBox): void {
    if ((this.nl + 1) * LINE_INST > this.lines.length) { const d = new Float32Array(this.lines.length * 2); d.set(this.lines); this.lines = d; }
    const d = this.lines, o = this.nl++ * LINE_INST;
    d[o] = V[0]; d[o + 1] = V[1]; d[o + 2] = V[2]; d[o + 3] = way === 0 ? 1 : 0; d[o + 4] = way === 1 ? 1 : 0; d[o + 5] = way === 2 ? 1 : 0; d[o + 6] = V[3]; d[o + 7] = V[4]; d[o + 8] = V[5];
    d[o + 9] = w.r; d[o + 10] = w.g; d[o + 11] = w.b; d[o + 12] = w.a;
  }
}

const alike = (p: WallBox, q: WallBox): boolean => p.r === q.r && p.g === q.g && p.b === q.b && p.a === q.a;

const V = new Float64Array(12);
interface Seg { at: number; a: number; b: number; box: WallBox; ew: boolean }
const NOBODY: WallBox = { x0: 0, y0: 0, x1: 0, y1: 0, r: 0, g: 0, b: 0, a: 1 };
const BOXES: WallBox[] = [], RANKS: number[] = [];
class Segs {
  list: Seg[] = []; n = 0;
  add(at: number, a: number, b: number, box: WallBox, ew = false): void {
    const s = this.list[this.n];
    if (s === undefined) this.list.push({ at, a, b, box, ew }); else { s.at = at; s.a = a; s.b = b; s.box = box; s.ew = ew; }
    this.n++;
  }
  join(): void {
    const L = this.list, n = this.n;
    for (let i = 1; i < n; i++) {
      const s = L[i]; let j = i - 1;
      while (j >= 0 && (Math.abs(L[j].at - s.at) > TOUCH ? L[j].at - s.at : L[j].a - s.a) > 0) { L[j + 1] = L[j]; j--; }
      L[j + 1] = s;
    }
    let m = 0;
    for (let i = 0; i < n; i++) {
      const g = L[i], l = m > 0 ? L[m - 1] : null;
      if (l !== null && Math.abs(l.at - g.at) <= TOUCH && g.a <= l.b + TOUCH && alike(l.box, g.box)) { if (g.b > l.b) l.b = g.b; }
      else { L[i] = L[m]; L[m++] = g; }
    }
    this.n = m;
  }
}
class Spans {
  at = new Float64Array(64); n = 0;
  add(a: number, b: number): void {
    if (this.n * 2 + 2 > this.at.length) { const d = new Float64Array(this.at.length * 2); d.set(this.at); this.at = d; }
    const S = this.at; let j = this.n++ * 2;
    while (j > 0 && S[j - 2] > a) { S[j] = S[j - 2]; S[j + 1] = S[j - 1]; j -= 2; }
    S[j] = a; S[j + 1] = b;
  }
  open(a: number, b: number, where: number, box: WallBox, out: Segs): void {
    const S = this.at; let at = a;
    for (let i = 0; i < this.n * 2; i += 2) { if (S[i] > at + TOUCH) out.add(where, at, Math.min(S[i], b), box); if (S[i + 1] > at) at = S[i + 1]; if (at >= b) break; }
    if (at < b - TOUCH) out.add(where, at, b, box);
  }
}
const SIDES = [new Segs(), new Segs(), new Segs(), new Segs()], SEAMS = new Segs(), HIDES = [new Spans(), new Spans(), new Spans(), new Spans()];
const CORNERS = new Set<number>();

const mine = (v: number): boolean => v >= 0 && v < CELL;
const numberOf = (a: number, b: number): number => { const v = Math.sin(a * 0.0173 + b * 0.0311) * 43758.5453; return v - Math.floor(v); };
function level(out: WallMesh, g: Seg, z: number, ew: boolean, thin: boolean, cx: number, cy: number): void {
  const at = g.at, a = g.a, b = g.b, p = a > 0 ? a - OVER : 0, q = b < CELL ? b + OVER : CELL;
  if (b - a < 0.5 || q <= p) return;
  const own = numberOf((ew ? cx : cy) + at, z + (ew ? 7 : 0)), o = thin ? -1 - own : own, base = ew ? cy : cx;
  const n = Math.max(1, Math.ceil((q - p) / LINE_STEP)), len = (q - p) / n;
  for (let i = 0; i < n; i++) { const t = p + len * i; V[0] = ew ? at : t; V[1] = ew ? t : at; V[2] = z; V[3] = len; V[4] = base + t; V[5] = o; out.line(ew ? 1 : 0, g.box); }
}
function post(out: WallMesh, x: number, y: number, w: WallBox, height: number, cx: number, cy: number): void {
  if (!mine(x) || !mine(y)) return;
  const k = Math.round(x) * 4096 + Math.round(y);
  if (CORNERS.has(k)) return;
  CORNERS.add(k);
  const n = Math.ceil(height / LINE_STEP), len = (height + OVER) / n, own = numberOf(cx + x, cy + y);
  for (let i = 0; i < n; i++) { V[0] = x; V[1] = y; V[2] = V[4] = len * i; V[3] = len; V[5] = own; out.line(2, w); }
}

export function buildCell(all: readonly WallBox[], cx: number, cy: number, height: number, out: WallMesh): void {
  out.nf = 0; out.nl = 0;
  const boxes = BOXES, ranks = RANKS, lo = -PAST, hi = CELL + PAST;
  let count = 0;
  for (let i = 0; i < all.length; i++) {
    const w = all[i], x0 = Math.max(lo, w.x0 - cx), y0 = Math.max(lo, w.y0 - cy), x1 = Math.min(hi, w.x1 - cx), y1 = Math.min(hi, w.y1 - cy);
    if (!(x1 > x0 && y1 > y0)) continue;
    if (count === boxes.length) { boxes.push({ ...NOBODY }); ranks.push(0); }
    const o = boxes[count++]; o.x0 = x0; o.y0 = y0; o.x1 = x1; o.y1 = y1; o.r = w.r; o.g = w.g; o.b = w.b; o.a = w.a;
  }
  const [S, N, E, W] = SIDES, [s, n, e, v] = HIDES;
  S.n = N.n = E.n = W.n = SEAMS.n = 0; CORNERS.clear();
  for (let i = 0; i < count; i++) {
    const w = boxes[i];
    let rank = 0;
    s.n = n.n = e.n = v.n = 0;
    for (let j = 0; j < count; j++) {
      const o = boxes[j];
      if (o.x0 > w.x1 + TOUCH || o.x1 < w.x0 - TOUCH || o.y0 > w.y1 + TOUCH || o.y1 < w.y0 - TOUCH || j === i) continue;
      if (o.a < 1 && w.a >= 1) continue;
      const inX = o.x1 > w.x0 + TOUCH && o.x0 < w.x1 - TOUCH, inY = o.y1 > w.y0 + TOUCH && o.y0 < w.y1 - TOUCH;
      const lies = inX && inY, over = lies && (j > i || (w.a < 1 && o.a >= 1)) ? -TOUCH : TOUCH;
      if (lies && j < i) rank++;
      if (inX && o.y1 > w.y1 + over) { s.add(o.x0, o.x1); if (o.y0 > w.y1 - TOUCH && !alike(o, w)) SEAMS.add(w.y1, Math.max(w.x0, o.x0), Math.min(w.x1, o.x1), w, false); }
      if (inX && o.y0 < w.y0 - over) n.add(o.x0, o.x1);
      if (inY && o.x1 > w.x1 + over) { e.add(o.y0, o.y1); if (o.x0 > w.x1 - TOUCH && !alike(o, w)) SEAMS.add(w.x1, Math.max(w.y0, o.y0), Math.min(w.y1, o.y1), w, true); }
      if (inY && o.x0 < w.x0 - over) v.add(o.y0, o.y1);
    }
    ranks[i] = rank;
    s.open(w.x0, w.x1, w.y1, w, S); n.open(w.x0, w.x1, w.y0, w, N); e.open(w.y0, w.y1, w.x1, w, E); v.open(w.y0, w.y1, w.x0, w, W);
  }
  for (let i = 0; i < count; i++) {
    const w = boxes[i], z = height + (i % 7) * 0.02 + Math.min(ranks[i], 6) * 0.2, m = w.a < 1 ? 0 : 0.4;
    const X0 = Math.max(0, w.x0) - m, Y0 = Math.max(0, w.y0) - m, X1 = Math.min(CELL, w.x1) + m, Y1 = Math.min(CELL, w.y1) + m;
    if (X1 - X0 <= 2 * m + 0.01 || Y1 - Y0 <= 2 * m + 0.01) continue;
    const nx = Math.max(1, Math.ceil((X1 - X0) / STEP)), ny = Math.max(1, Math.ceil((Y1 - Y0) / STEP));
    V[2] = V[5] = V[8] = V[11] = z;
    for (let gx = 0; gx < nx; gx++) for (let gy = 0; gy < ny; gy++) {
      V[0] = V[9] = X0 + (X1 - X0) * gx / nx; V[3] = V[6] = X0 + (X1 - X0) * (gx + 1) / nx; V[1] = V[4] = Y0 + (Y1 - Y0) * gy / ny; V[7] = V[10] = Y0 + (Y1 - Y0) * (gy + 1) / ny;
      out.quad(0, 0, 1, w);
    }
  }
  for (let i = 0; i < SEAMS.n; i++) { const g = SEAMS.list[i]; if (mine(g.at)) level(out, g, height + 0.1, g.ew, true, cx, cy); }
  for (let q = 0; q < 4; q++) {
    const L = SIDES[q], ew = q > 1, nx = q === 2 ? 1 : q === 3 ? -1 : 0, ny = q === 0 ? 1 : q === 1 ? -1 : 0;
    L.join();
    for (let j = 0; j < L.n; j++) {
      const g = L.list[j];
      if (!mine(g.at)) continue;
      const w = g.box, from = Math.max(0, g.a), to = Math.min(CELL, g.b);
      if (to > from) {
        const k = Math.max(1, Math.ceil((to - from) / STEP));
        for (let i = 0; i < k; i++) {
          let a = from + (to - from) * i / k, b = from + (to - from) * (i + 1) / k;
          if (ny > 0 || nx < 0) { const t = a; a = b; b = t; }
          if (ew) { V[0] = V[3] = V[6] = V[9] = g.at; V[1] = V[10] = a; V[4] = V[7] = b; }
          else { V[1] = V[4] = V[7] = V[10] = g.at; V[0] = V[9] = a; V[3] = V[6] = b; }
          V[2] = V[5] = 0; V[8] = V[11] = height;
          out.quad(nx, ny, 0, w);
        }
      }
      level(out, g, height, ew, false, cx, cy);
      level(out, g, 0, ew, false, cx, cy);
      if (ew) { post(out, g.at, g.a, w, height, cx, cy); post(out, g.at, g.b, w, height, cx, cy); } else { post(out, g.a, g.at, w, height, cx, cy); post(out, g.b, g.at, w, height, cx, cy); }
    }
  }
}

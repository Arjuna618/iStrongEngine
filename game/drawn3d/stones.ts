import { mmOpenKind } from '../magicMaze';

export interface Stone { active: boolean; x: number; y: number; halfW: number; halfH: number; kind?: number }
export interface Shown { wallDrawAlpha(w: Stone): number }

const HIDES = 0.5;
const MOST = 256;

const grown = (a: Int32Array, n: number): Int32Array => { if (a.length >= n) return a; const m = new Int32Array(Math.max(n, a.length * 2)); m.set(a); return m; };

export class Stones {
  cell = 60; n = 0;
  made = 0;
  private w = new Float64Array(0); private had = -1;
  private bx = 0; private by = 0; private size = 120; private nx = 0; private ny = 0;
  private head = new Int32Array(0); private next = new Int32Array(0); private who = new Int32Array(0);

  take(walls: readonly Stone[], cell: number, shown: Shown): this {
    const n = walls.length;
    if (this.w.length < n * 5) { const m = new Float64Array(Math.max(n * 5, this.w.length * 2)); m.set(this.w); this.w = m; }
    const d = this.w; let other = n !== this.had || cell !== this.cell;
    for (let i = 0, o = 0; i < n; i++, o += 5) {
      const q = walls[i], kind = q.kind, is = !q.active ? 0 : kind === undefined || kind === 0 ? 1 : shown.wallDrawAlpha(q) > HIDES ? (mmOpenKind(kind) ? 2 : 1) : 0;
      if (d[o] === q.x && d[o + 1] === q.y && d[o + 2] === q.halfW && d[o + 3] === q.halfH && d[o + 4] === is) continue;
      d[o] = q.x; d[o + 1] = q.y; d[o + 2] = q.halfW; d[o + 3] = q.halfH; d[o + 4] = is; other = true;
    }
    if (other) { this.had = n; this.cell = cell; this.make(n); }
    return this;
  }

  private make(n: number): void {
    this.made++; this.n = 0;
    const d = this.w; let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let o = 0; o < n * 5; o += 5) {
      if (d[o + 4] === 0) continue;
      this.n++; x0 = Math.min(x0, d[o] - d[o + 2]); x1 = Math.max(x1, d[o] + d[o + 2]); y0 = Math.min(y0, d[o + 1] - d[o + 3]); y1 = Math.max(y1, d[o + 1] + d[o + 3]);
    }
    if (this.n === 0) { this.nx = this.ny = 0; return; }
    const s = this.size = Math.max(2 * this.cell, 90, (x1 - x0) / MOST, (y1 - y0) / MOST);
    this.bx = x0; this.by = y0; this.nx = Math.floor((x1 - x0) / s) + 1; this.ny = Math.floor((y1 - y0) / s) + 1;
    const all = this.nx * this.ny; this.head = grown(this.head, all); this.head.fill(-1, 0, all);
    let k = 0;
    for (let i = 0, o = 0; i < n; i++, o += 5) {
      if (d[o + 4] === 0) continue;
      const i0 = Math.floor((d[o] - d[o + 2] - x0) / s), i1 = Math.floor((d[o] + d[o + 2] - x0) / s), j0 = Math.floor((d[o + 1] - d[o + 3] - y0) / s), j1 = Math.floor((d[o + 1] + d[o + 3] - y0) / s);
      for (let a = i0; a <= i1; a++) for (let b = j0; b <= j1; b++) {
        const c = a * this.ny + b; this.next = grown(this.next, k + 1); this.who = grown(this.who, k + 1);
        this.next[k] = this.head[c]; this.who[k] = o; this.head[c] = k++;
      }
    }
  }

  first(x: number, y: number, ux: number, uy: number, len: number, drives: boolean): number {
    if (this.n === 0 || !(len > 0)) return len;
    const ix = 1 / (Math.abs(ux) < 1e-12 ? 1e-12 : ux), iy = 1 / (Math.abs(uy) < 1e-12 ? 1e-12 : uy), s = this.size, d = this.w;
    let a = (this.bx - x) * ix, b = (this.bx + this.nx * s - x) * ix, t0 = Math.max(0, Math.min(a, b)), t1 = Math.min(len, Math.max(a, b));
    a = (this.by - y) * iy; b = (this.by + this.ny * s - y) * iy; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b));
    if (t0 >= t1) return len;
    const gx = (x + ux * t0 - this.bx) / s, gy = (y + uy * t0 - this.by) / s, si = ix < 0 ? -1 : 1, sj = iy < 0 ? -1 : 1, du = s * Math.abs(ix), dv = s * Math.abs(iy);
    let i = Math.min(this.nx - 1, Math.max(0, Math.floor(gx))), j = Math.min(this.ny - 1, Math.max(0, Math.floor(gy)));
    let u = t0 + (si < 0 ? gx - i : i + 1 - gx) * du, v = t0 + (sj < 0 ? gy - j : j + 1 - gy) * dv, best = len;
    for (;;) {
      for (let k = this.head[i * this.ny + j]; k >= 0; k = this.next[k]) {
        const o = this.who[k]; if (drives && d[o + 4] === 2) continue;
        const ax = (d[o] - d[o + 2] - x) * ix, bx = (d[o] + d[o + 2] - x) * ix, ay = (d[o + 1] - d[o + 3] - y) * iy, by = (d[o + 1] + d[o + 3] - y) * iy;
        const from = Math.max(0, ax < bx ? ax : bx, ay < by ? ay : by), to = Math.min(ax < bx ? bx : ax, ay < by ? by : ay);
        if (from < to && from < best) best = from;
      }
      const end = u < v ? u : v;
      if (best <= end || end >= t1) return best;
      if (u < v) { i += si; u += du; if (i < 0 || i >= this.nx) return best; } else { j += sj; v += dv; if (j < 0 || j >= this.ny) return best; }
    }
  }
}

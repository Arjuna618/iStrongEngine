import { type Sink, DECAL } from './sink';

export interface FlatPoly { at: number; n: number; r: number; g: number; b: number; a: number; hash: number; after: number }

export class Pen {
  globalAlpha = 1; fillStyle: unknown = '#000000'; strokeStyle: unknown = '#000000'; lineWidth = 1; lineJoin = 'round'; lineCap = 'butt';
  readonly polys: FlatPoly[] = []; polyN = 0;
  pts = new Float64Array(256); private ptN = 0;
  private tx = 0; private ty = 0;
  private stack = new Float64Array(3 * 16); private sp = 0;
  private arcs = 0; private ax = 0; private ay = 0; private ar = 0; private hole = 0; private from = 0;
  private colours = new Map<string, Float64Array>();

  constructor(private sink: Sink) {}

  private since = 0;
  begin(): void { this.since = 0; this.polyN = 0; this.ptN = 0; this.tx = 0; this.ty = 0; this.sp = 0; this.globalAlpha = 1; this.arcs = 0; this.from = 0; }

  private colour(s: unknown): Float64Array {
    const k = typeof s === 'string' ? s : '#808080';
    let c = this.colours.get(k);
    if (c === undefined) {
      c = new Float64Array([0.5, 0.5, 0.5, 1]);
      if (k[0] === '#') {
        const h = k.length <= 5 ? k.slice(1).replace(/./g, '$&$&') : k.slice(1);
        for (let i = 0; i < 4; i++) c[i] = h.length >= i * 2 + 2 ? parseInt(h.slice(i * 2, i * 2 + 2), 16) / 255 : 1;
      } else {
        const m = k.match(/[\d.]+/g);
        if (m !== null && m.length >= 3) { for (let i = 0; i < 3; i++) c[i] = Number(m[i]) / 255; c[3] = m.length > 3 ? Number(m[3]) : 1; }
      }
      if (this.colours.size > 400) this.colours.clear();
      this.colours.set(k, c);
    }
    return c;
  }

  save(): void { const o = Math.min(this.sp++, 15) * 3; this.stack[o] = this.tx; this.stack[o + 1] = this.ty; this.stack[o + 2] = this.globalAlpha; }
  restore(): void { if (this.sp > 0) this.sp--; const o = Math.min(this.sp, 15) * 3; this.tx = this.stack[o]; this.ty = this.stack[o + 1]; this.globalAlpha = this.stack[o + 2]; }
  translate(x: number, y: number): void { this.tx += x; this.ty += y; }

  beginPath(): void { this.arcs = 0; this.ptN = this.from; }
  arc(x: number, y: number, r: number, _a0: number, _a1: number, back = false): void {
    if (back && this.arcs > 0) { this.hole = r; this.arcs = 2; return; }
    this.arcs = 1; this.ax = x + this.tx; this.ay = y + this.ty; this.ar = r; this.hole = 0;
  }
  moveTo(x: number, y: number): void { this.lineTo(x, y); }
  lineTo(x: number, y: number): void {
    if ((this.ptN + 1) * 2 > this.pts.length) { const p = new Float64Array(this.pts.length * 2); p.set(this.pts); this.pts = p; }
    this.pts[this.ptN * 2] = x + this.tx; this.pts[this.ptN * 2 + 1] = y + this.ty; this.ptN++;
  }
  closePath(): void {}

  fill(_rule?: string): void {
    const c = this.colour(this.fillStyle), a = c[3] * this.globalAlpha;
    if (this.arcs === 1) { this.sink.mark(1, this.ax, this.ay, this.ar, this.ar, 0, c[0], c[1], c[2], a, 0, 0); return; }
    if (this.arcs === 2) { this.sink.mark(2, this.ax, this.ay, this.ar, this.ar, this.ar > 0 ? this.hole / this.ar : 0, c[0], c[1], c[2], a, 0, 0); return; }
    const n = this.ptN - this.from;
    if (n < 3 || !(a > 0.003)) return;
    let h = 2166136261 >>> 0;
    for (let i = this.from * 2; i < this.ptN * 2; i++) h = Math.imul(h ^ Math.round(this.pts[i] * 16), 16777619) >>> 0;
    let p = this.polys[this.polyN];
    if (p === undefined) { p = { at: 0, n: 0, r: 0, g: 0, b: 0, a: 0, hash: 0, after: 0 }; this.polys.push(p); }
    this.polyN++;
    p.at = this.from; p.n = n; p.r = c[0]; p.g = c[1]; p.b = c[2]; p.a = a; p.hash = h; p.after = this.since = this.sink.decN;
    this.from = this.ptN;
  }
  stroke(): void {}

  fillRect(x: number, y: number, w: number, h: number): void {
    const c = this.colour(this.fillStyle), a = c[3] * this.globalAlpha, s = this.sink;
    s.mark(0, x + this.tx + w / 2, y + this.ty + h / 2, w / 2, h / 2, 0, c[0], c[1], c[2], a, 0, 1);
    while (s.decN - 1 > this.since && this.joined(s.dec, (s.decN - 2) * DECAL, (s.decN - 1) * DECAL)) s.decN--;
  }
  private joined(d: Float32Array, p: number, q: number): boolean {
    if (d[p + 4] !== 0 || d[q + 4] !== 0) return false;
    for (let i = 8; i < 12; i++) if (d[p + i] !== d[q + i]) return false;
    const T = 0.1;
    for (let k = 0; k < 2; k++) {
      const o = 1 - k;
      if (Math.abs(d[p + o] - d[q + o]) > T || Math.abs(d[p + 2 + o] - d[q + 2 + o]) > T) continue;
      if (Math.abs(d[p + k] + d[p + 2 + k] - (d[q + k] - d[q + 2 + k])) > T) continue;
      const lo = d[p + k] - d[p + 2 + k], hi = d[q + k] + d[q + 2 + k];
      d[p + k] = (lo + hi) / 2; d[p + 2 + k] = (hi - lo) / 2;
      return true;
    }
    return false;
  }
  strokeRect(x: number, y: number, w: number, h: number): void {
    const c = this.colour(this.strokeStyle);
    this.sink.mark(3, x + this.tx + w / 2, y + this.ty + h / 2, w / 2, h / 2, this.lineWidth / 2, c[0], c[1], c[2], c[3] * this.globalAlpha, 0, 0);
  }
}

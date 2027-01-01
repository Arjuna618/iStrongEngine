import { fillWhole } from './fill';
import type { ArrasSolid } from '../../utils/solidArras';

export const VERT = 14;
const NO_EDGE = 9;

export interface Mesh3 { readonly data: Float32Array; readonly verts: number; readonly hull: number; readonly skip: number }

type Pt = readonly [number, number];

class Build {
  private a: number[] = [];
  private hullAt = -1;
  private skipAt = 0;
  endSkip(): void { this.skipAt = this.a.length / VERT; }
  v(px: number, py: number, pz: number, nx: number, ny: number, nz: number, hx: number, hy: number, hz: number,
    e0: number, e1: number, e2: number, e3: number, part = 0): void {
    this.a.push(px, py, pz, nx, ny, nz, hx, hy, hz, e0, e1, e2, e3, part);
  }
  endHull(): void { this.hullAt = this.a.length / VERT; }
  done(): Mesh3 {
    const a = this.a, verts = a.length / VERT;
    for (let t = 0; t + 2 < verts; t += 3) {
      const p = t * VERT, q = p + VERT, r = q + VERT;
      const ux = a[q] - a[p], uy = a[q + 1] - a[p + 1], uz = a[q + 2] - a[p + 2], vx = a[r] - a[p], vy = a[r + 1] - a[p + 1], vz = a[r + 2] - a[p + 2];
      const nx = a[p + 3] + a[q + 3] + a[r + 3], ny = a[p + 4] + a[q + 4] + a[r + 4], nz = a[p + 5] + a[q + 5] + a[r + 5];
      if ((uy * vz - uz * vy) * nx + (uz * vx - ux * vz) * ny + (ux * vy - uy * vx) * nz < 0) for (let k = 0; k < VERT; k++) { const x = a[q + k]; a[q + k] = a[r + k]; a[r + k] = x; }
    }
    return { data: Float32Array.from(this.a), verts, hull: this.hullAt < 0 ? verts : this.hullAt, skip: this.skipAt };
  }
}

function tidy(pts: readonly Pt[]): Pt[] {
  const out: Pt[] = [];
  for (const p of pts) {
    const l = out[out.length - 1];
    if (l === undefined || Math.abs(l[0] - p[0]) + Math.abs(l[1] - p[1]) > 1e-6) out.push(p);
  }
  while (out.length > 1 && Math.abs(out[0][0] - out[out.length - 1][0]) + Math.abs(out[0][1] - out[out.length - 1][1]) <= 1e-6) out.pop();
  let area = 0;
  for (let i = 0; i < out.length; i++) { const a = out[i], b = out[(i + 1) % out.length]; area += a[0] * b[1] - a[1] * b[0]; }
  if (area < 0) out.reverse();
  return out;
}

export function outerOf(p: readonly Pt[]): Pt[] {
  const n = p.length, ways: number[] = [], out: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = p[i], b = p[(i + 1) % n], ux = b[0] - a[0], uy = b[1] - a[1];
    ways.push(Math.atan2(a[1], a[0]));
    for (let j = i + 1; j < n; j++) {
      const c = p[j], d = p[(j + 1) % n], vx = d[0] - c[0], vy = d[1] - c[1], k = ux * vy - uy * vx;
      if (Math.abs(k) < 1e-12) continue;
      const t = ((c[0] - a[0]) * vy - (c[1] - a[1]) * vx) / k, s = ((c[0] - a[0]) * uy - (c[1] - a[1]) * ux) / k;
      if (t > 0 && t < 1 && s > 0 && s < 1) ways.push(Math.atan2(a[1] + uy * t, a[0] + ux * t));
    }
  }
  ways.sort((a, b) => a - b);
  for (let i = 0; i < ways.length; i++) {
    if (i > 0 && ways[i] - ways[i - 1] < 1e-7) continue;
    const c = Math.cos(ways[i]), s = Math.sin(ways[i]); let far = 0;
    for (let j = 0; j < n; j++) {
      const a = p[j], b = p[(j + 1) % n], ux = b[0] - a[0], uy = b[1] - a[1], k = c * uy - s * ux;
      if (Math.abs(k) < 1e-12) continue;
      const r = (a[0] * uy - a[1] * ux) / k, t = (a[0] * s - a[1] * c) / k;
      if (r > far && t > -1e-9 && t < 1 + 1e-9) far = r;
    }
    if (far > 0) out.push([far * c, far * s]);
  }
  return out.filter((b, i) => { const a = out[(i + out.length - 1) % out.length], c = out[(i + 1) % out.length]; return Math.abs((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) > 1e-9; });
}

function roomIn(p: readonly Pt[], h: readonly Pt[], most: number): number {
  const n = p.length;
  for (let j = 0; j < n; j++) {
    const a = p[j], b = p[(j + 1) % n], ux = b[0] - a[0], uy = b[1] - a[1], l2 = ux * ux + uy * uy, l = Math.sqrt(l2), nx = -uy / l, ny = ux / l;
    for (let i = 0; i < n; i++) {
      if (i === j || i === (j + 1) % n) continue;
      const dx = p[i][0] - a[0], dy = p[i][1] - a[1], off = dx * nx + dy * ny, t = (dx * ux + dy * uy) / l2, to = h[i][0] * nx + h[i][1] * ny;
      if (off > 1e-6 && to > 0 && t > -1e-6 && t < 1 + 1e-6) most = Math.min(most, 0.8 * off / (1 + to));
    }
  }
  return most;
}

function pushes(p: readonly Pt[]): Pt[] {
  const n = p.length, out: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n];
    const l1 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, l2 = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1;
    const n1x = (b[1] - a[1]) / l1, n1y = -(b[0] - a[0]) / l1, n2x = (c[1] - b[1]) / l2, n2y = -(c[0] - b[0]) / l2;
    let mx = n1x + n2x, my = n1y + n2y;
    const m2 = mx * mx + my * my;
    if (m2 < 1e-6) { mx = n1x; my = n1y; } else { const k = Math.min(2 / m2, 1.6 / Math.sqrt(m2)); mx *= k; my *= k; }
    out.push([mx, my]);
  }
  return out;
}

function cap(b: Build, loop: readonly Pt[], z: number, push: readonly Pt[], lines: boolean, up = 1): void {
  const tri = fillWhole(loop);
  const at = (x: number, y: number): number => {
    let best = 0, d0 = Infinity;
    for (let i = 0; i < loop.length; i++) { const d = Math.abs(loop[i][0] - x) + Math.abs(loop[i][1] - y); if (d < d0) { d0 = d; best = i; } }
    return best;
  };
  const n = loop.length;
  const one = (i0: number, i1: number, i2: number): void => {
    const id = [i0, i1, i2];
    const edge = [0, 1, 2].map(k => { const p = id[(k + 1) % 3], q = id[(k + 2) % 3]; return lines && ((p + 1) % n === q || (q + 1) % n === p); });
    for (let k = 0; k < 3; k++) {
      const p = loop[id[k]], h = push[id[k]];
      const e = [0, 1, 2].map(j => !edge[j] ? NO_EDGE : j === k ? 1 : 0);
      b.v(p[0], p[1], z, 0, 0, up, h[0], h[1], 0.6 * up, e[0], e[1], e[2], NO_EDGE);
    }
  };
  if (tri !== null) { for (let i = 0; i < tri.length; i += 6) one(at(tri[i], tri[i + 1]), at(tri[i + 2], tri[i + 3]), at(tri[i + 4], tri[i + 5])); return; }
  for (let i = 1; i + 1 < n; i++) one(0, i, i + 1);
}

export function slab(points: readonly Pt[], round = false, bevelIn = 0.1, bevelAt = 0.8, foot = 0, head = 1): Mesh3 {
  const b = new Build(), hangs = foot > 0;
  const lo = tidy(points), n = lo.length;
  if (n < 3) return b.done();
  const h = pushes(lo);
  let reach = Infinity;
  for (let i = 0; i < n; i++) reach = Math.min(reach, Math.hypot(lo[i][0], lo[i][1]) || Infinity);
  const inBy = roomIn(lo, h, Math.min(bevelIn, reach * 0.4));
  const hi: Pt[] = lo.map((p, i) => [p[0] - h[i][0] * inBy, p[1] - h[i][1] * inBy]);
  const plain = lo.map((p, i) => {
    const a = lo[(i + n - 1) % n], c = lo[(i + 1) % n];
    const turn = Math.atan2((p[0] - a[0]) * (c[1] - p[1]) - (p[1] - a[1]) * (c[0] - p[0]), (p[0] - a[0]) * (c[0] - p[0]) + (p[1] - a[1]) * (c[1] - p[1]));
    return Math.abs(turn) < 0.4;
  });
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, p = lo[i], q = lo[j], u = hi[i], w = hi[j];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const nx = (q[1] - p[1]) / l, ny = -(q[0] - p[0]) / l;
    const pn: Pt = round ? h[i] : [nx, ny], qn: Pt = round ? h[j] : [nx, ny];
    const c = round ? NO_EDGE : 0, c1 = round ? NO_EDGE : 1;
    const side = (pt: Pt, z: number, nn: Pt, hh: Pt, left: boolean): void =>
      b.v(pt[0], pt[1], z, nn[0], nn[1], 0, hh[0], hh[1], z > 0 ? 0 : -0.35, plain[i] ? NO_EDGE : left ? c : c1, plain[j] ? NO_EDGE : left ? c1 : c, hangs ? NO_EDGE : z, NO_EDGE);
    side(p, foot, pn, h[i], true); side(q, foot, qn, h[j], false); side(q, bevelAt, qn, h[j], false);
    side(p, foot, pn, h[i], true); side(q, bevelAt, qn, h[j], false); side(p, bevelAt, pn, h[i], true);
    const bev = (pt: Pt, z: number, nn: Pt, hh: Pt, left: boolean): void =>
      b.v(pt[0], pt[1], z, nn[0], nn[1], 1.1, hh[0], hh[1], z < 1 ? 0.2 : 0.6, plain[i] ? NO_EDGE : left ? c : c1, plain[j] ? NO_EDGE : left ? c1 : c, NO_EDGE, NO_EDGE);
    bev(p, bevelAt, pn, h[i], true); bev(q, bevelAt, qn, h[j], false); bev(w, head, qn, h[j], false);
    bev(p, bevelAt, pn, h[i], true); bev(w, head, qn, h[j], false); bev(u, head, pn, h[i], true);
  }
  cap(b, hi, head, h, true);
  if (hangs) cap(b, lo, foot, h, false, -1);
  return b.done();
}

export function disk(points: readonly Pt[], round = false, bevelIn = 0.1, bevelAt = 0.6): Mesh3 {
  const b = new Build(), lo = tidy(points), n = lo.length;
  if (n < 3) return b.done();
  const h = pushes(lo), hi: Pt[] = lo.map((p, i) => [p[0] - h[i][0] * bevelIn, p[1] - h[i][1] * bevelIn]);
  const plain = lo.map((p, i) => {
    const a = lo[(i + n - 1) % n], c = lo[(i + 1) % n];
    return Math.abs(Math.atan2((p[0] - a[0]) * (c[1] - p[1]) - (p[1] - a[1]) * (c[0] - p[0]), (p[0] - a[0]) * (c[0] - p[0]) + (p[1] - a[1]) * (c[1] - p[1]))) < 0.4;
  });
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, p = lo[i], q = lo[j], u = hi[i], w = hi[j], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = (q[1] - p[1]) / l, ny = -(q[0] - p[0]) / l;
    const at = (pt: Pt, z: number, left: boolean, up: number): void => {
      const k = left ? i : j, m: Pt = round ? h[k] : [nx, ny];
      b.v(pt[0], pt[1], z, m[0], m[1], up, h[k][0], h[k][1], 0.5 * Math.sign(up), round || plain[i] ? NO_EDGE : left ? 0 : 1, round || plain[j] ? NO_EDGE : left ? 1 : 0, NO_EDGE, NO_EDGE);
    };
    at(p, -bevelAt, true, 0); at(q, -bevelAt, false, 0); at(q, bevelAt, false, 0); at(p, -bevelAt, true, 0); at(q, bevelAt, false, 0); at(p, bevelAt, true, 0);
    for (const s of [1, -1]) { at(p, s * bevelAt, true, s); at(q, s * bevelAt, false, s); at(w, s, false, s); at(p, s * bevelAt, true, s); at(w, s, false, s); at(u, s, true, s); }
  }
  cap(b, hi, 1, h, true); cap(b, hi, -1, h, true, -1);
  return b.done();
}
export function roundBox(a: number, b: number, r: number): Pt[] {
  const out: Pt[] = [];
  for (let q = 0; q < 4; q++) for (let i = 0; i <= 5; i++) {
    const t = (q + i / 5) * Math.PI / 2, x = q === 0 || q === 3 ? a - r : r - a, y = q < 2 ? b - r : r - b;
    out.push([x + r * Math.cos(t), y + r * Math.sin(t)]);
  }
  return out;
}

export function cutCorners(points: readonly Pt[], at: readonly number[]): Pt[] | null {
  const whole = tidy(points), n = whole.length, cuts: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = whole[(i + n - 1) % n], p = whole[i], c = whole[(i + 1) % n];
    const l1 = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, l2 = Math.hypot(c[0] - p[0], c[1] - p[1]) || 1;
    const ux = (p[0] - a[0]) / l1, uy = (p[1] - a[1]) / l1, vx = (c[0] - p[0]) / l2, vy = (c[1] - p[1]) / l2;
    if (Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy) < 0.6) continue;
    const bl = Math.hypot(ux - vx, uy - vy), bx = (ux - vx) / bl, by = (uy - vy) / bl;
    for (let k = 0; k < at.length; k += 3) {
      const dx = at[k] - p[0], dy = at[k + 1] - p[1], r = at[k + 2], on = dx * bx + dy * by;
      if (Math.abs(dy * bx - dx * by) < 0.3 * r && on < 0.4 * r && on > -2.4 * r) cuts.push(bx, by, at[k] * bx + at[k + 1] * by, r);
    }
  }
  if (cuts.length === 0) return null;
  const size = (l: readonly Pt[]): number => { let a = 0; for (let i = 0; i < l.length; i++) { const p = l[i], q = l[(i + 1) % l.length]; a += p[0] * q[1] - p[1] * q[0]; } return a / 2; };
  for (let deep = 1.04; deep > 0; deep -= 0.12) {
    let lo: readonly Pt[] = whole;
    for (let k = 0; k < cuts.length; k += 4) {
      const bx = cuts[k], by = cuts[k + 1], to = cuts[k + 2] - deep * cuts[k + 3], next: Pt[] = [];
      for (let e = 0; e < lo.length; e++) {
        const s = lo[e], t = lo[(e + 1) % lo.length], f = s[0] * bx + s[1] * by - to, g = t[0] * bx + t[1] * by - to;
        if (f <= 0) next.push(s);
        if ((f < 0 && g > 0) || (f > 0 && g < 0)) next.push([s[0] + (t[0] - s[0]) * f / (f - g), s[1] + (t[1] - s[1]) * f / (f - g)]);
      }
      lo = next;
    }
    if (lo.length >= 3 && size(lo) > 0.45 * size(whole)) return lo.slice();
  }
  return null;
}

export function regular(sides: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < sides; i++) { const a = (Math.PI * 2 * i) / sides; out.push([Math.cos(a), Math.sin(a)]); }
  return out;
}

export function starLoop(sides: number, inner: number, curved: boolean): Pt[] {
  const out: Pt[] = [];
  const step = (Math.PI * 2) / sides;
  for (let i = 0; i < sides; i++) {
    const a0 = step * i, am = step * (i + 0.5), a1 = step * (i + 1);
    out.push([Math.cos(a0), Math.sin(a0)]);
    if (!curved) { out.push([inner * Math.cos(am), inner * Math.sin(am)]); continue; }
    const N = 6;
    for (let s = 1; s <= N; s++) {
      const t = s / (N + 1), m = 1 - t;
      out.push([m * m * Math.cos(a0) + 2 * m * t * inner * Math.cos(am) + t * t * Math.cos(a1),
        m * m * Math.sin(a0) + 2 * m * t * inner * Math.sin(am) + t * t * Math.sin(a1)]);
    }
  }
  return out;
}

export const CROSS_LOOP: readonly Pt[] = [[0.3, -0.3], [1, -0.3], [1, 0.3], [0.3, 0.3], [0.3, 1], [-0.3, 1], [-0.3, 0.3], [-1, 0.3], [-1, -0.3], [-0.3, -0.3], [-0.3, -1], [0.3, -1]];
export const SQUARE_LOOP: readonly Pt[] = [[1, 1], [-1, 1], [-1, -1], [1, -1]];

export function ball(around: number, up: number): Mesh3 {
  const b = new Build();
  const at = (i: number, j: number): void => {
    const a = (Math.PI * 2 * i) / around, t = (Math.PI * j) / up - Math.PI / 2;
    const c = Math.cos(t), x = c * Math.cos(a), y = c * Math.sin(a), z = Math.sin(t);
    b.v(x, y, z, x, y, z, x, y, z, NO_EDGE, NO_EDGE, NO_EDGE, NO_EDGE);
  };
  for (let j = 0; j < up; j++) for (let i = 0; i < around; i++) {
    if (j > 0) { at(i, j); at(i + 1, j); at(i + 1, j + 1); }
    if (j < up - 1) { at(i, j); at(i + 1, j + 1); at(i, j + 1); }
  }
  return b.done();
}

export const WRAP = 0.25;
export function wrap(points: readonly Pt[], q: number): Mesh3 {
  const b = new Build(), t = fillWhole(tidy(points));
  b.endHull();
  type P3 = readonly [number, number, number];
  let long = 0;
  for (let i = 0; i < points.length; i++) { const o = points[(i + 1) % points.length]; long = Math.max(long, Math.hypot(points[i][0] - o[0], points[i][1] - o[1]) * q); }
  const sewn = long < 0.75;
  const on = (x: number, y: number): P3 => { const r = Math.hypot(x, y), k = r > 0.985 ? 0.985 / r : 1; return [x * k, y * k, Math.sqrt(1 - x * k * x * k - y * k * y * k)]; };
  const mid = (a: P3, c: P3): P3 => {
    const x = (a[0] + c[0]) / 2, y = (a[1] + c[1]) / 2;
    if (!sewn) return on(x, y);
    const z = (a[2] + c[2]) / 2, l = Math.hypot(x, y, z);
    return [x / l, y / l, z / l];
  };
  const far = (a: P3, c: P3): number => Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]);
  const at = (p: P3, up: number): void => b.v(p[0] * 1.012, p[1] * 1.012, up * p[2] * 1.012, p[0], p[1], up * p[2], p[0], p[1], up * p[2], NO_EDGE, NO_EDGE, NO_EDGE, NO_EDGE, WRAP);
  const cut = (A: P3, B: P3, C: P3, d: number): void => {
    const u = far(A, B), v = far(B, C), w = far(C, A), m = Math.max(u, v, w);
    if (m > 0.14 && d < 14) {
      if (m === u) { const M = mid(A, B); cut(A, M, C, d + 1); cut(M, B, C, d + 1); }
      else if (m === v) { const M = mid(B, C); cut(A, B, M, d + 1); cut(A, M, C, d + 1); }
      else { const M = mid(C, A); cut(A, B, M, d + 1); cut(M, B, C, d + 1); }
      return;
    }
    at(A, 1); at(B, 1); at(C, 1); at(A, -1); at(B, -1); at(C, -1);
  };
  if (t !== null) for (let i = 0; i < t.length; i += 6) cut(on(t[i] * q, t[i + 1] * q), on(t[i + 2] * q, t[i + 3] * q), on(t[i + 4] * q, t[i + 5] * q), 0);
  return b.done();
}

export const SHEET = -1;
export function sheet(points: readonly Pt[]): Mesh3 {
  const b = new Build(), lo = tidy(points), t = fillWhole(lo);
  b.endHull();
  const at = (x: number, y: number): void => b.v(x, y, 0, 0, 0, 1, 0, 0, 1, NO_EDGE, NO_EDGE, NO_EDGE, NO_EDGE, SHEET);
  const cut = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number, d: number): void => {
    const u = Math.hypot(bx - ax, by - ay), v = Math.hypot(cx - bx, cy - by), w = Math.hypot(ax - cx, ay - cy), m = Math.max(u, v, w);
    if (m > 0.3 && d < 8) {
      if (m === u) { const x = (ax + bx) / 2, y = (ay + by) / 2; cut(ax, ay, x, y, cx, cy, d + 1); cut(x, y, bx, by, cx, cy, d + 1); }
      else if (m === v) { const x = (bx + cx) / 2, y = (by + cy) / 2; cut(ax, ay, bx, by, x, y, d + 1); cut(ax, ay, x, y, cx, cy, d + 1); }
      else { const x = (ax + cx) / 2, y = (ay + cy) / 2; cut(ax, ay, bx, by, x, y, d + 1); cut(x, y, bx, by, cx, cy, d + 1); }
      return;
    }
    at(ax, ay); at(bx, by); at(cx, cy);
  };
  if (t !== null) for (let i = 0; i < t.length; i += 6) cut(t[i], t[i + 1], t[i + 2], t[i + 3], t[i + 4], t[i + 5], 0);
  else for (let i = 1; i + 1 < lo.length; i++) cut(lo[0][0], lo[0][1], lo[i][0], lo[i][1], lo[i + 1][0], lo[i + 1][1], 0);
  return b.done();
}

export const DRAWN = 0.1;
export function pattern(quad: readonly number[], taper: number, square: boolean, from: number, by: number): Mesh3 {
  const b = new Build(), cols: number[] = [], FACETS = 64, SIDE = 0.93, a0 = Math.asin(SIDE), far = Math.PI * 0.92;
  b.endHull();
  let lo = 1, hi = -1;
  const corner: number[] = [];
  for (let i = 0; i < quad.length; i += 2) { const v = Math.max(-1, Math.min(1, quad[i + 1] / (1 + (taper - 1) * Math.max(0, Math.min(1, quad[i]))))); corner.push(v); lo = Math.min(lo, v); hi = Math.max(hi, v); }
  const round = (v: number): number => { const a = Math.asin(Math.abs(v)); return Math.sign(v) * (a < a0 ? a : a0 + (a - a0) / (Math.PI / 2 - a0) * (far - a0)); };
  const back = (r: number): number => { const a = Math.abs(r); return Math.sign(r) * Math.sin(a < a0 ? a : a0 + (a - a0) / (far - a0) * (Math.PI / 2 - a0)); };
  if (square) for (const v of corner) cols.push(v);
  else {
    for (const v of corner) cols.push(round(v));
    const r0 = round(lo), r1 = round(hi), d = 2 * Math.PI / FACETS;
    for (let r = Math.ceil(r0 / d) * d; r < r1; r += d) cols.push(r);
  }
  cols.sort((p, q) => p - q);
  const cut = (v: number): [number, number] => {
    let u0 = Infinity, u1 = -Infinity;
    for (let i = 0; i < quad.length; i += 2) {
      const j = (i + 2) % quad.length, f = quad[i + 1] - v * (1 + (taper - 1) * quad[i]), g = quad[j + 1] - v * (1 + (taper - 1) * quad[j]);
      if (Math.abs(f) < 1e-6) { u0 = Math.min(u0, quad[i]); u1 = Math.max(u1, quad[i]); }
      if (f * g < 0) { const u = quad[i] + (quad[j] - quad[i]) * f / (f - g); u0 = Math.min(u0, u); u1 = Math.max(u1, u); }
    }
    const at = (u: number): number => Math.max(0, Math.min(1, from + by * u));
    return [at(u0), at(u1)];
  };
  const inner = (c: number): number => { const v = square ? c : back(c), e = Math.min(1e-5, (hi - lo) / 9); return Math.max(lo + e, Math.min(hi - e, v)); };
  const one = (u: number, c: number): void => { const y = square ? c : Math.sin(c), z = square ? 1 : Math.cos(c); b.v(u, y, z, 0, square ? 0 : y, z, 0, 0, 0, NO_EDGE, NO_EDGE, NO_EDGE, NO_EDGE, DRAWN); };
  for (let i = 0; i + 1 < cols.length; i++) {
    const c = cols[i], d = cols[i + 1];
    if (d - c < 1e-4) continue;
    const p = cut(inner(c)), q = cut(inner(d));
    if (!(p[1] >= p[0]) || !(q[1] >= q[0])) continue;
    for (let k = 0; k < 12; k++) {
      const s0 = k / 12, s1 = (k + 1) / 12, p0 = Math.min(p[1], Math.max(p[0], s0)), p1 = Math.max(p[0], Math.min(p[1], s1)), q0 = Math.min(q[1], Math.max(q[0], s0)), q1 = Math.max(q[0], Math.min(q[1], s1));
      if (p1 - p0 < 1e-6 && q1 - q0 < 1e-6) continue;
      one(p0, c); one(p1, c); one(q1, d); one(p0, c); one(q1, d); one(q0, d);
    }
  }
  return b.done();
}

export function tube(sides: number, open: boolean, hole = 0.8, end = 0.25, cuts = 1): Mesh3 {
  const b = new Build();
  const flat = sides <= 6;
  const k = sides === 4 ? Math.SQRT2 : 1, turn = sides === 4 ? Math.PI / 4 : 0;
  const cy: number[] = [], cz: number[] = [];
  for (let i = 0; i <= sides; i++) { const a = turn + (Math.PI * 2 * i) / sides; cy.push(k * Math.cos(a)); cz.push(k * Math.sin(a)); }
  const nOf = (i: number, j: number, s: number): Pt => {
    if (!flat) return [cy[i] * s, cz[i] * s];
    const j0 = j, y = cy[j0] + cy[j0 + 1], z = cz[j0] + cz[j0 + 1], l = Math.hypot(y, z) || 1;
    return [(y / l) * s, (z / l) * s];
  };
  const lid = (): void => {
    for (let i = 0; i < sides; i++) {
      b.v(1, 0, 0, 1, 0, 0, 1, 0, 0, 1, NO_EDGE, NO_EDGE, NO_EDGE);
      b.v(1, cy[i], cz[i], 1, 0, 0, 0.35, cy[i] / k, cz[i] / k, 0, NO_EDGE, NO_EDGE, NO_EDGE);
      b.v(1, cy[i + 1], cz[i + 1], 1, 0, 0, 0.35, cy[i + 1] / k, cz[i + 1] / k, 0, NO_EDGE, NO_EDGE, NO_EDGE);
    }
  };
  if (open) { lid(); b.endSkip(); }
  for (let i = 0; i < sides; i++) {
    const j = i + 1, a = nOf(i, i, 1), c = nOf(j, i, 1);
    const e0 = flat ? 0 : NO_EDGE, e1 = flat ? 1 : NO_EDGE;
    const w = (x: number, q: number, nn: Pt, left: boolean): void =>
      b.v(x, cy[q], cz[q], 0, nn[0], nn[1], x * 0.35, cy[q] / k, cz[q] / k, left ? e0 : e1, left ? e1 : e0, 1 - x, NO_EDGE);
    for (let n = 0; n < cuts; n++) {
      const x0 = n / cuts, x1 = (n + 1) / cuts;
      w(x0, i, a, true); w(x1, i, a, true); w(x1, j, c, false);
      w(x0, i, a, true); w(x1, j, c, false); w(x0, j, c, false);
    }
  }
  if (!open) { lid(); return b.done(); }
  for (let i = 0; i < sides; i++) {
    const j = i + 1;
    const r = (q: number, s: number, e: number): void => b.v(1, cy[q] * s, cz[q] * s, 1, 0, 0, 0.35, cy[q] / k, cz[q] / k, e, 1 - e, NO_EDGE, NO_EDGE);
    r(i, 1, 0); r(i, hole, 1); r(j, hole, 1);
    r(i, 1, 0); r(j, hole, 1); r(j, 1, 0);
  }
  b.endHull();
  for (let i = 0; i < sides; i++) {
    b.v(0, 0, 0, -1, 0, 0, 0, 0, 0, NO_EDGE, NO_EDGE, NO_EDGE, NO_EDGE);
    b.v(0, cy[i + 1], cz[i + 1], -1, 0, 0, 0, 0, 0, NO_EDGE, NO_EDGE, NO_EDGE, NO_EDGE);
    b.v(0, cy[i], cz[i], -1, 0, 0, 0, 0, 0, NO_EDGE, NO_EDGE, NO_EDGE, NO_EDGE);
  }
  for (let i = 0; i < sides; i++) {
    const j = i + 1, a = nOf(i, i, -1), c = nOf(j, i, -1);
    const w = (x: number, q: number, nn: Pt): void => b.v(x, cy[q] * hole, cz[q] * hole, 0, nn[0], nn[1], 0, 0, 0, NO_EDGE, NO_EDGE, NO_EDGE, NO_EDGE, x === 1 ? 1 : 2);
    w(1, i, a); w(end, j, c); w(1, j, c);
    w(1, i, a); w(end, i, a); w(end, j, c);
    b.v(end, 0, 0, 1, 0, 0, 0, 0, 0, NO_EDGE, NO_EDGE, NO_EDGE, NO_EDGE, 2);
    b.v(end, cy[i] * hole, cz[i] * hole, 1, 0, 0, 0, 0, 0, NO_EDGE, NO_EDGE, NO_EDGE, NO_EDGE, 2);
    b.v(end, cy[j] * hole, cz[j] * hole, 1, 0, 0, 0, 0, 0, NO_EDGE, NO_EDGE, NO_EDGE, NO_EDGE, 2);
  }
  return b.done();
}

export function solidMesh(s: ArrasSolid): Mesh3 {
  const b = new Build();
  const k = s.circumradius > 0 ? 1 / s.circumradius : 1, v = s.verts;
  for (let f = 0; f < s.faceCount; f++) {
    const at = s.faceStart[f], n = s.faceLen[f];
    if (n < 3) continue;
    let mx = 0, my = 0, mz = 0, nx = 0, ny = 0, nz = 0;
    for (let i = 0; i < n; i++) {
      const p = s.faces[at + i] * 3, q = s.faces[at + (i + 1) % n] * 3;
      mx += v[p]; my += v[p + 1]; mz += v[p + 2];
      nx += (v[p + 1] - v[q + 1]) * (v[p + 2] + v[q + 2]);
      ny += (v[p + 2] - v[q + 2]) * (v[p] + v[q]);
      nz += (v[p] - v[q]) * (v[p + 1] + v[q + 1]);
    }
    mx /= n; my /= n; mz /= n;
    let l = Math.hypot(nx, ny, nz) || 1;
    if (nx * mx + ny * my + nz * mz < 0) l = -l;
    nx /= l; ny /= l; nz /= l;
    const corner = (p: number, e: number): void => {
      const x = v[p] * k, y = v[p + 1] * k, z = v[p + 2] * k, h = Math.hypot(x, y, z) || 1;
      b.v(x, y, z, nx, ny, nz, x / h, y / h, z / h, e, NO_EDGE, NO_EDGE, NO_EDGE);
    };
    for (let i = 0; i < n; i++) {
      b.v(mx * k, my * k, mz * k, nx, ny, nz, nx, ny, nz, 1, NO_EDGE, NO_EDGE, NO_EDGE);
      corner(s.faces[at + i] * 3, 0); corner(s.faces[at + (i + 1) % n] * 3, 0);
    }
  }
  return b.done();
}

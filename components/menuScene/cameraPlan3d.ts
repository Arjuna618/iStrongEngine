import { Cam3, WALL_H } from '../../game/drawn3d/camera';
import type { Box, InterestGrid } from './cameraPlan';

export type Stand = 'high' | 'low';
export interface Still { chase: 0 | 1; yaw: number; line: number; low: number; lens: number }
export interface CamPlan3 {
  stand: Stand; still: Still;
  x: number; y: number; zoom: number;
  cssW: number; cssH: number; cx0: number; cy0: number; cx1: number; cy1: number;
  durS: number; extS: number;
  score: number;
}

const EXT = 1.4;
const WAY = { high: [0.20, 0.13], low: [0.26, 0.035] } as const;
const LENS = 37 * Math.PI / 180;
const SKY_FROM = 0.42, SKY_TO = 0.82;
const DOWN_FROM = 0.74, DOWN_TO = 0.96;
const OVER_WALLS = 1.7 * WALL_H;

export function planCamera3(grid: InterestGrid, box: Box, bodies: Float64Array, stand: Stand, vpW: number, vpH: number, normalZoom: number, durS: number,
  rand: () => number, hole: { w: number; h: number } | null = null, dark: ((x: number, y: number) => number) | null = null): CamPlan3 {
  const { nx, ny, cw, ch, x0, y0, v } = grid, low = stand === 'low';
  const pts: number[] = [];
  let all = 0;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const w = v[i * ny + j]; if (w > 0) { pts.push(x0 + (i + 0.5) * cw, y0 + (j + 0.5) * ch, w); all += w; } }
  const [wayX, wayY] = WAY[stand], cssW = Math.ceil(vpW * (1 + wayX) * 1.01), cssH = Math.ceil(vpH * (1 + wayY) * 1.01);
  const zoom = normalZoom * (low ? 0.92 + rand() * 0.22 : 0.98 + rand() * 0.24);
  const cam = new Cam3();
  const S = cssH / (2 * zoom);

  const near = 0.8 * S, spots: { x: number; y: number; s: number }[] = [];
  for (let i = 0; i < pts.length; i += 3) {
    let s = 0;
    for (let k = 0; k < pts.length; k += 3) { const d = Math.hypot(pts[k] - pts[i], pts[k + 1] - pts[i + 1]); if (d < 2 * near) s += pts[k + 2] * (d < near ? 1 : 2 - d / near); }
    spots.push({ x: pts[i], y: pts[i + 1], s });
  }
  spots.sort((a, b) => b.s - a.s);
  const hot: { x: number; y: number }[] = [];
  for (const p of spots) { if (hot.length >= 9) break; if (hot.every(h => Math.hypot(h.x - p.x, h.y - p.y) > 0.6 * S)) hot.push(p); }
  while (hot.length < 4) hot.push({ x: box.minX + rand() * (box.maxX - box.minX), y: box.minY + rand() * (box.maxY - box.minY) });

  interface Cand { still: Still; x: number; y: number; flip: boolean; up: number; score: number }
  const cands: Cand[] = [];
  const seen = new Float64Array(pts.length);
  const hw = hole ? Math.min(0.9, hole.w) * vpW / 2 : 0, hh = hole ? Math.min(0.9, hole.h) * vpH / 2 : 0;
  const judge = (x: number, y: number, still: Still): void => {
    cam.set(cssW, cssH, zoom, 1, still.chase, still.yaw, still.line, still.low, 1, 1, still.lens);
    let n = 0;
    for (let i = 0; i < pts.length; i += 3) {
      const X = pts[i] - x, Y = pts[i + 1] - y, h = cam.haze(X, Y);
      if (h >= 1) continue;
      cam.project(X, Y, 20);
      if (cam.depth < 0.2 * cam.D0 || cam.px < 0 || cam.px > cssW || cam.py < 0 || cam.py > cssH) continue;
      seen[n] = cam.px; seen[n + 1] = cam.py; seen[n + 2] = pts[i + 2] * (1 - h) * Math.min(1.7, Math.pow(cam.scaleAt() / cam.scaleSpot(), 0.7)); n += 3;
    }
    let wall = 0;
    for (let i = 0; i < bodies.length; i += 3) {
      cam.project(bodies[i] - x, bodies[i + 1] - y, 0.5 * bodies[i + 2]);
      if (cam.depth < 0.05 * cam.D0 || cam.depth > cam.D0) continue;
      const r = cam.scaleAt() * bodies[i + 2] / vpH;
      if (r > 0.16 && cam.px > -r * vpH && cam.px < cssW + r * vpH && cam.py > -r * vpH && cam.py < cssH + r * vpH) wall += r - 0.16;
    }
    let off = 0, black = 0;
    for (let a = 0; a < 7; a++) for (let b = 0; b < 5; b++) {
      cam.ground((a + 0.5) / 7 * cssW, (b + 0.5) / 5 * cssH, 0, 4);
      const X = cam.gx + x, Y = cam.gy + y;
      if (dark !== null) black += dark(X, Y) * (1 - cam.haze(cam.gx, cam.gy));
      if (X < box.minX || X > box.maxX || Y < box.minY || Y > box.maxY) off += 1 - cam.haze(cam.gx, cam.gy);
    }
    off /= 35; black /= 35;
    for (const flip of [false, true]) for (const up of low ? [0] : [-1, 1]) {
      let sum = 0, least = Infinity;
      for (let t = 0; t <= 2; t++) {
        const k = (t / 2) / EXT, mx = cssW / 2 + (flip ? -1 : 1) * (k - 0.5) * wayX * vpW, my = cssH / 2 + up * (k - 0.5) * wayY * vpH;
        let s = 0, left = 0, right = 0;
        for (let i = 0; i < n; i += 3) {
          const dx = Math.abs(seen[i] - mx), dy = Math.abs(seen[i + 1] - my);
          if (dx > vpW / 2 || dy > vpH / 2) continue;
          const w = seen[i + 2] * (dx < hw && dy < hh ? 0.15 : dx < 0.44 * vpW && dy < 0.42 * vpH ? 1 : 0.5);
          s += w; if (seen[i] < mx) left += w; else right += w;
        }
        s -= 0.3 * Math.abs(left - right);
        sum += s; if (s < least) least = s;
      }
      cands.push({ still, x, y, flip, up, score: (sum / 3 + 0.6 * least) / Math.max(1e-6, all) * 10 - (low ? 1.1 : 3.2) * off - 7 * black - 5 * wall });
    }
  };
  for (const h of hot) {
    if (!low) {
      const turn = rand() * Math.PI * 2;
      for (let k = 0; k < 10; k++) {
        const yaw = turn + k / 10 * Math.PI * 2;
        judge(h.x + (rand() - 0.5) * 0.8 * S, h.y + (rand() - 0.5) * 0.8 * S, { chase: 1, yaw: Math.atan2(Math.sin(yaw), Math.cos(yaw)), line: DOWN_FROM + rand() * (DOWN_TO - DOWN_FROM), low: 0, lens: LENS });
      }
    } else {
      const turn = rand() * Math.PI * 2;
      for (let k = 0; k < 14; k++) {
        const yaw = turn + k / 14 * Math.PI * 2, drop = 0.05 + rand() * 0.05;
        let line = drop + Math.atan((SKY_FROM + rand() * (SKY_TO - SKY_FROM)) * Math.tan(LENS / 2));
        for (let q = 0; q < 6; q++) { cam.set(cssW, cssH, zoom, 1, 1, yaw, line, drop, 1, 1, LENS); if (cam.ez >= OVER_WALLS) break; line += 0.03; }
        let in1 = false;
        for (let i = 0; i < bodies.length && !in1; i += 3) in1 = Math.hypot(bodies[i] - h.x - cam.ex, bodies[i + 1] - h.y - cam.ey) < 1.3 * bodies[i + 2] + 40 && cam.ez < 1.6 * bodies[i + 2] + 40;
        if (!in1) judge(h.x, h.y, { chase: 1, yaw: Math.atan2(Math.sin(yaw), Math.cos(yaw)), line, low: drop, lens: LENS });
      }
    }
  }
  if (cands.length === 0) judge(hot[0].x, hot[0].y, { chase: 1, yaw: 0, line: DOWN_FROM, low: 0, lens: LENS });
  cands.sort((a, b) => b.score - a.score);
  const best: Cand[] = [];
  for (const c of cands) { if (best.length >= 4 || c.score < cands[0].score - 1.2) break; if (best.every(b => Math.hypot(b.x - c.x, b.y - c.y) > 0.3 * S || Math.abs(b.still.yaw - c.still.yaw) > 0.5)) best.push(c); }
  const weigh = best.map(c => Math.exp((c.score - best[0].score) * 3));
  let u = rand() * weigh.reduce((a, b) => a + b, 0), c = best[0];
  for (let i = 0; i < best.length; i++) { u -= weigh[i]; if (u <= 0) { c = best[i]; break; } }
  const X = (c.flip ? -1 : 1) * wayX * vpW / 2, Y = (low ? (rand() < 0.5 ? -1 : 1) : c.up) * wayY * vpH / 2;
  return { stand: c.still.line >= DOWN_FROM ? 'high' : 'low', still: c.still, x: c.x, y: c.y, zoom, cssW, cssH, cx0: cssW / 2 - X, cy0: cssH / 2 - Y, cx1: cssW / 2 + X, cy1: cssH / 2 + Y, durS, extS: durS * EXT, score: c.score };
}

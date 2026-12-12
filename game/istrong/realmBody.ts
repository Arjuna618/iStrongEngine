const TAU = 2 * Math.PI;
const POLY_MAX = 16;
export const ROOT_TOL = 0.005;
export const TUCK_LEAST = 0.75;

export function bodyN(sides: number): number {
  const n = Math.floor(Number.isFinite(sides) ? sides : 0);
  return n >= 3 && n <= POLY_MAX ? n : 0;
}
export function bodyTurn(sides: number): number {
  const n = bodyN(sides);
  if (!n) return 0;
  return (n >= 4 && n % 2 === 0 ? -Math.PI / n : 0) + (sides % 1) * TAU;
}
export function bodyRadius(sides: number): number {
  const n = bodyN(sides);
  return n ? Math.sqrt((TAU / n) / Math.sin(TAU / n)) : 1;
}
export function inDrawnBody(px: number, py: number, sides: number, R = 1): boolean {
  const n = bodyN(sides);
  if (!n) return px * px + py * py <= R * R;
  const RR = R * bodyRadius(sides), step = TAU / n, t = bodyTurn(sides);
  let a = Math.atan2(py, px) - t;
  a -= Math.floor(a / TAU) * TAU;
  const k = Math.min(n - 1, Math.floor(a / step));
  const a0 = t + k * step, a1 = t + (k + 1) * step;
  const x0 = RR * Math.cos(a0), y0 = RR * Math.sin(a0), x1 = RR * Math.cos(a1), y1 = RR * Math.sin(a1);
  return (x1 - x0) * (py - y0) - (y1 - y0) * (px - x0) >= 0;
}
export function outOfBody(px: number, py: number, sides: number): number {
  const n = bodyN(sides);
  if (!n) return Math.hypot(px, py) - 1;
  const ap = bodyRadius(sides) * Math.cos(Math.PI / n), t = bodyTurn(sides);
  let out = -Infinity;
  for (let k = 0; k < n; k++) { const m = t + (k + 0.5) * (TAU / n); out = Math.max(out, px * Math.cos(m) + py * Math.sin(m) - ap); }
  return out;
}
export function bodyReach(a: number, sides: number): number {
  const n = bodyN(sides);
  if (!n) return 1;
  const RR = bodyRadius(sides), step = TAU / n, t = bodyTurn(sides);
  let m = -Infinity;
  for (let k = 0; k < n; k++) m = Math.max(m, RR * Math.cos(a - t - k * step));
  return m;
}
export function bodyAcross(a: number, sides: number): [number, number] {
  const n = bodyN(sides);
  if (!n) return [-1, 1];
  const RR = bodyRadius(sides), t = bodyTurn(sides);
  let lo = Infinity, hi = -Infinity;
  for (let k = 0; k < n; k++) { const v = RR * Math.sin(t + k * TAU / n - a); lo = Math.min(lo, v); hi = Math.max(hi, v); }
  return [lo, hi];
}
export function bodyOutline(sides: number, round = 96): number[][] {
  const n = bodyN(sides), o: number[][] = [];
  if (n) { const RR = bodyRadius(sides), t = bodyTurn(sides); for (let k = 0; k < n; k++) o.push([RR * Math.cos(t + k * TAU / n), RR * Math.sin(t + k * TAU / n)]); return o; }
  for (let k = 0; k < round; k++) o.push([Math.cos(k * TAU / round), Math.sin(k * TAU / round)]);
  return o;
}
export function rootOut(x: number, y: number, a: number, hw: number, sides: number): number {
  const sx = -Math.sin(a) * hw, sy = Math.cos(a) * hw;
  return Math.max(outOfBody(x + sx, y + sy, sides), outOfBody(x - sx, y - sy, sides));
}
export function tuckIn(out: (s: number) => number, least: number): number {
  if (!(out(1) > ROOT_TOL)) return 1;
  if (out(least) > 0) return 0;
  let lo = least, hi = 1;
  for (let it = 0; it < 40; it++) { const mid = (lo + hi) / 2; if (out(mid) > 0) hi = mid; else lo = mid; }
  return lo;
}

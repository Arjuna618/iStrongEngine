export function sideOffsetOf(x: number, y: number, a: number): number {
  const s = y * Math.cos(a) - x * Math.sin(a);
  return Math.abs(s) < 1e-9 ? 0 : s;
}
export function sideOffsetPatch(x: number, y: number, a: number, v: number): { xOffset: number; yOffset: number } {
  const d = v - sideOffsetOf(x, y, a);
  return { xOffset: x - Math.sin(a) * d, yOffset: y + Math.cos(a) * d };
}

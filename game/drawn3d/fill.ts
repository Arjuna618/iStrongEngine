import { outlineFillTriangles } from '../../utils/outlineFill';

export function fillWhole(loop: readonly (readonly [number, number])[]): number[] | null {
  const tri = outlineFillTriangles(loop);
  if (tri === null) return null;
  const todo = tri.slice(), out: number[] = [];
  let left = 20 * tri.length;
  while (todo.length > 0) {
    const cy = todo.pop()!, cx = todo.pop()!, by = todo.pop()!, bx = todo.pop()!, ay = todo.pop()!, ax = todo.pop()!, v = [ax, ay, bx, by, cx, cy];
    let split = false;
    for (let e = 0; e < 3 && !split && left > 0; e++) {
      const px = v[e * 2], py = v[e * 2 + 1], qx = v[(e * 2 + 2) % 6], qy = v[(e * 2 + 3) % 6], ox = v[(e * 2 + 4) % 6], oy = v[(e * 2 + 5) % 6], dx = qx - px, dy = qy - py, l2 = dx * dx + dy * dy;
      for (const [x, y] of loop) {
        const u = ((x - px) * dx + (y - py) * dy) / l2, off = (x - px) * dy - (y - py) * dx;
        if (u < 1e-6 || u > 1 - 1e-6 || off * off > 1e-12 * l2 * l2) continue;
        todo.push(px, py, x, y, ox, oy, x, y, qx, qy, ox, oy);
        split = true; left--;
        break;
      }
    }
    if (!split) out.push(ax, ay, bx, by, cx, cy);
  }
  return out;
}

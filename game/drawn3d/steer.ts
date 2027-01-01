import type { Cam3 } from './camera';

export interface Aimed {
  readonly things: ArrayLike<number>; readonly thingN: number; readonly tankN: number;
  mayPoint(tank: number): boolean;
  shows(x: number, y: number, z: number): boolean;
}

const REST = 1.42;
const REST_IN = 0.73;
const NEAREST = 3.5;
export const FIRST_OUT = 0.58;
const FOOD_NEAR = 4;
const GO_S = 0.045, STAY_S = 0.3, TAKE_S = 0.25, LEAVE_S = 1.6;
const RING = 0.95, ROUND = 1.35, LEAST = 13;
const OPEN = 0.24;

export function limitOf(c: Cam3): number { const w = Math.max(1, c.aspect); return c.from * c.S * (w + (c.aspect - w) * c.chase); }

export class Steer {
  x = 0; y = 0; far = 0; on = false;
  r = 0; up = 0; flat = 1; go = 0;
  at = -1;
  most = 0;
  flip = false; ox = 0; oy = 0; rx = 0; ry = 0;
  sees(c: Cam3): number { return limitOf(c); }
  private end(c: Cam3): number { const l = limitOf(c); return this.most > 0 && this.most < l ? this.most : l; }
  private log = NaN; private slip = 0; private stays = 0; private wide = 0; private hand = 0;

  off(): void { this.on = false; this.log = NaN; this.slip = this.stays = this.go = 0; this.at = -1; }

  aheadOf(c: Cam3, R: number, tips: number): number {
    const end = this.end(c), rest = Math.min(REST * c.S, REST_IN * end), near = Math.min(NEAREST * R, rest);
    return tips < 0 ? rest * Math.pow(end / rest, -tips) : rest * Math.pow(near / rest, tips);
  }
  inFirst(c: Cam3, R: number, out: number): number { const end = this.end(c), near = Math.min(NEAREST * R, end); return near * Math.pow(end / near, out); }
  shareOf(c: Cam3, R: number, far: number): number { const end = this.end(c), near = Math.min(NEAREST * R, end); return end > near ? Math.max(0, Math.min(1, Math.log(far / near) / Math.log(end / near))) : 0; }

  under(c: Cam3, px: number, py: number, z: number, a: Aimed): void {
    const end = limitOf(c);
    c.ground(px, py, z, end / c.S);
    this.on = true; this.x = c.gx; this.y = c.gy; this.log = NaN; this.slip = this.stays = 0;
    this.at = this.before(c, c.gx, c.gy, z, a, 0, false);
    if (this.at >= 0) { this.x = this.hx; this.y = this.hy; }
    const l = Math.hypot(this.x, this.y);
    if (l > end) { this.x *= end / l; this.y *= end / l; }
    this.far = Math.min(l, end);
  }

  ahead(dt: number, c: Cam3, yaw: number, hand: number, R: number, z: number, first: boolean, firing: boolean, hud: number, a: Aimed): number {
    const end = this.cut(c, yaw), near = Math.min(NEAREST * R, end), sx = Math.sin(yaw), sy = -Math.cos(yaw), fresh = !(this.log === this.log);
    this.on = true;
    if (this.most > 0 && hand > end) hand = end;
    if (!fresh && !first) this.slip *= Math.exp(-Math.abs(Math.log(hand / this.hand)) / 0.12);
    this.hand = hand;
    const own = Math.max(near, Math.min(end, hand * Math.exp(this.slip)));
    this.at = this.before(c, sx * own, sy * own, z, a, near, first);
    let to = own;
    if (this.at >= 0) {
      to = Math.max(near, Math.min(end, this.hx * sx + this.hy * sy));
      this.stays += dt;
      if (this.stays > STAY_S && this.at < a.tankN) {
        const k = 1 - Math.exp(-dt / TAKE_S);
        if (first) hand *= Math.pow(to / hand, k); else this.slip += (Math.log(to / hand) - this.slip) * k;
      }
    } else { this.stays = 0; this.slip *= Math.exp(-dt / LEAVE_S); }
    const l = Math.log(to);
    this.log = fresh ? l : this.log + (l - this.log) * (1 - Math.exp(-dt / GO_S));
    if (Math.abs(this.log - l) < 1e-4) this.log = l;
    this.far = Math.exp(this.log); this.x = sx * this.far; this.y = sy * this.far;
    const k = 1 - Math.exp(-dt / 0.09), want = this.at >= 0 && !this.flip ? Math.max(RING * R, ROUND * a.things[this.at * 4 + 2]) : RING * R;
    this.wide = fresh ? want : this.wide + (want - this.wide) * k;
    this.go += ((firing ? 1 : 0) - this.go) * k; if (this.go < 1e-3) this.go = 0;
    this.rx = this.flip ? 2 * this.ox - this.x : this.x; this.ry = this.flip ? 2 * this.oy - this.y : this.y;
    c.project(this.rx, this.ry, 0);
    this.r = c.depth > 1 ? Math.max(this.wide, LEAST * hud / c.scaleAt()) : this.wide;
    const dx = c.ex - this.rx, dy = c.ey - this.ry, high = Math.max(0, c.ez + this.far * this.far * c.bend), seen = Math.max(0, Math.atan2(high, Math.sqrt(dx * dx + dy * dy)) - 2 * this.far * c.bend), lean = Math.max(0, Math.asin(OPEN) - seen);
    this.up = Math.sin(lean); this.flat = Math.cos(lean);
    return hand;
  }

  private cut(c: Cam3, yaw: number): number {
    const e = this.end(c); if (!(this.most > 0)) return e;
    return Math.min(e, c.S * c.aspect / Math.max(1e-6, Math.abs(Math.sin(yaw))), c.S / Math.max(1e-6, Math.abs(Math.cos(yaw))));
  }

  private hx = 0; private hy = 0;
  private before(c: Cam3, x: number, y: number, z: number, a: Aimed, near: number, first: boolean): number {
    const l2 = x * x + y * y, l = Math.sqrt(l2); if (!(l > 1)) return -1;
    const ux = x / l, uy = y / l, end = limitOf(c) * 1.08, T = a.things;
    const dx = x - c.ex, dy = y - c.ey, dz = z - l2 * c.bend - c.ez, d2 = dx * dx + dy * dy + dz * dz;
    for (let past = -1, tries = 0; tries < 6; tries++) {
      let best = -1, at = Infinity;
      for (let i = 0; i < a.thingN; i++) {
        const o = i * 4, qx = T[o] - this.cx, qy = T[o + 1] - this.cy, r = T[o + 2], ahead = qx * ux + qy * uy, side = qx * uy - qy * ux;
        if (ahead > end || (near > 0 && (side >= r || side <= -r || ahead + r < near || ahead < 0.5 * near))) continue;
        let t: number;
        if (first && i < a.tankN) { if (Math.abs(side) > 0.92 * r) continue; t = ahead / l - 1e3; }
        else {
          if (first && l > ahead + FOOD_NEAR * r) continue;
          const wx = qx - c.ex, wy = qy - c.ey, wz = T[o + 3] / 2 - (qx * qx + qy * qy) * c.bend - c.ez;
          t = (wx * dx + wy * dy + wz * dz) / d2;
          if (t <= 0 || t >= 1) continue;
          const ox = wx - dx * t, oy = wy - dy * t, oz = wz - dz * t;
          if (ox * ox + oy * oy + oz * oz > 0.9 * r * r) continue;
        }
        if (t < at && (past < 0 || t > this.seenT)) { if (i < a.tankN && !a.mayPoint(i)) continue; at = t; best = i; }
      }
      if (best < 0) return -1;
      const o = best * 4;
      if (a.shows(T[o], T[o + 1], T[o + 3] * 0.6)) {
        const qx = T[o] - this.cx, qy = T[o + 1] - this.cy;
        if (near > 0) { const h = qx * ux + qy * uy; this.hx = ux * h; this.hy = uy * h; }
        else { const wx = qx - c.ex, wy = qy - c.ey, m = Math.sqrt(dx * dx + dy * dy), vx = dx / m, vy = dy / m, h = wx * vx + wy * vy; this.hx = c.ex + vx * h; this.hy = c.ey + vy * h; }
        return best;
      }
      past = best; this.seenT = at;
    }
    return -1;
  }
  private seenT = 0;
  cx = 0; cy = 0;
}

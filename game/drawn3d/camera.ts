export const WALL_H = 90;
export const TILT = 43 * Math.PI / 180;
const FOV = 40 * Math.PI / 180, FOV_BEHIND = 58 * Math.PI / 180;
const PLANET = 6.4, PLANET_BEHIND = 100;
const FAR_BEHIND = 1.22;
export const farBehind = (H: number, zoom: number): number => FAR_BEHIND * H / (2 * zoom);
export const DROP = 14 * Math.PI / 180;
export const ABOVE = 1 / Math.tan(FOV / 2) / FAR_BEHIND;
export const SEES_MOST = 1.6;
const OPENS = 14 * Math.PI / 180, SIDES = 1.327;
function opened(sees: number, aspect: number): number { return Math.max(FOV_BEHIND, Math.min(FOV_BEHIND + OPENS * (1 - Math.exp(-2.2 * (sees - 1))), 2 * Math.atan(SIDES / aspect))); }
const HAZE_FROM = 1.95, HAZE_TO = 3.3;
const DIM_FROM = 1.18, DIM_TO = 2.15;
export const BRIM = 0.87, BRIM_GROUND = 0.84;
export const NEAR_FROM = 0.4, NEAR_TO = 0.75;
export const MIST = 14;
export const FALL_X = -0.42 / 0.76 * 1.1, FALL_Y = 0.50 / 0.76 * 1.1;

const mix = (a: number, b: number, k: number): number => a + (b - a) * k;

export class Cam3 {
  get farFrom(): number { return 1.1 * this.from; }
  from = HAZE_FROM; to = HAZE_TO; dim = 0;
  look = 0;
  get clear(): number { return mix(HAZE_FROM, DIM_FROM, this.dim); }
  W = 1; H = 1; zoom = 1;
  S = 1; aspect = 1;
  sin = 1; cos = 0; yawS = 0; yawC = 1;
  D = 1; F = 1; bend = 0; lift = 0;
  D0 = 1;
  chase = 0;
  A = 1; B = 0;
  ex = 0; ey = 0; ez = 1;
  px = 0; py = 0; depth = 0; gx = 0; gy = 0; vx = 0; vy = 0; vz = 1;

  set(W: number, H: number, zoom: number, slant: number, chase = 0, yaw = 0, line = TILT, low = DROP, close = 1, sees = 1, narrow = FOV_BEHIND): void {
    this.W = W; this.H = H; this.zoom = zoom;
    this.S = H / (2 * zoom); this.aspect = W / H;
    const lens = sees > 1 ? opened(sees, this.aspect) : narrow;
    const k = this.chase = chase * slant, drop = (low + (sees > 1 ? lens - FOV_BEHIND : 0) / 2) * k, more = (1 + (sees - 1) * k * (1 - this.dim)) * (1 + this.look * k / (this.S * this.aspect * HAZE_TO));
    this.from = mix(HAZE_FROM, DIM_FROM, this.dim) * more; this.to = mix(HAZE_TO, DIM_TO, this.dim) * more;
    const t = mix(Math.PI / 2 + (TILT - Math.PI / 2) * slant, line, k) - drop;
    this.sin = Math.sin(t); this.cos = Math.cos(t);
    this.yawS = k > 0 ? Math.sin(yaw) : 0; this.yawC = k > 0 ? Math.cos(yaw) : 1;
    this.F = 1 / Math.tan(mix(FOV, lens, k) / 2);
    const out = mix(1 / Math.tan(FOV / 2), narrow === FOV_BEHIND ? FAR_BEHIND : FAR_BEHIND * Math.tan(FOV_BEHIND / 2) / Math.tan(narrow / 2), k) * this.S, far = out * Math.pow(close, k);
    this.D0 = out * Math.cos(DROP * k); this.D = far * Math.cos(drop); this.lift = far * Math.sin(drop);
    const oy = this.D * this.cos - this.lift * this.sin;
    this.ex = -oy * this.yawS; this.ey = oy * this.yawC; this.ez = this.D * this.sin + this.lift * this.cos;
    this.bend = slant * mix(1 / PLANET, 1 / (PLANET_BEHIND * more * more), k) / (2 * this.S);
    const n = mix(0.12, 0.04, k) * far, f = Math.max(7 * out * more, out + this.to * this.S * Math.max(1, this.aspect));
    this.A = (f + n) / (f - n); this.B = -2 * f * n / (f - n);
  }

  project(x: number, y: number, z: number): void {
    const h = z - (x * x + y * y) * this.bend, X = x * this.yawC + y * this.yawS, Y = y * this.yawC - x * this.yawS;
    const d = this.D - Y * this.cos - h * this.sin;
    const k = this.F / (d > 1e-3 ? d : 1e-3) * this.H / 2;
    this.depth = d;
    this.px = this.W / 2 + X * k;
    this.py = this.H / 2 + (Y * this.sin - h * this.cos + this.lift) * k;
  }

  ground(px: number, py: number, z: number, reach = 3): void {
    const u = (px - this.W / 2) / (this.F * this.H / 2), v = (this.H / 2 - py) / (this.F * this.H / 2);
    const dx = u, dy = -this.cos - v * this.sin, dz = -this.sin + v * this.cos;
    const oy = this.D * this.cos - this.lift * this.sin, oz = this.D * this.sin + this.lift * this.cos;
    const a = (dx * dx + dy * dy) * this.bend, b = dz + 2 * oy * dy * this.bend, c = oz - z + oy * oy * this.bend;
    let t: number;
    if (a < 1e-12) t = b < -1e-9 ? -c / b : 1e9;
    else {
      const q = b * b - 4 * a * c;
      t = q > 0 && b < 0 ? (2 * c) / (-b + Math.sqrt(q)) : Math.sqrt(Math.max(c, 0) / a);
      if (!(t > 0)) t = 1e9;
    }
    let x = dx * t, y = oy + dy * t;
    const far = reach * this.S, l = Math.sqrt(x * x + y * y);
    if (l > far) { x *= far / l; y *= far / l; }
    this.gx = x * this.yawC - y * this.yawS; this.gy = x * this.yawS + y * this.yawC;
  }

  gz = 0;
  ray(px: number, py: number, depth: number): void {
    const u = (px - this.W / 2) / (this.F * this.H / 2), v = (this.H / 2 - py) / (this.F * this.H / 2);
    const dy = -this.cos - v * this.sin, dz = -this.sin + v * this.cos;
    const oy = this.D * this.cos - this.lift * this.sin, oz = this.D * this.sin + this.lift * this.cos;
    const a = (u * u + dy * dy) * this.bend, b = dz + 2 * oy * dy * this.bend, c = oz + oy * oy * this.bend, q = b * b - 4 * a * c;
    const t = a < 1e-12 ? (b < 0 ? -c / b : 1e9) : q > 0 && b < 0 ? (2 * c) / (-b + Math.sqrt(q)) : 1e9, s = Math.min(t, depth);
    const x = u * s, y = oy + dy * s;
    this.gx = x * this.yawC - y * this.yawS; this.gy = x * this.yawS + y * this.yawC;
    this.gz = Math.max(0, oz + dz * s + (x * x + y * y) * this.bend);
  }

  toEye(x: number, y: number, z: number): void {
    const a = this.ex - x, b = this.ey - y, c = this.ez - z, l = Math.sqrt(a * a + b * b + c * c) + 1e-6;
    this.vx = a / l; this.vy = b / l; this.vz = c / l;
  }

  eyeUp(): number { return Math.max(0, this.ez + (this.ex * this.ex + this.ey * this.ey) * this.bend); }
  under(x: number, y: number, z: number): boolean { const a = x - this.ex, b = y - this.ey; return Math.sqrt((a * a + b * b) * this.bend) > Math.sqrt(this.eyeUp()) * 1.004 + Math.sqrt(Math.max(z, 0)); }

  scaleAt(): number { return this.F * this.H / (2 * this.depth); }
  scaleSpot(): number { return this.F * this.H / (2 * this.D0); }

  away(x: number, y: number): number {
    const u = x / (this.S * this.aspect), v = y / this.S, box = Math.sqrt(Math.sqrt(u * u * u * u + v * v * v * v));
    return this.chase > 0 ? mix(box, Math.sqrt(x * x + y * y) / (this.S * this.aspect), this.chase) : box;
  }
  haze(x: number, y: number): number {
    const h = (this.away(x, y) - this.from) / (this.to - this.from);
    return h <= 0 ? 0 : h >= 1 ? 1 : h * h * (3 - 2 * h);
  }

  mist(x: number, y: number, z: number): number {
    const h = this.haze(x, y);
    if (!(this.bend > 0)) return h;
    const a = x - this.ex, b = y - this.ey, s = Math.sqrt((a * a + b * b) * this.bend), up = Math.sqrt(this.eyeUp()), sunk = Math.max(0, s - up);
    let k = (s / up - BRIM) / (1 - BRIM), m = (z - sunk * sunk) / MIST;
    k = k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k); m = m <= 0 ? 0 : m >= 1 ? 1 : m * m * (3 - 2 * m);
    return Math.max(h, k * (1 - m));
  }

  nearby(x: number, y: number): number { const d = (NEAR_TO - Math.sqrt(x * x + y * y) / this.S) / (NEAR_TO - NEAR_FROM); return d <= 0 ? 0 : d >= 1 ? 1 : d * d * (3 - 2 * d); }

  reachX(): number { return this.S * this.aspect * this.to; }
  reachY(): number { return this.S * (this.chase > 0 ? Math.max(1, this.aspect) : 1) * this.to; }

  sees(x: number, y: number, r: number, top: number): boolean {
    return this.shows(x, y, r, top) || this.shows(x + FALL_X * top * 0.5, y + FALL_Y * top * 0.5, r + 0.5 * top, 0);
  }
  private shows(x: number, y: number, r: number, top: number): boolean {
    if (Math.abs(x) - r > this.reachX() || Math.abs(y) - r > this.reachY()) return false;
    this.project(x, y, 0);
    if (this.depth < -r) return false;
    const near = this.depth > r ? 1 : 0, k = this.scaleAt() * r * (this.chase > 0 ? 1.6 : 1.2);
    if (this.chase > 0 && near === 0) return true;
    if (this.depth > 0 && (this.px + k < 0 || this.px - k > this.W || this.py + k < 0)) return false;
    if (this.py - k > this.H) { this.project(x, y, top); if (this.depth > 0 && this.py - k > this.H) return false; }
    return true;
  }
}

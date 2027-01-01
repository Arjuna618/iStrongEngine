import { ABOVE, DROP, SEES_MOST, TILT } from './camera';
import { FIRST_OUT } from './steer';
import type { Stones } from './stones';

const RAD = Math.PI / 180;
export const LINE = 26 * RAD, LINE_MIN = 15 * RAD, LINE_MAX = 60 * RAD;
const PER_PX = 0.0011, LEAN_PX = 0.0009;
const REST = LINE - DROP, UP = 19 * RAD, DOWN = 42 * RAD, LOW = 22 * RAD;
const END = 1.5, soft = (u: number): number => u - 4 / 27 * u * u * u;
const lineOf = (p: number): number => { const a = p + UP, m = (LINE - LINE_MIN) / UP; return LINE_MIN + a * m + a * p * (((LINE_MAX - LINE_MIN) - (UP + DOWN) * m) / ((UP + DOWN) * DOWN)); };
const TURN_W = 42, LEAN_W = 34;
const SPRING = 14, STAYS_S = 0.5, BACK_S = 0.55;
const BEFORE = 8, AHEAD = [1, 0.45, 0.15];
const FREE = 2.5 * RAD, FREE_NEAR = 14 * RAD, MOST = 80 * RAD;
function highAt(b: number, full: number, own: number, view: number, r: number): number {
  const h0 = b * Math.tan(own), q = 1 - b / full, want = Math.min(MOST, view + FREE + FREE_NEAR * (q > 0 ? q : 0));
  let lo = r, hi = r + b * Math.tan(MOST) + 6 * r;
  for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2, u = m - r, l = Math.sqrt(b * b + u * u); if (l > r && Math.atan2(u, b) - Math.asin(r / l) >= want) hi = m; else lo = m; }
  const m = hi - h0, w = 0.4 * r;
  return h0 + (m <= -w ? 0 : m >= w ? m : (m + w) * (m + w) / (4 * w));
}
export const EYE = 0.45;
export const LOOKS_OVER = Math.tan(REST + FREE + FREE_NEAR);
const OUT_WAY = 62 * RAD;
const GLIDE_S = 0.7, GLIDE_TURN_S = 0.45;
const VAST = 1.75, VAST_TIP = 13 * RAD;
const TURN = Math.PI * 2;
class Glide {
  at = 0; private v = 0; private to = 0; private from = 0; private v0 = 0; private s = 1; private secs = 1;
  put(x: number): void { this.at = this.to = x; this.v = 0; this.s = 1; }
  step(dt: number, to: number, secs: number): void {
    if (to !== this.to) { this.to = to; this.from = this.at; this.v0 = this.v * secs; this.s = 0; this.secs = secs; }
    if (this.s >= 1) { this.at = to; this.v = 0; return; }
    const s = this.s = Math.min(1, this.s + dt / this.secs), q = 1 - s, h = q * q * (1 + 2 * s), x = h * this.from + (1 - h) * to + s * q * q * this.v0;
    this.v = (6 * s * q * (to - this.from) + q * (1 - 3 * s) * this.v0) / this.secs;
    this.at = x < 0 ? 0 : x > 1 ? 1 : x;
  }
}

export class Chase {
  yaw = 0; line = LINE;
  drop = DROP;
  private yawTo = 0; private yawV = 0; private leanTo = 0; private lean = 0; private leanV = 0; private glid = false;
  private readonly way = new Glide(); private home = 0; private was = false; private began = false; private secs = GLIDE_S;
  private get t(): number { return this.way.at; }
  close = 1;
  private near = 0; private nearV = 0; private goal = 0; private wait = 0; private hop = 0;
  view = 1; vast = 0; half = 25; private big = false;
  private stands = 0;
  private readonly eye = new Glide(); private only = false;
  scope = 0; look = 0;
  inside = 0; fov = 1; private wide = 1;
  get sees(): number { return 1 + (this.wide - 1) * this.inside; }
  steer = false; private outTo = FIRST_OUT; out = FIRST_OUT;
  put(out: number, atOnce = false): void { const by = out - this.out; this.out = out; this.outTo = atOnce ? out : Math.max(0, Math.min(1, this.outTo + by)); }
  get tips(): number { return this.lean < 0 ? this.lean / (END * UP) : this.lean / (END * DOWN); }
  private air = 0;
  get k(): number { return this.way.at; }
  get shown(): number { return this.t >= 1 ? this.yaw : this.home + (this.yaw - this.home) * this.k; }

  turn(dx: number, dy: number): void { this.yawTo += dx * PER_PX * this.pace; this.tilt(dy * LEAN_PX * this.pace); }
  pace = 1;
  stick(x: number, y: number, dt: number): void { dt *= this.pace; this.yawTo += x * Math.abs(x) * 3.2 * dt; this.tilt(y * Math.abs(y) * 1.2 * dt); }
  private tilt(by: number): void {
    if (this.only) { const u = this.outTo - by / OUT_WAY; if (this.steer) this.outTo = u > 1 ? 1 : u < 0 ? 0 : u; return; }
    const v = this.leanTo + by; this.leanTo = v < -END * UP ? -END * UP : v > END * DOWN ? END * DOWN : v;
  }
  glide(dt: number): void {
    this.glid = true;
    let e = Math.exp(-TURN_W * dt), d = this.yaw - this.yawTo, m = (this.yawV + TURN_W * d) * dt;
    this.yawV = (this.yawV - TURN_W * m) * e; this.yaw = this.yawTo + (d + m) * e;
    if (Math.abs(this.yaw - this.yawTo) < 1e-5 && Math.abs(this.yawV) < 1e-4) { this.yaw = this.yawTo; this.yawV = 0; }
    e = Math.exp(-LEAN_W * dt); d = this.lean - this.leanTo; m = (this.leanV + LEAN_W * d) * dt;
    this.leanV = (this.leanV - LEAN_W * m) * e; this.lean = this.leanTo + (d + m) * e;
    if (Math.abs(this.lean - this.leanTo) < 1e-5 && Math.abs(this.leanV) < 1e-4) { this.lean = this.leanTo; this.leanV = 0; }
  }

  step(dt: number, on: boolean, aim: number, atOnce: boolean, sq: Stones | null, x: number, y: number, z: number, r: number, high: number, far = 436, away = 0, cut = false, first = false, tall = 0, brow = 0, lifted = 0): void {
    this.sq = sq; this.high = high; this.only = first;
    this.look = atOnce || cut ? this.scope : this.look + (this.scope - this.look) * (1 - Math.exp(-8 * dt)); if (Math.abs(this.look - this.scope) < 0.5) this.look = this.scope;
    if (on !== this.was) {
      this.was = on; if (this.t <= 0 || this.t >= 1) this.began = true;
      if (on && this.t <= 0) { const a = aim + Math.PI / 2; this.yaw = this.yawTo = a - TURN * Math.round(a / TURN); this.yawV = this.leanTo = this.lean = this.leanV = 0; this.line = LINE; this.drop = DROP; this.close = 1; this.near = this.nearV = this.goal = this.wait = this.hop = 0; }
      if (this.t <= 0 || this.t >= 1) this.home = TURN * Math.round(this.yaw / TURN);
      this.secs = GLIDE_S + GLIDE_TURN_S * Math.min(1, Math.abs(this.yaw - this.home) / Math.PI);
    }
    if (atOnce) this.way.put(on ? 1 : 0); else this.way.step(dt, on ? 1 : 0, this.secs);
    if (!this.glid) this.glide(dt);
    this.glid = false;
    if (this.t <= 0) { this.eye.put(first ? 1 : 0); return; }
    if (this.t >= 1 && Math.abs(this.yaw) > 4 * TURN) { const by = TURN * Math.round(this.yaw / TURN); this.yaw -= by; this.yawTo -= by; }
    const lift = Math.min(1, Math.max(0, away - 80) / (1.6 * far));
    this.air = cut || atOnce ? lift : this.air + (lift - this.air) * (1 - Math.exp(-dt / (lift > this.air ? 0.08 : 0.22))); if (this.air < 1e-3) this.air = 0;
    if (atOnce) this.eye.put(first ? 1 : 0); else this.eye.step(dt, first ? 1 : 0, first ? GLIDE_S : this.t < 1 ? this.secs : GLIDE_S);
    const e1 = this.inside = this.eye.at * (1 - this.air), fov = Math.max(1, Math.min(SEES_MOST, this.fov));
    this.wide = atOnce || cut ? fov : this.wide + (fov - this.wide) * (1 - Math.exp(-dt / 0.3)); if (Math.abs(this.wide - fov) < 1e-4) this.wide = fov;
    this.out += (this.outTo - this.out) * (1 - Math.exp(-LEAN_W * dt)); if (Math.abs(this.out - this.outTo) < 1e-5) this.out = this.outTo;
    let p = (this.lean < 0 ? -UP * soft(-this.lean / UP) : DOWN * soft(this.lean / DOWN)) * (1 - e1);
    this.big = this.view > (this.big ? VAST - 0.15 : VAST); this.half = r;
    this.vast = atOnce || cut || (this.began && on && this.t <= 0) ? (this.big ? 1 : 0) : this.vast + ((this.big ? 1 : 0) - this.vast) * (1 - Math.exp(-dt / 0.3)); if (Math.abs(this.vast - (this.big ? 1 : 0)) < 1e-3) this.vast = this.big ? 1 : 0;
    p += this.vast * (1 - e1) * VAST_TIP * Math.max(0, 1 - (p < 0 ? -p / UP : p / DOWN));
    p += Math.max(0, 0.85 * DOWN - p) * this.air;
    const own = lineOf(p), view = REST + p, a = this.yaw;
    const full = far * Math.cos(own), rest = highAt(full, full, own, view, r), walls = sq !== null && sq.n > 0 && high > z;
    const clear = (high + 4 - z) * full / Math.max(1, rest - z), most = Math.min(1.5 * clear, 900);
    let want = 0, gap = 1e9;
    if (walls) for (let i = -2; i <= 2; i++) {
      const by = a + i * 15 * RAD, n = this.gap(sq!, x, y, r * 0.35, by, most);
      if (n < most) {
        let b = Math.min(full, Math.max(6, n - BEFORE)); const t = Math.max(0, (n - clear) / (most - clear));
        b *= Math.pow(full / b, t * t * (3 - 2 * t));
        want = Math.max(want, Math.log(full / b) * AHEAD[Math.abs(i)]);
      }
      if (i === 0) gap = this.gap(sq!, x, y, 0, by, full);
    }
    want *= 1 - this.air; if (this.big) want = 0;
    if (atOnce || cut || (this.began && on)) { this.near = this.goal = want; this.nearV = this.wait = this.hop = 0; }
    else {
      if (want >= this.goal) { this.goal = want; this.wait = STAYS_S; }
      else if ((this.wait -= dt) <= 0) this.goal += (want - this.goal) * (1 - Math.exp(-dt / BACK_S));
      const d = this.near - this.goal, m = (this.nearV + SPRING * d) * dt, e = Math.exp(-SPRING * dt);
      this.nearV = (this.nearV - SPRING * m) * e; this.near = Math.max(0, this.goal + (d + m) * e);
      if (this.near < 1e-4 && this.goal < 1e-4) this.near = this.nearV = 0;
    }
    const close = this.near + e1 * Math.max(0, Math.log(full / Math.max(6, EYE * r)) - this.near);
    const more = Math.max(0, tall - 2 * r, brow > 0 ? brow - highAt(EYE * r, full, lineOf(0), REST, r) : 0) + lifted;
    this.stands = atOnce || cut || (this.began && on) ? more : this.stands + (more - this.stands) * (1 - Math.exp(-dt / 0.15));
    const q = 1 - Math.exp(-close), over = this.stands * q * q * q;
    let b = full * Math.exp(-close), h = highAt(b, full, own, view, r) + over;
    const stop = Math.max(6, gap - BEFORE), eye = z + 1.4 * r;
    let up = high + 6 - h; if (gap < full && b > stop && high > eye && !this.big) up = Math.max(up, eye + (high + 6 - eye) * b / stop - h);
    if (gap < full && b > stop && up > 0) {
      if (Math.log(b / stop) < (up - this.hop) / Math.sqrt(b * b + h * h)) { b = stop; this.near = Math.log(full / b); this.nearV = Math.max(this.nearV, 0); h = highAt(b, full, own, view, r) + over; up = 0; }
    } else up = 0;
    this.hop = Math.max(up, atOnce || cut ? 0 : this.hop * Math.exp(-dt / 0.12)); if (this.hop < 0.01) this.hop = 0;
    h += this.hop;
    this.close = Math.sqrt(b * b + h * h) / far; this.line = Math.atan2(h, b); this.drop = this.line - view;
    if (this.t < 1 && walls) {
      const b0 = full * Math.exp(-this.near), q0 = 1 - b0 / full, h0 = highAt(b0, full, own, view, r) + this.stands * q0 * q0 * q0, c0 = -Math.log(Math.sqrt(b0 * b0 + h0 * h0) / far), l0 = Math.atan2(h0, b0), k = this.k;
      const b1 = first || this.eye.at > 0 ? Math.min(b0, Math.max(6, EYE * r)) : b0, q1 = 1 - b1 / full, h1 = b1 < b0 ? highAt(b1, full, own, view, r) + this.stands * q1 * q1 * q1 : h0;
      const to = this.craneTo(sq!, x, y, far, c0, l0, -Math.log(Math.sqrt(b1 * b1 + h1 * h1) / far), Math.atan2(h1, b1));
      this.crane = this.began ? to : this.crane + (to - this.crane) * (1 - Math.exp(-dt / 0.12));
      this.line += 6.75 * this.crane * k * (1 - k);
    }
    this.began = false;
  }
  private gap(sq: Stones, x: number, y: number, w: number, a: number, most: number): number {
    const bx = -Math.sin(a), by = Math.cos(a), n = w > 0 ? 1 : 0;
    let near = most;
    for (let side = -n; side <= n; side++) near = sq.first(x + by * side * w, y - bx * side * w, bx, by, near, true);
    return near;
  }

  private crane = 0;
  private craneTo(sq: Stones, x: number, y: number, far: number, c0: number, l0: number, c1: number, l1: number): number {
    let most = 0; const top = this.high + 14;
    for (let i = 4; i < 32; i++) {
      const k = i / 32, d = far * (ABOVE + (1 - ABOVE) * k) * Math.exp(-k * (c0 + (c1 - c0) * k)), a = TILT + (l0 + (l1 - l0) * k - TILT) * k, out = d * Math.cos(a);
      if (d * Math.sin(a) > top) continue;
      const g = this.gap(sq, x, y, 10, this.home + (this.yaw - this.home) * k, out);
      if (g >= out) continue;
      const over = d > top ? Math.asin(top / d) : 9, before = Math.acos(Math.min(1, Math.max(6, g - BEFORE / 2) / d));
      most = Math.max(most, (Math.min(over, before) - a) / (6.75 * k * k * (1 - k)));
    }
    return Math.min(most, 0.75);
  }
  open(x: number, y: number, z: number, dx: number, dy: number, up: number, bend: number, wide = 14, much = this.t <= 0 ? 0 : this.k): number {
    const sq = this.sq, k = much, l = Math.sqrt(dx * dx + dy * dy);
    if (sq === null || k <= 0 || l < 8) return 1;
    const a = bend * l * l, b = up - z - a, c = z - this.high, q = b * b - 4 * a * c;
    let from = 0, to = 1;
    if (a < 1e-6) { if (c >= 0) { if (b >= 0) return 1; from = -c / b; } else if (b > 0) to = Math.min(1, -c / b); }
    else { if (q <= 0) return 1; const w = Math.sqrt(q); if (c >= 0) from = (-b - w) / (2 * a); to = Math.min(1, (-b + w) / (2 * a)); }
    if (from < 0) from = 0;
    const ux = dx / l, uy = dy / l, s0 = Math.max(6, from * l), s1 = to * l;
    if (s1 <= s0 || from >= 1) return 1;
    let free = 0; const n = wide > 0 ? 1 : 0;
    for (let side = -n; side <= n; side++) if (sq.first(x + ux * s0 - uy * side * wide, y + uy * s0 + ux * side * wide, ux, uy, s1 - s0, false) >= s1 - s0) free++;
    return 1 - k * (1 - free / (2 * n + 1));
  }
  get cell(): number { return this.sq !== null ? this.sq.cell : 60; }
  private sq: Stones | null = null; private high = 0;
}

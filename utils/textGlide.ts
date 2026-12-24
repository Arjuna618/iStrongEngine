export const FADE_EM = 1.6;
export const READ_PX_S = 58;
export const BACK_PX_S = READ_PX_S * 2;
export const HOVER_WAIT_MS = 280;
export const RAMP_S = 0.07;

export function rampPos(t: number, D: number, v: number): number {
  const a = v / RAMP_S;
  if (D < v * RAMP_S) {
    const tp = Math.sqrt(D / a);
    if (t <= tp) return 0.5 * a * t * t;
    const r = Math.max(0, 2 * tp - t);
    return D - 0.5 * a * r * r;
  }
  const T = D / v + RAMP_S;
  if (t <= RAMP_S) return 0.5 * a * t * t;
  if (t >= T) return D;
  if (t >= T - RAMP_S) { const r = T - t; return D - 0.5 * a * r * r; }
  return v * RAMP_S / 2 + v * (t - RAMP_S);
}
export function rampTime(D: number, v: number): number {
  const a = v / RAMP_S;
  return D < v * RAMP_S ? 2 * Math.sqrt(D / a) : D / v + RAMP_S;
}

export interface TextSlide {
  x: number; from: number; to: number; speed: number; startMs: number; on: boolean;
  rest: number; show: boolean; next: number;
}
export function newTextSlide(rest = 0): TextSlide { return { x: rest, from: 0, to: 0, speed: 0, startMs: 0, on: false, rest, show: false, next: 0 }; }

function slideGo(s: TextSlide, to: number, speed: number, delayMs: number, nowMs: number): void {
  s.from = s.x; s.to = to > 0 ? to : 0; s.speed = speed; s.startMs = nowMs + delayMs;
  s.on = Math.abs(s.to - s.from) >= 0.5;
}
export function slideHover(s: TextSlide, over: number, k: number, nowMs: number): void {
  if (!(over > 1)) return;
  if (s.on && s.show) return;
  s.show = true; s.next = 0;
  if (s.rest > 0 && s.x >= 0.5 && s.x <= s.rest) { slideGo(s, 0, BACK_PX_S * k, s.on ? 0 : HOVER_WAIT_MS, nowMs); s.next = over; return; }
  slideGo(s, over, READ_PX_S * k, s.x > 0 ? 0 : HOVER_WAIT_MS, nowMs);
}
export function slideLeave(s: TextSlide, k: number, nowMs: number): void {
  s.show = false; s.next = 0;
  if (s.x !== s.rest || s.on) slideGo(s, s.rest, BACK_PX_S * k, 0, nowMs);
}
export function slideRest(s: TextSlide): void { s.x = s.rest; s.from = 0; s.to = 0; s.on = false; s.show = false; s.next = 0; }
export function slideStep(s: TextSlide, nowMs: number): boolean {
  if (!s.on) return false;
  const t = (nowMs - s.startMs) / 1000;
  if (t <= 0) return false;
  const D = Math.abs(s.to - s.from), was = s.x;
  if (t >= rampTime(D, s.speed)) {
    s.x = s.to; s.on = false;
    if (s.next > 0) { const end = s.next; s.next = 0; slideGo(s, end, s.speed * READ_PX_S / BACK_PX_S, HOVER_WAIT_MS, nowMs); }
  }
  else s.x = s.from + (s.to > s.from ? 1 : -1) * rampPos(t, D, s.speed);
  return s.x !== was;
}
export function slideFadeLeft(f: number, x: number): number { return x <= 0 ? 0 : x < f ? x : f; }
export function slideFadeRight(f: number, over: number, x: number): number { const r = over - x; return r <= 0 ? 0 : r < f ? r : f; }

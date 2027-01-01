import type { PackData, PackPiece } from './packBuild';
import { SMALL_FIX } from '../smallFixSwitch';
import { bodyN, bodyRadius, inDrawnBody, outOfBody, rootOut, tuckIn, ROOT_TOL, TUCK_LEAST } from './realmBody';
import { mirrorPartOf, mirrorBox, isMirrorTwin, realmMirrorOrder, realmThrustOrder, pieceFires } from './realmLook';
import type { MirrorPart } from './realmLook';

const num = (v: unknown, d: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const ang = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
export const wideOf = (w: number): number => (w / 50) * 1.92;
export const longOf = (l: number): number => 0.02 + ((l - 1) / 99) * 20.98;
const GUARD_BACK = 'bc731b8ae15eb6fb', HYPER = 'd415cb0131af4833';

export const outlineOf = (d: PackData): number => 6 / (30 + ((num(d.tankSize, 9) - 1) / 99) * 270);
export type Drawn = Pick<MirrorPart, 'auto' | 'x' | 'y' | 'r' | 'ux' | 'uy' | 'len' | 'hw0' | 'hw1'>;
export function ringCrowded(d: PackData): boolean {
  const ts = (d.turrets || []).filter((t) => t.turretType === 'auto'), e = outlineOf(d), r = (t: PackPiece): number => wideOf(num(t.autoCircleSize, 25)) * 0.7;
  return ts.some((a, i) => ts.some((b, j) => j > i && Math.hypot(num(a.xOffset, 0) - num(b.xOffset, 0), num(a.yOffset, 0) - num(b.yOffset, 0)) - r(a) - r(b) < 1.5 * e));
}
export function gapOf(p: Drawn, x: number, y: number): number {
  if (p.auto) return Math.hypot(x - p.x, y - p.y) - p.r;
  const dx = x - p.x, dy = y - p.y, al = dx * p.ux + dy * p.uy, h = p.hw0 + (p.hw1 - p.hw0) * Math.min(1, Math.max(0, p.len > 0 ? al / p.len : 0));
  const q = Math.max(-al, al - p.len), v = Math.abs(-dx * p.uy + dy * p.ux) - h;
  return q > 0 && v > 0 ? Math.hypot(q, v) : Math.max(q, v);
}
const GRID = 0.05, TOUCH = 0.004;
function touching(d: PackData, e: number, A: MirrorPart, B: MirrorPart): boolean {
  const a = mirrorBox(A), b = mirrorBox(B), x0 = Math.max(a[0], b[0]) - e, y0 = Math.max(a[1], b[1]) - e, x1 = Math.min(a[2], b[2]) + e, y1 = Math.min(a[3], b[3]) + e;
  if (!(x1 > x0) || !(y1 > y0)) return false;
  const sides = num(d.tankSides, 0), under = A.under && B.under;
  const quick = SMALL_FIX.R1265P !== 0, k = bodyN(sides), r = under && quick ? (k > 0 ? bodyRadius(sides) * Math.cos(Math.PI / k) : 1) - 1e-6 : 0, in2 = r > 0 ? r * r : -1;
  let n = 0;
  for (let i = Math.ceil(x0 / GRID); i * GRID <= x1; i++) for (let j = Math.ceil(y0 / GRID - 0.5); (j + 0.5) * GRID <= y1; j++) {
    const x = i * GRID, y = (j + 0.5) * GRID;
    if (quick ? x * x + y * y <= in2 : under && inDrawnBody(x, y, sides)) continue;
    const p = gapOf(A, x, y); if (p > e) continue;
    const q = gapOf(B, x, y); if (q > e || (p > 0 && q > 0)) continue;
    if (quick && under && inDrawnBody(x, y, sides)) continue;
    if (++n * GRID * GRID > TOUCH) return true;
  }
  return false;
}

interface Spoke { a: number; p: number[]; far: number; broad: number; }
interface Round { S: Spoke[]; turns: boolean; }
function roundOf(P: readonly MirrorPart[], at: readonly number[]): Round | null {
  const S: Spoke[] = [];
  for (const i of at) {
    const p = P[i];
    if (p.auto && Math.hypot(p.x, p.y) < 0.15) continue;
    const a = p.auto ? Math.atan2(p.y, p.x) : Math.atan2(p.uy, p.ux), far = p.auto ? Math.hypot(p.x, p.y) + p.r : p.x * p.ux + p.y * p.uy + p.len, broad = p.auto ? p.r : Math.max(p.hw0, p.hw1);
    const s = S.find((q) => Math.abs(ang(q.a - a)) < 0.07);
    if (s) { s.p.push(i); s.far = Math.max(s.far, far); s.broad = Math.max(s.broad, broad); } else S.push({ a, p: [i], far, broad });
  }
  const n = S.length;
  if (n < 5) return null;
  S.sort((p, q) => p.a - q.a);
  let least = 9, most = 0;
  for (let i = 0; i < n; i++) { const g = (S[(i + 1) % n].a - S[i].a + Math.PI * 2) % (Math.PI * 2); least = Math.min(least, g); most = Math.max(most, g); }
  if (most * (180 / Math.PI) > 80) return null;
  const like = (i: number, j: number): boolean => Math.abs(S[i].far - S[j].far) < 0.08 && Math.abs(S[i].broad - S[j].broad) < 0.06;
  const turns = n % 2 === 0 && !like(0, 1) && S.every((_, i) => like(i, (i + 2) % n));
  return turns || most <= least * 1.3 ? { S, turns } : null;
}

type Laid = ReadonlyMap<string, { w: number; x: number; y: number; a: number }>;
function thinner(t: PackPiece, k: number): void {
  t.width = num(t.width, 0) * k;
  const p = t.projectileType as Record<string, unknown> | null | undefined;
  if (p && pieceFires(t)) t.projectileType = { ...p, size: num(p.size, 1) / k };
}
const acrossOf = (t: PackPiece): number => -num(t.xOffset, 0) * Math.sin(num(t.angle, 0)) + num(t.yOffset, 0) * Math.cos(num(t.angle, 0));
const alongOf = (t: PackPiece): number => num(t.xOffset, 0) * Math.cos(num(t.angle, 0)) + num(t.yOffset, 0) * Math.sin(num(t.angle, 0));
const halfOf = (t: PackPiece): number => (wideOf(num(t.width, 0)) / 2) * Math.max(1, Math.abs(num(t.aspect, 1)));
function barrelsOf(d: PackData): PackPiece[] {
  const on = new Set<string>();
  for (const L of d.bodyLayers || []) for (const id of L.turretIds || []) on.add(id);
  return (d.turrets || []).filter((t) => !!t && t.turretType !== 'auto' && !t.aboveTankBody && !t.look && !t.mountedTurretId && num(t.width, 0) > 0 && !on.has(t.id));
}

function crossOnTurret(d: PackData): void {
  const ts = d.turrets || [], c = ts.find((t) => t.turretType === 'auto' && !!t.aboveTankBody && !t.autoCircleHidden && num(t.autoCircleSize, 25) > 5 && Math.hypot(num(t.xOffset, 0), num(t.yOffset, 0)) < 0.1);
  if (!c) return;
  const r = wideOf(num(c.autoCircleSize, 25)) * 0.7;
  for (const t of ts) if (t.turretType === 'auto' && num(t.autoCircleSize, 25) < 5 && !!t.aboveTankBody) for (const u of t.autoSubTurrets || []) {
    const k = u.look as { name?: string; size?: number } | null | undefined;
    if (!k || !/Healer Hat/.test(String(k.name))) continue;
    u.look = { ...k, size: num(k.size, 1) * r };
    if (num(t.renderLayer, 0) <= num(c.renderLayer, 0)) t.renderLayer = num(c.renderLayer, 0) + 1;
  }
}
const SIDE_OVER = 1.03;
function fitSides(d: PackData, G: readonly PackPiece[], own: ReadonlySet<PackPiece>): void {
  const n = bodyN(num(d.tankSides, 0));
  if (n < 3 || n > 5) return;
  const h = bodyRadius(n) * Math.sin(Math.PI / n), by = new Map<number, PackPiece[]>();
  for (const t of G) { const a = Math.round((ang(num(t.angle, 0)) * 180) / Math.PI / 3); const l = by.get(a); if (l) l.push(t); else by.set(a, [t]); }
  for (const l of by.values()) {
    const reach = Math.max(...l.map((t) => Math.abs(acrossOf(t)) + halfOf(t)));
    if (reach <= h * SIDE_OVER || l.every((t) => own.has(t)) || heldBack(l)) continue;
    const k = h / reach;
    for (const t of l) { const m = acrossOf(t) * (k - 1), a = num(t.angle, 0); t.xOffset = num(t.xOffset, 0) - Math.sin(a) * m; t.yOffset = num(t.yOffset, 0) + Math.cos(a) * m; thinner(t, k); }
  }
}
const tailOf = (t: PackPiece): string => String(t.id).slice(String(t.id).indexOf('__') + 2);
const stackOf = (G: readonly PackPiece[], t: PackPiece): PackPiece[] => { const a = num(t.angle, 0), sn = Math.sin(a), cs = Math.cos(a), m = acrossOf(t);
  return G.filter((u) => Math.abs(ang(num(u.angle, 0) - a)) < 0.02 && Math.abs(-num(u.xOffset, 0) * sn + num(u.yOffset, 0) * cs - m) < 0.06); };
const heldBack = (S: readonly PackPiece[]): boolean => SMALL_FIX.R1384D !== 0 && S.some((u) => !pieceFires(u) && num(u.aspect, 1) > 1.05 && alongOf(u) < 0
  && S.some((v) => v !== u && Math.abs(alongOf(u) + longOf(num(u.length, 1)) - alongOf(v)) <= 0.1 && Math.abs(num(v.width, 0) - num(u.width, 0) * num(u.aspect, 1)) <= 0.15 * num(v.width, 0)));
const OUT_SEEN = 0.08;
function tuckFront(d: PackData, G: readonly PackPiece[], own: ReadonlySet<PackPiece>, its: ReadonlyMap<string, PackPiece>): void {
  const sides = num(d.tankSides, 0);
  if (bodyN(sides) !== 0) return;
  const out = (t: PackPiece, s: number, k = 1): number => rootOut(num(t.xOffset, 0) * s, num(t.yOffset, 0) * s, num(t.angle, 0), (wideOf(num(t.width, 0)) / 2) * k, sides);
  const done = new Set<PackPiece>(), stacks = G.map((t) => stackOf(G, t));
  let real = OUT_SEEN;
  for (const b of its.values()) if (b.turretType !== 'auto' && !b.aboveTankBody && !b.look && alongOf(b) <= 0.9) real = Math.max(real, out(b, 1) + 0.01);
  for (const [i, t] of G.entries()) {
    const b = its.get(tailOf(t));
    if (done.has(t) || own.has(t) || !(out(t, 1) > real) || (!!b && out(b, 1) > OUT_SEEN) || Math.abs(ang(num(t.angle, 0))) > 1.2 || alongOf(t) > 0.9 || Math.abs(acrossOf(t)) + wideOf(num(t.width, 0)) / 2 <= 1.02) continue;
    const S = stacks[i].filter((u) => !done.has(u) && !own.has(u));
    for (const u of S) done.add(u);
    if (heldBack(stacks[i])) continue;
    const near = S.filter((u) => alongOf(u) <= 0.9), x = num(t.xOffset, 0), y = num(t.yOffset, 0);
    const at = (u: PackPiece, s: number, k: number): number => rootOut(num(u.xOffset, 0) + (s - 1) * x, num(u.yOffset, 0) + (s - 1) * y, num(u.angle, 0), (wideOf(num(u.width, 0)) / 2) * k, sides);
    let s = 0, k = 1;
    for (; k > 0.6 && !(s > 0); k -= 0.05) { s = tuckIn((q) => Math.max(...near.map((u) => at(u, q, k))), TUCK_LEAST); if (s > 0) break; }
    if (!(s > 0)) continue;
    for (const u of S) { u.xOffset = num(u.xOffset, 0) + (s - 1) * x; u.yOffset = num(u.yOffset, 0) + (s - 1) * y; if (k < 1) thinner(u, k); }
  }
}
const ROOT_IN = -0.02, ROOT_STEP = 0.02, ROOT_SEEN = 0.005, ROOT_THIN = 0.4, ROOT_SHIFT = 0.6;
function backBy(x: number, y: number, a: number, hw: number, al: number, sides: number): number {
  let back = 0, least = Infinity;
  for (let z = 0; z <= al + 1e-9; z += ROOT_STEP) { const o = rootOut(x - z * Math.cos(a), y - z * Math.sin(a), a, hw, sides); if (o < least - 1e-9) { least = o; back = z; } if (o <= ROOT_IN) break; }
  return back;
}
function backAlong(t: PackPiece, z: number): void {
  const a = num(t.angle, 0);
  t.xOffset = num(t.xOffset, 0) - z * Math.cos(a); t.yOffset = num(t.yOffset, 0) - z * Math.sin(a); t.length = num(t.length, 1) + (z / 20.98) * 99;
}
function rootsIn(d: PackData, G: readonly PackPiece[], own: ReadonlySet<PackPiece>, from: number): void {
  const sides = num(d.tankSides, 0), half = (t: PackPiece): number => wideOf(num(t.width, 0)) / 2, P = G.map((t, i) => mirrorPartOf(d, t, i)), stacks = G.map((t) => stackOf(G, t)), tw = P.map((A) => P.findIndex((B) => isMirrorTwin(A, B)));
  const outBy = (t: PackPiece, k = 1, s = 0): number => { const a = num(t.angle, 0), to = acrossOf(t) > 0 ? -s : s; return rootOut(num(t.xOffset, 0) - Math.sin(a) * to, num(t.yOffset, 0) + Math.cos(a) * to, a, half(t) * k, sides); };
  const cross = (t: PackPiece, q: PackPiece): boolean => pieceFires(t) && Math.abs(ang(num(t.angle, 0) - num(q.angle, 0))) > 0.05;
  const hangs = (t: PackPiece, i: number, air: boolean): boolean => { const x = num(t.xOffset, 0), y = num(t.yOffset, 0), a = num(t.angle, 0), e = outBy(t) > OUT_SEEN ? 0.04 : 0.01;
    return [-1, 1].some((s) => { const cx = x - Math.sin(a) * half(t) * s, cy = y + Math.cos(a) * half(t) * s; return outOfBody(cx, cy, sides) > from && !P.some((q, j) => j !== i && (air || !cross(t, G[j])) && gapOf(q, cx, cy) <= e); }); };
  const hung = G.map((t, i) => hangs(t, i, false)), free = G.map((t, i) => hangs(t, i, true)), ask = (l: readonly boolean[], t: PackPiece, i: number): boolean => hangs(t, i, l === free) || (tw[i] >= 0 && l[tw[i]]);
  for (const [i, t] of G.entries()) {
    const x = num(t.xOffset, 0), y = num(t.yOffset, 0), a = num(t.angle, 0), al = alongOf(t), was = outBy(t);
    if (own.has(t) || Math.abs(al) > 0.95 || !(was > from)) continue;
    if (!ask(hung, t, i)) continue;
    const air = ask(free, t, i);
    if (was > OUT_SEEN && al >= 0.1 && !pieceFires(t) && Math.abs(num(t.aspect, 1)) < 0.97) { t.width = num(t.width, 0) * Math.abs(num(t.aspect, 1)); t.aspect = 1; }
    if (al > 0) backAlong(t, backBy(x, y, a, half(t), al, sides));
    if (!air || !(outBy(t) > ROOT_SEEN)) continue;
    let s = 0;
    while (s < ROOT_SHIFT && outBy(t, 1, s) > 0) s += 0.01;
    if (!pieceFires(t) || (from < OUT_SEEN && Math.abs(acrossOf(t)) - halfOf(t) < s)) {
      let k = 1;
      while (k > ROOT_THIN && outBy(t, k) > 0) k -= 0.01;
      if (outBy(t, k) <= 0) { thinner(t, k); t.aspect = num(t.aspect, 1) / k; }
      continue;
    }
    if (outBy(t, 1, s) > 0) continue;
    const to = acrossOf(t) > 0 ? -s : s;
    for (const u of stacks[i]) if (!own.has(u)) { u.xOffset = num(u.xOffset, 0) - Math.sin(a) * to; u.yOffset = num(u.yOffset, 0) + Math.cos(a) * to; }
  }
}
function turretRoots(d: PackData, deep = 0): void {
  const onRound = (t: PackPiece): void => { const c = (t.projectileType as Unit | undefined)?.customProjectileDesign; if (c && deep < 4) turretRoots(c as unknown as PackData, deep + 1); };
  for (const t of d.turrets || []) {
    onRound(t);
    if (t.turretType !== 'auto') continue;
    for (const u of t.autoSubTurrets || []) onRound(u);
    if (t.autoCircleHidden) continue;
    for (const u of t.autoSubTurrets || []) {
      const x = num(u.xOffset, 0), y = num(u.yOffset, 0), a = num(u.angle, 0), al = alongOf(u), hw = wideOf(num(u.width, 0)) / 2;
      if (u.look || u.turretType === 'auto' || !(hw > 0) || al <= 0 || al > 0.95 || !(rootOut(x, y, a, hw, 0) > ROOT_SEEN)) continue;
      backAlong(u, backBy(x, y, a, hw, al, 0));
    }
  }
}
const LEAN_MOST = (6 * Math.PI) / 180, CUT_SEEN = 0.03, CUT_MOST = 0.7, SLIDE_MOST = 0.06, SLIDE_FAR = 0.15;
function splitPairs(d: PackData, G: readonly PackPiece[], own: ReadonlySet<PackPiece>): void {
  const sides = num(d.tankSides, 0), e = outlineOf(d), P = G.map((t, i) => mirrorPartOf(d, t, i)), tw = P.map((A) => P.findIndex((B) => isMirrorTwin(A, B)));
  const way = (t: PackPiece): number => { const a = Math.abs(ang(num(t.angle, 0))); return a < 0.3 ? 1 : a > Math.PI - 0.3 ? -1 : 0; };
  const tipY = (t: PackPiece): number => num(t.yOffset, 0) + Math.sin(num(t.angle, 0)) * longOf(num(t.length, 1));
  const place = new Map((d.turrets || []).map((t, i) => [t, i])), over1 = (t: PackPiece, u: PackPiece): boolean => num(u.renderLayer, 0) - num(t.renderLayer, 0) > 0 || (num(u.renderLayer, 0) === num(t.renderLayer, 0) && (place.get(u) as number) > (place.get(t) as number));
  const done = new Set<PackPiece>(), stacks = G.map((t) => stackOf(G, t));
  if (roundOf(P, P.map((_, i) => i)) !== null) return;
  for (let i = 0; i < G.length; i++) {
    const t = G[i], f = way(t);
    if (tw[i] <= i || f === 0 || done.has(t) || !touching(d, e, P[i], P[tw[i]])) continue;
    const M = stacks[i], T = M.map((u) => { const j = tw[G.indexOf(u)]; return j < 0 ? null : G[j]; });
    if (M.some((u) => done.has(u)) || T.some((u) => u === null || M.indexOf(u) >= 0)) continue;
    for (const u of M) done.add(u);
    for (const u of T) done.add(u as PackPiece);
    if (M.every((u) => own.has(u)) && T.every((u) => own.has(u as PackPiece))) continue;
    const sg = tipY(t) < 0 ? -1 : 1;
    const mids = G.filter((u) => way(u) === f && Math.abs(Math.sin(num(u.angle, 0))) < 0.02 && Math.abs(num(u.yOffset, 0)) < 0.03 && (over1(t, u) || (Math.abs(num(u.width, 0) - num(t.width, 0)) < 0.3 && Math.abs(num(u.length, 1) - num(t.length, 1)) < 0.3)));
    const covered = (x: number, y: number): boolean => mids.some((u) => { const al = (x - num(u.xOffset, 0)) * f, l = longOf(num(u.length, 1)); if (al < 0 || al > l) return false; const h0 = wideOf(num(u.width, 0)) / 2; return Math.abs(y) <= h0 + (h0 * (Math.abs(num(u.aspect, 1)) - 1) * al) / l; });
    const beside = G.some((u) => M.indexOf(u) < 0 && T.indexOf(u) < 0 && way(u) === f && tipY(u) * sg > tipY(t) * sg + 0.02);
    const lean = ((): number => {
      if (beside) return 0;
      let tap = 0;
      for (const u of M) { const l = longOf(num(u.length, 1)), s = Math.abs(num(u.aspect, 1)); if (l > 0.7 && s > 1.05) tap = Math.max(tap, Math.atan2((wideOf(num(u.width, 0)) / 2) * (s - 1), l)); }
      const a = num(t.angle, 0), has = (f > 0 ? ang(a) : ang(Math.PI - a)) * sg, add = Math.min(tap, LEAN_MOST) - has;
      return add > 0.01 ? add : 0;
    })();
    const y0 = num(M[0].yOffset, 0);
    const turned = (u: PackPiece, q: number): [number, number, number] => { const x = num(u.xOffset, 0), y = num(u.yOffset, 0) - y0; return [x * Math.cos(q) - y * Math.sin(q), y0 + x * Math.sin(q) + y * Math.cos(q), num(u.angle, 0) + q]; };
    const over = (u: PackPiece, q: number): number => {
      const [x, y, a] = turned(u, q), l = longOf(num(u.length, 1)), h0 = wideOf(num(u.width, 0)) / 2, h1 = h0 * Math.abs(num(u.aspect, 1)), s = y + Math.sin(a) * l < 0 ? -1 : 1;
      let worst = -9;
      for (let k = 0; k <= 8; k++) { const al = (l * k) / 8, px = x + Math.cos(a) * al, py = y + Math.sin(a) * al, h = h0 + ((h1 - h0) * k) / 8, q = h * Math.abs(Math.cos(a)) - s * py; if (!inDrawnBody(px, Math.max(0, Math.abs(py) - h), sides, 0.98) && !covered(px, q)) worst = Math.max(worst, q + e / 2); }
      return worst;
    };
    const need = (q: number): number => Math.max(...M.map((u) => over(u, q) / (2 * halfOf(u))));
    if (need(0) <= CUT_SEEN) continue;
    type At = { x: number; y: number; a: number };
    const drawn = (q: number): { k: number; at: At[] } => {
      let k = 1, m = 0;
      for (const u of M) { const o = over(u, q), h = halfOf(u), c = o > 0.003 ? Math.max(1 - CUT_MOST, 1 - o / (2 * h)) : 1; if (c < k) { k = c; m = h * (1 - c); } }
      return { k, at: M.map((u) => { const [x, y, a] = turned(u, q), s = y + Math.sin(a) * longOf(num(u.length, 1)) < 0 ? -1 : 1; return { x: x - Math.sin(a) * s * Math.sign(Math.cos(a)) * m, y: y + s * m, a }; }) };
    };
    const out = (u: PackPiece, p: At, k: number, z: number): number => rootOut(p.x - z * Math.cos(p.a), p.y - z * Math.sin(p.a), p.a, (wideOf(num(u.width, 0)) / 2) * k, sides);
    const rooted = M.map((u) => out(u, { x: num(u.xOffset, 0), y: num(u.yOffset, 0), a: num(u.angle, 0) }, 1, 0) <= ROOT_TOL);
    let d1: ReturnType<typeof drawn> | null = null, slide = 0;
    find: for (const [from, to] of [[0, SLIDE_MOST], [SLIDE_MOST, SLIDE_FAR]]) for (const part of lean > 0 ? [1, 0.75, 0.5, 0.25, 0] : [0]) {
      const w = drawn(f * sg * lean * part);
      for (let z = from; z <= to; z += 0.01) if (M.every((u, n) => !rooted[n] || out(u, w.at[n], w.k, z) <= ROOT_TOL)) { d1 = w; slide = z; break find; }
    }
    if (d1 === null) continue;
    const all = [...M, ...(T as PackPiece[])], turns: { r: number; g: PackPiece[] }[] = [{ r: 0, g: all }];
    const lacks = (q: PackPiece, u: PackPiece): number => (SMALL_FIX.R1338B !== 0 && Math.abs(num(q.length, 1) - num(u.length, 1)) >= 0.05 && Math.abs(Math.abs(num(q.aspect, 1)) - Math.abs(num(u.aspect, 1))) < 0.01 ? longOf(num(u.length, 1)) - longOf(num(q.length, 1)) : 0);
    const stands = (q: PackPiece, u: PackPiece, c: number, n: number): boolean => {
      const by = lacks(q, u), a = num(u.angle, 0), x = num(u.xOffset, 0) + by * Math.cos(a), y = num(u.yOffset, 0) + by * Math.sin(a);
      return (by !== 0 || Math.abs(num(q.length, 1) - num(u.length, 1)) < 0.05) && Math.hypot(num(q.xOffset, 0) - x * c + y * n, num(q.yOffset, 0) - x * n - y * c) < 0.02;
    };
    for (const w of G) {
      const r = ang(num(w.angle, 0) - num(t.angle, 0)), c = Math.cos(r), n = Math.sin(r);
      if (Math.abs(r) < 0.3 || done.has(w) || turns.some((q) => Math.abs(ang(q.r - r)) < 0.02)) continue;
      const g = all.map((u) => G.find((q) => !done.has(q) && Math.abs(ang(num(q.angle, 0) - num(u.angle, 0) - r)) < 0.02 && Math.abs(num(q.width, 0) - num(u.width, 0)) < 0.05 && stands(q, u, c, n)));
      if (g.every((q) => q !== undefined) && new Set(g).size === g.length) { turns.push({ r, g: g as PackPiece[] }); for (const q of g) done.add(q as PackPiece); }
    }
    const to = [...M.keys()].map((n) => { const p = d1.at[n]; return { x: p.x - slide * Math.cos(p.a), y: p.y - slide * Math.sin(p.a), a: p.a }; }), at = [...to, ...to.map((p) => ({ x: p.x, y: -p.y, a: -p.a }))];
    const short = turns.map(({ g }) => g.map((q, n) => lacks(q, all[n])));
    for (const [i, { r, g }] of turns.entries()) g.forEach((u, n) => {
      const by = short[i][n], p = { x: at[n].x + by * Math.cos(at[n].a), y: at[n].y + by * Math.sin(at[n].a), a: at[n].a }, c = Math.cos(r), z = Math.sin(r);
      u.xOffset = p.x * c - p.y * z; u.yOffset = p.x * z + p.y * c; u.angle = p.a + r;
      if (d1.k < 1) thinner(u, d1.k);
    });
  }
}
const PLATE_ROOM = 5.5, BODY_WIDE = 100 / 1.92;
function broadBarrel(d: PackData, G: readonly PackPiece[]): void {
  const front = G.filter((t) => Math.abs(ang(num(t.angle, 0))) < 0.1), plates = front.filter((t) => longOf(num(t.length, 1)) < 0.8 && pieceFires(t));
  if (plates.length === 0) return;
  for (const b of front) {
    if (longOf(num(b.length, 1)) <= 1.3) continue;
    const on = plates.filter((t) => Math.abs(acrossOf(t) - acrossOf(b)) < 0.05), w = Math.min(BODY_WIDE, Math.max(0, ...on.map((t) => num(t.width, 0))) + PLATE_ROOM);
    if (on.length > 0 && num(b.width, 0) < w) { thinner(b, w / num(b.width, 0)); }
  }
}
const MEET_MOST = 0.012, MEET_LEFT = 0.002, SHARE_STEP = 0.05, SHARE_LEAST = 0.6, MEET_GRID = 0.04, MEET_FAR = 2.4;
const turretR = (t: PackPiece): number => wideOf(num(t.autoCircleSize, 25)) * 0.7;
function sideMeet(d: PackData, T: readonly PackPiece[], e: number, k: number): number {
  const M = Math.round((2 * MEET_FAR) / MEET_GRID) + 1, last = new Uint8Array(M * M), many = new Uint8Array(M * M);
  const cell = (v: number): number => (v + MEET_FAR) / MEET_GRID;
  const put = (n: number, p: Drawn): void => {
    const m = p.auto ? p.r : Math.max(p.hw0, p.hw1), ex = p.x + p.ux * p.len, ey = p.y + p.uy * p.len;
    const i1 = Math.min(M - 1, Math.floor(cell(Math.max(p.x, ex) + m + e))), j0 = Math.max(0, Math.ceil(cell(Math.min(p.y, ey) - m - e))), j1 = Math.min(M - 1, Math.floor(cell(Math.max(p.y, ey) + m + e)));
    for (let i = Math.max(0, Math.ceil(cell(Math.min(p.x, ex) - m - e))); i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const c = i * M + j;
      if (last[c] !== n && gapOf(p, i * MEET_GRID - MEET_FAR, j * MEET_GRID - MEET_FAR) <= e) { last[c] = n; many[c]++; }
    }
  };
  T.forEach((t, n) => {
    const r = turretR(t) * k, a = num(t.angle, 0), c = Math.cos(a), s = Math.sin(a), out = turretR(t) * (1 - k), x = num(t.xOffset, 0) + c * out, y = num(t.yOffset, 0) + s * out;
    if (!t.autoCircleHidden) put(n + 1, { auto: true, x, y, r, ux: 1, uy: 0, len: 0, hw0: 0, hw1: 0 });
    for (const u of t.autoSubTurrets || []) if (!u.look) {
      const ux = num(u.xOffset, 0) * r, uy = num(u.yOffset, 0) * r, b = a + num(u.angle, 0), w = (wideOf(num(u.width, 0)) / 2) * r;
      put(n + 1, { auto: false, x: x + ux * c - uy * s, y: y + ux * s + uy * c, r: 0, ux: Math.cos(b), uy: Math.sin(b), len: longOf(num(u.length, 1)) * r, hw0: w, hw1: w * Math.abs(num(u.aspect, 1)) });
    }
  });
  const sides = num(d.tankSides, 0);
  let one = 0, two = 0;
  for (let c = 0; c < many.length; c++) if (many[c] > 0 && outOfBody(Math.floor(c / M) * MEET_GRID - MEET_FAR, (c % M) * MEET_GRID - MEET_FAR, sides) >= e) { one++; if (many[c] > 1) two++; }
  return one > 0 ? two / one : 0;
}
const FIT_SIDES: Readonly<Record<number, number>> = { 3: 0.82, 5: 0.92, 6: 0.92 };
export const fitShare = (sides: number): number => (SMALL_FIX.C151 !== 0 ? FIT_SIDES[sides] ?? 1 : 1);
type Unit = { visual?: unknown; shape?: unknown; size?: unknown; subTurrets?: PackPiece[]; customProjectileDesign?: { tankSides?: unknown; turrets?: PackPiece[] } | null };
function fitPiece(t: PackPiece): PackPiece {
  if (!t) return t;
  if (t.turretType === 'auto') { const u = fitAll(t.autoSubTurrets as PackPiece[] | undefined); return u ? { ...t, autoSubTurrets: u } as PackPiece : t; }
  const p = t.projectileType as Unit | null | undefined;
  if (!p || !pieceFires(t)) return t;
  const c = p.customProjectileDesign, on = c ? fitAll(c.turrets) : null, sub = fitAll(p.subTurrets), was = num(p.size, 1);
  let size = was;
  if (p.visual === 'drone' || p.visual === 'swarm' || p.visual === 'minion') {
    const own = c ? num(c.tankSides, -1) : -1;
    size = Math.min(was, (Math.abs(num(t.aspect, 1)) || 1) * (FIT_SIDES[own >= 0 ? own : num(p.shape, 0)] ?? 1));
  }
  if (size === was && !on && !sub) return t;
  return { ...t, projectileType: { ...p, size, ...(on ? { customProjectileDesign: { ...c, turrets: on } } : null), ...(sub ? { subTurrets: sub } : null) } } as unknown as PackPiece;
}
function fitAll(ts: PackPiece[] | undefined): PackPiece[] | null {
  if (!Array.isArray(ts)) return null;
  let out: PackPiece[] | null = null;
  for (let i = 0; i < ts.length; i++) { const u = fitPiece(ts[i]); if (u !== ts[i]) (out ??= ts.slice())[i] = u; }
  return out;
}
export function dronesFit(d: PackData): boolean {
  const u = SMALL_FIX.C151 !== 0 ? fitAll(d.turrets) : null;
  if (u) d.turrets = u;
  return u !== null;
}

export function turretShare(d: PackData, ids: readonly string[]): number {
  const T = d.turrets.filter((t) => t.turretType === 'auto' && ids.indexOf(t.id) >= 0), e = outlineOf(d);
  if (T.length < 2) return 1;
  if (sideMeet(d, T, e, 1) <= MEET_MOST) return 1;
  for (let n = 1; ; n++) { const k = 1 - n * SHARE_STEP; if (k <= SHARE_LEAST + 1e-9) return SHARE_LEAST; if (sideMeet(d, T, e, k) <= MEET_LEFT) return k; }
}
export function smallerTurrets(d: PackData, ids: readonly string[], k: number): void {
  for (const t of d.turrets) {
    if (t.turretType !== 'auto' || ids.indexOf(t.id) < 0) continue;
    const a = num(t.angle, 0), out = turretR(t) * (1 - k);
    t.xOffset = num(t.xOffset, 0) + Math.cos(a) * out; t.yOffset = num(t.yOffset, 0) + Math.sin(a) * out; t.autoCircleSize = num(t.autoCircleSize, 25) * k;
    for (const u of t.autoSubTurrets || []) { const p = u.projectileType as Record<string, unknown> | null | undefined; if (p && pieceFires(u)) u.projectileType = { ...p, size: num(p.size, 1) / k }; }
  }
}
export function realmFitLook(key: string, d: PackData, base: PackData | null): Laid | null {
  if (SMALL_FIX.R1313D === 0) return null;
  crossOnTurret(d);
  const G = barrelsOf(d), laid = new Map(G.map((t) => [String(t.id), { w: num(t.width, 0), x: num(t.xOffset, 0), y: num(t.yOffset, 0), a: num(t.angle, 0) }]));
  const its = new Map<string, PackPiece>(), near = (p: unknown, q: unknown, z: number): boolean => Math.abs(num(p, z) - num(q, z)) < 1e-6;
  if (base) for (const t of base.turrets || []) if (t) its.set(tailOf(t), t);
  const own = new Set<PackPiece>(G.filter((t) => { const b = its.get(tailOf(t)); return !!b && near(b.xOffset, t.xOffset, 0) && near(b.yOffset, t.yOffset, 0) && near(b.angle, t.angle, 0) && near(b.width, t.width, 0) && near(b.length, t.length, 1) && near(b.aspect, t.aspect, 1); }));
  fitSides(d, G, own);
  tuckFront(d, G, own, its);
  if (SMALL_FIX.R1341 !== 0) rootsIn(d, G, own, OUT_SEEN);
  splitPairs(d, G, own);
  if (SMALL_FIX.R1341 !== 0) { rootsIn(d, G, new Set(), ROOT_SEEN); turretRoots(d); }
  if (key.split('~')[1] === HYPER) broadBarrel(d, G);
  return laid;
}

export function realmUnevenRing(d: PackData, ids: ReadonlySet<string>): boolean {
  const P: MirrorPart[] = [];
  d.turrets.forEach((t, i) => { if (t && ids.has(String(t.id)) && !t.aboveTankBody) P.push(mirrorPartOf(d, t, i)); });
  if (P.length % 2 === 0) return false;
  const R = roundOf(P, P.map((_, i) => i)), e = outlineOf(d);
  if (R === null || R.S.length !== P.length) return false;
  let met = 0;
  for (let i = 0; i < P.length; i++) if (touching(d, e, P[R.S[i].p[0]], P[R.S[(i + 1) % P.length].p[0]])) met++;
  return met >= P.length - 1;
}
export function realmUnevenRound(d: PackData): number {
  const P: MirrorPart[] = [];
  d.turrets.forEach((t, i) => { if (t && !t.aboveTankBody) P.push(mirrorPartOf(d, t, i)); });
  const R = P.length < 5 ? null : roundOf(P, P.map((_, i) => i)), n = R ? R.S.length : 0;
  if (R === null || n % 2 === 0) return 0;
  const e = outlineOf(d);
  let met = 0;
  for (let i = 0; i < n; i++) if (R.S[i].p.some((a) => R.S[(i + 1) % n].p.some((b) => touching(d, e, P[a], P[b])))) met++;
  return met >= n - 1 ? n : 0;
}

function ringOrder(d: PackData, e: number, P: readonly MirrorPart[], at: readonly number[], tw: readonly number[]): number[] | null {
  const R = roundOf(P, at);
  if (R === null) return null;
  const S = R.S, n = S.length, meet = (i: number, j: number): boolean => S[i].p.some((a) => S[j].p.some((b) => touching(d, e, P[a], P[b])));
  let met = 0;
  for (let i = 0; i < n; i++) if (meet(i, (i + 1) % n)) met++; else if (i + 1 - met > 1) return null;
  const high = new Array<number>(n).fill(0), wave = (K: readonly number[], add: number, byTurns: boolean): void => {
    let f = 0;
    for (let i = 1; i < K.length; i++) if (Math.abs(ang(S[K[i]].a)) < Math.abs(ang(S[K[f]].a)) - 1e-3) f = i;
    const m = K.length, lone = Math.abs(ang(S[K[f]].a)) < 0.07;
    for (let k = 0; k < m; k++) high[K[(f + k) % m]] = add + (byTurns && (lone ? Math.min(k, m - k) : k) % 2 === 0 ? 1 : 0);
  };
  const all = S.map((_, i) => i);
  if (!R.turns) wave(all, 0, true);
  else {
    const pos = new Map(at.map((p, k) => [p, k]));
    let up = 0;
    for (let i = 0; i < n; i++) for (const a of S[i].p) for (const b of S[(i + 1) % n].p) if (touching(d, e, P[a], P[b])) up += ((pos.get(a) as number) > (pos.get(b) as number) ? 1 : -1) * (i % 2 === 0 ? 1 : -1);
    if (up === 0) up = Math.abs(S[0].far - S[1].far) >= 0.08 ? S[1].far - S[0].far : S[1].broad - S[0].broad;
    for (const k of [0, 1]) { const K = all.filter((i) => i % 2 === k); wave(K, up > 0 === (k === 0) ? 2 : 0, K.length >= 5 && K.every((i, j) => meet(i, K[(j + 1) % K.length]))); }
  }
  const back = S.map((s, i) => ({ i, a: Math.abs(ang(s.a)) })).sort((p, q) => q.a - p.a), rank = new Array<number>(n);
  let r = 0;
  back.forEach((s, k) => { if (k > 0 && back[k - 1].a - s.a > 0.06) r++; rank[s.i] = r; });
  const spoke = new Map<number, number>();
  S.forEach((s, i) => { for (const p of s.p) spoke.set(p, i); });
  const by = (i: number): number[] => { const s = spoke.get(i); if (s === undefined) return [-1, 0, 0, i]; const a = ang(S[s].a); return [high[s], rank[s], a < 0 ? 0 : 1, a <= 0.07 || tw[i] < 0 ? i : tw[i]]; };
  return at.slice().sort((p, q) => { const x = by(p), y = by(q); for (let k = 0; k < 4; k++) if (x[k] !== y[k]) return x[k] - y[k]; return p - q; });
}
interface Row { a: number; m: [number, number][]; mid: number; }
function rowsOf(P: readonly MirrorPart[], ts: readonly PackPiece[], at: readonly number[], laid: Laid | null): Row[] {
  const wide = (t: PackPiece): number => laid?.get(t.id)?.w ?? num(t.width, 0);
  const rows: { a: number; al: number; p: MirrorPart; m: [number, number][] }[] = [];
  for (const i of at) {
    const p = P[i];
    if (p.auto) continue;
    const t = ts[p.at], q0 = laid?.get(t.id), x = q0 ? q0.x : p.x, y = q0 ? q0.y : p.y, ux = q0 ? Math.cos(q0.a) : p.ux, uy = q0 ? Math.sin(q0.a) : p.uy;
    const a = Math.atan2(uy, ux), al = x * ux + y * uy, la = -x * uy + y * ux;
    const r = rows.find((q) => { const u = ts[q.p.at]; return Math.abs(ang(q.a - a)) < 0.05 && Math.abs(q.al - al) < 0.12 && Math.abs(wide(u) - wide(t)) < 0.3 && Math.abs(num(u.length, 1) - num(t.length, 1)) < 0.3 &&
      Math.abs(num(u.aspect, 1) - num(t.aspect, 1)) < 0.05 && pieceFires(u) === pieceFires(t); });
    if (r) r.m.push([i, la]); else rows.push({ a, al, p, m: [[i, la]] });
  }
  return rows.filter((r) => r.m.length >= 3).map((r) => ({ a: r.a, m: r.m, mid: r.m.reduce((s, q) => s + q[1], 0) / r.m.length }));
}
function rowOrder(P: readonly MirrorPart[], ts: readonly PackPiece[], at: readonly number[], laid: Laid | null): number[] {
  const out = at.slice();
  for (const r of rowsOf(P, ts, at, laid)) {
    const side = Math.sin(r.a) < -0.05 ? -1 : 1, places = r.m.map((q) => out.indexOf(q[0])).sort((p, q) => p - q);
    const M = r.m.slice().sort((p, q) => Math.round(Math.abs(q[1] - r.mid) * 50) - Math.round(Math.abs(p[1] - r.mid) * 50) || side * (p[1] - q[1]));
    places.forEach((s, n) => { out[s] = M[n][0]; });
  }
  return out;
}
const STRIP_LEAST = 0.6;
export function realmRowRoom(d: PackData, laid: Laid | null): number {
  if (laid && (d.turrets || []).some((t) => num(t?.width, 0) >= BODY_WIDE - 1e-6 && (laid.get(String(t?.id))?.w ?? Infinity) < num(t?.width, 0) - 1e-6)) return -1;
  const ts = d.turrets || [], P = ts.map((t, i) => mirrorPartOf(d, t, i, true)), e = outlineOf(d);
  let least = Infinity;
  for (const r of rowsOf(P, ts, P.map((_, i) => i).filter((i) => P[i].under), laid)) {
    const out = r.m.map((q) => q[1]).sort((p, q) => p - q);
    for (let i = 1; i < out.length; i++) if (out[i] - out[i - 1] > 1e-3) least = Math.min(least, out[i] - out[i - 1] - (1 + STRIP_LEAST) * e);
  }
  return least;
}
function twinned(at: readonly number[], tw: readonly number[]): number[] {
  const pos = new Map<number, number>();
  at.forEach((k, n) => { pos.set(k, n); });
  const place = (k: number): number => pos.get(k) as number, first = (k: number): number => { const j = tw[k] >= 0 ? pos.get(tw[k]) : undefined; return j === undefined ? place(k) : Math.min(place(k), j); };
  return at.slice().sort((a, b) => first(a) - first(b) || place(a) - place(b));
}
function guardOrder(P: readonly MirrorPart[], at: readonly number[]): number[] {
  const guns: { a: number; la: number; l: number[]; r: number[] }[] = [];
  for (const i of at) {
    const p = P[i], a = Math.abs(Math.atan2(p.uy, p.ux));
    if (p.auto || a < Math.PI - 0.2) continue;
    const la = Math.abs(-p.x * p.uy + p.y * p.ux);
    let g = guns.find((q) => Math.abs(q.la - la) < 0.05 && Math.abs(q.a - a) < 0.05);
    if (!g) guns.push(g = { a, la, l: [], r: [] });
    (p.y + p.uy < 0 ? g.l : g.r).push(i);
  }
  const places = guns.flatMap((g) => [...g.l, ...g.r]).map((i) => at.indexOf(i)).sort((a, b) => a - b), next = guns.sort((p, q) => q.la - p.la).flatMap((g) => [...g.l, ...g.r]), out = at.slice();
  places.forEach((s, n) => { out[s] = next[n]; });
  return out;
}
export function realmPaintOrder(d: PackData, key = '', push: ReadonlySet<string> | null = null, laid: Laid | null = null): void {
  const thrust = (): void => { if (SMALL_FIX.R1213 !== 0) realmThrustOrder(d, push); };
  const plain = d.turrets || [], e = outlineOf(d);
  if (SMALL_FIX.R1313C === 0 || plain.length < 2 || plain.some((t) => !t || t.mountedTurretId)) { if (SMALL_FIX.R1187PO !== 0) realmMirrorOrder(d); thrust(); return; }
  const meets = (A: MirrorPart, B: MirrorPart): boolean => touching(d, e, A, B);
  realmMirrorOrder(d, meets);
  const ts = d.turrets, cls = new Map<string, number[]>();
  const order = ts.map((_, i) => i).sort((p, q) => ((ts[p].aboveTankBody ? 1 : 0) - (ts[q].aboveTankBody ? 1 : 0)) || (num(ts[p].renderLayer, 0) - num(ts[q].renderLayer, 0)) || (p - q));
  const P = order.map((i) => mirrorPartOf(d, ts[i], i, true)), tw = P.map((A) => P.findIndex((B) => isMirrorTwin(A, B)));
  P.forEach((p, k) => { const l = cls.get(p.cls); if (l) l.push(k); else cls.set(p.cls, [k]); });
  const out = ts.slice(), layered = (d.bodyLayers || []).length > 0, guard = key.indexOf('~b' + GUARD_BACK) >= 0;
  for (const at of cls.values()) {
    if (at.length < 2) continue;
    const under = !ts[P[at[0]].at].aboveTankBody;
    let next = (under && !layered && ringOrder(d, e, P, at, tw)) || twinned(rowOrder(P, ts, at, laid), tw);
    if (guard && under) next = guardOrder(P, next);
    const places = at.map((k) => P[k].at).sort((p, q) => p - q);
    places.forEach((s, n) => { out[s] = ts[P[next[n]].at]; });
  }
  d.turrets = out;
  thrust();
}

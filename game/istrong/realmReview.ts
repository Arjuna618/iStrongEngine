import type { PackData, PackPiece } from './packBuild';
import { SMALL_FIX } from '../smallFixSwitch';
import { realmFanOf } from './realmLook';
import { gapOf, outlineOf, wideOf, longOf, type Drawn } from './realmDrawn';
import { bodyRadius, inDrawnBody } from './realmBody';

const HORN = 1.08, HORN_BESIDE = 1.03, HORN_GROWN = 1.25;
export function reviewHorns(own: PackData, d: PackData): boolean {
  if (SMALL_FIX.R1281 === 0) return false;
  const A = realmFanOf(own);
  if (!A.fan || allRound(new Set<number>((own.turrets || []).filter((t) => t && t.turretType !== 'auto').map((t) => wayOf(t, 5))))) return false;
  const B = realmFanOf(d).reach, most = Math.max(...A.reach.values());
  const over = (m: ReadonlyMap<number, number>, q: number): boolean => {
    let inner = 0, at = -1;
    for (const [w, r] of m) if (w < q && w > at) { at = w; inner = r; }
    return inner > 0 && (m.get(q) as number) > HORN_BESIDE * inner;
  };
  for (const [q, r] of B) {
    const had = A.reach.get(q);
    if (q <= 4 || (had !== undefined && Math.abs(had - r) < 0.02)) continue;
    if (r > HORN * most || (had !== undefined && r > HORN_GROWN * had) || ((had === undefined || r > HORN * had) && over(B, q) && !(had !== undefined && over(A.reach, q)))) return true;
  }
  return false;
}

const TWIN_BOOSTERS = 1, THIN_PAIR = 2, THIN_RING = 4, PENTASEER = 8, KINGPIN = 16, FINGER = 32, BURIED = 64, CRATES = 128;
const TURRET_NOT = new Map<string, 'R1284' | 'R1285' | 'R1293' | 'R1304'>([
  ['0cbf95ea515513b6', 'R1284'], ['b675a7465ecddb07', 'R1284'], ['3010f4af3a868f3c', 'R1284'], ['f851dc5932180b19', 'R1284'],
  ['ea8af7ca11108de3', 'R1304'],
  ['b5b8e431ee094d29', 'R1285'], ['e9fcd1ff4d9aafa4', 'R1285'],
  ['19498729e32dbf09', 'R1293'],
]);
export const reviewTurretNot = (gun: string): boolean => { const k = TURRET_NOT.get(gun); return k !== undefined && SMALL_FIX[k] !== 0; };

const BIG_TOPS: readonly string[] = ['243e4b1fb9cd21cf', '11d32315d0319895'];
const SPIKED_TOPS: readonly string[] = ['258ff4fde64c385d', '1d0d41f774774df8', 'bb2c415bc2ab05ac', '036108177750cc82'];
const SPIKED_NOT: readonly string[] = ['octoTank', 'dd099428692d0f5a', 'tripleTwin'];
const BIG_NOT: readonly string[] = SPIKED_NOT.concat(['hexaTank', '4828e4b1d6280097', 'a2bac41286119ef5', '4f9a507e2025fbcd', 'c63490649806420e', '6d5be61e3da31d43', 'da8d5374df4b2b2a', 'b6e657f581a3786c']);
export function reviewTop(added: string | null, baseName: string, gun: string | null): number {
  if (SMALL_FIX.R1280 === 0 || gun === null) return 0;
  const big = added !== null ? BIG_TOPS.indexOf(added) >= 0 : /^Mega Auto-/.test(baseName);
  return (big && BIG_NOT.indexOf(gun) >= 0) || (added !== null && SPIKED_TOPS.indexOf(added) >= 0 && SPIKED_NOT.indexOf(gun) >= 0) ? BURIED : 0;
}

const NO_PENTASEER: readonly string[] = ['839afd46c51d16dc', 'maleficitor', '1170fb07f1a4acbc', 'a7ff882140293085'];
const takes = (mods: readonly string[], donor: string): boolean => mods.some((m) => /^L\d+-/.test(m) && m.slice(m.indexOf('-') + 1) === donor);
export function reviewSteps(base: string, side: string | null, mods: readonly string[]): number {
  let f = 0;
  if (SMALL_FIX.R1313A === 0) return f;
  if (NO_PENTASEER.indexOf(base) >= 0 && takes(mods, '83e8b29fffa71a0d')) f |= PENTASEER;
  if (base === '1974118cecafa181' && side === 'de70dedb3eeb0970') f |= KINGPIN;
  if (base === 'a81a092b5a696f4c' && takes(mods, 'd1636c4c940def43')) f |= FINGER;
  return f;
}

const THIN_DONOR = /__g\d+.*K\d+(?:beekeeper|cf548741acc43cca|6fe90cd3b42236bc|ddf08e7111a1a5a6|15e8d2ad538e707a|2d29b46248afe560|96e2ab0b38b0a7e3|2946ccbe1cb248ea)\d/;
const TWIN_LAID = /(?:^|__)twin__g\d+L(\d+)twin/;
const DEG = 180 / Math.PI, BACK_FROM = 75, BACK_TO = 172, FULL_BACK = 5, FULL_RING = 16, ALL_ROUND = 46;
const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const turn = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const sideOff = (t: PackPiece): number => { const a = num(t.angle); return -num(t.xOffset) * Math.sin(a) + num(t.yOffset) * Math.cos(a); };
const wayOf = (t: PackPiece, by: number): number => Math.round((turn(num(t.angle)) * DEG) / by) * by;
const allRound = (ways: ReadonlySet<number>): boolean => {
  const s = [...ways].sort((a, b) => a - b);
  return s.length > 2 && s.every((w, i) => (i + 1 < s.length ? s[i + 1] : s[0] + 360) - w <= ALL_ROUND);
};
const MOUTH_LEAST = 0.5, MOUTH_RING = 3;
const visualIs = (t: PackPiece, v: string): boolean => (t.projectileType as { visual?: unknown } | undefined)?.visual === v;
export function reviewMouths(d: PackData): boolean {
  let ring = 0;
  for (const t of d.turrets || []) {
    const ps = t && t.turretType === 'auto' ? t.autoSubTurrets || [] : [];
    if (!ps.length || !String(ps[0].id).endsWith('~a0')) continue;
    const L = (d.bodyLayers || []).find((l) => (l.turretIds || []).indexOf(t.id) >= 0), z = L ? num(L.sizeRatio) || 1 : 1;
    const r = ((1.92 * (typeof t.autoCircleSize === 'number' ? t.autoCircleSize : 25)) / 50) * 0.7 * z, off = Math.hypot(num(t.xOffset), num(t.yOffset)) * z;
    if (off > 0.1 && ps.some((u) => num(u.bps) > 0 && visualIs(u, 'trap')) && ++ring > MOUTH_RING) return true;
    let far = 0, wide = 0;
    for (const u of ps) {
      if (!(num(u.bps) > 0) || !visualIs(u, 'trap')) continue;
      far = Math.max(far, Math.hypot(num(u.xOffset), num(u.yOffset)) + 0.02 + ((num(u.length) || 1) - 1) * 20.98 / 99);
      wide = Math.max(wide, ((1.92 * num(u.width)) / 50) * Math.max(1, num(u.aspect)));
    }
    if (far > 0 && (wide * r < MOUTH_LEAST || off + far * r <= 1)) return true;
  }
  return false;
}
export function turretPieces(d: PackData, t: PackPiece): Drawn[] {
  const L = (d.bodyLayers || []).find((l) => (l.turretIds || []).indexOf(t.id) >= 0), z = L ? num(L.sizeRatio) || 1 : 1;
  const x = (L ? num(L.x) : 0) + num(t.xOffset) * z, y = (L ? num(L.y) : 0) + num(t.yOffset) * z, r = wideOf(typeof t.autoCircleSize === 'number' ? t.autoCircleSize : 25) * 0.7 * z;
  const a = num(t.angle), c = Math.cos(a), s = Math.sin(a), out: Drawn[] = [];
  for (const u of (t.autoSubTurrets || []).filter((q) => !q.look && num(q.width) > 0).sort((p, q) => num(p.renderLayer) - num(q.renderLayer))) {
    const b = a + num(u.angle), ox = num(u.xOffset) * r, oy = num(u.yOffset) * r, h = (wideOf(num(u.width)) / 2) * r;
    out.push({ auto: false, x: x + ox * c - oy * s, y: y + ox * s + oy * c, r: 0, ux: Math.cos(b), uy: Math.sin(b), len: longOf(num(u.length) || 1) * r, hw0: h, hw1: h * Math.abs(typeof u.aspect === 'number' ? u.aspect : 1) });
  }
  if (!t.autoCircleHidden) out.push({ auto: true, x, y, r, ux: 1, uy: 0, len: 0, hw0: 0, hw1: 0 });
  return out;
}
const DARK_MOST = 0.62, DARK_WIDE = 1.9, DARK_GRID = 120;
export function turretDark(d: PackData, t: PackPiece): number {
  const P = turretPieces(d, t), e = outlineOf(d), N = DARK_GRID, C = P[P.length - 1];
  if (P.length < 2 || !C.auto) return 0;
  let far = C.r;
  for (const p of P) if (!p.auto) far = Math.max(far, Math.hypot(p.x + p.ux * p.len - C.x, p.y + p.uy * p.len - C.y) + Math.max(p.hw0, p.hw1));
  far += e;
  const st = (2 * far) / N, line = new Uint8Array(N * N), block = new Uint8Array(N * N);
  let all = 0;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const x = C.x - far + (i + 0.5) * st, y = C.y - far + (j + 0.5) * st, g = gapOf(C, x, y);
    if (g <= e) { line[i * N + j] = g > 0 ? 2 : 0; continue; }
    for (let q = P.length - 2; q >= 0; q--) { const v = gapOf(P[q], x, y); if (v <= e) { all++; if (v > 0) line[i * N + j] = 1; break; } }
  }
  const rad = (DARK_WIDE * e) / 2 / st, w = Math.ceil(rad), disc: number[] = [];
  for (let a = -w; a <= w; a++) for (let b = -w; b <= w; b++) if (a * a + b * b <= rad * rad) disc.push(a * N + b);
  for (let i = w; i < N - w; i++) for (let j = w; j < N - w; j++) {
    const c = i * N + j;
    if (line[c] !== 0 && disc.every((o) => line[c + o] !== 0)) for (const o of disc) block[c + o] = 1;
  }
  let dark = 0;
  for (let c = 0; c < line.length; c++) if (line[c] === 1 && block[c] === 1) dark++;
  return all > 0 ? dark / all : 0;
}
export function reviewDark(d: PackData): boolean {
  let r = -1, n = -1;
  for (const t of d.turrets || []) {
    const ps = t && t.turretType === 'auto' ? t.autoSubTurrets || [] : [];
    if (!ps.length || !String(ps[0].id).endsWith('~a0')) continue;
    const c = typeof t.autoCircleSize === 'number' ? t.autoCircleSize : 25;
    if (c === r && ps.length === n) continue;
    r = c; n = ps.length;
    if (turretDark(d, t) > DARK_MOST) return true;
  }
  return false;
}
const SEEN_FROM = 19, SEEN_LEAST = 0.21, SEEN_LEAST_RAM = 0.155, SEEN_KEPT = 0.75, SEEN_GRID = 64;
export function bodySeen(d: PackData): number {
  const P: Drawn[] = [];
  for (const t of d.turrets || []) if (t && t.turretType === 'auto' && t.aboveTankBody) P.push(...turretPieces(d, t));
  if (!P.length) return 1;
  const e = outlineOf(d), sides = num(d.tankSides), plates = platesOf(d), N = SEEN_GRID;
  let R = bodyRadius(sides), all = 0, seen = 0;
  for (const l of plates) R = Math.max(R, Math.hypot(num(l.x), num(l.y)) + (num(l.sizeRatio) || 1) * bodyRadius(num(l.sides)));
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const x = (((i + 0.5) / N) * 2 - 1) * R, y = (((j + 0.5) / N) * 2 - 1) * R;
    if (!inDrawnBody(x, y, sides) && !plates.some((l) => { const a = num(l.initialAngle), c = Math.cos(a), s = Math.sin(a), u = x - num(l.x), v = y - num(l.y); return inDrawnBody(u * c + v * s, v * c - u * s, num(l.sides), num(l.sizeRatio) || 1); })) continue;
    all++;
    if (!P.some((p) => gapOf(p, x, y) <= e)) seen++;
  }
  return all > 0 ? seen / all : 1;
}
const platesOf = (d: PackData): NonNullable<PackData['bodyLayers']> => (d.bodyLayers || []).filter((l) => !(l.turretIds || []).length);
export function reviewBuried(d: PackData, base: PackData | null): boolean {
  if (!(d.turrets || []).some((t) => t && t.turretType === 'auto' && t.aboveTankBody && num(t.autoCircleSize) > SEEN_FROM)) return false;
  const least = platesOf(d).length > 0 ? SEEN_LEAST_RAM : SEEN_LEAST, s = bodySeen(d);
  return s < least && (base === null || s < SEEN_KEPT * bodySeen(base));
}
const HEAP_MOST = 55, HEAP_FLOOR = 0.02;
export function barrelsDrawn(d: PackData): number {
  let n = 0;
  for (const t of d.turrets || []) if (t) for (const u of t.turretType === 'auto' ? t.autoSubTurrets || [] : [t]) if (!u.look && num(u.width) > 0) n++;
  return n;
}
export const heapOf = (d: PackData): number => barrelsDrawn(d) / Math.max(HEAP_FLOOR, bodySeen(d));
export const reviewHeap = (d: PackData): boolean => heapOf(d) > HEAP_MOST;
const CRATE_LAID = /__g\d+.*K\d+42762e59a5bc5950\d/, CRATE_WIDE = 13.5, CRATE_WAYS = 5;
function thinCrates(guns: readonly PackPiece[]): boolean {
  const ways = new Set<number>();
  let wide = Infinity;
  for (const t of guns) if (CRATE_LAID.test(String(t.id))) { ways.add(wayOf(t, 5)); wide = Math.min(wide, num(t.width)); }
  return wide < CRATE_WIDE && ways.size < CRATE_WAYS;
}
export function reviewGuns(d: PackData): number {
  if (SMALL_FIX.R1313A === 0 && SMALL_FIX.R1285 === 0) return 0;
  const guns = (d.turrets || []).filter((t) => t && t.turretType !== 'auto' && !t.aboveTankBody && num(t.bps) > 0);
  const crates = SMALL_FIX.R1285 !== 0 && thinCrates(guns) ? CRATES : 0;
  if (SMALL_FIX.R1313A === 0) return crates;
  let f = crates | (guns.some((t) => THIN_DONOR.test(String(t.id))) ? THIN_PAIR : 0);
  const all = new Map<string, Set<number>>(), pairs = new Map<string, Set<number>>();
  const put = (m: Map<string, Set<number>>, g: string, way: number): void => { const had = m.get(g); if (had) had.add(way); else m.set(g, new Set<number>([way])); };
  for (const t of guns) {
    const m = TWIN_LAID.exec(String(t.id));
    if (!m) continue;
    put(all, m[1], wayOf(t, 1));
    const s = sideOff(t);
    if (guns.some((u) => u !== t && Math.abs(turn(num(u.angle) - num(t.angle))) < 0.03 && Math.abs(num(u.width) - num(t.width)) < 0.2 && Math.abs(sideOff(u) - s) > 0.2 && Math.abs(sideOff(u) - s) < 1)) put(pairs, m[1], wayOf(t, 5));
  }
  if (all.size === 0) return f;
  const ways = new Set<number>(guns.map((t) => wayOf(t, 1)));
  if (ways.size >= FULL_RING && allRound(ways)) for (const w of all.values()) if (allRound(w)) f |= THIN_RING;
  const behind = new Set<number>();
  for (const t of guns) if (Math.abs(turn(num(t.angle))) * DEG > BACK_FROM) behind.add(wayOf(t, 5));
  if (behind.size >= FULL_BACK) for (const w of pairs.values()) if (w.size >= 2 && w.size <= 4 && [...w].every((x) => Math.abs(x) >= BACK_FROM && Math.abs(x) <= BACK_TO)) f |= TWIN_BOOSTERS;
  return f;
}

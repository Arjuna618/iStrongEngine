import { roundKind } from './packBuild';
import type { PackData, PackFile, PackPiece } from './packBuild';
import type { RealmSource } from './realmTypes';
import { bodyN, bodyRadius, bodyTurn } from './realmBody';
import { dronesFit, longOf, wideOf } from './realmDrawn';
import { copyFor } from './realmTurretGun';
import { realmSpray, roundsASecond, SPRAY_MOST, STAND_MOST } from './realmSpray';
import { WORTH, worthOf } from './realmWorth';
import { DREAD_SETS } from './dreadSets.generated';
import { DREAD_MORE } from './dreadMore.generated';
import { SMALL_FIX } from '../smallFixSwitch';

export const DREAD_KEY_HEAD = 'id~';
export const DREAD_BODY = 'dreadOfficialV1';
export const DREAD_CATEGORY = 'iStrong Old Dreadnoughts';
const DREAD_SOURCE = 'istrong-pack';
export const DREAD_FIRST = ['twin', 'sniper', 'machineGun', 'director', 'pounder', 'trapper'] as const;
const KEY_PART = /^[A-Za-z0-9_-]+$/;

export const DREAD = {
  most: 0.875,
  full: 1.1, bend: 1.25,
  free: 0.035,
  long: 0.8, bow: 0.6,
  out: 0.32,
  thin: 0.095,
  least: 0.36,
  gap: 1.2,
  goal: 200, step: 1.083,
  share: 0.19,
  tier: 5, tiers: 5 / 6,
  hit: 0.5, shots: 2,
  slow: 0.5,
};

type Three = [number, number, number];
const TAU = 2 * Math.PI, SIDE = TAU / 6, NEAR = 0.5;
export const DREAD_RIM = bodyRadius(6) * Math.cos(Math.PI / 6), DREAD_HALF = bodyRadius(6) / 2;
const TAN = Math.tan(Math.PI / 6);

const num = (v: unknown, d = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const fires = (t: PackPiece): boolean => t.turretType !== 'decorative' && t.turretType !== 'auto' && num(t.bps) > 0 && num(t.width) > 0;
const written = (l: number): number => Math.max(1, 1 + (l - 0.02) * 99 / 20.98);
const roundOf = (t: PackPiece): Record<string, unknown> => (t.projectileType || {}) as Record<string, unknown>;

export interface DreadGun { file: string; pieces: PackPiece[]; mid: number; rim: number; at: number; fit: number; long: number }
function outlineAt(sides: number, a: number): number {
  const n = bodyN(sides);
  if (!n) return 1;
  const step = TAU / n, ap = bodyRadius(sides) * Math.cos(Math.PI / n);
  let off = (a - bodyTurn(sides)) % step;
  if (off < 0) off += step;
  return ap / Math.cos(off - step / 2);
}
function ahead(d: PackData): { guns: PackPiece[]; mid: number } | null {
  const l = (d.turrets || []).filter(fires).map((t) => ({ t, a: wrap(num(t.angle)) })).sort((p, q) => p.a - q.a);
  if (!l.length) return null;
  let gs: { t: PackPiece; a: number }[][] = [];
  for (const x of l) { const g = gs[gs.length - 1]; if (g && x.a - g[g.length - 1].a < NEAR) g.push(x); else gs.push([x]); }
  if (gs.length > 1 && gs[0][0].a + TAU - gs[gs.length - 1][gs[gs.length - 1].length - 1].a < NEAR) { const g = gs.pop() as { t: PackPiece; a: number }[]; gs[0] = [...g.map((x) => ({ t: x.t, a: x.a - TAU })), ...gs[0]]; }
  const spanOf = (g: { a: number }[]): number => g[g.length - 1].a - g[0].a;
  if (gs.length === 1 && spanOf(gs[0]) > TAU - 2 * NEAR) {
    const near = Math.min(...l.map((x) => Math.abs(x.a)));
    gs = [l.filter((x) => Math.abs(Math.abs(x.a) - near) < 0.01 && (near < 0.01 || x.a > 0))];
  }
  const midOf = (g: { a: number }[]): number => (g[0].a + g[g.length - 1].a) / 2;
  let best = gs[0];
  for (const g of gs) if (Math.abs(wrap(midOf(g))) < Math.abs(wrap(midOf(best))) - 1e-6) best = g;
  return { guns: best.map((x) => x.t), mid: midOf(best) };
}
function cornersOf(t: PackPiece, mid: number): number[][] {
  const c = Math.cos(mid), s = Math.sin(mid), x0 = num(t.xOffset), y0 = num(t.yOffset), x = x0 * c + y0 * s, y = y0 * c - x0 * s, a = num(t.angle) - mid;
  const ux = Math.cos(a), uy = Math.sin(a), len = longOf(num(t.length, 1)), h0 = wideOf(num(t.width)) / 2, h1 = h0 * Math.abs(num(t.aspect, 1));
  return [[x - uy * h0, y + ux * h0], [x + uy * h0, y - ux * h0], [x + ux * len - uy * h1, y + uy * len + ux * h1], [x + ux * len + uy * h1, y + uy * len - ux * h1]];
}
function drawnOn(t: PackPiece, all: readonly PackPiece[], guns: readonly PackPiece[], mid: number, rim: number): boolean {
  const cs = cornersOf(t, mid);
  if (Math.max(...cs.map((p) => p[0])) < rim + 0.02) return false;
  const turned = (g: PackPiece): number => Math.abs(wrap(num(t.angle) - num(g.angle)));
  if (Math.min(...all.map(turned)) > 0.3) return Math.max(...cs.map((p) => Math.abs(p[1]))) < 1.2;
  let best = all[0], b = Infinity;
  for (const g of all) { const v = turned(g) * 4 + Math.abs((num(t.yOffset) - num(g.yOffset)) * Math.cos(num(g.angle)) - (num(t.xOffset) - num(g.xOffset)) * Math.sin(num(g.angle))); if (v < b - 1e-9) { b = v; best = g; } }
  return guns.indexOf(best) >= 0;
}
const across = (t: PackPiece, mid: number): boolean => Math.abs(Math.sin(num(t.angle) - mid)) > 0.72;
function laid(t: PackPiece, g: { mid: number; rim: number; at: number }, s: number, l: number): { x: number; y: number; len: number; wide: number } {
  const c = Math.cos(g.mid), q = Math.sin(g.mid), x0 = num(t.xOffset), y0 = num(t.yOffset), a = across(t, g.mid);
  return { x: DREAD_RIM + (x0 * c + y0 * q - g.rim) * l, y: (y0 * c - x0 * q - g.at) * s, len: longOf(num(t.length, 1)) * (a ? s : l), wide: wideOf(num(t.width)) * (a ? l : s) };
}
function cornersLaid(t: PackPiece, g: { mid: number; rim: number; at: number }, s: number, l: number): number[][] {
  const v = laid(t, g, s, l), a = num(t.angle) - g.mid, ux = Math.cos(a), uy = Math.sin(a), h0 = v.wide / 2, h1 = h0 * Math.abs(num(t.aspect, 1)), ex = v.x + ux * v.len, ey = v.y + uy * v.len;
  return [[v.x - uy * h0, v.y + ux * h0], [v.x + uy * h0, v.y - ux * h0], [ex - uy * h1, ey + ux * h1], [ex + uy * h1, ey - ux * h1]];
}
function fitOf(pieces: readonly PackPiece[], mid: number, rim: number): { at: number; fit: number; long: number } {
  let lo = Infinity, hi = -Infinity, far = 0, lo0 = Infinity, hi0 = -Infinity;
  const X = rim + 0.04;
  for (const t of pieces) {
    const c = cornersOf(t, mid), ring = [c[0], c[1], c[3], c[2]];
    for (const p of c) if (p[0] > rim * 0.6) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); far = Math.max(far, p[0] - rim); }
    ring.forEach((p, i) => { const q = ring[(i + 1) % 4]; if ((p[0] - X) * (q[0] - X) < 0) { const y = p[1] + (q[1] - p[1]) * (X - p[0]) / (q[0] - p[0]); lo0 = Math.min(lo0, y); hi0 = Math.max(hi0, y); } });
  }
  const b = Math.max(0.1, hi0 > lo0 ? hi0 - lo0 : hi - lo), at = Math.abs(lo + hi) > 0.02 ? (lo + hi) / 2 : 0, g = { mid, rim, at };
  const longFor = (s: number): number => Math.min(1, Math.max(Math.min(DREAD.long, Math.pow(s, DREAD.bow)), DREAD.out / Math.max(far, 0.01)));
  const stands = (s: number): boolean => pieces.every((t) => cornersLaid(t, g, s, longFor(s)).every((p) => Math.abs(p[1]) <= Math.max(DREAD_HALF, TAN * p[0]) - DREAD.free));
  let s = Math.min(DREAD.most, DREAD.full * (1 - Math.exp(-DREAD.bend * b)) / b);
  if (!stands(s)) { let lo2 = 0, hi2 = s; for (let i = 0; i < 24; i++) { const m = (lo2 + hi2) / 2; if (stands(m)) lo2 = m; else hi2 = m; } s = lo2; }
  return { at, fit: s, long: longFor(s) };
}
function gunOf(file: string, src: RealmSource): DreadGun | null {
  const f = src.fileOf(file);
  if (!f) return null;
  const d = f.data, l = ahead(d);
  if (!l) return null;
  const rim = outlineAt(num(d.tankSides), l.mid), plain = (d.turrets || []).filter((t) => t.turretType !== 'auto'), all = plain.filter(fires);
  const pieces = plain.filter((t) => (fires(t) ? l.guns.indexOf(t) >= 0 : drawnOn(t, all, l.guns, l.mid, rim)));
  if (pieces.some((t) => t.healer === true)) return null;
  return { file, pieces, mid: l.mid, rim, ...fitOf(pieces, l.mid, rim) };
}
let _guns = new WeakMap<RealmSource, Map<string, DreadGun | null>>();
export function dreadGunOf(file: string, src: RealmSource): DreadGun | null {
  let m = _guns.get(src);
  if (!m) _guns.set(src, m = new Map());
  let g = m.get(file);
  if (g === undefined) m.set(file, g = gunOf(file, src));
  return g;
}

const keeps = (t: PackPiece): boolean => { const p = roundOf(t); return p.statCalculatorType === 'necro' || p.motionType === 'chase' || p.motionType === 'minion' || p.visual === 'minion'; };
const stays = (t: PackPiece): boolean => { const p = roundOf(t); return keeps(t) || p.motionType === 'swarm' || p.visual === 'swarm'; };
const capped = (t: PackPiece): boolean => fires(t) && (keeps(t) || num(roundOf(t).maxAlive) > 0);
function mostOf(d: PackData, guns: readonly PackPiece[]): number {
  if (d.globalMaxAliveEnabled && num(d.globalMaxAlive) > 0 && guns.some(keeps)) return num(d.globalMaxAlive);
  let n = 0;
  for (const t of d.turrets || []) if (capped(t)) { const m = num(roundOf(t).maxAlive); if (m <= 0) { if (guns.indexOf(t) >= 0) return 0; } else n += m; }
  return n;
}

const sideOf = (t: PackPiece): number => +/\d+/.exec(String(t.id))![0] % 2;
function harder(t: PackPiece, f: number, more = 1): void {
  if (t.healer !== true && num(t.bulletDamage) > 0) t.bulletDamage = num(t.bulletDamage) * f;
  const p = roundOf(t), c = p.customProjectileDesign as { turrets?: PackPiece[] } | null | undefined;
  for (const l of [p.subTurrets as PackPiece[] | undefined, c?.turrets, t.autoSubTurrets]) for (const u of l || []) harder(u, f * more, more);
}
const byShots = (n: number): number => Math.min(1, Math.max(0, Math.log(DREAD.shots / Math.max(n, 0.01)) / Math.log(DREAD.shots / DREAD.hit)));
function layGun(g: DreadGun, d: PackData, from: number, f: number): PackPiece[] {
  const out: PackPiece[] = [], pools = g.pieces.filter(capped), most = pools.length ? mostOf(d, pools) : 0, n = 3 * pools.length;
  const own = (d.turrets || []).filter(capped).length, quick = Math.max(DREAD.slow, Math.pow(f, byShots(g.pieces.reduce((a, t) => a + (fires(t) && !stays(t) ? num(t.bps) : 0), 0))));
  for (let k = 0; k < 3; k++) {
    const side = from + 2 * k, th = side * SIDE, c = Math.cos(th), q = Math.sin(th);
    g.pieces.forEach((t, j) => {
      const u = copyFor(t, 'd' + side + '_' + j) as PackPiece & Record<string, unknown>, v = laid(t, g, g.fit, g.long);
      u.xOffset = v.x * c - v.y * q; u.yOffset = v.x * q + v.y * c; u.angle = wrap(num(t.angle) - g.mid + th);
      u.length = written(v.len); u.width = v.wide * 50 / 1.92;
      u.knockback = 0;
      if (fires(t)) {
        if (capped(t)) {
          const i = pools.indexOf(t) * 3 + k;
          if (most > 0) u.projectileType = { ...roundOf(u), maxAlive: Math.max(1, Math.floor(most / n) + (i % n < most % n ? 1 : 0)) };
          else if (own > 0) u.bps = num(u.bps) * own / n;
        }
        if (f !== 1 && !stays(t)) u.bps = num(u.bps) * quick;
        if (f !== 1) harder(u, stays(t) ? f : f / quick);
      }
      out.push(u);
    });
  }
  return out;
}

export type DreadRow = readonly [number, number, number, number, number, number, number, number, number, readonly string[]];
const rowOf = (file: string): DreadRow | undefined => (Object.prototype.hasOwnProperty.call(DREAD_SETS, file) ? DREAD_SETS[file] : undefined);
const DRONE_LINE = 3;
const doesOf = (r: DreadRow, front: boolean): Three => (front ? [r[2], r[3], r[4]] : [r[5], r[3], r[6]]);
const timesOf = (v: Three, k: number): Three => [v[0] * k, v[1] * k, v[2] * k];
function liftTo(v: Three, want: number): number {
  let lo = 0.01, hi = 100;
  for (let i = 0; i < 40; i++) { const m = Math.sqrt(lo * hi); if (worthOf(timesOf(v, m)) < want) lo = m; else hi = m; }
  return Math.sqrt(lo * hi);
}
export const dreadGoal = (rank: number): number => DREAD.goal * Math.pow(DREAD.step, rank);
const pullOf = (r: DreadRow, rank: number): number => Math.pow(r[7], Math.pow(WORTH.own, DREAD.tier + DREAD.tiers * rank - (r[1] + 1)));
const both = (a: DreadRow, b: DreadRow, ka: number, kb: number): Three => { const x = timesOf(doesOf(a, true), ka), y = timesOf(doesOf(b, false), kb); return [x[0] + y[0], x[1] + y[1], x[2] + y[2]]; };
export function strengthOf(front: string, back: string): [number, number] {
  const a = rowOf(front), b = rowOf(back);
  if (!a || !b) return [1, 1];
  const rank = a[1] + b[1], goal = dreadGoal(rank), pa = pullOf(a, rank), pb = pullOf(b, rank);
  const ka = liftTo(doesOf(a, true), goal * (1 + DREAD.share * a[1]) * pa), kb = liftTo(doesOf(b, true), goal * (1 + DREAD.share * b[1]) * pb);
  const k = liftTo(both(a, b, ka, kb), goal * Math.sqrt(pa * pb)), f: [number, number] = [ka * k, kb * k];
  for (const i of a[8] < b[8] ? [1, 0] : [0, 1]) {
    const r = i === 0 ? a : b, want = DREAD.gap * r[8], top = liftTo(doesOf(r, true), want);
    if (top <= f[i] || worthOf(both(a, b, f[0], f[1])) >= want) continue;
    let lo = f[i], hi = top;
    for (let n = 0; n < 30; n++) { const m = (lo + hi) / 2; if (worthOf(i === 0 ? both(a, b, m, f[1]) : both(a, b, f[0], m)) < want) lo = m; else hi = m; }
    f[i] = hi;
  }
  const least = DREAD.gap * Math.max(a[8], b[8]), now = both(a, b, f[0], f[1]);
  if (worthOf(now) < least * 0.999) { const m = liftTo(now, least); f[0] *= m; f[1] *= m; }
  return f;
}
export function dreadSays(front: string, back: string): Three {
  const a = rowOf(front), b = rowOf(back), f = strengthOf(front, back);
  return a && b ? both(a, b, f[0], f[1]) : [0, 0, 0];
}

function aimedOf(g: DreadGun): 0 | 1 | 2 {
  const v = [0, 0, 0];
  for (const t of g.pieces) if (fires(t)) { const p = roundOf(t); v[stays(t) || p.motionType === 'motor' ? 2 : p.visual === 'trap' ? 1 : 0] += num(t.bps) * Math.abs(num(t.bulletDamage)); }
  return v[0] >= v[1] && v[0] >= v[2] ? 0 : v[1] >= v[2] ? 1 : 2;
}
const placeOf = (file: string): [number, number, string] => { const r = rowOf(file); return r ? [r[0], r[1], file] : [9, 0, file]; };
function inOrder(a: string, b: string): [string, string] {
  const p = placeOf(a), q = placeOf(b), by = p[0] - q[0] || p[1] - q[1] || (p[2] < q[2] ? -1 : 1);
  return a !== b && by > 0 ? [b, a] : [a, b];
}
export function dreadKeyOf(a: string, b: string): string { const o = inOrder(a, b); return DREAD_KEY_HEAD + o[0] + '~' + o[1]; }
export function dreadGunsOf(key: string): [string, string] | null {
  if (typeof key !== 'string' || !key.startsWith(DREAD_KEY_HEAD)) return null;
  const p = key.slice(DREAD_KEY_HEAD.length).split('~');
  return p.length === 2 && KEY_PART.test(p[0]) && KEY_PART.test(p[1]) && rowOf(p[0]) && rowOf(p[1]) ? inOrder(p[0], p[1]) : null;
}
export function dreadFacing(key: string, src: RealmSource): [string, string] | null {
  const g = dreadGunsOf(key), a = g && dreadGunOf(g[0], src), b = g && dreadGunOf(g[1], src);
  return !g || !a || !b ? null : aimedOf(b) < aimedOf(a) ? [g[1], g[0]] : g;
}

export function dreadName(key: string, src: RealmSource): string {
  const g = dreadGunsOf(key), a = g && src.fileOf(g[0]), b = g && src.fileOf(g[1]);
  return a && b ? a.name + '-' + b.name : '';
}
export function dreadRank(key: string): number { const g = dreadGunsOf(key); return g ? (rowOf(g[0]) as DreadRow)[1] + (rowOf(g[1]) as DreadRow)[1] : 0; }

export function dreadStepOf(hand: string, card: string, src: RealmSource): { gun: string; was: string; from: 0 | 1 } | null {
  const h = dreadGunsOf(hand), c = dreadGunsOf(card), w = dreadFacing(card, src);
  if (!h || !c || !w) return null;
  const left: string[] = [...h];
  let gun = '';
  for (const f of c) { const i = left.indexOf(f); if (i >= 0) left.splice(i, 1); else gun = f; }
  return gun === '' || left.length !== 1 ? null : { gun, was: left[0], from: w[0] === gun ? 0 : 1 };
}
export function dreadSetGuns(d: PackData, from: 0 | 1): string[] { return d.turrets.filter((t) => fires(t) && sideOf(t) === from).map((t) => String(t.id)); }

export function dreadLeavesRoom(key: string): boolean { const g = dreadGunsOf(key); return g !== null && ((rowOf(g[0]) as DreadRow)[0] === DRONE_LINE || (rowOf(g[1]) as DreadRow)[0] === DRONE_LINE); }

function wordsOf(d: PackData, necro: boolean): string {
  const k = [...new Set(d.turrets.filter(fires).map(roundKind))];
  return k.length > 1 ? 'mixed' : k.length === 0 || k[0] === 'bullet' ? 'generic' : k[0] === 'drone' && necro ? 'necro' : k[0];
}
export function dreadDesign(front: DreadGun | null, back: DreadGun | null, src: RealmSource, f: readonly [number, number] = [1, 1]): PackData | null {
  const B = src.fileOf(DREAD_BODY);
  if (!B) return null;
  const d = JSON.parse(JSON.stringify(B.data)) as PackData & Record<string, unknown>;
  d.turrets = [];
  let view = num(d.fovMultiplier, 1);
  [front, back].forEach((g, i) => {
    const own = g && src.fileOf(g.file);
    if (!g || !own) return;
    d.turrets.push(...layGun(g, own.data, i, f[i]));
    view = Math.max(view, num((own.data as Record<string, unknown>).fovMultiplier, 1));
  });
  d.fovMultiplier = view;
  const main = front || back, own = main && src.fileOf(main.file), at = main ? main.pieces.findIndex((t) => own !== null && own !== undefined && t.id === own.data.primaryTurretId && fires(t)) : -1;
  d.primaryTurretId = main ? 'd' + (front ? 0 : 1) + '_' + (at >= 0 ? at : main.pieces.findIndex(fires)) : null;
  d.recorded = null;
  d.statNamesType = wordsOf(d, [front, back].every((g) => g === null || src.fileOf(g.file)?.data.statNamesType === 'necro'));
  dronesFit(d);
  return d;
}
function fewer(d: PackData): void {
  const sets = [0, 1].map((s): PackData => ({ ...d, turrets: d.turrets.filter((t) => sideOf(t) === s) }));
  for (const [top, stand] of [[SPRAY_MOST, false], [STAND_MOST, true]] as const) {
    const n = sets.map((s) => roundsASecond(s, stand)), less = Math.min(n[0], n[1], top / 2);
    if (n[0] + n[1] <= top + 1e-6) continue;
    sets.forEach((s, i) => {
      const guns = s.turrets.filter(fires), was = guns.map((t) => num(t.bps));
      if (!realmSpray(s, n[i] <= n[1 - i] ? less : top - less, stand)) return;
      guns.forEach((t, j) => { const f = num(t.bps) / was[j]; if (f < 1 - 1e-9) { if (keeps(t)) { harder(t, 1, 1 / f); } else harder(t, 1 / f, 1 / f); } });
    });
  }
}
export function buildDread(key: string, src: RealmSource): PackFile | null {
  const w = dreadFacing(key, src);
  if (!w) return null;
  const a = dreadGunOf(w[0], src), b = dreadGunOf(w[1], src), d = a && b ? dreadDesign(a, b, src, strengthOf(w[0], w[1])) : null;
  if (!d) return null;
  fewer(d);
  return { version: '1.0.0', type: 'Tank', name: dreadName(key, src), timestamp: 0, category: DREAD_CATEGORY, source: DREAD_SOURCE, data: d };
}

export function dreadRoots(): string[] {
  const out: string[] = [];
  DREAD_FIRST.forEach((a, i) => { for (let j = i; j < DREAD_FIRST.length; j++) if (rowOf(a) && rowOf(DREAD_FIRST[j])) out.push(dreadKeyOf(a, DREAD_FIRST[j])); });
  return out;
}
const nextOf = (file: string): readonly string[] => { const own = rowOf(file)?.[9] || []; return own.length > 0 || SMALL_FIX.R1336 === 0 ? own : DREAD_MORE[file] || own; };
export function dreadChildren(key: string): string[] {
  const g = dreadGunsOf(key);
  if (!g) return [];
  const a = nextOf(g[0]).map((k) => dreadKeyOf(k, g[1])), b = g[0] === g[1] ? [] : nextOf(g[1]).map((k) => dreadKeyOf(g[0], k)), out: string[] = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) for (const k of [a[i], b[i]]) if (k !== undefined && out.indexOf(k) < 0) out.push(k);
  return out;
}
export function dreadParent(key: string): string | null {
  const g = dreadGunsOf(key);
  if (!g) return null;
  const sa = (rowOf(g[0]) as DreadRow)[1], sb = (rowOf(g[1]) as DreadRow)[1];
  for (const i of sa >= sb ? [0, 1] : [1, 0]) { const from = cameFrom(g[i]); if (from !== null) return dreadKeyOf(i === 0 ? from : g[0], i === 0 ? g[1] : from); }
  return null;
}
export function dreadStepsLeft(key: string): number { const g = dreadGunsOf(key); return g ? setLeft(g[0]) + setLeft(g[1]) : 0; }
let _left = new Map<string, number>();
function setLeft(file: string): number {
  const was = _left.get(file);
  if (was !== undefined) return was;
  _left.set(file, 0);
  let most = 0;
  for (const k of nextOf(file)) most = Math.max(most, 1 + setLeft(k));
  _left.set(file, most);
  return most;
}
let _from: Map<string, string> | null = null;
export function dreadForget(): void { _guns = new WeakMap(); _from = null; _left = new Map(); }
function cameFrom(file: string): string | null {
  if (_from === null) {
    _from = new Map();
    const left = [...DREAD_FIRST] as string[];
    for (let i = 0; i < left.length; i++) for (const k of rowOf(left[i])?.[9] || []) if (!_from.has(k) && (DREAD_FIRST as readonly string[]).indexOf(k) < 0) { _from.set(k, left[i]); left.push(k); }
  }
  return _from.get(file) ?? null;
}

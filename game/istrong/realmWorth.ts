import type { PackData, PackPiece } from './packBuild';
import { realmBite, weaken } from './realmPower';
import { roundsASecond, SPRAY_MOST } from './realmSpray';
import { SMALL_FIX } from '../smallFixSwitch';
import { gunsAllNew } from './realmTurretGun';
import { WORTH_AIM, WORTH_LIST, WORTH_PAGES, WORTH_RULER, WORTH_TOPS } from './realmWorth.generated';

type Three = [number, number, number];
type Kind = 'bullet' | 'trap' | 'drone' | 'swarm' | 'necro';
type Round = { subTurrets?: PackPiece[]; customProjectileDesign?: { turrets?: PackPiece[] } | null; lifetime?: number; maxAlive?: number; size?: number; motionType?: string; statCalculatorType?: string; visual?: string };
export interface WorthYard { bps: number; dmg: number; slowest: ReadonlyMap<string, number> }
interface Gun { t: PackPiece; auto: boolean; up: number; angle: number; mx: number; my: number; kind: string; motion: string; bps: number; dmg: number; hp: number; pen: number; speed: number; width: number; size: number; life: number; most: number; spread: number; shudder: number; resist: number; density: number; length: number; heals: boolean }
interface Place { a: number; v: Three; read: Three; own: Three | null; raw: Three | null; turned: boolean }
interface Class { rows: Gun[]; auto: boolean; free: boolean; kind: Kind; v: Three; places: Place[] }

export const WORTH = {
  share: [0.55, 0.35, 0.1] as Three, soft: 4,
  goal4: 152, step: 1.1, flat: 14, own: 0.75,
  over: [0, 0.25, 0.5], under: 0.05, beside: 0.9,
  lift: 1.5, liftTop: 0.85, least: 0.1, hidden: 0.8, same: 5, softer: 0.9,
  added: 4,
  ram: [92, 126, 88] as Three,
  greater: 1.155, greaterLeast: 1.05, greaterMost: 1.18, greaterTop: 1.03, greaterFar: 1.15,
};
const NOSIDE = 999, MAX_DEEP = 4, R0 = 24, D2R = Math.PI / 180, THREE = [0, 1, 2] as const;
const n0 = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const cl = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
const turn = (a: number): number => ((a % 360) + 540) % 360 - 180;
const roundOf = (t: PackPiece): Round => ((t as { projectileType?: unknown }).projectileType || {}) as Round;
const numOf = (t: PackPiece, k: string): number => n0((t as unknown as Record<string, unknown>)[k]);

export function worthOf(v: Three): number { const w = WORTH.share, c = WORTH.soft; return Math.exp(w[0] * Math.log(v[0] + c) + w[1] * Math.log(v[1] + c) + w[2] * Math.log(v[2] + c)); }

function gunsOf(ts: readonly PackPiece[] | undefined, deep: number, auto: boolean, up: number, turned: number, mx: number, my: number, out: Gun[]): Gun[] {
  if (deep > MAX_DEEP) return out;
  for (const t of ts || []) {
    if (!t) continue;
    const at = numOf(t, 'angle');
    if (t.turretType === 'auto') { gunsOf(t.autoSubTurrets as PackPiece[] | undefined, deep, true, up, at, numOf(t, 'xOffset'), numOf(t, 'yOffset'), out); continue; }
    if (t.turretType === 'decorative' || !(n0(t.bps) > 0) || !(n0(t.width) > 0)) continue;
    const p = roundOf(t), me = out.length;
    out.push({
      t, auto, up, angle: ((auto ? at : at + turned) * 180) / Math.PI, mx, my, kind: String(p.statCalculatorType || p.visual || 'bullet'), motion: String(p.motionType || ''),
      bps: n0(t.bps), dmg: n0(t.bulletDamage), hp: n0(t.bulletHealthBase), pen: n0(t.bulletPenetration), speed: n0(t.speed), width: n0(t.width), size: n0(p.size),
      life: n0(p.lifetime) > 0 ? n0(p.lifetime) : n0(t.bulletLifetime), most: n0(p.maxAlive), spread: n0(t.spread), shudder: numOf(t, 'shudder') || 0.1, resist: n0(t.shootResist), density: n0(t.shootDensity),
      length: n0(t.length), heals: t.healer === true || n0(t.bulletDamage) < 0,
    });
    gunsOf(p.subTurrets, deep + 1, false, me, 0, 0, 0, out);
    if (p.customProjectileDesign) gunsOf(p.customProjectileDesign.turrets, deep + 1, false, me, 0, 0, 0, out);
  }
  return out;
}
function rulerKind(g: Gun): string {
  const { kind: k, motion: m } = g;
  if (m === 'motor' && k === 'drone') return 'minion';
  if (k === 'swarm' || k === 'necro') return k;
  if (m === 'chase' || m === 'swarm') return 'drone';
  if (k === 'trap' || k === 'block') return m === 'motor' ? 'block' : 'trap';
  if (k === 'thruster') return 'thruster';
  if (k === 'sustained' || k === 'sustainedLowspeed') return 'sustained';
  return k === 'fixedReload' ? 'fixed' : 'bullet';
}
function topKind(g: Gun): Kind {
  const { kind: k, motion: m } = g;
  if (k === 'necro' || k === 'swarm') return k;
  if (k === 'trap' || k === 'block') return 'trap';
  return m === 'chase' || m === 'swarm' || (m === 'motor' && k === 'drone') ? 'drone' : 'bullet';
}
const hunts = (g: Gun): boolean => { const k = rulerKind(g); return k === 'drone' || k === 'minion' || k === 'swarm' || k === 'necro'; };
function share(a: number, w: number, swing: number, sp: number): number {
  let v = 0;
  for (const [z, k] of SPREAD) { const c = a + z * Math.max(0.01, sp), lo = Math.max(-w, c - swing), hi = Math.min(w, c + swing); if (hi > lo) v += (k * (hi - lo)) / (2 * swing); }
  return v;
}
const SPREAD: readonly (readonly [number, number])[] = [[-1.3, 0.2], [-0.55, 0.3], [0.55, 0.3], [1.3, 0.2]];
function hits(g: Gun, R: Record<string, number>, many: number, chase: boolean): Three {
  const r = 0.5 * g.width * Math.max(0.2, Math.min(5, g.size || 1)), sp = Math.max(0.3, Math.min(25, g.speed + 5)) / 2, life = g.life || 1;
  const used = R.K + R.h * Math.log(Math.max(0.02, g.hp || g.dmg)) + R.p * Math.log(Math.max(0.05, g.pen || 1)) + R.r * Math.log(cl(g.resist || 1, 0.1, 20)) + R.v * Math.log(sp), pass = R.M + R.s * Math.log((R0 + r) / 34);
  const m = Math.max(-used, -pass), S = 2.5, one = -(m + Math.log(Math.exp(S * (-used - m)) + Math.exp(S * (-pass - m))) / S);
  const rate = chase && g.most > 0 ? 1 / (1 / g.bps + 1 / Math.max(1e-3, g.most * Math.exp(R.n))) : g.bps;
  const v = g.dmg * rate * many * Math.exp(one + R.d * Math.log(cl(g.density || 1, 0.02, 50)) + (g.auto ? R.A : 0)), range = Math.exp(R.G) * sp * life * 60 * 0.55 + g.length;
  const at = (D: number): number => 1 / (1 + Math.pow(Math.max(0, D - R0 - r) / Math.max(1, range), 8));
  return [v * at(260), v * at(650), r];
}
const seenAt = (r: number, D: number): number => Math.asin(Math.min(1, (R0 + r) / D)) / D2R;
function readGun(gs: readonly Gun[], i: number): Three {
  const P = WORTH_RULER, A = WORTH_AIM;
  let one = 0, all = 0, far = 0;
  for (let j = i; j < gs.length && (j === i || gs[j].up >= i); j++) {
    const g = gs[j];
    if (g.heals) continue;
    let many = 1;
    for (let u = g.up; u >= i; u = gs[u].up) { const q = gs[u], life = q.life || 1; many *= q.most > 0 ? Math.min(q.most, q.bps * life) : q.bps * life; }
    const carried = j !== i, c = rulerKind(g), chase = hunts(g);
    const [n, f, r] = hits(g, (carried && c === 'bullet' ? P.carried : P[c]) || P.bullet, many, chase);
    if (carried) { const w = Math.exp(A.carriedW); one += n * w; all += n * w; far += f * w * 0.8; continue; }
    if (chase) { one += n * 0.8; all += n; far += f * 0.8; continue; }
    if (c === 'block' && !g.auto) { one += n; all += n; far += f; continue; }
    const w1 = seenAt(r, 260), w2 = seenAt(r, 650), sp = Math.min(g.spread / 2, g.spread * g.shudder * Math.exp(A.scatter));
    if (g.auto) {
      const side = Math.hypot(g.mx, g.my) > 0.15, dir = Math.abs(turn(Math.atan2(g.my, g.mx) / D2R)), sw = Math.exp(A.swA);
      all += n;
      one += n * share(turn(g.angle), w1, sw, sp) * Math.min(1, Math.exp(side ? (dir < 23 ? A.sFront : A.sBack) : A.mFront));
      far += f * share(turn(g.angle), w2, sw, sp) * Math.min(1.5, Math.exp(side && dir > 100 ? A.bFar : A.aFar));
      continue;
    }
    const a = turn(g.angle);
    one += n * share(a, w1, Math.exp(A.swF), sp);
    far += f * share(a, w2, Math.exp(A.swR), sp);
    for (let k = 0; k < 24; k++) all += n * share(turn(a - 15 * k), w1, 10, sp);
  }
  return [one, all, far];
}
export function worthRead(d: PackData): Three { return sumOf(classesOf(gunsOf(d.turrets, 0, false, -1, 0, 0, 0, []))); }
const plus = (a: Three, b: Three): Three => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const by3 = (a: Three, f: readonly number[]): Three => [a[0] * f[0], a[1] * f[1], a[2] * f[2]];
function classesOf(gs: readonly Gun[]): Class[] {
  const by = new Map<string, Class>();
  for (let i = 0; i < gs.length; i++) {
    const g = gs[i];
    if (g.up >= 0) continue;
    const v = readGun(gs, i), a = g.auto ? (Math.hypot(g.mx, g.my) > 0.15 ? (Math.atan2(g.my, g.mx) * 180) / Math.PI : NOSIDE) : g.angle;
    const id = [g.auto ? 1 : 0, topKind(g), g.bps, g.dmg, g.hp, g.width, g.most].join('|'), c = by.get(id);
    if (!c) { by.set(id, { rows: [g], auto: g.auto, free: hunts(g) || (!g.auto && rulerKind(g) === 'block'), kind: topKind(g), v, places: [{ a, v, read: v, own: null, raw: null, turned: false }] }); continue; }
    c.rows.push(g); c.v = plus(c.v, v);
    const at = g.auto ? c.places.find((p) => p.a === a) : undefined;
    if (at) at.v = at.read = plus(at.v, v); else c.places.push({ a, v, read: v, own: null, raw: null, turned: false });
  }
  return [...by.values()];
}
const sumOf = (cs: readonly Class[], f?: readonly number[]): Three => cs.reduce<Three>((s, c, i) => { const k = f ? f[i] : 1; return plus(s, by3(c.v, [k, k, k])); }, [0, 0, 0]);
function times(c: Class, f: readonly number[]): void { c.v = by3(c.v, f); for (const p of c.places) p.v = by3(p.v, f); }
function match(cs: readonly Class[], page: readonly Class[]): void {
  const pool = page.flatMap((c) => c.places.map((p) => ({ a: p.a, v: p.v, raw: p.read, auto: c.auto, free: c.free, used: false })));
  for (const c of cs) for (const p of c.places) {
    let best: (typeof pool)[number] | null = null, off = WORTH.same;
    for (const z of pool) {
      if (z.used || z.auto !== c.auto) continue;
      const d = p.a === NOSIDE || z.a === NOSIDE ? (p.a === z.a ? 0 : 99) : Math.abs(turn(p.a - z.a));
      if (d < off) { off = d; best = z; }
    }
    if (best) { best.used = true; p.own = best.v; p.raw = best.raw; p.turned = c.free && !best.free; }
  }
}
function heldAt(own: Three, now: Three, turned: boolean): number {
  if (!turned) return Math.min(1, own[1] / Math.max(0.01, now[1]));
  let e = 0, n = 0;
  for (const i of THREE) if (now[i] > 0.5) { e += WORTH.share[i] * Math.log(Math.max(0.5, own[i]) / now[i]); n += WORTH.share[i]; }
  return n > 0 ? Math.min(1, Math.exp(e / n)) : 1;
}

function carriedRate(g: Gun): number { const p = roundOf(g.t); let n = 0; for (const t of [...(p.subTurrets || []), ...(p.customProjectileDesign?.turrets || [])]) for (const u of t.turretType === 'auto' ? ((t.autoSubTurrets || []) as PackPiece[]) : [t]) if (u && u.turretType !== 'decorative') n += n0(u.bps); return n * (g.life || 1); }

interface Page { cs: Class[]; v: Three; miss: Three | null; full: Three | null; tier: number; hidden: boolean; ram: boolean; edge: number }
const pages = new WeakMap<PackData, Page>();
function pageOf(id: string, base: PackData | null): Page | null {
  const l = WORTH_PAGES.get(id);
  if (!l || !base) return null;
  const had = pages.get(base);
  if (had) return had;
  const [tier, a, b, c, hidden, played, edge] = l, cs = classesOf(gunsOf(base.turrets, 0, false, -1, 0, 0, 0, [])), read = sumOf(cs), v: Three = played ? [a, b, c] : read;
  const miss = played ? (v.map((z, i) => cl(Math.log((z + 6) / (read[i] + 6)), -1.2, 1.2)) as Three) : null;
  if (played) for (const k of cs) times(k, v.map((z, i) => (read[i] > 0.5 ? z / read[i] : 1)));
  const full = played ? (v.map((z, i) => cl(Math.log((z + 6) / (read[i] + 6)), -3, 1.2)) as Three) : null;
  const p: Page = { cs, v, miss, full, tier, hidden: hidden === 1, ram: !cs.length || String((base as unknown as Record<string, unknown>).statNamesType || '') === 'smasher', edge };
  pages.set(base, p);
  return p;
}
const partsOf = (steps: readonly string[]): number => { let n = 0; for (const s of steps) n += s[0] === 'S' ? +s.slice(1) || 1 : 1; return n; };
function listed(key: string): readonly number[] | null {
  const own = WORTH_LIST.get(key);
  if (own) return own;
  for (let n = key.lastIndexOf('~'), i = 0; n > 3 && i < 3; n = key.lastIndexOf('~', n - 1), i++) { const v = WORTH_LIST.get(key.slice(0, n)); if (v) return v.map((z) => z * 0.75); }
  return null;
}

function factorsOf(cs: readonly Class[], p: Page, t: number, goal: number, greater: number, onPage: boolean, even = false): number[] {
  const f = cs.map(() => 1), W = WORTH, up = (n: number): number => Math.pow(W.step, Math.min(W.flat, n) - 4), goalOf = (n: number): number => W.goal4 * (p.hidden ? W.hidden : 1) * up(n);
  const mine = worthOf(p.v), wantAt = (n: number): number => Math.max(mine, goalOf(n) * Math.pow(cl(mine / goalOf(p.tier), 0.2, 4), Math.pow(W.own, n - p.tier))), want = wantAt(t);
  const hold = cs.map((c) => {
    const at = new Map<number, [Three, Three, boolean]>();
    for (const q of c.places) { const a = Math.round(q.a), z = at.get(a) || [[0, 0, 0], [0, 0, 0], false]; at.set(a, even ? [q.raw ? plus(z[0], q.raw) : z[0], plus(z[1], q.read), z[2] || q.turned] : [q.own ? plus(z[0], q.own) : z[0], plus(z[1], q.v), z[2] || q.turned]); }
    let m = 0;
    for (const [own, now, turned] of at.values()) if (own[1] > 0) m = Math.max(m, heldAt(own, now, turned));
    return Math.max(W.least * Math.min(1, want / worthOf(c.v)), m);
  });
  const find = (get: (s: Three) => number, want: number, of: (z: number) => number[], lo: number): number[] => { let hi = 1; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (get(sumOf(cs, of(m))) > want) hi = m; else lo = m; } return of(lo); };
  const lay = (g: readonly number[]): void => g.forEach((v, i) => { f[i] = v; });
  const lower = (get: (s: Three) => number, want: number, all: boolean): void => {
    if (get(sumOf(cs, f)) <= want) return;
    const f0 = f.slice(), at = (z: number): number[] => f0.map((a, i) => Math.max(Math.min(a, hold[i]), Math.min(a, z)));
    if (get(sumOf(cs, at(0))) < want) { lay(find(get, want, at, 0)); return; }
    lay(at(0));
    if (all) { const f1 = f.slice(); lay(find(get, want, (z) => f1.map((a) => a * z), 0.05)); }
  };
  if (p.ram) {
    for (const i of THREE) lower((s) => s[i], Math.max(W.ram[i], (p.v[i] * W.step * up(3)) / up(Math.max(3, p.tier + 1))) * (up(Math.max(3, t)) / up(3)), true);
    return f;
  }
  const kinds = cs.reduce((z, c) => z + c.v[1], 0) || 1, tops: Three = [NaN, NaN, NaN];
  let known = 0; const mix: Three = [0, 0, 0];
  for (const c of cs) { const T = WORTH_TOPS[c.kind]; known += c.v[1]; for (const i of THREE) mix[i] += c.v[1] * T[i]; }
  if (known > 0) for (const i of THREE) tops[i] = mix[i] / known;
  if (goal > 0 && !(cs.filter((c) => c.kind === 'necro').reduce((z, c) => z + c.v[1], 0) / kinds > 0.5)) {
    const all = sumOf(cs), has = worthOf(all), room = Math.min(...THREE.map((i) => (tops[i] > 0 ? tops[i] / Math.max(1, all[i]) : 9)));
    const ends = (h: number, n: number, r: number): number => { const edge = Math.max(wantAt(n) * (1 + (W.over[goal] ?? W.over[1])), W.beside * p.edge), need = wantAt(n) / (1 + W.under); return h > edge ? edge : h < need ? h * Math.max(1, Math.min(need / h, W.lift, W.liftTop * r)) : h; };
    let to = ends(has, t, room);
    if (greater > 0) {
      const before = (i: number): number => Math.pow(W.greater, greater - i);
      to = onPage ? has / before(0) : ends(has / before(0), t - greater, room * before(0));
      for (let i = 1; i <= greater; i++) to = cl(ends(has / before(i), t - greater + i, room * before(i)), to * W.greaterLeast, to * W.greaterMost);
    }
    if (to < has) lower(worthOf, to, false); else if (to > has) f.fill(to / has);
  }
  const past = Math.min(W.greaterFar, Math.pow(W.greaterTop, greater)), whole = sumOf(cs), least = onPage && greater > 0 ? past / Math.pow(W.greater, greater) : 0;
  for (const i of THREE) if (tops[i] > 0) lower((s) => s[i], Math.max(tops[i] * past, whole[i] * least), true);
  return f;
}
const swing = (k: number): number => Math.max(WORTH.softer, 1 / (k * k), k / WORTH.lift);
function believed(key: string, steps: number, d: PackData, p: Page, even = false): Class[] {
  const cs = classesOf(gunsOf(d.turrets, 0, false, -1, 0, 0, 0, []));
  if (!cs.length) return cs;
  if (!gunsAllNew(key)) match(cs, p.cs);
  const much = even ? (steps <= 2 ? 1 : 0.7) : steps <= 2 ? 0.9 : 0.45, own = listed(key), miss = even ? p.full : p.miss;
  const mine = cs.map((c) => { let kept = 0, all = 0; for (const q of c.places) { const z = even ? q.raw : q.own; all += q.v[1]; if (z) kept += Math.min(q.v[1], z[1]); } return all > 0 ? kept / all : 0; });
  cs.forEach((c, j) => { if (miss) times(c, miss.map((m) => Math.exp(much * mine[j] * m))); });
  if (!own) return cs;
  if (!even) { for (const c of cs) times(c, own.map((m) => Math.exp(m))); return cs; }
  const all = sumOf(cs), more = own.map((m, i) => { let a = 0; cs.forEach((c, j) => { a += (1 - mine[j]) * c.v[i]; }); return m > 0 && a > 0 ? cl((all[i] * Math.exp(m) - (all[i] - a)) / a, 1, WORTH.added) : 1; });
  const rest = own.map((m, i) => { let s = 0; cs.forEach((c, j) => { s += (mine[j] + (1 - mine[j]) * more[i]) * c.v[i]; }); return s > 0 ? (all[i] * Math.exp(m)) / s : 1; });
  cs.forEach((c, j) => times(c, own.map((_, i) => rest[i] * (mine[j] + (1 - mine[j]) * more[i]))));
  return cs;
}
export interface WorthFelt { n: number[]; kinds: string }
export function worthFelt(key: string, d: PackData, base: PackData | null, even = false): WorthFelt | null {
  const page = key.startsWith('is-'), steps = key.slice(3).split('~'), p = pageOf(steps[0], base);
  if (!p) return null;
  const v = page ? p.v : sumOf(believed(key, steps.length - 1, d, p, even)), kinds = new Set<string>();
  let bps = 0, hard = 0, wide = 0, fast = 0, heal = 0;
  for (const g of gunsOf(d.turrets, 0, false, -1, 0, 0, 0, [])) {
    kinds.add(g.kind + '|' + g.motion + (g.heals ? '|h' : ''));
    if (g.up < 0) { bps += g.bps; if (g.heals) heal += g.bps * Math.abs(g.dmg); }
    hard = Math.max(hard, Math.abs(g.dmg)); wide = Math.max(wide, g.width * (g.size || 1)); fast = Math.max(fast, Math.abs(g.speed) + 5);
  }
  return { n: [...v.map((z) => Math.log(z + 8)), ...[bps, hard, wide, fast, heal, 4 * (n0((d as { fovMultiplier?: unknown }).fovMultiplier) || 1)].map((z) => Math.log(z + 0.3))], kinds: [...kinds].sort().join() };
}
export function feltAlike(a: WorthFelt, b: WorthFelt, share: number, raw = false, any: 0 | 1 | 2 = 0): boolean {
  const most = Math.log(1 + share);
  return a.kinds === b.kinds && a.n.every((z, i) => (raw && i !== 5 && i !== 6 && i !== 8) || (any > 0 && i < 3) || (any > 1 && (i === 3 || i === 4 || i === 7)) || Math.abs(z - b.n[i]) <= most);
}
export interface WorthSaid { was: Three; now: Three; changed: boolean }
export function realmWorth(key: string, d: PackData, base: PackData | null, goal: number, yard: WorthYard | null, trade = false, rows = 0, even = false): WorthSaid | null {
  realmBite(d);
  if (!key.startsWith('ir~')) return null;
  const steps = key.slice(3).split('~'), p = pageOf(steps[0], base);
  if (!p) return null;
  const cs = believed(key, steps.length - 1, d, p, even);
  if (!cs.length) return null;
  const was = sumOf(cs);
  if (!(Math.max(...was) > 1)) return { was, now: was, changed: false };
  const last = SMALL_FIX.G1575 !== 0 ? steps.find((s, i) => i > 0 && s[0] === 'S') ?? '' : steps[steps.length - 1], greater = steps.length > 1 && last[0] === 'S' ? +last.slice(1) || 1 : 0, f = factorsOf(cs, p, p.tier + Math.max(rows, partsOf(steps.slice(1))) - (steps.some((s) => s[0] === 'X') ? 1 : 0), goal, greater, steps.length === 2, even), mine = new Set<PackPiece>(d.turrets || []);
  const dies = (g: Gun): boolean => !hunts(g) && mine.has(g.t) && g.t.turretType === 'regular' && g.t.healer !== true && !(g.most > 0);
  const swings = trade && yard !== null && greater === 0 && f.some((k) => k > 1.02), faster = (g: Gun): boolean => yard !== null && g.bps / yard.bps >= Math.abs(g.dmg) / yard.dmg;
  let spray = swings ? roundsASecond(d) : 0;
  if (swings) cs.forEach((c, i) => { if (f[i] > 1.02) for (const g of c.rows) if (dies(g) && faster(g)) spray += g.bps * (f[i] / swing(f[i]) - 1) * (1 + carriedRate(g)); });
  let changed = false;
  cs.forEach((c, i) => {
    const k = f[i];
    if (Math.abs(k - 1) < 1e-6) return;
    changed = true;
    for (const g of c.rows) {
      const t = g.t, b = n0(t.bps);
      if (k > 1.02 && swings && spray <= SPRAY_MOST && dies(g) && faster(g)) { const h = swing(k); t.bps = b * k / h; weaken(t, h, 0); continue; }
      const heavy = k < 1 && yard !== null && !hunts(g) && mine.has(t) && t.turretType === 'regular' && t.healer !== true && !(g.most > 0) && b / yard.bps < Math.abs(n0(t.bulletDamage)) / yard.dmg;
      const least = heavy && yard !== null ? yard.slowest.get(g.kind) : undefined;
      if (least === undefined) { weaken(t, k, 0); continue; }
      const nb = Math.min(b, Math.max(least, b * k)), rest = (k * b) / nb;
      t.bps = nb;
      if (rest < 1 - 1e-12) weaken(t, rest, 0);
    }
  });
  if (changed) realmBite(d);
  return { was, now: sumOf(cs, f), changed };
}

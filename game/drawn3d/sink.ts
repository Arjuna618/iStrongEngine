import type { Turret } from '../../types';
import type { ArrasSolid } from '../../utils/solidArras';
import { SOLID_STILL_X, SOLID_STILL_Y, SOLID_TURN_UNITS } from '../../utils/solidArras';
import { cleanOutline, outlineFansFromMiddle } from '../../utils/halloween';
import { outlineFillTriangles } from '../../utils/outlineFill';
import { getRealSizeFactor } from '../../utils/p5Utils';
import { type Mesh3, slab, outerOf, cutCorners, sheet, pattern, wrap, regular, starLoop, disk, roundBox, CROSS_LOOP, SQUARE_LOOP, ball, tube, solidMesh } from './meshes';
import type { WallBox } from './walls';

export const STRIDE = 20;
export const DECAL = 12;

export class Rec {
  a = new Float32Array(8 * STRIDE); n = 0;
  t = new Float32Array(0); tn = 0;
  tk = 0;
  h = new Float32Array(0); hn = 0; odd = false;
  seen = 0; gone = false; key = '';
  constructor(readonly mesh: Mesh3, readonly at: number) {}
}

const enum Kind { NONE, DISC, POLY, FREE, SOLID, CROSS, BARREL, LINE, RECT, AURA }
interface Shape { kind: Kind; sides: number; far: number; loop: readonly (readonly [number, number])[] | null; slab: Rec | null; rock: Rec | null; solid: ArrasSolid | null; body: Rec | null; wrap: Rec | null; wrapQ: number; sheet: Rec | null; disk: Rec | null }

const SHUT = 8;
const KNOB_K = 0.6, KNOB_LEAST = 17, KNOB_MOST = 23;
const MOUTH = 0.995;
const THRU = Math.fround(0.985);
const DEEP = 0.9;
const HOLES = 160;
const KEEP = 600, IDLE = 6000;
const NO_MESH: Mesh3 = { data: new Float32Array(0), verts: 0, hull: 0, skip: 0 };
const darkAt = (at: number): number => (at > 0.95 ? MOUTH : at > 0.25 ? at : 0.25);
const KEPT = 24;
const ROOT_LEAST = 0.55, SMALL_LEAST = 0.8, BOX_LEAST = 0.25;
const SETS = 48;
const TIP = 0.5, TOUCH = 0.25;
const RISE = 0.25, STAIR = 0.7;
const STEP = 0.65;
const LIP_UP = 0.5;
const RING_C = [0.707, 0.94, 1, 0.866, 0.5, 0], RING_S = [-0.707, -0.342, 0, 0.5, 0.866, 1];
export interface GunRec { frame: number; x: number; y: number; c: number; s: number; z: number; tip: number; len: number; half: number; high: number; taper: number; open: boolean;
  mouth: number; inner: number;
  hid: boolean; up: number; upHigh: number;
  mx: number; my: number; wide: number;
  tank: number;
  same: GunRec | null;
  of: number; off: number; low: number;
  over: number; lip: boolean; lipOf: number;
  pats: Rec[] | null; patAt: number[]; patOf: number;
  walls: number[] | null }
const gunRec = (): GunRec => ({ frame: 0, x: 0, y: 0, c: 1, s: 0, z: 0, tip: 0, len: 0, half: 0, high: 0, taper: 1, open: true, mouth: 0, inner: 0, tank: 0, hid: false, up: 0, upHigh: 0, mx: 0, my: 0, wide: 0, same: null, of: NaN, off: 0, low: 1, over: 0, lip: false, lipOf: NaN, pats: null, patAt: [], patOf: NaN, walls: null });

interface AutoRec { of: number; way: number[]; far: number[]; wide: number[]; near: Turret[]; kind: number; tip: number; lift: number; over: number; step: number }

const enum Mode { FREE, BODY, AUTO, FOOD, ROUND, ROCK, EYE, WALL, KNOB }

const TAU = Math.PI * 2;
export const GLOW = 13;
const HOLE_Z = 1.2;
const BALL_Z = 0.72, BALL_H = 0.78;
const LEAD = 0.08;
const AUTO_H = 0.92, SUNK = 0.12;
function boxed(t: Turret): boolean { const v = t.projectileType ? t.projectileType.visual : 'bullet'; return v === 'trap' || v === 'drone' || v === 'swarm'; }
function lengthOf(t: Turret): number { return 0.02 + (t.length - 1) / 99 * 20.98; }
const flatOf = (s: Shape): number => 1 - Math.min(0.16, 0.1 / Math.cos(Math.PI / Math.max(3, s.sides > 0 ? s.sides : 24))) - 0.015;
function within(l: readonly (readonly [number, number])[], u: number, v: number): boolean {
  let turns = 0;
  for (let a = 0, b = l.length - 1; a < l.length; b = a++) if ((l[a][1] > v) !== (l[b][1] > v) && u < (l[b][0] - l[a][0]) * (v - l[a][1]) / (l[b][1] - l[a][1]) + l[a][0]) turns += l[a][1] > v ? 1 : -1;
  return turns !== 0;
}
const DECKS = 160, NONE = -1e6;
export const HOLE = 0.8;
const FINE = 60;

export class Sink {
  readonly recs: Rec[] = [];
  private shapes = new Map<string, Shape>();
  private cx = 0; private cy = 0; private px = 1; frame = 0;

  private mode: Mode = Mode.FREE;
  private ex = 0; private ey = 0; private zb = 0; private R = 1; private k = 1;
  private seed = 0; private part = 0; private op = 1; private lw = 1;
  private top = 0;
  private stepLow = 0.16; private stepHigh = 0.2;
  private ox = 0; private oy = 0; private oz = 0; private or = 1; private orz = 0;
  private hx = 0; private hy = 0; private hh = 1; private hs = 0; private ht = 0; private hr = 0; private hk = 0;
  private hz0 = 0; hzT = 0; private axis = 0; private floor = 0;
  private lo = 0; private hi = 0;
  private hn = 0; private hLast = 0; private hNest = 0; private hTop = 1;
  private gT: Turret | null = null; private gAbove = false;
  private bl = new Float64Array(KEPT * 10); private bn = 0;
  private bs = new Float64Array(KEPT * 7);
  private bm: (Rec | null)[] = new Array(KEPT).fill(null); private bi = new Int32Array(KEPT); private bd = new Uint8Array(KEPT); private bq = new Uint8Array(KEPT);
  private bg: (GunRec | null)[] = new Array(KEPT).fill(null); private blow = new Float64Array(KEPT).fill(1); private bk = new Int32Array(KEPT);
  private readonly own = { bl: new Float64Array(KEPT * 10), bs: new Float64Array(KEPT * 7), bm: new Array(KEPT).fill(null) as (Rec | null)[], bi: new Int32Array(KEPT), bd: new Uint8Array(KEPT), bq: new Uint8Array(KEPT),
    bg: new Array(KEPT).fill(null) as (GunRec | null)[], blow: new Float64Array(KEPT).fill(1), bk: new Int32Array(KEPT), bn2: new Uint8Array(KEPT), bp: new Float64Array(KEPT), bt: new Int32Array(KEPT) };
  private inAuto = false;
  private swapNotes(): void {
    const o = this.own, bl = this.bl, bs = this.bs, bm = this.bm, bi = this.bi, bd = this.bd, bq = this.bq, bg = this.bg, blow = this.blow, bk = this.bk, bn2 = this.bn2, bp = this.bp, bt = this.bt;
    this.bl = o.bl; this.bs = o.bs; this.bm = o.bm; this.bi = o.bi; this.bd = o.bd; this.bq = o.bq; this.bg = o.bg; this.blow = o.blow; this.bk = o.bk; this.bn2 = o.bn2; this.bp = o.bp; this.bt = o.bt;
    o.bl = bl; o.bs = bs; o.bm = bm; o.bi = bi; o.bd = bd; o.bq = bq; o.bg = bg; o.blow = blow; o.bk = bk; o.bn2 = bn2; o.bp = bp; o.bt = bt; this.inAuto = !this.inAuto;
  }
  private lookN = 0; private lookAt = 0; private lookZ = 0; private lookStep = 1; private lookU = 1;
  private sv = new Float64Array(22);
  private slim = 1;
  dec = new Float32Array(64 * DECAL); decN = 0;
  readonly boxes: WallBox[] = []; boxN = 0;
  private wallH = 40; private farX = 1e9; private farY = 1e9;
  private guns = new WeakMap<Turret, GunRec>();
  private keysOut = new WeakMap<object, string>(); private outN = 0; private readonly outKeys = new Map<string, string>();
  private starKeys = new Map<number, string>();

  private ballBig!: Rec; private ballSmall!: Rec; private puck!: Rec; private puckSmall!: Rec;
  private ballFine!: Rec; private puckFine!: Rec; private tubeFine!: Rec; private lidFine!: Rec;
  private tubeBig!: Rec; private tubeSmall!: Rec; private lidBig!: Rec; private lidSmall!: Rec; private box!: Rec; private boxLid!: Rec;
  private cross!: Rec; private plank!: Rec; private block!: Rec;

  constructor() {
    const r = (m: Mesh3): Rec => this.rec(m);
    this.ballBig = r(ball(40, 18)); this.ballSmall = r(ball(14, 8));
    this.ballFine = r(ball(80, 36)); this.puckFine = r(slab(regular(88), true)); this.tubeFine = r(tube(64, true, HOLE, 0.25, 4)); this.lidFine = r(tube(64, false, 0.8, 0.25, 4));
    this.puck = r(slab(regular(44), true)); this.puckSmall = r(slab(regular(14), true));
    this.tubeBig = r(tube(28, true, HOLE, 0.25, 3)); this.tubeSmall = r(tube(10, true, HOLE));
    this.lidBig = r(tube(28, false, 0.8, 0.25, 3)); this.lidSmall = r(tube(10, false));
    this.box = r(tube(4, true, HOLE, 0.25, 4)); this.boxLid = r(tube(4, false, 0.8, 0.25, 4));
    this.cross = r(slab(CROSS_LOOP, false, 0.05, 0.85));
    this.plank = r(slab(SQUARE_LOOP, false, 0.02, 0.9));
    this.block = r(slab(SQUARE_LOOP, false, 0.015, 0.97));
    this.shapes.set('circle', this.shape(Kind.DISC));
    this.shapes.set('hw_circle', this.shape(Kind.DISC));
    this.shapes.set('barrel', this.shape(Kind.BARREL));
    this.shapes.set('healer_cross', this.shape(Kind.CROSS));
    this.shapes.set('look_line', this.shape(Kind.LINE));
    this.shapes.set('hw_line', this.shape(Kind.LINE));
    this.shapes.set('rect', this.shape(Kind.RECT));
    this.shapes.set('aura_ring', this.shape(Kind.AURA));
    this.shapes.set('hw_veil', this.shape(Kind.NONE));
    this.baseN = this.recs.length;
  }

  private rec(m: Mesh3): Rec {
    const q = new Rec(m, this.slots.length > 0 ? this.slots.pop()! : this.recs.length);
    q.seen = this.frame; this.recs[q.at] = q; return q;
  }
  private readonly slots: number[] = []; private readonly leave: Rec[] = []; readonly dropped: number[] = []; private baseN = 0;
  private giveBack(q: Rec | null): void {
    if (q === null || q.gone || q.at < this.baseN) return;
    q.gone = true; this.recs[q.at] = new Rec(NO_MESH, q.at); this.slots.push(q.at); this.dropped.push(q.at);
    if (q.key !== '') this.patterns.delete(q.key);
  }
  private tidyUp(): void {
    while (this.leave.length > 0) this.giveBack(this.leave.pop()!);
    if ((this.frame & 255) !== 0 || this.recs.length - this.slots.length <= KEEP) return;
    for (let i = this.baseN; i < this.recs.length; i++) { const q = this.recs[i]; if (q.mesh !== NO_MESH && this.frame - q.seen > IDLE) this.giveBack(q); }
  }
  get kept(): number { return this.recs.length - this.slots.length; }
  private shape(kind: Kind, sides = 0, loop: Shape['loop'] = null): Shape { let far = 1; if (loop !== null) for (let i = 0; i < loop.length; i++) far = Math.max(far, Math.hypot(loop[i][0], loop[i][1])); return { kind, sides, far: far > 1.001 ? far : 1, loop, slab: null, rock: null, solid: null, body: null, wrap: null, wrapQ: 0, sheet: null, disk: null }; }
  private slabOf(s: Shape): Rec {
    if (s.slab === null || s.slab.gone) s.slab = s.loop !== null ? this.rec(slab(s.loop, s.sides > 16)) : this.puck;
    return s.slab;
  }
  private rockOf(s: Shape): Rec {
    if (s.rock === null || s.rock.gone) s.rock = this.rec(slab(s.loop !== null ? s.loop : regular(24), s.loop === null, 0.3, 0.5));
    return s.rock;
  }

  private of(key: string): Shape {
    let s = this.shapes.get(key);
    if (s !== undefined) return s;
    if (typeof key === 'string' && key.startsWith('poly_')) { const n = Number(key.slice(5)); s = this.shape(Kind.POLY, n, regular(n)); } else s = this.shape(Kind.DISC);
    this.shapes.set(key, s);
    return s;
  }

  getOrCreateStarBatch(sides: number, depth: number, curved: boolean): string {
    const q = Math.round(depth * 100), nk = ((q + 100000) * 1024 + sides) * 2 + (curved ? 1 : 0);
    let key = this.starKeys.get(nk);
    if (key === undefined) {
      key = 'star_' + nk;
      this.starKeys.set(nk, key);
      this.shapes.set(key, this.shape(Kind.FREE, sides, q === 0 ? regular(sides) : starLoop(sides, Math.max(0.02, 1 - q / 100), curved)));
    }
    return key;
  }
  outlineLayerBatchKey(points: readonly (readonly [number, number])[]): string {
    let key = this.keysOut.get(points);
    if (key === undefined) {
      let loop: readonly (readonly [number, number])[] = cleanOutline(points);
      if (loop.length >= 3 && outlineFillTriangles(loop) === null) loop = outlineFansFromMiddle(loop) ? outerOf(loop) : [];
      if (loop.length < 3) key = '';
      else {
        let is = ''; for (let i = 0; i < loop.length; i++) is += loop[i][0].toFixed(5) + ' ' + loop[i][1].toFixed(5) + ' ';
        key = this.outKeys.get(is);
        if (key === undefined) { key = 'out_' + (++this.outN); this.outKeys.set(is, key); this.shapes.set(key, this.shape(Kind.FREE, loop.length, loop)); }
      }
      this.keysOut.set(points, key);
    }
    return key;
  }
  solidLayerBatchKey(solid: ArrasSolid): string {
    let key = this.keysOut.get(solid);
    if (key === undefined) {
      key = 'solid_' + (++this.outN);
      this.keysOut.set(solid, key);
      const s = this.shape(Kind.SOLID);
      s.solid = solid;
      this.shapes.set(key, s);
    }
    return key;
  }
  lookBatchKey(part: { kind: string; sides?: number; inner?: number; points?: readonly (readonly [number, number])[] }, _memo?: unknown): string {
    let key = this.keysOut.get(part);
    if (key === undefined) {
      if (part.kind === 'circle') key = 'circle';
      else if (part.kind === 'line') key = 'look_line';
      else if (part.kind === 'star') key = this.getOrCreateStarBatch(part.sides as number, 1 - (part.inner as number), false);
      else if (part.kind === 'outline') key = part.points ? this.outlineLayerBatchKey(part.points) : '';
      else key = this.getOrCreateStarBatch(part.sides as number, 0, false);
      this.keysOut.set(part, key);
    }
    if (key === '') this.lookAt++;
    return key;
  }
  alphaIsSpread(): boolean { return false; }
  flushGeom(): void {} beginGeomFrame(): void {} clearColorOnly(): void {} setSampleAlphaToCoverage(_on: boolean): void {}
  setDepthFunc(_less: boolean): void {} setDepthMask(_on: boolean): void {} setColorMask(_on: boolean): void {}
  hasGeomContent(): boolean { return false; }
  ensureAuraBatch(): boolean { return true; }
  ensureHalloweenBatches(m: { polygonSides: number; starSides: number; starInner: number; outline: readonly (readonly [number, number])[] | null }): boolean {
    if (this.hw === m) return true;
    this.hw = m;
    if (m.polygonSides >= 3) this.shapes.set('hw_polygon', this.shape(Kind.POLY, m.polygonSides, regular(m.polygonSides)));
    if (m.starSides >= 3) this.shapes.set('hw_star', this.shape(Kind.FREE, m.starSides, starLoop(m.starSides, m.starInner, false)));
    if (m.outline !== null) this.shapes.set('hw_outline', this.shape(Kind.FREE, m.outline.length, m.outline));
    return true;
  }
  private hw: object | null = null;

  begin(cx: number, cy: number, px: number, wallH: number, farX: number, farY: number): void {
    this.gunN = 0; this.tankAt = 0;
    this.cx = cx; this.cy = cy; this.px = px; this.wallH = wallH; this.farX = farX + 60; this.farY = farY + 60;
    this.frame++;
    for (let i = 0; i < this.recs.length; i++) { const q = this.recs[i]; if (q.n > 0 || q.tn > 0 || q.hn > 0) q.seen = this.frame; q.n = 0; q.tn = 0; q.hn = 0; q.odd = false; }
    this.tidyUp();
    this.shut = false; this.shutN = 0;
    const old = this.solidsWas; this.solidsWas = this.solids; this.solids = old; this.solidWasN = this.solidN; this.boxWasN = this.boxN;
    this.decN = 0; this.boxN = 0; this.glowN = 0; this.solidN = 0;
    const was = this.nearWas; this.nearWas = this.nearNow; this.nearNow = was; this.nearWasN = this.nearN; this.nearN = 0;
    this.free();
  }
  walled(on: boolean, x = 0, y = 0): void {
    this.shut = on; if (!on) return;
    if (this.shutN * 2 + 2 > this.shutAt.length) { const m = new Float64Array(this.shutAt.length * 2); m.set(this.shutAt); this.shutAt = m; }
    this.shutAt[this.shutN * 2] = x; this.shutAt[this.shutN * 2 + 1] = y; this.shutN++;
  }
  private shut = false; shutN = 0; shutAt = new Float64Array(64);
  shutOut(): boolean {
    for (let i = 0; i < this.recs.length; i++) this.recs[i].tk = this.recs[i].tn;
    if (this.shutN === 0) return false;
    let any = false;
    for (let i = 0; i < this.recs.length; i++) {
      const m = this.recs[i], a = m.a, t = m.t;
      if (!m.odd) continue;
      for (let q = m.tn - 1; q >= 0; q--) {
        const o = q * STRIDE, v = t[o + 15]; if (v < SHUT && v > -SHUT) continue;
        t[o + 15] = v > 0 ? v - SHUT : v + SHUT; const e = --m.tk * STRIDE;
        if (e !== o) for (let z = 0; z < STRIDE; z++) { const w = t[o + z]; t[o + z] = t[e + z]; t[e + z] = w; }
      }
      let k = 0;
      for (let q = 0; q < m.n; q++) {
        const o = q * STRIDE, v = a[o + 15];
        if (v < SHUT && v > -SHUT) { if (k < q) a.copyWithin(k * STRIDE, o, o + STRIDE); k++; continue; }
        if ((m.hn + 1) * STRIDE > m.h.length) { const w = new Float32Array(Math.max(m.h.length * 2, 8 * STRIDE)); w.set(m.h); m.h = w; }
        const to = m.hn++ * STRIDE; for (let e = 0; e < STRIDE; e++) m.h[to + e] = a[o + e];
        m.h[to + 15] = v > 0 ? v - SHUT : v + SHUT; any = true;
      }
      m.n = k;
    }
    return any;
  }

  knob(turn: number, out: number): void {
    const R = this.R;
    this.mode = Mode.KNOB; this.kR = Math.max(Math.min(R, KNOB_LEAST), Math.min(KNOB_K * R, KNOB_MOST)); this.kT = turn; this.kO = out; this.kZ = this.wallH / 2; this.zk = this.kZ; this.kN = 0;
    this.top = this.most = this.kZ + 1.1 * this.kR;
  }
  private kR = 1; private kT = 0; private kO = 0; private kZ = 0; private kN = 0;
  private diskOf(s: Shape): Rec {
    if (s.disk === null || s.disk.gone) s.disk = s.loop !== null ? this.rec(disk(s.loop, s.sides > 16, 0.07, 0.55)) : this.rec(disk(regular(72), true, 0.12, 0.5));
    return s.disk;
  }
  private plateK: Rec | null = null;
  private knobPart(s: Shape, x: number, y: number, rot: number, half: number, r: number, g: number, b: number, dmg: number, alpha: number): void {
    const R = this.kR, h = half * R / this.R, n = this.kN++, c = Math.cos(this.kT), v = Math.sin(this.kT);
    if (n === 0) {
      if (this.plateK === null) this.plateK = this.rec(disk(roundBox(1, 1, 0.34), false, 0.06, 0.3));
      const k = this.hk === 0 ? 0.8 : 0.5; this.look3 = Math.PI / 2;
      this.put(this.plateK, x + c * this.kO, y + v * this.kO, this.kZ, this.kT, 1.1 * R, 1.1 * R, 0.1 * R, 1, r * k, g * k, b * k, alpha, dmg, this.next());
      this.look3 = 0;
    }
    if (s.kind === Kind.LINE || s.kind === Kind.SOLID || s.kind === Kind.CROSS) return;
    const o = this.kO + 0.1 * R, T = this.kT + Math.PI / 2, rx = Math.PI / 2, ry = rot - T;
    x += c * o; y += v * o;
    const cap = this.hk === 1 && this.hn++ === 0, m = this.diskOf(s), t = (this.hk === 0 ? 0.17 : 0.34) * R + 0.03 * R * n;
    this.put(m, x, y, this.kZ, T, cap ? 0.8 * h : h, cap ? 0.8 * h : h, t, 1, r, g, b, alpha, dmg, this.next(), true, rx, ry);
    if (cap) this.put(m, x, y, this.kZ, T, 0.5 * h, 0.5 * h, t + 0.07 * R, 1, r + (1 - r) * 0.25, g + (1 - g) * 0.25, b + (1 - b) * 0.25, alpha, dmg, this.next(), true, rx, ry);
  }

  solids = new Float32Array(4 * 512); solidN = 0;
  solidsWas = new Float32Array(4 * 512); solidWasN = 0; boxWasN = 0;
  solid(x: number, y: number, r: number, high: number): void {
    const o = this.solidN * 4;
    if (o + 4 > this.solids.length) { const m = new Float32Array(this.solids.length * 2); m.set(this.solids); this.solids = m; }
    const s = this.solids; s[o] = x; s[o + 1] = y; s[o + 2] = r; s[o + 3] = high; this.solidN++;
  }
  private nearNow = new Float64Array(5 * 160); private nearWas = new Float64Array(5 * 160); private nearN = 0; private nearWasN = 0;
  private lead = 0;
  private leadOf(id: number, x: number, y: number, r: number): number {
    const N = this.nearNow, W = this.nearWas;
    let s = 0, taken = 0;
    for (let i = 0; i < this.nearWasN; i++) if (W[i * 5] === id && Math.abs(W[i * 5 + 1] - x) + Math.abs(W[i * 5 + 2] - y) < 6 * r) { s = W[i * 5 + 4]; break; }
    for (let i = 0; i < this.nearN; i++) { const o = i * 5, d = 2.4 * (r + N[o + 3]), dx = N[o + 1] - x, dy = N[o + 2] - y; if (dx * dx + dy * dy < d * d) taken |= 1 << N[o + 4]; }
    if (taken >> s & 1) for (let i = 0; i < 4; i++) if (!(taken >> i & 1)) { s = i; break; }
    if (this.nearN < 160) { const o = this.nearN++ * 5; N[o] = id; N[o + 1] = x; N[o + 2] = y; N[o + 3] = r; N[o + 4] = s; }
    return (s + 1) * LEAD * Math.min(r, 60);
  }
  free(): void { this.lead = 0; this.bias = 0; this.mode = Mode.FREE; this.k = 1; this.op = 1; this.lw = 1; this.lookN = 0; this.gT = null; this.gAbove = false; this.zb = 0; this.top = 0; this.hr = 0; this.eyeK = 0; }

  tank(x: number, y: number, size: number, base: number, scale: number, id: number, under: number, over: number): void {
    this.mode = Mode.BODY; this.ex = x; this.ey = y; this.R = size / 2; this.zb = base; this.k = scale; this.bias = 0; this.tankAt = this.gunN;
    this.seed = (id * 0.6180339) % 1; this.part = 0; this.lead = this.leadOf(id, x, y, size / 2);
    this.top = base; this.op = 1; this.lw = 1; this.lookN = 0; this.gT = null; this.tn = 0;
    this.stepLow = under > 4 ? 1 / under : 0.26; this.stepHigh = over > 3 ? 1.05 / over : 0.34;
    this.ox = x; this.oy = y; this.oz = base; this.or = this.R; this.orz = 0; this.deckN = 0; this.upN = 0; this.rise = 0; if (this.inAuto) this.swapNotes(); this.most = base; this.setN = 0; this.autoN = 0; this.tip = 0; this.roofUp = 0; this.duck = 1;
    this.many = under; this.lastU = 0; this.widest = 0;
    this.host(x, y, size / 2, 0, 1, 0);
  }

  private readonly sets = new Float64Array(5 * SETS); private setN = 0; private setZ = NONE; private setR = 0;
  private lid = false;
  private readonly lids: { of: Shape; wide: number[]; off: boolean; cuts: { share: number; at: number[]; low: Rec | null; high: Rec | null }[] }[] = [];
  private readonly under3 = new Float64Array(3 * SETS);
  private many = 0; private lastU = 0; private widest = 0;
  fade(share: number, line: number): void { this.op = share; this.lw = line; }

  host(x: number, y: number, half: number, sides: number, kind: number, turn: number): void {
    const R = this.R, m = Math.min(half, R);
    this.hx = x; this.hy = y; this.hh = half; this.hs = sides; this.hk = kind; this.ht = turn; this.hn = 0; this.bn = 0; this.lid = false; this.hostNo++;
    this.hr = sides >= 3 ? half * getRealSizeFactor(Math.floor(sides)) : half;
    this.widest = Math.max(this.widest, half);
    if (kind === 0) {
      this.hz0 = this.zb;
      const rise = this.many < 2 || this.lastU === 0 ? this.stepLow * m : Math.max(Math.min(0.3 * R, this.stepLow * m), Math.min(0.62 * R, 0.95 * (this.lastU - half)));
      this.hzT = Math.max(this.top + rise, this.zb + 0.56 * Math.min(half, (this.many < 2 ? 1.2 : 1.55) * R));
      this.lastU = half;
      this.hi = this.hzT - 0.03 * m; this.lo = Math.max(this.zb + 0.02 * R, Math.min(this.top, this.hi - 0.4 * m));
      this.axis = (this.lo + this.hi) / 2; this.floor = this.top;
    } else if (kind === 1) {
      const on = this.top > this.zb + 0.1 * R;
      this.lo = on ? this.top - 0.04 * R : this.zb + 0.02 * R;
      if (sides < 3) { this.axis = Math.max(this.zb + BALL_Z * R, this.top + 0.16 * R); this.hz0 = this.axis - BALL_H * R; this.hzT = this.axis + BALL_H * R; this.hi = this.axis + 0.49 * R; }
      else { this.hz0 = this.zb; this.hzT = Math.max(this.top + (this.many < 2 ? 0.74 : 0.68) * R, this.zb + 1.05 * R); this.hi = this.hzT - 0.05 * R; this.axis = on ? (this.lo + this.hi) / 2 : (this.zb + this.hzT) / 2; }
      this.floor = this.top - 0.2 * R;
    } else {
      let on = this.heightAt(x, y), low = on > NONE ? on : Infinity;
      for (let q = 0.48; q < 1; q += 0.48) for (let i = 0; i < 8; i++) {
        const z = this.heightAt(x + half * q * Math.cos(turn + i * Math.PI / 4), y + half * q * Math.sin(turn + i * Math.PI / 4));
        if (z > on) on = z;
        if (z > NONE && z < low) low = z;
      }
      if (on === NONE) on = low = this.zb;
      for (let i = 0, o = 0; i < this.setN; i++, o += 5) if (this.sets[o + 3] > on && Math.hypot(this.sets[o] - x, this.sets[o + 1] - y) < 0.9 * half + 0.4 * this.sets[o + 2]) { on = this.sets[o + 3]; this.lid = true; }
      this.hz0 = half > 0.93 * R ? this.zb + (on - this.zb) * 0.45 : low;
      this.hzT = on + this.stepHigh * m;
      this.lo = on - 0.03 * m; this.hi = this.hzT - 0.02 * m;
      this.axis = (this.lo + this.hi) / 2; this.floor = on - 0.1 * m;
    }
  }

  readonly decks = new Float64Array(8 * DECKS); private readonly deckFar = new Float64Array(DECKS); private readonly deckLow = new Float64Array(DECKS).fill(1); deckN = 0; private readonly deckOf: (Shape | null)[] = new Array(DECKS).fill(null);
  private deck(s: Shape | null, x: number, y: number, reach: number, turn: number, z: number, bulge: number, len = 0, taper = 1, low = 1): void {
    if (this.mode !== Mode.BODY || this.deckN >= DECKS) return;
    const d = this.decks, o = this.deckN * 8;
    d[o] = x; d[o + 1] = y; d[o + 2] = reach; d[o + 3] = turn; d[o + 4] = z; d[o + 5] = bulge; d[o + 6] = len; d[o + 7] = taper;
    this.deckFar[this.deckN] = s !== null ? reach * s.far : reach; this.deckLow[this.deckN] = low; this.deckOf[this.deckN++] = s;
  }
  heightAt(x: number, y: number, clear = 0): number {
    let best = NONE;
    const E = 0.0037 * this.R;
    for (let i = 0, o = 0; i < this.deckN; i++, o += 8) {
      const d = this.decks, dx = x - d[o], dy = y - d[o + 1], len = d[o + 6], bulge = d[o + 5];
      if (d[o + 4] + bulge <= best) continue;
      if (len > 0) {
        const c = Math.cos(d[o + 3]), n = Math.sin(d[o + 3]), on = dx * c + dy * n, k = 1 + (d[o + 7] - 1) * on / len, side = Math.abs(dy * c - dx * n);
        if (on < -E || on > len + E || side > d[o + 2] * k + E) continue;
        const q = Math.min(1, Math.max(0, side - clear * 0.6) / (d[o + 2] * k));
        best = Math.max(best, d[o + 4] + bulge * (this.deckLow[i] === 1 ? k : k - (1 - this.deckLow[i]) * (1 - on / len)) * Math.sqrt(1 - q * q));
        continue;
      }
      const r = Math.sqrt(dx * dx + dy * dy), R = d[o + 2] + E;
      if (r >= R + this.deckFar[i] - d[o + 2]) continue;
      if (bulge > 0) { const q = Math.max(0, r - clear) / R; best = Math.max(best, d[o + 4] + bulge * Math.sqrt(1 - q * q)); continue; }
      const l = this.deckOf[i] !== null ? this.deckOf[i]!.loop : null;
      if (l !== null) {
        const c = Math.cos(d[o + 3]) / R, n = Math.sin(d[o + 3]) / R;
        if (!within(l, dx * c + dy * n, dy * c - dx * n)) continue;
      }
      best = d[o + 4];
    }
    return best;
  }
  private near2(i: number, dx: number, dy: number, m: number): boolean {
    const d = this.decks, o = i * 8, R = d[o + 2] + m;
    if (dx * dx + dy * dy < R * R) return true;
    const s = this.deckOf[i];
    if (!(this.deckFar[i] > d[o + 2]) || s === null || s.loop === null) return false;
    const c = Math.cos(d[o + 3]) / R, n = Math.sin(d[o + 3]) / R;
    return within(s.loop, dx * c + dy * n, dy * c - dx * n);
  }
  private most = 0;
  private readonly ups = new Float64Array(9 * 2 * SETS); private upN = 0;
  private rise = 0; lifted(): number { return 0.55 * this.rise * this.k; }
  private up(x: number, y: number, c: number, s: number, len: number, half: number, high: number, z: number, tip: number): void {
    if (this.upN >= 2 * SETS) return;
    const d = this.ups, o = this.upN++ * 9;
    d[o] = x; d[o + 1] = y; d[o + 2] = c; d[o + 3] = s; d[o + 4] = len; d[o + 5] = half; d[o + 6] = high; d[o + 7] = z; d[o + 8] = tip;
    if (len > 0 && tip > 0) this.rise = Math.max(this.rise, z - this.axis + tip * len);
  }
  peak(): number { let z = Math.max(this.top, this.most); for (let i = 0, o = 0; i < this.deckN; i++, o += 8) z = Math.max(z, this.decks[o + 4] + this.decks[o + 5]); return this.zk + (z - this.zk) * this.k; }
  rim(x: number, y: number, hull: number): number {
    let z = 0.8 * hull, r = 1.05 * hull;
    for (let i = 0, o = 0; i < this.deckN; i++, o += 8) { const d = this.decks; if (d[o + 6] > 0 || d[o + 2] * this.k <= r || Math.abs(d[o] - x) > 2 || Math.abs(d[o + 1] - y) > 2) continue; r = d[o + 2] * this.k; z = d[o + 5] > 0 ? d[o + 4] : d[o + 4] * 0.8; }
    return z;
  }
  holds(x: number, y: number, z: number, m: number): boolean {
    for (let i = 0, o = 0; i < this.deckN; i++, o += 8) {
      const d = this.decks, dx = x - d[o], dy = y - d[o + 1], len = d[o + 6], b = d[o + 5];
      if (len > 0) {
        const c = Math.cos(d[o + 3]), n = Math.sin(d[o + 3]), on = dx * c + dy * n;
        if (on < -m || on > len + m) continue;
        const k = 1 + (d[o + 7] - 1) * Math.min(1, Math.max(0, on / len));
        if (Math.abs(dy * c - dx * n) < d[o + 2] * k + m && Math.abs(z - d[o + 4]) < b * k + m) return true;
        continue;
      }
      const r = d[o + 2] + m, q = (dx * dx + dy * dy) / (r * r);
      if (q < 1 && z < d[o + 4] + b * Math.sqrt(1 - q) + m) return true;
      if (q >= 1 && b === 0 && z < d[o + 4] + m && this.near2(i, dx, dy, m)) return true;
    }
    for (let i = 0, o = 0; i < this.upN; i++, o += 9) {
      const d = this.ups, dx = x - d[o], dy = y - d[o + 1], len = d[o + 4], w = d[o + 5] + m, h = d[o + 6] + m;
      if (len > 0) { const on = dx * d[o + 2] + dy * d[o + 3]; if (on > -m && on < len + m && Math.abs(dy * d[o + 2] - dx * d[o + 3]) < w && Math.abs(z - d[o + 7] - d[o + 8] * on) < h) return true; continue; }
      if ((dx * dx + dy * dy) / (w * w) + (z - d[o + 7]) * (z - d[o + 7]) / (h * h) < 1) return true;
    }
    return false;
  }
  brow(x: number, y: number, back: number, t: number): number {
    let z = 0;
    for (let i = 0, o = 0; i < this.deckN; i++, o += 8) {
      const d = this.decks; if (d[o + 6] > 0) continue;
      const off = Math.hypot(d[o] - x, d[o + 1] - y), w = d[o + 2] * t, b = d[o + 5];
      z = Math.max(z, d[o + 4] + (back + off) * t + Math.sqrt(w * w + b * b));
    }
    return this.zk + (z - this.zk) * this.k;
  }
  standsOn(x: number, y: number, r: number): number {
    let z = this.heightAt(x, y, 0.8 * r);
    if (z > NONE) return z;
    for (let q = 0.45; q < 0.95; q += 0.45) {
      for (let i = 0; i < 8; i++) z = Math.max(z, this.heightAt(x + r * q * Math.cos(this.ht + i * Math.PI / 4), y + r * q * Math.sin(this.ht + i * Math.PI / 4), 0.8 * r));
      if (z > NONE) return Math.max(this.zb, z - q * r);
    }
    return this.zb;
  }

  private under(x: number, y: number, rot: number, len: number): number {
    const c = Math.cos(rot) * len / 4, s = Math.sin(rot) * len / 4;
    let z = NONE;
    for (let i = 0; i < 4; i++) z = Math.max(z, this.heightAt(x + c * i, y + s * i));
    return z > NONE ? z : this.zb;
  }
  private roofAt(x: number, y: number): number {
    if (this.orz <= 0) return this.oz;
    const d2 = ((x - this.ox) * (x - this.ox) + (y - this.oy) * (y - this.oy)) / (this.or * this.or);
    return d2 >= 1 ? this.oz : this.oz + this.orz * Math.sqrt(1 - d2);
  }

  near = 1;
  private ballOf(half: number): Rec { const p = half * this.px * this.near; return p < 12 ? this.ballSmall : p < FINE ? this.ballBig : this.ballFine; }

  gun(t: Turret, above: boolean): void { this.gT = t; this.gAbove = above; this.pull = 0; }
  pull = 0;

  look(n: number, unit: number): void {
    this.lookN = n > 0 ? n : 0; this.lookAt = 0;
    const R = Math.min(this.R, Math.max(unit, 1));
    this.lookU = unit;
    this.lookStep = Math.max(0.35, Math.min(0.05 * R, (0.4 * R) / Math.max(1, n)));
    this.lookZ = -1;
  }
  lookEnd(): void { this.lookN = 0; this.gT = null; this.gAbove = false; }

  autoBegin(t: Turret, x: number, y: number, r: number, sides: number, above: boolean, turn: number, aim = turn): void {
    const s = this.sv;
    s[0] = this.hx; s[1] = this.hy; s[2] = this.hh; s[3] = this.hs; s[4] = this.hk; s[5] = this.ht; s[6] = this.hr; s[7] = this.hz0; s[8] = this.hzT;
    s[9] = this.axis; s[10] = this.floor; s[11] = this.hn; s[12] = this.bn; s[13] = this.mode; s[14] = this.hLast;
    s[15] = this.lo; s[16] = this.hi; s[17] = this.ox; s[18] = this.oy; s[19] = this.oz; s[20] = this.or; s[21] = this.orz;
    const z = above ? this.standsOn(x, y, r) : this.axis;
    const up = this.hi - z, n = Math.floor(s[3]);
    const onGun = above && sides < 3 && this.onGun(x, y, r), rise = onGun ? (RISE + (this.autos.get(t)?.lift ?? 0)) * r : 0;
    this.neck = rise;
    this.slim = 1;
    if (!above && n >= 3 && n <= 12 && sides < 3) {
      const mid = s[6] * Math.cos(Math.PI / n), dx = x - s[0], dy = y - s[1];
      for (let i = 0; i < n; i++) {
        const a = s[5] + (2 * i + 1) * Math.PI / n, free = mid - dx * Math.cos(a) - dy * Math.sin(a);
        if (free < r - 0.0013 * this.R && free > 0.8 * r) this.slim = Math.min(this.slim, free / r - 0.02);
      }
    }
    const subs = t.autoSubTurrets;
    this.deco = above && !t.autoCircleHidden && !!subs && subs.length > 0;
    if (this.deco) for (let i = 0; i < subs!.length; i++) if (subs![i].turretType !== 'decorative') { this.deco = false; break; }
    this.partsWas = this.parts; this.parts = subs || null;
    this.mode = Mode.AUTO; if (!this.inAuto) this.swapNotes();
    this.hx = x; this.hy = y; this.hh = r; this.hs = sides; this.ht = turn; this.hn = 0; this.bn = 0;
    this.hr = sides >= 3 ? r * getRealSizeFactor(Math.floor(sides)) : r;
    if (above) {
      this.lo = z + 0.05 * r + rise; this.floor = z;
      if (sides >= 3) {
        const tall = !subs || subs.length === 0 ? 0.2 : 0.46;
        this.hz0 = z - 0.4 * r; this.hzT = z + tall * r; this.axis = z + 0.5 * tall * r; this.hi = this.hzT - 0.05 * r;
      }
      else {
        let fall = 0;
        if (s[21] > 0) { const d2 = ((x - s[17]) * (x - s[17]) + (y - s[18]) * (y - s[18]) + r * r) / (s[20] * s[20]), rim = s[19] + (d2 < 1 ? s[21] * Math.sqrt(1 - d2) : 0); if (z <= s[19] + s[21] + 0.01 * r) fall = Math.max(0, z - rim); }
        this.axis = z + Math.max(-SUNK * r, SUNK * r - fall) + rise; this.hz0 = this.axis - AUTO_H * r; this.hzT = this.axis + AUTO_H * r; this.hi = this.hzT - 0.12 * r;
      }
      this.most = Math.max(this.most, this.hzT);
      if (!t.autoCircleHidden) this.up(x, y, 1, 0, 0, this.hr, this.hzT - this.axis, this.axis, 0);
      this.setZ = t.autoCircleHidden ? this.lo : this.hzT; this.setR = sides < 3 && !t.autoCircleHidden ? 1 : 0;
    } else {
      const h = Math.max(0.1 * r, Math.min(r * 0.9, up * 0.82, (z - this.zb) * 0.96));
      this.hz0 = z - h; this.hzT = z + h; this.lo = z - 0.66 * h; this.hi = z + 0.66 * h; this.floor = this.zb;
    }
    this.beside3(t, x, y, r, above, aim, onGun);
  }
  private onGun(x: number, y: number, r: number): boolean {
    const d = this.decks;
    if ((x - this.hx) * (x - this.hx) + (y - this.hy) * (y - this.hy) < this.hr * this.hr) return false;
    let on = false;
    for (let i = 0, o = 0; i < this.deckN; i++, o += 8) {
      const dx = x - d[o], dy = y - d[o + 1], len = d[o + 6];
      if (len <= 0) { if (this.near2(i, dx, dy, 0.5 * r)) return false; continue; }
      const c = Math.cos(d[o + 3]), s = Math.sin(d[o + 3]), u = dx * c + dy * s;
      if (u > 0 && u < len + r && Math.abs(dy * c - dx * s) < 0.5 * d[o + 2] && d[o + 2] < 1.6 * r) on = true;
    }
    return on;
  }
  private neck = 0;
  private readonly autos = new WeakMap<Turret, AutoRec>();
  private readonly autoT: Turret[] = []; private readonly autoP = new Float64Array(7 * SETS); private autoN = 0; private hostNo = 0;
  private tip = 0; private roofUp = 0;
  private duck = 1;
  private beside3(t: Turret, x: number, y: number, r: number, above: boolean, aim: number, onGun: boolean): void {
    const P = this.autoP, H = this.sv[2], turn = this.sv[5], subs = t.autoSubTurrets, of = t.xOffset * 3.1 + t.yOffset * 1.7 + (t.autoCircleSize ?? 25) * 0.013 + (subs ? subs.length : 0) + (above ? 0.37 : 0) + r / H;
    this.tip = 0; this.roofUp = 0; this.duck = 1;
    if (this.autoN >= SETS || !(H > 0)) return;
    let q = this.autos.get(t);
    const me = this.autoN++, o = me * 7;
    this.autoT[me] = t; P[o] = x; P[o + 1] = y; P[o + 2] = t.autoCircleHidden ? 0 : r; P[o + 3] = this.hzT; P[o + 4] = this.axis; P[o + 5] = this.hostNo; P[o + 6] = onGun ? 2 : above ? 1 : 0;
    if (q === undefined || Math.abs(q.of - of) > 1e-6) {
      const b = subs && subs.length > 0 ? subs[0] : null;
      this.autos.set(t, q = { of, way: [], far: [], wide: [], near: [], kind: r / H + (b === null ? 0 : b.length * 0.37 + b.width * 0.011) + (subs ? subs.length : 0), tip: 0, lift: 0, over: 0, step: 0 });
      let used = 0;
      for (let i = 0; i < me; i++) {
        const p = i * 7, dx = P[p] - x, dy = P[p + 1] - y, d = Math.hypot(dx, dy), its = this.autos.get(this.autoT[i]);
        if (P[p + 5] !== this.hostNo || P[p + 6] !== P[o + 6] || its === undefined || d < 1e-3 || d > 3.2 * H) continue;
        if (d < 1.1 * (r + P[p + 2])) used |= 1 << its.step;
        const a = Math.atan2(dy, dx) - turn;
        q.way.push(a); q.far.push(d / H); q.wide.push(P[p + 2] / H); q.near.push(this.autoT[i]);
        its.way.push(a + Math.PI); its.far.push(d / H); its.wide.push(P[o + 2] / H); its.near.push(t);
        if (!above) continue;
        const mine = this.steep(t, o, p, d, a), theirs = this.steep(this.autoT[i], p, o, d, a + Math.PI);
        if (onGun && (mine > 0) !== (theirs > 0)) { if (mine > 0) q.over |= 1 << (q.near.length - 1); else its.over |= 1 << (its.near.length - 1); continue; }
        q.tip = Math.max(q.tip, mine); its.tip = Math.max(its.tip, theirs);
      }
      while (q.step < 4 && (used >> q.step & 1) === 1) q.step++;
    }
    this.roofUp = q.step * Math.min(1.1, 0.04 * this.R);
    if (above) {
      if (onGun) for (let n = 0; n < 4; n++) for (let j = 0; j <= me; j++) {
        const u = this.autos.get(this.autoT[j]);
        if (u !== undefined && u.over !== 0) for (let i = 0; i < u.near.length; i++) if ((u.over >> i & 1) === 1) u.lift = Math.max(u.lift, (this.autos.get(u.near[i])?.lift ?? 0) + STAIR);
      }
      for (let i = 0; i < q.near.length; i++) { const its = this.autos.get(q.near[i]); if (its !== undefined && its.tip > q.tip && Math.abs(its.kind - q.kind) < 1e-6) q.tip = its.tip; }
      this.tip = q.tip; return;
    }
    let dip = 0;
    if (subs && !t.autoCircleHidden) for (let i = 0; i < q.near.length; i++) {
      const w = q.wide[i] * H;
      if (!(w > 0)) continue;
      const a = q.way[i] + turn, dx = q.far[i] * H * Math.cos(a), dy = q.far[i] * H * Math.sin(a), c0 = Math.cos(aim), s0 = Math.sin(aim);
      for (let k = 0; k < subs.length; k++) {
        const b = subs[k];
        if (b.look !== undefined) continue;
        const c = Math.cos(aim + b.angle), s = Math.sin(aim + b.angle), half = b.width / 50 * 0.96 * r * Math.max(1, Math.abs(b.aspect || 1));
        const X = dx - (b.xOffset * c0 - b.yOffset * s0) * r, Y = dy - (b.xOffset * s0 + b.yOffset * c0) * r, u = X * c + Y * s, v = Math.max(0, Math.abs(Y * c - X * s) - half);
        const e = Math.hypot(u - lengthOf(b) * r, v) / w, f = Math.min(1, Math.max(0, (1.12 - e) / 0.3));
        dip = Math.max(dip, f * f * (3 - 2 * f));
      }
    }
    this.duck = 1 - 0.55 * dip;
  }
  private steep(t: Turret, o: number, p: number, d: number, a: number): number {
    const P = this.autoP, subs = t.autoSubTurrets, r = P[o + 2], w = P[p + 2], tall = P[p + 3] - P[p + 4];
    if (!subs || !(r > 0) || !(w > 0)) return 0;
    let most = 0;
    for (let k = 0; k < subs.length; k++) {
      const b = subs[k];
      if (b.look !== undefined) continue;
      let need = 0, inside = 0;
      const half = b.width / 50 * 0.96 * r * Math.max(1, Math.abs(b.aspect || 1)), end = b.xOffset * r + lengthOf(b) * r;
      const free = t.autoCircleSpin ? Math.PI : t.autoCircleFixed ? 0 : t.fov > 0 && t.fov < 360 ? t.fov * Math.PI / 360 : Math.PI, off = Math.abs(((a - t.angle - b.angle) % TAU + 3 * Math.PI) % TAU - Math.PI);
      if (off > free + 1.5) continue;
      const by = Math.max(0, off - free), on = d * Math.cos(by), off2 = d * Math.sin(by), side = Math.max(0, off2 - 0.7 * half) / w, from = Math.max(r, on - w), to = Math.min(end, on + w);
      for (let i = 0; i <= 12; i++) {
        const u = from + (to - from) * i / 12, e2 = (u - on) * (u - on) / (w * w) + side * side;
        if (!(u > 0) || u > end + 1e-6 || e2 >= 0.99) continue;
        const m2 = (u - on) * (u - on) / (w * w) + off2 * off2 / (w * w);
        if (m2 < 1 && Math.abs(P[p + 4] - P[o + 4]) < tall * Math.sqrt(1 - m2)) inside++;
        need = Math.max(need, (P[p + 4] + tall * Math.sqrt(1 - e2) + half - TOUCH * r - P[o + 4]) / u);
      }
      if (inside / 13 * (to - from) > 0.35 * w) most = Math.max(most, need);
    }
    return most < 0.08 ? 0 : Math.min(TIP, most);
  }
  private deco = false;
  autoEnd(): void {
    if (this.inAuto) this.swapNotes();
    const s = this.sv; this.deco = false; this.parts = this.partsWas; this.tip = 0; this.roofUp = 0; this.duck = 1;
    if (this.setZ > NONE && this.setN < SETS) { const o = this.setN++ * 5; this.sets[o] = this.hx; this.sets[o + 1] = this.hy; this.sets[o + 2] = this.hh; this.sets[o + 3] = this.setZ; this.sets[o + 4] = this.setR; }
    this.setZ = NONE; this.neck = 0;
    this.hx = s[0]; this.hy = s[1]; this.hh = s[2]; this.hs = s[3]; this.hk = s[4]; this.ht = s[5]; this.hr = s[6]; this.hz0 = s[7]; this.hzT = s[8];
    this.axis = s[9]; this.floor = s[10]; this.hn = s[11]; this.bn = s[12]; this.mode = s[13]; this.hLast = s[14];
    this.lo = s[15]; this.hi = s[16]; this.ox = s[17]; this.oy = s[18]; this.oz = s[19]; this.or = s[20]; this.orz = s[21];
    this.gT = null; this.gAbove = false;
  }

  glows = new Float32Array(GLOW * 8); glowN = 0;
  private glow(x: number, y: number, z: number, r: number, line: number, how: number, a: number, f: ArrayLike<number>, e: ArrayLike<number>): void {
    if (!(a > 0.004) || !(r > 0.1)) return;
    if ((this.glowN + 1) * GLOW > this.glows.length) { const d = new Float32Array(this.glows.length * 2); d.set(this.glows); this.glows = d; }
    const d = this.glows, o = this.glowN++ * GLOW;
    d[o] = x - this.cx; d[o + 1] = y - this.cy; d[o + 2] = z; d[o + 3] = r + line; d[o + 4] = r / (r + line); d[o + 5] = how; d[o + 6] = a;
    d[o + 7] = f[0]; d[o + 8] = f[1]; d[o + 9] = f[2]; d[o + 10] = e[0]; d[o + 11] = e[1]; d[o + 12] = e[2];
  }
  hole(x: number, y: number, r: number, a: number, black: ArrayLike<number>, gleam: ArrayLike<number>, line: number): number {
    const z = r * HOLE_Z;
    this.free(); this.seed = 0.37; this.part = 0;
    if (r > 0.5) {
      this.put(this.ballOf(r), x, y, z, 0, r, r, r, 1, black[0], black[1], black[2], a, 0, this.next());
      this.glow(x, y, z, r, line, 1, a, black, gleam);
      if (a > 0.5) this.solid(x, y, r, 2 * z);
    }
    return z;
  }
  halo(x: number, y: number, z: number, r: number, a: number, f: ArrayLike<number>, e: ArrayLike<number>, line: number): void { this.glow(x, y, z, r, line, 0, a, f, e); }
  mote(x: number, y: number, z: number, r: number, a: number, f: ArrayLike<number>, own: number): void {
    this.seed = (own * 0.6180339) % 1; this.part = 0;
    this.put(r * this.px * this.near < 9 ? this.ballSmall : this.ballOf(r), x, y, Math.max(z, r), 0, r, r, r, 1, f[0], f[1], f[2], a, 0, this.next());
  }

  food(x: number, y: number, half: number, id: number, share: number): void {
    this.mode = Mode.FOOD; this.bias = 0; this.lead = 0; this.ex = x; this.ey = y; this.R = half; this.zb = 0; this.top = 0; this.k = 1; this.op = share; this.lw = 1; this.lookN = 0;
    this.seed = (id * 0.6180339) % 1; this.part = 0; this.hn = 0; this.hr = 0;
    this.hzT = half * (half < 24 ? 0.95 : half > 130 ? 0.55 : 0.95 - 0.4 * (half - 24) / 106); this.rolled = false;
    this.ox = x; this.oy = y; this.oz = 0; this.or = half; this.orz = 0; this.boxed = this.bare = false;
  }
  rollsTo(id: number, x: number, y: number, r: number, turn: number): void {
    const T = this.rolls, W = 13; let o = -1, old = 0;
    for (let i = 0; i < T.length; i += W) { if (T[i] === id && T[i + 12] > 0) { o = i; break; } if (T[i + 12] < T[old + 12]) old = i; }
    if (o < 0) { o = old; T.fill(0, o, o + W); T[o] = id; T[o + 1] = x; T[o + 2] = y; T[o + 3] = T[o + 7] = Math.cos(turn); T[o + 6] = Math.sin(turn); T[o + 4] = -T[o + 6]; T[o + 11] = 1; }
    T[o + 12] = ++this.rollTick;
    const dx = x - T[o + 1], dy = y - T[o + 2], d = Math.hypot(dx, dy); T[o + 1] = x; T[o + 2] = y;
    if (d > 1e-6 && d < 3 * r) {
      const ax = -dy / d, ay = dx / d, a = d / r, s = Math.sin(a), c = Math.cos(a), k = 1 - c;
      for (let i = o + 3; i < o + 6; i++) {
        const p = T[i], q = T[i + 3], u = T[i + 6];
        T[i] = (c + ax * ax * k) * p + ax * ay * k * q + ay * s * u; T[i + 3] = ax * ay * k * p + (c + ay * ay * k) * q - ax * s * u; T[i + 6] = -ay * s * p + ax * s * q + c * u;
      }
      let l = 1 / Math.hypot(T[o + 9], T[o + 10], T[o + 11]); T[o + 9] *= l; T[o + 10] *= l; T[o + 11] *= l;
      const e = T[o + 3] * T[o + 9] + T[o + 4] * T[o + 10] + T[o + 5] * T[o + 11]; T[o + 3] -= e * T[o + 9]; T[o + 4] -= e * T[o + 10]; T[o + 5] -= e * T[o + 11];
      l = 1 / Math.hypot(T[o + 3], T[o + 4], T[o + 5]); T[o + 3] *= l; T[o + 4] *= l; T[o + 5] *= l;
      T[o + 6] = T[o + 10] * T[o + 5] - T[o + 11] * T[o + 4]; T[o + 7] = T[o + 11] * T[o + 3] - T[o + 9] * T[o + 5]; T[o + 8] = T[o + 9] * T[o + 4] - T[o + 10] * T[o + 3];
    }
    const h = Math.max(-1, Math.min(1, T[o + 9]));
    this.rolled = true; this.rollB = Math.asin(h);
    if (Math.abs(h) < 0.999999) { this.rollA = Math.atan2(T[o + 10], T[o + 11]); this.rollC = Math.atan2(T[o + 6], T[o + 3]); } else { this.rollA = 0; this.rollC = Math.atan2(-T[o + 4], T[o + 7]); }
  }
  private rolls = new Float64Array(13 * 8); private rollTick = 0; private rolled = false; rollA = 0; rollB = 0; rollC = 0;
  rolling(s: ArrasSolid, x: number, y: number, half: number, r: number, g: number, b: number, flash: number): void {
    const shape = this.of(this.solidLayerBatchKey(s));
    if (shape.body === null || shape.body.gone) shape.body = this.rec(solidMesh(s));
    const c = s.circumradius > 0 ? s.circumradius : 1, R = half * c;
    this.put(shape.body, x, y, R * 0.86, 0, R, R, R, 1, r, g, b, 1, flash, this.next(), true, x / SOLID_TURN_UNITS, y / SOLID_TURN_UNITS);
  }

  round(x: number, y: number, half: number, z: number, scale: number, id: number, share: number, line: number): void {
    this.mode = Mode.ROUND; this.bias = 0; this.lead = LEAD * 45; this.ex = x; this.ey = y; this.R = half; this.k = scale; this.op = share; this.lw = line; this.lookN = 0;
    this.seed = (id * 0.6180339) % 1; this.part = 0; this.hn = 0; this.hr = 0;
    this.axis = z; this.zb = z - half * 0.42; this.hzT = z + half * 0.42; this.top = this.hzT;
  }

  nearerBy(by: number): void { this.lead += by; }

  rock(x: number, y: number, half: number, id: number): void {
    this.mode = Mode.ROCK; this.bias = 0; this.lead = 0; this.ex = x; this.ey = y; this.R = half; this.zb = 0; this.top = 0; this.k = 1; this.op = 1; this.lw = 1; this.lookN = 0;
    this.seed = (id * 0.6180339) % 1; this.part = 0; this.hn = 0; this.hr = 0;
    this.hzT = Math.min(half * 0.62, 29 + half * 0.3);
    this.solid(x, y, half, this.hzT);
  }
  noWalls(): void { this.boxN = 0; this.boxWasN = 0; this.solidN = 0; this.solidWasN = 0; this.nearN = 0; this.nearWasN = 0; }
  readonly live = new Float32Array(9); private liveC = new Float64Array(6); private cycles = false;
  cycling(a: ArrayLike<number> | null, b: ArrayLike<number> | null): void {
    this.cycles = a !== null;
    if (a !== null && b !== null) for (let i = 0; i < 3; i++) { this.live[i] = this.liveC[i] = a[i]; this.live[i + 3] = this.liveC[i + 3] = b[i]; this.live[i + 6] = this.ground[i]; }
  }
  walls(): void { this.free(); this.mode = Mode.WALL; }
  eyes(share: number, r: number, g: number, b: number, pieces: number): void {
    this.eyeN = Math.max(1, pieces);
    this.free(); this.mode = Mode.EYE; this.eyeK = 1 - share; this.eyeR = r; this.eyeG = g; this.eyeB = b; this.R = 1e9; this.hn = 0; this.part = 0; this.seed = 0;
  }
  eyeOn(r: number, g: number, b: number, a: number): void { const f = this.ground; this.eyeR = f[0] + (r - f[0]) * a; this.eyeG = f[1] + (g - f[1]) * a; this.eyeB = f[2] + (b - f[2]) * a; }
  private eyeN = 1; private eyeW = 1; private eyeK = 0; private eyeR = 0; private eyeG = 0; private eyeB = 0;
  loose(x: number, y: number, half: number, high: number, id: number, share: number): void {
    this.food(x, y, half, id, share);
    this.hzT = high;
  }
  panel(x: number, y: number, half: number, high: number, id: number, share: number, bare = false): void {
    this.loose(x, y, half, high, id, share);
    this.boxed = share > 0.999; this.bare = bare;
    if (share > 0.5 && !bare) this.solid(x, y, half, high);
  }
  private boxed = false; private bare = false;

  private last = 0; private hold = 0;
  private ord = 0;
  private next(): number {
    const p = ++this.part; this.ord = this.lead + this.seed * 0.3 + (p < 58 ? p * 0.0173 : 1 + (p - 58) * 0.004);
    if (this.hold > 0) { const h = this.hold; this.hold = 0; this.part--; return h; }
    return this.last = (this.seed + p * 0.0173) % 1 + 1e-4;
  }
  private nestNo = 0;

  pushGeomInstance(key: string, x: number, y: number, rot: number, sx: number, sy: number, r: number, g: number, b: number,
    dmg: number, _depth: number, aspect: number, alpha: number): void {
    const s = this.of(key);
    if (dmg >= 2) dmg -= 2;
    if (s.kind === Kind.BARREL) { this.barrel(x, y, rot, sx, sy, aspect, r, g, b, dmg, alpha); return; }
    if (s.kind === Kind.AURA) { this.aura(x, y, sx, r, g, b, alpha); return; }
    if (s.kind === Kind.NONE || !(sx > 0)) return;
    if (s.kind === Kind.RECT) {
      if (this.mode === Mode.WALL) this.wall(x, y, sx, sy, r, g, b, alpha);
      else this.put(this.block, x, y, this.zb, rot, sx / 2, sy / 2, this.hzT, 1, r, g, b, alpha, dmg, this.next());
      return;
    }
    if (this.mode === Mode.KNOB) { this.knobPart(s, x, y, rot, sx, r, g, b, dmg, alpha); return; }
    if (this.lookN > 0 && this.mode !== Mode.ROCK) { this.lookPart(s, x, y, rot, sx, r, g, b, dmg, alpha); return; }
    switch (this.mode) {
      case Mode.BODY: this.body(s, x, y, rot, sx, r, g, b, dmg, alpha); return;
      case Mode.AUTO: this.base(s, x, y, rot, sx, r, g, b, dmg, alpha); return;
      case Mode.ROUND: this.shot(s, x, y, rot, sx, r, g, b, dmg, alpha); return;
      case Mode.EYE: this.eye(s, x, y, rot, sx, r, g, b); return;
      case Mode.ROCK: this.stone(s, x, y, rot, sx, r, g, b, dmg, alpha); return;
      default: this.stack(s, x, y, rot, sx, r, g, b, dmg, alpha); return;
    }
  }

  private plate(s: Shape, x: number, y: number, rot: number, half: number, z0: number, zT: number,
    r: number, g: number, b: number, dmg: number, alpha: number): void {
    if (s.kind === Kind.LINE) { this.put(this.plank, x, y, z0, rot, half, 1.5, zT - z0, 1, r * 0.55, g * 0.55, b * 0.55, alpha, dmg, this.next()); return; }
    if (s.kind === Kind.SOLID && s.solid !== null) {
      if (s.body === null || s.body.gone) s.body = this.rec(solidMesh(s.solid));
      const R = half;
      this.put(s.body, x, y, Math.max(zT - R * 0.55, z0 + R * 0.4), rot, R, R, R, 1, r, g, b, alpha, dmg, this.next(), true, SOLID_STILL_X / SOLID_TURN_UNITS, SOLID_STILL_Y / SOLID_TURN_UNITS);
      return;
    }
    const m = s.kind === Kind.CROSS ? this.cross : s.kind === Kind.DISC ? (half * this.px * this.near < 12 ? this.puckSmall : half * this.px * this.near < FINE ? this.puck : this.puckFine) : this.slabOf(s);
    this.put(m, x, y, z0, rot, half, half, Math.max(zT - z0, 0.2), 1, r, g, b, alpha, dmg, this.next());
  }

  private drawn(s: Shape, x: number, y: number, rot: number, half: number, nth: number, r: number, g: number, b: number, dmg: number, alpha: number): void {
    if (s.kind === Kind.LINE || s.kind === Kind.SOLID) { this.plate(s, x, y, rot, half, this.oz - 0.1, this.top + 0.06 * half, r, g, b, dmg, alpha); return; }
    half *= this.hTop;
    if (half * this.px * this.near < 4) return;
    const w = this.lw; this.lw = w * 0.7;
    if (s.sheet === null || s.sheet.gone) s.sheet = this.rec(sheet(s.loop !== null ? s.loop : regular(64)));
    const round = this.orz > 0, up = this.bias;
    this.bias = up + (round ? 0.02 * this.or : 0) + 1.2 + 0.8 * Math.min(nth, 8);
    this.nestNo = 1 + nth % 3;
    if (round) this.put(s.sheet, x, y, this.oz, rot, half, half, this.orz, 1, r, g, b, alpha, dmg, this.next(), false, Math.min(0.99, half / this.or));
    else this.put(s.sheet, x, y, this.oz - half, rot, half, half, half, 1, r, g, b, alpha, dmg, this.next());
    this.bias = up; this.nestNo = 0; this.lw = w;
  }

  private roof(x: number, y: number, z: number, r: number, rz: number): void { this.ox = x; this.oy = y; this.oz = z; this.or = r; this.orz = rz; }

  private body(s: Shape, x: number, y: number, rot: number, half: number, r: number, g: number, b: number, dmg: number, alpha: number): void {
    const R = this.R;
    if (s.kind === Kind.CROSS && this.orz > 0) { this.badge(s, x, y, rot, half, this.oz, this.or, this.orz, r, g, b, dmg, alpha); return; }
    if (s.kind === Kind.CROSS) {
      const zT = this.top + 0.09 * Math.min(half, R);
      this.plate(s, x, y, rot, half, this.oz - 0.01 * R, zT, r, g, b, dmg, alpha);
      this.top = zT; this.hLast = half; this.roof(x, y, zT, half, 0);
      return;
    }
    if (this.hn > 0 && half < 0.97 * this.hLast) { this.hLast = half; this.drawn(s, x, y, rot, half, this.hNest++, r, g, b, dmg, alpha); return; }
    if (this.hn === 0) {
      this.hn = 1; this.hLast = half; this.hNest = 0; this.hTop = this.hk === 1 && s.kind === Kind.DISC ? 1 : flatOf(s);
      if (this.hk === 1 && s.kind === Kind.DISC) {
        const rz = this.hzT - this.axis;
        this.put(this.ballOf(half), x, y, this.axis, rot, half, half, rz, 1, r, g, b, alpha, dmg, this.next());
        this.top = this.hzT; this.roof(x, y, this.axis, half, rz); this.deck(null, x, y, half, 0, this.axis, rz);
        return;
      }
      if (!this.lid || !this.slit(s, x, y, rot, half, r, g, b, dmg, alpha)) this.plate(s, x, y, rot, half, this.hz0, this.hzT, r, g, b, dmg, alpha);
      this.top = this.hzT; this.roof(x, y, this.hzT, half, 0); this.deck(s, x, y, half, rot, this.hzT, 0);
      return;
    }
    this.hn++;
    this.hzT += 0.03 * Math.min(half, R);
    this.plate(s, x, y, rot, half, this.hz0, this.hzT, r, g, b, dmg, alpha);
    this.top = this.hzT; this.roof(x, y, this.hzT, half, 0); this.deck(s, x, y, half, rot, this.hzT, 0);
  }

  private slit(s: Shape, x: number, y: number, rot: number, half: number, r: number, g: number, b: number, dmg: number, alpha: number): boolean {
    if (s.loop === null || s.sides > 16) return false;
    const c = Math.cos(rot) / half, n = Math.sin(rot) / half, at = this.under3;
    let z = NONE, k = 0;
    for (let i = 0, o = 0; i < this.setN; i++, o += 5) {
      const q = this.sets, dx = q[o] - x, dy = q[o + 1] - y;
      if (q[o + 4] === 0 || Math.hypot(dx, dy) > 1.5 * half || q[o + 3] <= this.hz0) continue;
      at[k++] = dx * c + dy * n; at[k++] = dy * c - dx * n; at[k++] = q[o + 2] / half; z = Math.max(z, q[o + 3]);
    }
    if (k === 0) return false;
    const tall = this.hzT - this.hz0, share = Math.max(0.1, Math.min(0.86, (z + 0.03 * half - this.hz0) / tall));
    let of = null;
    for (let i = 0; i < this.lids.length && of === null; i++) {
      const l = this.lids[i];
      if (l.of !== s || l.wide.length * 3 !== k) continue;
      of = l;
      for (let j = 0; j < l.wide.length; j++) if (Math.abs(l.wide[j] - at[j * 3 + 2]) > 0.006) { of = null; break; }
    }
    if (of === null) {
      if (this.lids.length >= 64) for (const c0 of this.lids.shift()!.cuts) this.leave2(c0);
      of = { of: s, wide: [] as number[], off: false, cuts: [] }; for (let j = 2; j < k; j += 3) of.wide.push(at[j]);
      this.lids.push(of);
    }
    if (of.off) return false;
    let m = null;
    for (let i = 0; i < of.cuts.length && m === null; i++) {
      const l = of.cuts[i];
      if (Math.abs(l.share - share) > 0.02) continue;
      m = l;
      for (let j = 0; j < k; j++) if (Math.abs(l.at[j] - at[j]) > 0.006) { m = null; break; }
    }
    if (m === null && of.cuts.length >= 4) { of.off = true; for (const c0 of of.cuts) this.leave2(c0); of.cuts.length = 0; return false; }
    if (m === null || (m.low !== null && m.low.gone) || (m.high !== null && m.high.gone)) {
      const own = Array.from(at.subarray(0, k)), low = cutCorners(s.loop, own), fresh = m === null;
      if (m === null) m = { share, at: own, low: null as Rec | null, high: null as Rec | null };
      if (low !== null) { m.low = this.rec(slab(low, false, 0, share, 0, share)); m.high = this.rec(slab(s.loop, false, 0.1, Math.max(0.8, share + 0.08), share)); }
      if (fresh) of.cuts.push(m);
    }
    if (m.low === null || m.high === null) return false;
    this.put(m.low, x, y, this.hz0, rot, half, half, tall, 1, r, g, b, alpha, dmg, this.next());
    this.put(m.high, x, y, this.hz0, rot, half, half, tall, 1, r, g, b, alpha, dmg, this.next());
    return true;
  }

  private leave2(c: { low: Rec | null; high: Rec | null }): void { if (c.low !== null) this.leave.push(c.low); if (c.high !== null) this.leave.push(c.high); }

  private badge(s: Shape, x: number, y: number, rot: number, half: number, mid: number, rad: number, rz: number, r: number, g: number, b: number, dmg: number, alpha: number): void {
    half *= 0.8;
    const e = Math.min(0.98, half * 0.95 / rad), zT = mid + rz + Math.max(0.07 * half, 1.6 / this.px);
    this.plate(s, x, y, rot, half, mid + rz * Math.sqrt(1 - e * e) - 0.02 * half, zT, r, g, b, dmg, alpha);
    this.top = zT;
  }

  private base(s: Shape, x: number, y: number, rot: number, half: number, r: number, g: number, b: number, dmg: number, alpha: number): void {
    if (s.kind === Kind.CROSS) {
      const mid = this.axis;
      if (this.hs >= 3) this.plate(s, x, y, rot, half, this.hzT - 0.05 * this.hh, this.hzT + 0.08 * this.hh, r, g, b, dmg, alpha);
      else {
        if (half * this.px * this.near < 14) this.hold = this.ballId;
        this.badge(s, x, y, rot, half, mid, this.hh, this.hzT - mid, r, g, b, dmg, alpha);
        this.hold = 0;
      }
      return;
    }
    if (s.kind === Kind.DISC) {
      const rz = this.hzT - this.axis;
      half *= this.slim;
      if (this.neck > 0.6 * half) this.put(this.puck, x, y, this.axis - this.neck - 0.3 * half, rot, 0.62 * half, 0.62 * half, this.neck + 0.2 * half, 1, r, g, b, alpha, dmg, this.next());
      this.put(this.ballOf(half), x, y, this.axis, rot, half, half, rz, 1, r, g, b, alpha, dmg, this.ballId = this.next());
      this.roof(x, y, this.axis, half, rz);
      return;
    }
    this.plate(s, x, y, rot, half, this.hz0, this.hzT, r, g, b, dmg, alpha);
    this.roof(x, y, this.hzT, half, 0);
  }
  private ballId = 0;

  private ballInk = 0;
  private lookPart(s: Shape, x: number, y: number, rot: number, half: number, r: number, g: number, b: number, dmg: number, alpha: number): void {
    const R = this.R;
    if (this.lookZ < 0) {
      if (this.mode === Mode.FOOD) this.lookZ = 0;
      else if (this.mode === Mode.ROUND) this.lookZ = this.zb;
      else if (this.gAbove) this.lookZ = this.mode === Mode.BODY ? this.standsOn(x, y, Math.min(half, R)) : this.roofAt(x, y);
      else this.lookZ = this.hk === 0 || this.hk === 1 ? this.floor > this.zb ? this.floor : this.zb + 0.12 * R : this.floor;
    }
    const i = this.lookAt++, st = this.lookStep;
    if (this.mode === Mode.FOOD) {
      if (i === 0 && this.lookN === 2 && s.kind === Kind.DISC && half > 0.9 * this.lookU) {
        const rz = this.rolled ? half : half * 0.96;
        this.put(this.ballOf(half), x, y, rz * 0.86, rot, half, half, rz, 1, r, g, b, alpha, dmg, this.next());
        this.ballInk = 1 + Math.round(255 * Math.min(1, r)) + 256 * Math.round(255 * Math.min(1, g)) + 65536 * Math.round(255 * Math.min(1, b));
        this.top = rz * 1.86; this.roof(x, y, rz * 0.86, half, rz);
        return;
      }
      if (this.orz > 0) {
        const q = half / this.or;
        if ((s.wrap === null || s.wrap.gone) && s.loop !== null) { s.wrap = this.rec(wrap(s.loop, q)); s.wrapQ = q; }
        if (s.wrap !== null && Math.abs(s.wrapQ - q) < 0.01 && Math.abs(x - this.ox) + Math.abs(y - this.oy) < 0.05 * R) {
          const on = this.rolled; this.put(s.wrap, x, y, this.oz, on ? this.rollC : rot, this.or, this.or, this.orz, 1, r, g, b, alpha, dmg, this.next(), on, on ? this.rollA : 0, on ? this.rollB : 0, this.ballInk);
          return;
        }
        this.plate(s, x, y, rot, half, this.roofAt(x + half * 0.95, y), this.oz + this.orz + 0.02 * R + i * st, r, g, b, dmg, alpha);
        return;
      }
    }
    const first = this.mode === Mode.FOOD ? this.hzT : this.mode === Mode.ROUND ? this.hzT - this.zb : this.gAbove ? 0.1 * Math.min(R, half) : 0.4 * Math.min(R, Math.max(half, 0.4 * R));
    const zT = this.lookZ + first + i * st;
    this.plate(s, x, y, rot, half, i === 0 ? this.lookZ : this.lookZ + first * 0.5, zT, r, g, b, dmg, alpha);
    if (this.mode === Mode.BODY && zT > this.top) { if (this.gAbove) { this.top = zT; this.roof(x, y, zT, Math.max(half, this.or), 0); this.deck(s, x, y, half, rot, zT, 0); } else if (this.hk === 0) this.top = zT; }
  }

  private stack(s: Shape, x: number, y: number, rot: number, half: number, r: number, g: number, b: number, dmg: number, alpha: number): void {
    if (this.hn++ === 0) {
      this.hTop = s.kind === Kind.DISC ? 1 : this.boxed ? 0.97 : flatOf(s);
      if (this.boxed && s.sides === 4) { this.wall(this.ex, this.ey, 2 * this.R, 2 * this.R, r, g, b, alpha); this.top = this.hzT; this.roof(x, y, this.hzT, half, 0); return; }
      if (s.kind === Kind.DISC) {
        const rz = Math.min(half, this.hzT);
        this.put(this.ballOf(half), x, y, rz * 0.8, rot, half, half, rz, 1, r, g, b, alpha, dmg, this.next());
        this.top = rz * 1.8; this.roof(x, y, rz * 0.8, half, rz);
        return;
      }
      this.plate(s, x, y, rot, half, this.zb, this.hzT, r, g, b, dmg, alpha);
      this.top = this.hzT; this.roof(x, y, this.hzT, half, 0);
      return;
    }
    if (!this.bare) this.drawn(s, x, y, rot, half, this.hn - 2, r, g, b, dmg, alpha);
  }

  private shot(s: Shape, x: number, y: number, rot: number, half: number, r: number, g: number, b: number, dmg: number, alpha: number): void {
    if (this.hn++ === 0) {
      this.hTop = s.kind === Kind.DISC ? 1 : flatOf(s);
      if (s.kind === Kind.DISC) {
        this.put(half * this.px * this.near < 9 ? this.ballSmall : this.ballOf(half), x, y, this.axis, rot, half, half, half * 0.92, 1, r, g, b, alpha, dmg, this.next());
        this.top = this.axis + half * 0.92; this.roof(x, y, this.axis, half, half * 0.92);
        return;
      }
      this.plate(s, x, y, rot, half, this.zb, this.hzT, r, g, b, dmg, alpha);
      this.top = this.hzT; this.roof(x, y, this.hzT, half, 0);
      return;
    }
    this.drawn(s, x, y, rot, half, this.hn - 2, r, g, b, dmg, alpha);
  }

  private stone(s: Shape, x: number, y: number, rot: number, half: number, r: number, g: number, b: number, dmg: number, alpha: number): void {
    if (this.hn++ === 0) {
      if (alpha < 1) { const f = this.ground; r = f[0] + (r - f[0]) * alpha; g = f[1] + (g - f[1]) * alpha; b = f[2] + (b - f[2]) * alpha; alpha = 1; }
      this.put(this.rockOf(s), x, y, 0, rot, half, half, this.hzT, 1, r, g, b, alpha, dmg, this.next());
      this.top = this.hzT;
      return;
    }
    const zT = this.top + Math.max(0.3, 0.02 * this.R);
    this.plate(s, x, y, rot, half, this.hzT * 0.4, zT, r, g, b, dmg, alpha);
    this.top = zT;
  }

  private eye(s: Shape, x: number, y: number, rot: number, half: number, r: number, g: number, b: number): void {
    const k = this.eyeK, z = this.wallH + 0.15, nth = this.part % this.eyeN;
    r += (this.eyeR - r) * k; g += (this.eyeG - g) * k; b += (this.eyeB - b) * k;
    this.bias = 1.2 + 0.8 * Math.min(nth, 8);
    if (nth === 0) this.eyeW = half;
    if (s.kind === Kind.LINE || s.kind === Kind.SOLID) this.plate(s, x, y, rot, half, this.wallH - 0.5, z, r, g, b, 0, 1);
    else {
      if (s.sheet === null || s.sheet.gone) s.sheet = this.rec(sheet(s.loop !== null ? s.loop : regular(64)));
      this.nestNo = 1 + nth % 3; this.lw = 0.55;
      this.put(s.sheet, x, y, z - half, rot, half, half, half, 1, r, g, b, 1, 0, this.next(), false, -Math.min(1, half / this.eyeW));
      this.nestNo = 0; this.lw = 1;
    }
    this.bias = 0;
  }

  private aura(x: number, y: number, rad: number, r: number, g: number, b: number, alpha: number): void {
    this.mark(1, x, y, rad, rad, 0, r, g, b, alpha, 0, 0);
    this.mark(2, x, y, rad + 3, rad + 3, rad / (rad + 3), r * 0.6, g * 0.6, b * 0.6, alpha, 0, 0);
  }

  mark(kind: number, x: number, y: number, hw: number, hh: number, inner: number, r: number, g: number, b: number, a: number, z: number, hand: number): void {
    if (!(a > 0.003)) return;
    if (kind === 0) {
      const X = this.farX, Y = this.farY, x0 = Math.max(x - hw, this.cx - X), x1 = Math.min(x + hw, this.cx + X), y0 = Math.max(y - hh, this.cy - Y), y1 = Math.min(y + hh, this.cy + Y);
      if (!(x1 > x0) || !(y1 > y0)) return;
      x = (x0 + x1) / 2; y = (y0 + y1) / 2; hw = (x1 - x0) / 2; hh = (y1 - y0) / 2;
    }
    let d = this.dec;
    if ((this.decN + 1) * DECAL > d.length) { d = new Float32Array(this.dec.length * 2); d.set(this.dec); this.dec = d; }
    const o = this.decN++ * DECAL;
    d[o] = x - this.cx; d[o + 1] = y - this.cy; d[o + 2] = hw; d[o + 3] = hh;
    d[o + 4] = kind; d[o + 5] = inner; d[o + 6] = z; d[o + 7] = hand;
    d[o + 8] = r; d[o + 9] = g; d[o + 10] = b; d[o + 11] = a;
  }

  readonly ground = new Float64Array(3);
  private wall(x: number, y: number, w: number, h: number, r: number, g: number, b: number, a: number): void {
    const L = this.liveC, k = !this.cycles ? 0 : r === L[0] && g === L[1] && b === L[2] ? -1 : r === L[3] && g === L[4] && b === L[5] ? -2 : 0;
    if (k < 0) { r = k; g = a; b = 0; a = 1; }
    else if (a < 1) { const f = this.ground; r = f[0] + (r - f[0]) * a; g = f[1] + (g - f[1]) * a; b = f[2] + (b - f[2]) * a; a = 1; }
    let q = this.boxes[this.boxN];
    if (q === undefined) { q = { x0: 0, y0: 0, x1: 0, y1: 0, r: 0, g: 0, b: 0, a: 1 }; this.boxes.push(q); }
    this.boxN++;
    w += 3; h += 3;
    q.x0 = x - w / 2; q.x1 = x + w / 2; q.y0 = y - h / 2; q.y1 = y + h / 2; q.r = r; q.g = g; q.b = b; q.a = a;
  }

  parts: readonly Turret[] | null = null; private partsWas: readonly Turret[] | null = null;
  private headWide = 1;
  private squareOf(t: Turret): boolean {
    this.headWide = 1;
    if (boxed(t)) return true;
    const l = this.parts;
    if (t.turretType !== 'decorative' || l === null) return false;
    const c = Math.cos(t.angle), s = Math.sin(t.angle), L = lengthOf(t), w = t.width * 0.0192 * Math.max(0.04, Math.abs(t.aspect));
    let is = false;
    for (let i = 0; i < l.length; i++) {
      const q = l[i];
      if (q === t || q.turretType !== 'regular' || !boxed(q) || Math.cos(q.angle) * c + Math.sin(q.angle) * s < 0.995) continue;
      const dx = q.xOffset - t.xOffset, dy = q.yOffset - t.yOffset, on = dx * c + dy * s, wq = q.width * 0.0192;
      if (Math.abs(dy * c - dx * s) > 0.3 * w || on < -0.1 || on + lengthOf(q) < L - 0.02 || wq < 0.45 * w || wq > 2.2 * w) continue;
      is = true; if (on <= L + 0.12) this.headWide = Math.max(this.headWide, Math.max(1, Math.abs(q.aspect)) * wq / (t.width * 0.0192));
    }
    return is;
  }
  private lipped(t: Turret): boolean {
    let q = this.guns.get(t); const of = t.length * 1.37 + t.width * 0.77 + t.xOffset * 3.1 + t.yOffset * 1.7 + (this.parts === null ? 0 : this.parts.length);
    if (q === undefined) { q = gunRec(); this.guns.set(t, q); }
    if (q.lipOf !== of) { q.lipOf = of; q.lip = this.propped(t); }
    return q.lip;
  }
  private over(x: number, y: number, c: number, s: number, len: number, half: number, z: number, high: number, taper: number, low: number, mine: boolean, room: number): number {
    const L = this.bl, W = this.ov, step = Math.min(1.1, 0.04 * this.R), ball = this.hs < 3, corner = ball ? 1 : Math.cos(Math.PI / Math.floor(this.hs)), full = half * Math.max(1, taper), h = high * Math.max(low, taper);
    const most = Math.min(room, mine ? 0.9 * h : 0.4 * full), dv = mine ? 0.33 : 0.25, V = mine ? 0.99 : 0.5;
    let n = 0, all = 0;
    for (let a = 0.06; a < 1; a += 0.11) for (let v = -V; v <= V + 0.01; v += dv) {
      const w = half * (1 + (taper - 1) * a) * v, px = x + c * len * a - s * w - this.hx, py = y + s * len * a + c * w - this.hy;
      if (!this.inside(px, py, ball, corner)) all++;
    }
    if (all === 0) return 0;
    for (let i = this.bn > KEPT ? this.bn - KEPT : 0; i < this.bn && n < W.length - 2; i++) {
      const k = i % KEPT, o = k * 10, box = this.bq[k] === 1, same = L[o + 2] * c + L[o + 3] * s, dx = x - L[o], dy = y - L[o + 1], on = dx * L[o + 2] + dy * L[o + 3], side = Math.abs(dy * L[o + 2] - dx * L[o + 3]), wide = L[o + 5] * Math.max(1, L[o + 9]);
      if (!mine && same > 0.995 && side + full < wide + 0.02 * this.R && (!box || on + len > L[o + 4] + 0.02 * this.R)) continue;
      if (!mine && !box && same > 0.995 && side < 0.08 * Math.min(half, L[o + 5]) && half * Math.min(1, taper) > wide) continue;
      let lo = 1e9, hi = -1e9, m = 0;
      for (let a = mine ? -0.03 : 0.06; a < (mine ? 1.045 : 1); a += mine ? 0.107 : 0.11) for (let v = -V; v <= V + 0.01; v += dv) {
        const w = half * (1 + (taper - 1) * a) * v, px = x + c * len * a - s * w, py = y + s * len * a + c * w, q = this.skin(px, py, L[o], L[o + 1], L[o + 2], L[o + 3], L[o + 4], mine && box ? 1.085 * L[o + 5] : L[o + 5], L[o + 7], L[o + 8], L[o + 9], box, this.blow[k]);
        if (q <= NONE || this.inside(px - this.hx, py - this.hy, ball, corner)) continue;
        const d = (mine ? z + high * (low + (taper - low) * a) : this.skin(px, py, x, y, c, s, len, half, z, high, taper, mine, low)) - q;
        m++; if (d < lo) lo = d; if (d > hi) hi = d;
      }
      if (m === 0 || lo >= step) continue;
      const big = m > 0.2 * all;
      if (!mine && !big) continue;
      if (step - lo > most && (big || step + hi > most)) continue;
      if (!big && lo < -3 * step && hi > 3 * step) continue;
      W[n++] = lo; W[n++] = big ? 1e9 : hi;
    }
    let up = 0, down = 0;
    for (let i = 0, tries = 0; i < n && tries < 40; i += 2) if (W[i] + up < step - 1e-3 * this.R && W[i + 1] + up > 1e-3 * this.R - step) { up = step - W[i]; i = -2; tries++; }
    if (!mine || up <= step * 1.01) return Math.min(up, most);
    for (let i = 0, tries = 0; i < n && tries < 40; i += 2) if (W[i] + down < step - 1e-3 * this.R && W[i + 1] + down > 1e-3 * this.R - step) { if (W[i + 1] > 1e8) return Math.min(up, most); down = -step - W[i + 1]; i = -2; tries++; }
    return -down < up && -down < 0.3 * h ? down : Math.min(up, most);
  }
  private readonly pt = [0, 0];
  private readonly patterns = new Map<string, Rec>();
  private bn2 = new Uint8Array(KEPT);
  private drawnOn(t: Turret, x: number, y: number, c: number, s: number, len: number, half: number, taper: number, r: number, g: number, b: number, dmg: number, alpha: number): boolean {
    const S = this.bs, L = this.bl, first = this.bn > KEPT ? this.bn - KEPT : 0;
    let q = this.guns.get(t);
    if (q === undefined) { q = gunRec(); this.guns.set(t, q); }
    const is = t.length * 1.37 + t.width * 0.77 + t.xOffset * 3.1 + t.yOffset * 1.7 + t.angle * 0.9 + t.aspect * 0.31 + (this.parts === null ? 0 : this.parts.length) + this.hs * 0.01 + 0.5 * this.hr / this.R + this.bn * 0.07;
    let lost = false; if (q.pats !== null) for (let i = 0; i < q.pats.length; i++) if (q.pats[i].gone) lost = true;
    if (lost || !(Math.abs(q.patOf - is) < 0.002)) {
      q.patOf = is; q.pats = null; q.patAt.length = 0;
      const ball = this.hs < 3, corner = ball ? 1 : Math.cos(Math.PI / Math.floor(this.hs)), line = 0.055 * this.R;
      let all = 0, held = 0, on = 0, foot = false, odd = 0;
      for (let i = first; i < this.bn; i++) {
        const k = i % KEPT, o = k * 7, C = L[k * 10 + 2], Z = L[k * 10 + 3], dx = x - S[o], dy = y - S[o + 1];
        if (C * c + Z * s < 0.995 || Math.abs(dy * C - dx * Z) > 0.05 * half || dx * C + dy * Z > 0.5 * S[o + 2]) continue;
        if (S[o + 3] / 2 * Math.min(1, S[o + 4]) >= 0.98 * half * Math.max(1, taper)) { foot = false; break; }
        foot = true;
      }
      for (let a = 0; a < 1.01; a += 0.1) for (let v = -1; v < 1.01; v += 0.2) {
        const w = half * (1 + (taper - 1) * a) * v, px = x + c * len * a - s * w, py = y + s * len * a + c * w;
        if (this.inside(px - this.hx, py - this.hy, ball, corner)) continue;
        all++;
        for (let i = first; i < this.bn; i++) if (this.across(i % KEPT, px, py, line)) { held++; if (Math.abs(this.pt[1]) < 1) on++; break; }
        if (foot) { let same = false; for (let i = first; i < this.bn && !same; i++) { const o = (i % KEPT) * 10; same = Math.abs(L[o + 2] * c + L[o + 3] * s) > 0.995 && this.across(i % KEPT, px, py, line); } if (!same) odd++; }
      }
      if (odd === 0 && all > 0 && held === all && on > 0.7 * all) {
        q.pats = [];
        for (let i = first; i < this.bn; i++) {
          const k = i % KEPT, o = k * 7;
          let some = false;
          for (let a = 0.05; a < 1 && !some; a += 0.1) for (let v = -0.9; v < 1 && !some; v += 0.2) {
            const w = half * (1 + (taper - 1) * a) * v, px = x + c * len * a - s * w, py = y + s * len * a + c * w;
            some = !this.inside(px - this.hx, py - this.hy, ball, corner) && this.across(k, px, py, 0);
          }
          if (!some) continue;
          const C = L[k * 10 + 2], Z = L[k * 10 + 3], wide = S[o + 3] / 2, long = S[o + 2], quad: number[] = [];
          const from = ((S[o] - L[k * 10]) * C + (S[o + 1] - L[k * 10 + 1]) * Z) / L[k * 10 + 4], by = long / L[k * 10 + 4];
          const corner4 = (a: number, side: number): void => { const w = half * (1 + (taper - 1) * a) * side, dx = x + c * len * a - s * w - S[o], dy = y + s * len * a + c * w - S[o + 1]; quad.push((dx * C + dy * Z) / long, (dy * C - dx * Z) / wide); };
          const goes = (side: number): number => {
            if (!this.inside(x - s * half * side - this.hx, y + c * half * side - this.hy, ball, corner)) return 2;
            let lo = 0, hi = 1;
            for (let n = 0; n < 24; n++) { const a = (lo + hi) / 2, w = half * (1 + (taper - 1) * a) * side; if (this.inside(x + c * len * a - s * w - this.hx, y + s * len * a + c * w - this.hy, ball, corner)) lo = a; else hi = a; }
            return lo;
          };
          const g0 = C * c + Z * s > 0.9 ? goes(-1) : 2, g1 = g0 < 2 ? goes(1) : 2, root = Math.min(0, -from / by);
          if (g0 < 2 && g1 < 2) {
            corner4(g0, -1); corner4(1, -1); corner4(1, 1); corner4(g1, 1);
            const run = (i: number): void => { quad.push(root, quad[i + 1] / (1 + (S[o + 4] - 1) * quad[i]) * (1 + (S[o + 4] - 1) * root)); };
            run(6); run(0);
          } else { corner4(0, -1); corner4(1, -1); corner4(1, 1); corner4(0, 1); }
          const sq = this.bq[k] === 1;
          let key = (sq ? 'box ' : 'tube ') + S[o + 4].toFixed(3) + ' ' + from.toFixed(3) + ' ' + by.toFixed(3);
          for (let e = 0; e < quad.length; e++) key += ' ' + quad[e].toFixed(3);
          let m = this.patterns.get(key);
          if (m === undefined || m.gone) { m = this.rec(pattern(quad, S[o + 4], sq, from, by)); m.key = key; this.patterns.set(key, m); }
          q.pats.push(m); q.patAt.push(this.bn - i);
        }
      }
    }
    if (q.pats === null) return false;
    let last = -1;
    for (let i = 0; i < q.pats.length; i++) {
      const k = (this.bn - q.patAt[i]) % KEPT, host = this.bm[k], n = this.bi[k], o = k * 10;
      last = k;
      if (host === null || L[o + 5] * this.px * this.near < 4) continue;
      const op = alpha * this.op, thin = !(op >= 0.996), m = q.pats[i], to = (thin ? m.tn : m.n) * STRIDE, d = this.room(m, thin), from = n < 0 ? host.t : host.a, f = (n < 0 ? -1 - n : n) * STRIDE, no = this.bn2[k]++, up = 1.0008 + 0.0006 * Math.min(5, no);
      for (let e = 0; e < STRIDE; e++) d[to + e] = from[f + e];
      if (this.bq[k] === 0) d[to + 5] *= up;
      d[to + 6] *= up; d[to + 8] = r; d[to + 9] = g; d[to + 10] = b; d[to + 11] = thin ? op : 1; d[to + 12] = dmg; d[to + 14] = this.next(); d[to + 15] = 1 + no % 3 + (this.shut ? SHUT : 0); if (this.shut) m.odd = true; d[to + 16] = 0; d[to + 17] += 0.012 * (1 + no);
    }
    if (last >= 0) {
      const o = last * 10, mouth = L[o + 5] * L[o + 9], same = L[o + 2] * c + L[o + 3] * s > 0.995, far = (L[o] - x) * c + (L[o + 1] - y) * s + L[o + 4];
      q.same = null; q.mx = this.ex; q.my = this.ey; q.wide = this.widest; q.tank = this.tankAt; this.gunList[this.gunN++] = q; q.frame = this.frame;
      const pull = this.pull;
      q.x = x + pull * c; q.y = y + pull * s; q.c = c; q.s = s; q.z = L[o + 7] + this.tip * ((q.x - this.hx) * c + (q.y - this.hy) * s); q.tip = this.tip; q.len = len; q.half = half; q.high = Math.min(half, L[o + 8] * Math.max(this.blow[last], L[o + 9])); q.taper = taper; q.open = t.turretType !== 'decorative'; q.hid = false; q.up = 0;
      q.mouth = same ? Math.max(len, far) : len; q.inner = same && far > len ? mouth : 0;
      if (q.open && this.bd[last] === 1 && this.bm[last] !== null && same) this.deepen(last, 0, true);
    }
    return true;
  }
  private across(k: number, px: number, py: number, line: number): boolean {
    const S = this.bs, L = this.bl, o = k * 7, C = L[k * 10 + 2], Z = L[k * 10 + 3], dx = px - S[o], dy = py - S[o + 1], on = dx * C + dy * Z, w = S[o + 3] / 2 * (1 + (S[o + 4] - 1) * Math.max(0, Math.min(1, on / S[o + 2]))), v = dy * C - dx * Z;
    this.pt[0] = on / S[o + 2]; this.pt[1] = v / w;
    return on > -line && on < S[o + 2] + line && Math.abs(v) < w + line;
  }
  private readonly ov = new Float64Array(KEPT * 2 + 2);
  private inside(px: number, py: number, ball: boolean, corner: number): boolean {
    const r2 = px * px + py * py;
    if (ball) return r2 < this.hr * this.hr;
    if (r2 > this.hr * this.hr) return false;
    if (r2 < this.hr * this.hr * corner * corner) return true;
    const turn = TAU / Math.floor(this.hs), a = Math.atan2(py, px) - this.ht;
    return Math.sqrt(r2) * Math.cos(a - Math.floor(a / turn) * turn - turn / 2) < this.hr * corner;
  }
  private propped(t: Turret | null): boolean {
    const l = this.parts;
    if (t === null || l === null) return false;
    const c = Math.cos(t.angle), s = Math.sin(t.angle), w = t.width * 0.0192;
    let n = 0;
    for (let v = -0.8; v < 0.9; v += 0.4) for (let i = 0; i < l.length; i++) {
      const q = l[i];
      if (q === t || q.turretType === 'auto' || q.look !== undefined) continue;
      const C = Math.cos(q.angle), S = Math.sin(q.angle), dx = t.xOffset - s * v * w - q.xOffset, dy = t.yOffset + c * v * w - q.yOffset, on = dx * C + dy * S, len = lengthOf(q);
      if (on < 0.05 || on > len + 0.03 || Math.abs(dy * C - dx * S) > q.width * 0.0192 * (1 + (Math.abs(q.aspect) - 1) * Math.min(1, on / len)) + 0.004) continue;
      n++; break;
    }
    return n >= 3;
  }
  private barrel(x: number, y: number, rot: number, len: number, wid: number, aspect: number, r: number, g: number, b: number, dmg: number, alpha: number): void {
    if (len < 0) { rot += Math.PI; len = -len; }
    if (!(len > 0) || !(wid > 0)) return;
    const pull = this.gT !== null ? this.pull : 0;
    if (pull !== 0) { x -= pull * Math.cos(rot); y -= pull * Math.sin(rot); }
    const E = 0.0013 * this.R + 1e-4;
    let taper = Math.max(0.04, Math.abs(aspect));
    let wide = Math.max(1, taper);
    const t = this.gT, box = t !== null && this.squareOf(t), head = t !== null ? this.headWide : 1;
    const x0 = x, y0 = y, len0 = len, wid0 = wid, hue = r + g * 7 + b * 49 + (box ? 100 : 0) + (this.gAbove ? 200 : 0) + alpha * 1000;
    if (this.bn > 0 && this.twin(t, x, y, Math.cos(rot), Math.sin(rot), len, wid, taper, hue, E, pull)) return;
    if (!this.gAbove && this.hs >= 3 && wid > 1.2 * len && t !== null && t.turretType === 'decorative' && this.mode === Mode.BODY && this.spikes(x, y, Math.cos(rot), Math.sin(rot), len, wid / 2, taper, r, g, b, dmg, alpha)) return;
    if (this.bn > 0 && !this.gAbove && t !== null && this.mode !== Mode.FREE && this.drawnOn(t, x, y, Math.cos(rot), Math.sin(rot), len, wid / 2, taper, r, g, b, dmg, alpha)) return;
    const taper0 = taper;
    if (!this.gAbove && this.hr > 0) {
      const in0 = (this.hs >= 3 ? this.hr * Math.cos(Math.PI / Math.floor(this.hs)) : this.hr) * 0.9, dx = this.hx - x, dy = this.hy - y;
      if (dx * dx + dy * dy < in0 * in0 * 1.283) {
        const c = Math.cos(rot), s = Math.sin(rot), side = Math.abs(dy * c - dx * s) + wid / 2, cut = dx * c + dy * s - Math.sqrt(Math.max(0, in0 * in0 - side * side));
        if (cut > 0 && cut < 0.6 * len - E) { x += c * cut; y += s * cut; wid *= 1 + (taper - 1) * cut / len; aspect = taper = taper / (1 + (taper - 1) * cut / len); len -= cut; }
      }
    }
    let half = wid / 2;
    const above = this.gAbove && this.gT !== null, ball = !above && this.hs < 3 && this.hk === 1 && this.mode === Mode.BODY;
    if (ball && half * wide > 0.7 * this.hr) {
      const mouth = this.slimmer(half * taper);
      half = this.slimmer(half); taper = mouth / half; wide = Math.max(1, taper);
    }
    const lip = box && !above && taper > 1 && len < 1.8 * half && this.lipped(t!);
    const flare = box ? 1 + LIP_UP * (Math.max(lip ? taper : 1, head) - 1) : wide;
    let high = Math.min(half, Math.max(0.04 * this.R, (this.hi - this.lo) * 0.485)), z: number;
    if (above) { high = Math.min(half, 0.5 * this.R); z = (this.mode === Mode.BODY ? this.under(x, y, rot, len) : this.roofAt(x, y)) + high * 0.86; }
    else {
      z = Math.min(this.hi - high, Math.max(this.axis, this.lo + high * flare));
      if (high * flare > z - this.lo + E) high = Math.max(0.05 * half, Math.max((z - this.lo) / flare, Math.min(high, (z - this.zb) * 0.96 / flare) * (this.mode === Mode.AUTO ? 0 : 1)));
      if (ball && half * BALL_H > high) { high = half * BALL_H; z = Math.max(this.axis, this.zb + 0.8 * high * flare); }
    }
    const most = above ? Infinity : this.hs >= 3 || (this.mode === Mode.BODY && this.hk !== 1) ? this.hzT - 0.01 * this.hh : this.hi + 0.1 * this.hh;
    const c = Math.cos(rot), s = Math.sin(rot), L = this.bl;
    const high0 = high;
    let grow = 1, inner = 0, innerW = 0, tied = false, back = -1, rests = false;
    for (let i = this.bn > KEPT ? this.bn - KEPT : 0; i < this.bn; i++) {
      const o = (i % KEPT) * 10, dx = x - L[o], dy = y - L[o + 1];
      if (L[o + 2] * c + L[o + 3] * s < 0.995) continue;
      const side = Math.abs(dx * -L[o + 3] + dy * L[o + 2]), on = dx * L[o + 2] + dy * L[o + 3];
      if (this.bq[i % KEPT] === 1 && !box && !above && t !== null && t.turretType === 'decorative' && half * Math.min(1, 0.5 + 0.5 * taper) < 0.75 * L[o + 5] && (side + half < L[o + 5] + E || (side + wid0 / 2 < this.bs[(i % KEPT) * 7 + 3] / 2 + E && Math.abs((x0 - this.bs[(i % KEPT) * 7]) * c + (y0 - this.bs[(i % KEPT) * 7 + 1]) * s) < 0.1 * len0)) && on > -0.6 * L[o + 4] - E && on < L[o + 4] - E && on + len < 1.6 * L[o + 4] + E) {
        const rise = L[o + 8] * Math.max(0, L[o + 9] - this.blow[i % KEPT]);
        if (side + half > L[o + 5] + E) half = Math.max(0.5 * half, Math.min(half, L[o + 5] * (1 + (L[o + 9] - 1) * Math.max(0, Math.min(1, (on + len / 2) / L[o + 4]))) - side));
        high = Math.min(1.4 * half, Math.max(high, 0.8 * rise)); z = L[o + 7] + L[o + 8] * this.blow[i % KEPT] + rise - 0.35 * high; tied = true; back = i; rests = on > -E && side > 1.5 * half;
        if (on + len > L[o + 4] + E) z = Math.max(z, L[o + 7] + L[o + 8] * this.blow[i % KEPT] + rise + 0.95 * high * Math.min(1, taper));
        continue;
      }
      if (this.bq[i % KEPT] === 0 && !box && !above && t !== null && t.turretType === 'decorative' && side > 0.3 * half) {
        const S = this.bs, p = (i % KEPT) * 7, on0 = (x0 - S[p]) * c + (y0 - S[p + 1]) * s, wide0 = S[p + 3] / 2 * Math.min(1, S[p + 4]);
        if (on0 > -E && on0 + len0 < S[p + 2] + E && side + wid0 / 2 * Math.max(1, taper0) < wide0 + E && wid0 < 1.1 * wide0) {
          const at = Math.max(0, Math.min(1, (on + len / 2) / L[o + 4])), k = 1 + (L[o + 9] - 1) * at, over = L[o + 5] * k, u = Math.min(0.94, side / over);
          half = Math.min(half, 1.02 * (over - side) / Math.max(1, taper)); high = 0.62 * half;
          z = L[o + 7] + L[o + 8] * (this.blow[i % KEPT] + (L[o + 9] - this.blow[i % KEPT]) * at) * Math.sqrt(1 - u * u) - 0.3 * high; tied = true; back = i; rests = true;
          continue;
        }
      }
      if (side < 0.05 * half + E && Math.abs(half - L[o + 5]) < 0.04 * half + E) { grow = Math.max(grow, 1.04 * L[o + 5] / half); tied = true; if (box && this.bq[i % KEPT] === 1) { z = L[o + 7]; high = L[o + 8]; } continue; }
      if (side < 0.08 * half + E && on < L[o + 4] + E && on + len > E && !above && !(half < L[o + 5] && on + len <= L[o + 4] + 0.5 + E)) {
        z = L[o + 7]; tied = true;
        if (half > L[o + 5]) { inner = Math.max(inner, L[o + 8] * Math.max(1, L[o + 9])); innerW = Math.max(innerW, L[o + 5]); }
        if (taper === 1 && L[o + 9] === 1) high = half > L[o + 5] ? Math.max(high, L[o + 8] * 1.04) : Math.min(high, L[o + 8] * 0.96);
        else high = Math.min(half * L[o + 8] / L[o + 5], 1.2 * Math.max(high, L[o + 8]));
        continue;
      }
      if (side + half > L[o + 5] * 1.02 + E || on + len > L[o + 4] + 0.5 + E || on < -0.6 * L[o + 4] - E) continue;
      const z1 = L[o + 6] - high * 0.5;
      if (z1 > z) z = Math.max(z, Math.min(z1, most - high));
    }
    if (grow > 1) {
      for (let i = this.bn > KEPT ? this.bn - KEPT : 0, from = i, tries = 0; i < this.bn; i++) {
        const o = (i % KEPT) * 10;
        if (L[o + 2] * c + L[o + 3] * s < 0.995 || Math.abs((x - L[o]) * -L[o + 3] + (y - L[o + 1]) * L[o + 2]) > 0.05 * half + E || Math.abs(half * grow - L[o + 5]) > 0.02 * half) continue;
        grow = 1.04 * L[o + 5] / half; if (++tries > 8) break;
        i = from - 1;
      }
      half *= grow; high *= grow;
    }
    const square = box && !above && back < 0;
    if (square) high = Math.min(high0, this.hs >= 3 ? Math.max(0.3 * high0, most - z - 0.07 * this.hh) : Infinity);
    if (ball) { if (half > 0.96 * this.hr && half < 1.045 * this.hr) high = Math.max(high, 1.045 * (this.hzT - this.axis)); }
    else if (!above && this.hs < 3 && this.hk === 1 && half > 0.9 * this.hr) high = Math.min(high, Math.max(0.62 * (this.hzT - z), 1.03 * inner));
    if (!above && this.hs >= 3 && z + high > most + E) high = Math.max(0.05 * half, (most - z) * (0.92 + 0.08 * Math.min(1, half / this.hh)));
    let hid = false; const whole = Math.min(half, high);
    if (!above && this.hr > 0 && this.mode !== Mode.FREE) {
      const dx = x - this.hx, dy = y - this.hy, on = dx * c + dy * s, off = Math.abs(dy * c - dx * s), rim = this.hs >= 3 ? this.hr * Math.cos(Math.PI / Math.floor(this.hs)) : this.hr, m = off + half * taper;
      hid = (on + len) * (on + len) + m * m < rim * rim;
      if (this.hs < 3 && (ball || this.mode === Mode.AUTO)) {
        const tall = this.hzT - this.axis;
        if (hid) {
          const side = box ? m : off, far = Math.max(on + len, -on), e = (far * far + side * side) / (rim * rim), top = tall * Math.sqrt(Math.max(0, (box ? 0.9 : 1) - e)) - (box ? 0 : 0.04 * rim);
          z = this.axis; high = Math.min(high, Math.max(0.05 * half, top / Math.max(1, taper)));
        } else {
          const up = Math.min(0.95, (Math.abs(z - this.axis) + high) / tall), w = off + half;
          const room = box ? 1 - up * up - w * w / (rim * rim) : 1 - Math.max(up * up, w * w / (rim * rim)), back = on - rim * 0.96 * Math.sqrt(Math.max(0, room));
          if (back > E && on > 0 && !rests && (on < 0.9 * rim + E || (!inner && !this.propped(t)))) {
            const d = Math.min(back, on), was = half * taper, root = Math.max(0.5, Math.min(1, 1.05 * innerW / half), 1 - (taper - 1) * d / len);
            x -= c * d; y -= s * d; len += d;
            if (taper > 1) { half *= root; high *= root; taper = was / half; }
          }
          const at = Math.max(0, (x - this.hx) * c + (y - this.hy) * s) / rim, wd = off / rim;
          if (at < 0.9002 && this.out(at, wd, (z - this.axis) / tall, half / rim, high / tall, box) > 1) {
            const tube = ball && half >= 0.5 * this.hr - E, low = Math.max((tube ? BALL_H : 0.6) * half, 1.05 * inner), thin = Math.max(tube ? 0.94 : 0.86,
              1.05 * innerW / half, taper < 0.95 ? taper / 0.9 : 0);
            for (let i = 0; i < 12 && high > low; i++) {
              high = Math.max(low, 0.94 * high);
              if (!tied) z = Math.min(z, Math.max(this.axis, this.lo + high * wide));
              if (this.out(at, wd, (z - this.axis) / tall, half / rim, high / tall, box) <= 1) break;
            }
            let k = 1;
            while (k > thin && this.out(at, wd, (z - this.axis) / tall, k * half / rim, k * high / tall, box) > 1) k *= 0.97;
            if (k < 1) { half *= k; high = Math.max(high * k, Math.min(high, 1.05 * inner)); taper /= k; wide = Math.max(1, taper); }
          }
        }
      }
    }
    let low = 1;
    if (square && !hid) { const top = high * (lip ? flare : 1); low = high * taper / top; high = top / taper; }
    let asked = NaN, rec: GunRec | null = null, up2 = 0;
    if (!hid && !above && back < 0) {
      let q: GunRec | undefined, up: number;
      if (this.bn === 0) this.laid = 0;
      const R = this.hr > 0 ? this.hr : this.R, is = this.laid + (half + 0.31 * len + 1.7 * z + 0.6 * high) / R + taper + (box ? 5 : 0) + (t === null ? 0 : 0.7 * t.angle + 0.013 * (t.xOffset + 1.9 * t.yOffset));
      if (t !== null) { q = this.guns.get(t); if (q === undefined) { q = gunRec(); this.guns.set(t, q); } }
      if (q !== undefined && Math.abs(q.of - is) < 0.004) { up = q.off * R; asked = q.low; up2 = q.over * R; }
      else {
        up = square ? 0 : this.apart(x, y, c, s, len, half, z, high, taper, box, tied, this.hs >= 3 ? most - z - high : Infinity);
        up2 = this.over(x, y, c, s, len, half, z + (tied ? 0 : up), tied ? high + up : high, taper, low, box, this.hs >= 3 ? most - z - high * Math.max(low, taper) : Infinity);
        if (q !== undefined) { q.of = is; q.off = up / R; q.over = up2 / R; rec = q; }
      }
      this.laid = (this.laid * 1.37 + is) % 64;
      if (up !== 0) { if (tied) high = Math.max(0.3 * half, Math.min(Math.max(high, box ? 1.3 * half : half), high + (box ? 1 : 1.15) * up)); else z += up; }
      if (up2 !== 0) { if (box) { const v = high * low + up2; high += up2 / taper; low = v / high; } else z += up2; }
    }
    if (tied && !above && !hid && !square) for (let i = this.bn > KEPT ? this.bn - KEPT : 0; i < this.bn; i++) {
      const k = i % KEPT, o = k * 10, dx = x - L[o], dy = y - L[o + 1], on = dx * L[o + 2] + dy * L[o + 3], end = on + len;
      if ((this.bq[k] === 1) !== box || L[o + 2] * c + L[o + 3] * s < 0.995 || Math.abs(dy * L[o + 2] - dx * L[o + 3]) > 0.05 * half + E || Math.abs(end - L[o + 4]) < 0.05 * half || Math.min(end, L[o + 4]) - Math.max(0, on) < 0.1 * half) continue;
      const mine = end < L[o + 4], at = mine ? end / L[o + 4] : (L[o + 4] - on) / len, w = mine ? L[o + 5] * (1 + (L[o + 9] - 1) * at) : half * (1 + (taper - 1) * at), h = mine ? L[o + 8] * (1 + (L[o + 9] - 1) * at) : high * (1 + (taper - 1) * at);
      const gap = Math.min(STEP, 0.08 * w), out = (mine ? half * taper : L[o + 5] * L[o + 9]) - w, up = (mine ? high * taper : L[o + 8] * L[o + 9]) - h;
      if (box) {
        const step = up + (mine ? z - L[o + 7] : L[o + 7] - z);
        if (out < -0.5 * gap || step < -0.5 * gap || step >= gap) continue;
        if (mine) high += (gap - step) / taper; else high *= 1 - (gap - step) / h;
        continue;
      }
      if (out < -0.5 * gap || up < -0.5 * gap || Math.min(out, up) >= gap) continue;
      const more = gap - Math.min(out, up);
      if (mine) { taper += more / Math.min(half, high); wide = Math.max(1, taper); } else { half *= 1 - more / w; high *= 1 - more / w; }
    }
    if (!above && !hid && this.hs < 3 && this.hr > 0 && (ball || this.mode === Mode.AUTO)) {
      const R = this.hr, dx = x - this.hx, dy = y - this.hy, on = Math.abs(dx * c + dy * s) / R, off = Math.abs(dy * c - dx * s) / R, tall = this.hzT - this.axis, up = Math.abs(z - this.axis) / tall, w = off + half / R;
      if (on < 0.9 && on * on + w * w < 0.96) {
        const least = low * (!box ? ROOT_LEAST : w > 0.85 && off > 0.2 ? SMALL_LEAST : BOX_LEAST), most = box && w < 0.9 ? 0.96 : 0;
        while (low > least && this.out(on, off, up, half / R, high * low / tall, box) > (most || (low > 0.8 ? 1 : 1.04))) low -= 0.02;
        if (!square && low <= SMALL_LEAST && half < 0.3 * R) low = 1;
      }
      if (low < 1 && tied && !square) {
        const root = high * low; let m = high * taper;
        for (let i = this.bn > KEPT ? this.bn - KEPT : 0; i < this.bn; i++) {
          const k = i % KEPT, o = k * 10, at = ((x + c * len - L[o]) * L[o + 2] + (y + s * len - L[o + 1]) * L[o + 3]) / L[o + 4], h = L[o + 7] - z + L[o + 8] * (this.blow[k] + (L[o + 9] - this.blow[k]) * at), gap = 0.07 * Math.min(half, L[o + 5]);
          if (L[o + 2] * c + L[o + 3] * s < 0.995 || at < -1e-6 || at > 1.000001 || Math.abs((x - L[o]) * -L[o + 3] + (y - L[o + 1]) * L[o + 2]) > 0.08 * half + E || m < h - gap || m >= h + gap - E) continue;
          m = h + gap;
        }
        high = m / taper; low = root / high;
      }
    }
    if (!above && !hid && this.hs >= 3 && this.hr > 0 && taper < 0.98 && !square) { low = asked === asked ? asked : this.beneath(x, y, c, s, len, half, z, high, taper, box); if (rec !== null) rec.low = low; }
    for (let i = this.bn > KEPT ? this.bn - KEPT : 0; low < 1 && i < this.bn; i++) {
      const k = i % KEPT, o = k * 10, l = this.blow[k], dx = x - L[o], dy = y - L[o + 1], a = (dx * L[o + 2] + dy * L[o + 3]) / L[o + 4], b = a + len / L[o + 4];
      if ((square && this.bq[k] !== 1) || L[o + 2] * c + L[o + 3] * s < 0.995 || a > 0.5 || b < 0.05 || Math.abs(dy * L[o + 2] - dx * L[o + 3]) > Math.abs(half - L[o + 5]) + 0.05 * half + E || Math.abs(z - L[o + 7]) > 0.1 * high) continue;
      const end = Math.min(1, b), to = Math.max(0, a), h = L[o + 8], mineAt = z + high * (low + (taper - low) * (end - a) / (b - a)), mine0 = z + high * (low + (taper - low) * (to - a) / (b - a)), gap = 0.04 * Math.min(half, L[o + 5]);
      if (mineAt < L[o + 7] + h * (l + (L[o + 9] - l) * end) || mine0 - gap >= L[o + 7] + h * (l + (L[o + 9] - l) * to)) continue;
      const want = ((mine0 - gap - L[o + 7]) / h - L[o + 9] * to) / (1 - to);
      if (want < l) this.lean(k, Math.max(ROOT_LEAST * 0.7, want));
    }
    if (box && t !== null && !above && !hid && this.hs < 3 && (this.hk === 1 || this.mode === Mode.AUTO) && this.hr > 0) {
      const q = this.guns.get(t)!;
      if (rec !== null) {
        q.walls = null;
        for (let i = this.bn > KEPT ? this.bn - KEPT : 0; i < this.bn; i++) if (this.bq[i % KEPT] === 1 && this.bg[i % KEPT] !== null) this.meet(i % KEPT, q, x, y, c, s, len, half, z, high, taper, low);
      }
      const W = q.walls;
      if (W !== null) for (let i = 0; i < W.length; i += 4) {
        const a = this.ht + W[i], C = Math.cos(a), Z = Math.sin(a), R = this.hr;
        this.put(this.boxLid, this.hx + C * 0.7 * R, this.hy + Z * 0.7 * R, this.axis + W[i + 2] * R, a, 0.32 * R, W[i + 1] * R, W[i + 3] * R, 1, r, g, b, alpha, dmg, this.next());
      }
    }
    if (!box && !above && !hid && this.hr > 0) this.lower(x, y, c, s, len, half, z, high, taper, low);
    { const S = this.bs, o = (this.bn % KEPT) * 7; S[o] = x0; S[o + 1] = y0; S[o + 2] = len0; S[o + 3] = wid0; S[o + 4] = taper0; S[o + 5] = hue; S[o + 6] = this.mode; }
    this.bn2[this.bn % KEPT] = 0;
    const o = (this.bn++ % KEPT) * 10; this.blow[(this.bn - 1) % KEPT] = low;
    if (this.setZ > NONE) this.setZ = Math.max(this.setZ, z + high * Math.max(low, taper));
    L[o] = x; L[o + 1] = y; L[o + 2] = c; L[o + 3] = s; L[o + 4] = len; L[o + 5] = half; L[o + 6] = z + high * (square ? Math.max(low, taper) : 1); L[o + 7] = z; L[o + 8] = high; L[o + 9] = taper;
    this.bk[(this.bn - 1) % KEPT] = this.mode === Mode.BODY && this.deckN < DECKS ? this.deckN : -1;
    this.deck(null, x, y, half, rot, z, high, len, taper, low);

    let open = true;
    this.bq[(this.bn - 1) % KEPT] = box ? 1 : 0;
    this.bg[(this.bn - 1) % KEPT] = null;
    if (t !== null) {
      open = t.turretType !== 'decorative' || (this.deco && !this.gAbove);
      let q = this.guns.get(t);
      if (q === undefined) { q = gunRec(); this.guns.set(t, q); }
      q.same = null;
      q.mx = this.ex; q.my = this.ey; q.wide = this.widest;
      q.tank = this.tankAt; this.gunList[this.gunN++] = q;
      q.frame = this.frame; q.x = x + pull * c; q.y = y + pull * s; q.c = c; q.s = s; q.z = z + this.tip * ((q.x - this.hx) * c + (q.y - this.hy) * s); q.tip = this.tip; q.len = len; q.half = half; q.high = high; q.taper = taper; q.open = open; q.mouth = len; q.inner = 0; q.hid = hid; q.up = 0;
      if (hid) {
        const dx = this.hx - x, dy = this.hy - y, off = dy * c - dx * s;
        q.high = whole; q.mouth = Math.max(len, dx * c + dy * s + Math.sqrt(Math.max(0, this.hr * this.hr - off * off)));
      }
      if (this.deco && !this.gAbove) for (let i = this.tankAt; i < this.gunN; i++) {
        const g = this.gunList[i];
        if (g.hid && (g.x - this.hx) * (g.x - this.hx) + (g.y - this.hy) * (g.y - this.hy) < this.hh * this.hh) { g.up = z + this.tip * ((g.x - this.hx) * c + (g.y - this.hy) * s); g.upHigh = Math.min(half, high) * Math.min(1, taper); }
      }
      this.bg[(this.bn - 1) % KEPT] = q;
    }
    let deep = 0;
    if (!above && this.hr > 0) {
      const dx = this.hx - x, dy = this.hy - y, side = Math.max(0, Math.abs(dy * c - dx * s) - 0.8 * half * Math.max(1, taper));
      if (side < this.hr) deep = dx * c + dy * s + Math.sqrt(this.hr * this.hr - side * side) - pull;
    }
    deep = Math.max(deep, len - DEEP * half * taper);
    if (this.mode === Mode.AUTO) deep = Math.max(deep, 0.9 * len);
    const me = (this.bn - 1) % KEPT, mouth = half * taper;
    let cross = false, thru = false;
    const T = this.tl, mine = (this.tn++ % HOLES) * 10, full = half * wide, tall = (square ? high * Math.max(low, taper) : high * wide) * this.duck, at = z + this.tip * ((x - this.hx) * c + (y - this.hy) * s + len) + (square ? this.roofUp : 0);
    for (let i = this.tn > HOLES ? HOLES : this.tn - 1, q = 0; q < i; q++) {
      const w = q * 10;
      if (w === mine || Math.abs(at - T[w + 7]) >= tall + T[w + 8]) continue;
      const level = Math.abs(at - T[w + 7]) < 0.6 * Math.min(tall, T[w + 8]);
      if (this.showsIn(x, y, c, s, len, mouth, T[w], T[w + 1], T[w + 2], T[w + 3], T[w + 4], T[w + 5])) cross = true;
      if (level && this.comesOut(x, y, c, s, len, mouth, T[w], T[w + 1], T[w + 2], T[w + 3], T[w + 4])) thru = true;
      if (level && T[w + 9] === 0 && this.comesOut(T[w], T[w + 1], T[w + 2], T[w + 3], T[w + 4], T[w + 6], x, y, c, s, len)) { T[w + 9] = 1; this.blacken(this.tm[q], this.ti[q], true, true); }
      if (this.showsIn(T[w], T[w + 1], T[w + 2], T[w + 3], T[w + 4], T[w + 6], x, y, c, s, len, full)) this.blacken(this.tm[q], this.ti[q], T[w + 9] === 1);
    }
    T[mine] = x; T[mine + 1] = y; T[mine + 2] = c; T[mine + 3] = s; T[mine + 4] = len; T[mine + 5] = full; T[mine + 6] = mouth; T[mine + 7] = at; T[mine + 8] = tall; T[mine + 9] = thru ? 1 : 0;
    for (let i = this.bn > KEPT ? this.bn - KEPT : 0; i < this.bn - 1; i++) {
      const k = i % KEPT, p = k * 10, old = this.bm[k];
      if (old === null) continue;
      const same = L[p + 2] * c + L[p + 3] * s;
      const dx = x - L[p], dy = y - L[p + 1], side = Math.abs(dy * L[p + 2] - dx * L[p + 3]), on = dx * L[p + 2] + dy * L[p + 3];
      if (same < 0.995 || i === back) continue;
      const ends = L[p + 4] - on, gap = ends - len, was = L[p + 5] * L[p + 9];
      if (side < 0.3 * half + E) {
        const mine = this.bg[me], its = this.bg[k];
        if (gap > 0.02 * half + E && was < mouth - E && mine !== null && ends > mine.mouth + E) { mine.mouth = ends; mine.inner = was; }
        else if (gap < -0.02 * half - E && mouth < was - E && its !== null && on + len > its.mouth + E) { its.mouth = on + len; its.inner = mouth; }
      }
      if (gap < -0.02 * half - E) { if (ends > E && side < 0.8 * mouth - E) { deep = Math.max(deep, ends, ends + this.bp[k] - pull); if (!open && this.bd[k] === 0) open = true; } }
      else if (gap > 0.02 * half + E) { if (on + len > E && side < 0.8 * was - E) this.deepen(k, (on + len + 0.03 * half + Math.max(0, pull - this.bp[k])) / L[p + 4], open); }
      else if (side < 0.3 * half + E) {
        if (this.bd[k] === 0) open = true;
        deep = Math.max(deep, ends); len += 0.05 * half; L[me * 10 + 4] = len;
      }
    }
    const small = half * wide * this.px * this.near < 7, fine = half * wide * this.px * this.near > FINE;
    const m = box ? (open ? this.box : this.boxLid) : open ? (small ? this.tubeSmall : fine ? this.tubeFine : this.tubeBig) : small ? this.lidSmall : fine ? this.lidFine : this.lidBig;
    const thin = !(alpha * this.op >= 0.996), n = thin ? m.tn : m.n;
    let id = this.next();
    const spot = half * this.px * this.near < 5; if (spot && this.bn > 1 && this.tiny > 0) id = this.tiny; else this.tiny = spot ? id : 0;
    let cut = 0, w = 1, h = 1;
    if (pull < 0 && !above && this.hr > 0) {
      const in0 = (this.hs >= 3 ? this.hr * Math.cos(Math.PI / Math.floor(this.hs)) : this.hr) * 0.9, dx = this.hx - x, dy = this.hy - y, side = Math.abs(dy * c - dx * s) + half;
      if (dx * dx + dy * dy < in0 * in0 * 1.283) cut = Math.max(0, Math.min(-pull, 0.6 * len, dx * c + dy * s - pull - Math.sqrt(Math.max(0, in0 * in0 - side * side))));
      if (cut > 0) { w = 1 + (taper - 1) * cut / len; h = 1 + (taper / low - 1) * cut / len; }
    }
    this.bp[me] = pull;
    const up = this.tip, aim = up > 0 ? Math.atan(up) : 0, X = x + (pull + cut) * c, Y = y + (pull + cut) * s;
    this.look3 = aim;
    this.put(m, X, Y, (square ? z + this.roofUp : z) + (up > 0 ? up * ((X - this.hx) * c + (Y - this.hy) * s) : 0), rot, up > 0 ? (len - cut) / Math.cos(aim) : len - cut, half * w, high * low * h * this.duck, taper / w, r, g, b, alpha, dmg, id, false, cross ? (thru ? THRU : MOUTH) : darkAt((deep + 0.05 * half - cut) / (len - cut)), 0, w / (low * h));
    this.look3 = 0;
    this.bm[me] = (thin ? m.tn : m.n) > n ? m : null; this.bi[me] = thin ? -1 - n : n; this.bd[me] = open ? 0 : 1;
    if (this.mode === Mode.AUTO && this.setZ > NONE) this.up(x, y, c, s, len, half * wide, high * wide, z + up * ((x - this.hx) * c + (y - this.hy) * s), up);
    this.bt[me] = mine / 10; this.tm[mine / 10] = this.bm[me]; this.ti[mine / 10] = this.bi[me];
  }
  private meet(k: number, q: GunRec, x: number, y: number, c: number, s: number, len: number, half: number, z: number, high: number, taper: number, low: number): void {
    const L = this.bl, o = k * 10, R = this.hr, X = x - this.hx, Y = y - this.hy, U = L[o] - this.hx, V = L[o + 1] - this.hy, side = (c * L[o + 3] - s * L[o + 2]) > 0 ? 1 : -1;
    const top = Math.min(z + high * Math.min(low, taper), L[o + 7] + L[o + 8] * Math.min(this.blow[k], L[o + 9])) - this.axis, up = Math.min(0.95, Math.max(0, top / (this.hzT - this.axis))), r1 = R * Math.sqrt(1 - up * up);
    const a = this.edge(X, Y, c, s, len, half, taper, side, 1.02 * R), gap = this.turned(a, this.edge(U, V, L[o + 2], L[o + 3], L[o + 4], L[o + 5], L[o + 9], -side, 1.02 * R), side);
    if (!(gap > 0 && gap < 0.5) || this.turned(this.edge(X, Y, c, s, len, half, taper, side, r1), this.edge(U, V, L[o + 2], L[o + 3], L[o + 4], L[o + 5], L[o + 9], -side, r1), side) >= 0.03) return;
    const roof = top / R - 0.02, foot = Math.max(z - high * Math.max(low, taper), L[o + 7] - L[o + 8] * Math.max(this.blow[k], L[o + 9])) - this.axis;
    if (q.walls === null) q.walls = [];
    q.walls.push(a + side * gap / 2 - this.ht, 1.02 * Math.sin(gap / 2) + 0.03, (roof + foot / R) / 2, (roof - foot / R) / 2);
  }
  private turned(a: number, b: number, side: number): number { const d = (b - a) * side; return d > Math.PI ? d - TAU : d < -Math.PI ? d + TAU : d; }
  private edge(X: number, Y: number, c: number, s: number, len: number, half: number, taper: number, side: number, r: number): number {
    const x0 = X - s * half * side, y0 = Y + c * half * side, dx = c * len - s * half * (taper - 1) * side, dy = s * len + c * half * (taper - 1) * side;
    const a = dx * dx + dy * dy, b = x0 * dx + y0 * dy, e = b * b - a * (x0 * x0 + y0 * y0 - r * r), u = e > 0 ? (Math.sqrt(e) - b) / a : NaN;
    return u > 0 && u < 1 ? Math.atan2(y0 + dy * u, x0 + dx * u) : NaN;
  }
  private readonly sp = new Float64Array(8);
  private spikes(x: number, y: number, c: number, s: number, len: number, half: number, taper: number, r: number, g: number, b: number, dmg: number, alpha: number): boolean {
    const P = this.sp, n = Math.floor(this.hs), turn = TAU / n, rim = this.hr * Math.cos(turn / 2), w1 = half * taper;
    for (let i = 0; i < 4; i++) { const u = i === 1 || i === 2 ? len : 0, v = i === 0 ? half : i === 1 ? w1 : i === 2 ? -w1 : -half; P[2 * i] = x + c * u - s * v - this.hx; P[2 * i + 1] = y + s * u + c * v - this.hy; }
    let tips = 0;
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, h = (i + 3) % 4, px = P[2 * i], py = P[2 * i + 1];
      if (pass === 0 && this.past((px + P[2 * j]) / 2, (py + P[2 * j + 1]) / 2, n, turn, rim) > 0.03 * this.hr) return false;
      if (this.past(px, py, n, turn, rim) < 0.03 * this.hr) continue;
      const a = this.enters(px, py, P[2 * j], P[2 * j + 1], n, turn, rim), e = this.enters(px, py, P[2 * h], P[2 * h + 1], n, turn, rim);
      if (a >= 0.5 || e >= 0.5) return false;
      if (pass === 0) { tips++; continue; }
      const ax = (P[2 * j] - px) * a, ay = (P[2 * j + 1] - py) * a, ex = (P[2 * h] - px) * e, ey = (P[2 * h + 1] - py) * e;
      let dx = -(ax + ex), dy = -(ay + ey); const l = Math.hypot(dx, dy); if (!(l > 0)) continue; dx /= l; dy /= l;
      const far = 1.15 * Math.max(-(ax * dx + ay * dy), -(ex * dx + ey * dy)), wide = Math.abs(ax * dy - ay * dx) + Math.abs(ex * dy - ey * dx), root = wide / l * far, high = Math.min(root, 0.8 * (this.hi - this.lo) / 2);
      const fine = root * this.px * this.near;
      this.put(fine < 7 ? this.lidSmall : fine > FINE ? this.lidFine : this.lidBig, this.hx + px - dx * far, this.hy + py - dy * far, Math.max(this.lo + high, Math.min(this.hi - high, this.axis)), Math.atan2(dy, dx), far, root, high, 0.04, r, g, b, alpha, dmg, this.next());
    }
    return tips > 0;
  }
  private past(x: number, y: number, n: number, turn: number, rim: number): number {
    let m = -1e9;
    for (let i = 0; i < n; i++) { const a = this.ht + turn * (i + 0.5); m = Math.max(m, x * Math.cos(a) + y * Math.sin(a) - rim); }
    return m;
  }
  private enters(x: number, y: number, X: number, Y: number, n: number, turn: number, rim: number): number {
    let at = 0, out = 1;
    for (let i = 0; i < n; i++) {
      const a = this.ht + turn * (i + 0.5), c = Math.cos(a), s = Math.sin(a), p = x * c + y * s - rim, q = X * c + Y * s - rim;
      if (p > 0) { if (q >= 0) return 1; at = Math.max(at, p / (p - q)); } else if (q > 0) out = Math.min(out, p / (p - q));
    }
    return at < out ? at : 1;
  }
  private twin(t: Turret | null, x: number, y: number, c: number, s: number, len: number, wid: number, taper: number, hue: number, E: number, pull: number): boolean {
    const S = this.bs, L = this.bl;
    for (let i = this.bn > KEPT ? this.bn - KEPT : 0; i < this.bn; i++) {
      const k = i % KEPT, o = k * 7, p = k * 10;
      if (S[o + 5] !== hue || S[o + 6] !== this.mode || L[p + 2] * c + L[p + 3] * s < 0.99999) continue;
      if (Math.abs(S[o + 2] - len) > E || Math.abs(S[o + 3] - wid) > E || Math.abs(S[o + 4] - taper) > 1e-3) continue;
      const dx = x - S[o], dy = y - S[o + 1], on = dx * c + dy * s;
      if (Math.abs(dy * c - dx * s) > E || Math.abs(on) > 0.4 * len - E) continue;
      if (this.bd[k] === 1 && (t === null || t.turretType !== 'decorative')) continue;
      const q = this.bg[k], far = on + pull - this.bp[k];
      if (on > 0) { S[o] = x; S[o + 1] = y; L[p + 4] += on; this.tl[this.bt[k] * 10 + 4] += on; }
      if (far > 0) {
        if (q !== null) { if (q.inner === 0) q.mouth += far; q.len += far; }
        const m = this.bm[k], n = this.bi[k];
        if (m !== null) (n < 0 ? m.t : m.a)[(n < 0 ? -1 - n : n) * STRIDE + 4] += far * this.k;
      }
      this.bp[k] += Math.max(0, far) - Math.max(0, on);
      if (t !== null && q !== null) {
        let mine = this.guns.get(t);
        if (mine === undefined) { mine = gunRec(); this.guns.set(t, mine); }
        mine.frame = q.frame; mine.same = q;
      }
      return true;
    }
    return false;
  }
  private beneath(x: number, y: number, c: number, s: number, len: number, half: number, z: number, high: number, taper: number, box: boolean): number {
    const turn = TAU / Math.floor(this.hs), rim = this.hr * Math.cos(turn / 2), tall = this.hzT - this.hz0, X = x - this.hx, Y = y - this.hy, hair = 0.045 * this.hr;
    let low = 1;
    for (let v = -0.9; v < 0.95; v += 0.3) {
      let gone = false;
      const bow = box ? 1 : Math.sqrt(1 - v * v);
      for (let u = 1; u > -0.01; u -= 0.1) {
        const w = half * (1 + (taper - 1) * u) * v, px = X + c * len * u - s * w, py = Y + s * len * u + c * w, a = Math.atan2(py, px) - this.ht, deep = rim - Math.hypot(px, py) * Math.cos(a - Math.floor(a / turn) * turn - turn / 2);
        if (deep <= 0) continue;
        const room = this.hz0 + tall * Math.min(1, 0.8 + 2 * deep / this.hh) - z - hair;
        if (high * (1 + (taper - 1) * u) * bow <= room) { gone = true; continue; }
        if (!gone && deep < 0.12 * this.hh) continue;
        low = Math.min(low, u > 0.95 ? 1 : (room / (high * bow) - taper * u) / (1 - u));
      }
    }
    return Math.max(0.35, low);
  }
  private lower(x: number, y: number, c: number, s: number, len: number, half: number, z: number, high: number, taper: number, low: number): void {
    const L = this.bl;
    for (let i = this.bn > KEPT ? this.bn - KEPT : 0; i < this.bn; i++) {
      const k = i % KEPT, o = k * 10, m = this.bm[k];
      if (this.bq[k] !== 1 || m === null) continue;
      let most = Infinity, tops = 0;
      for (let e = 0; e < 6 && most > 0; e++) {
        const at = e < 2 ? 0.02 : e < 4 ? 0.5 : 0.98, w = L[o + 5] * (1 + (L[o + 9] - 1) * at) * (e % 2 === 0 ? 1 : -1), X = L[o] + L[o + 2] * L[o + 4] * at - L[o + 3] * w, Y = L[o + 1] + L[o + 3] * L[o + 4] * at + L[o + 2] * w;
        if ((X - this.hx) * (X - this.hx) + (Y - this.hy) * (Y - this.hy) < 0.9 * this.hr * this.hr) continue;
        const dx = X - x, dy = Y - y, on = (dx * c + dy * s) / len, u = Math.abs(dy * c - dx * s) / (half * (1 + (taper - 1) * on));
        if (on < 0 || on > 1 || u > 0.95) { most = 0; break; }
        const my = L[o + 8] * (this.blow[k] + (L[o + 9] - this.blow[k]) * at), room = z + 0.95 * high * (low + (taper - low) * on) * Math.sqrt(1 - u * u) - L[o + 7];
        most = Math.min(most, room / my); tops++;
      }
      if (tops === 0 || !(most > 0.05) || most >= 1) continue;
      const n = this.bi[k];
      (n < 0 ? m.t : m.a)[(n < 0 ? -1 - n : n) * STRIDE + 6] *= most; L[o + 8] *= most; L[o + 6] = Math.min(L[o + 6], L[o + 7] + L[o + 8]);
    }
  }
  private lean(k: number, low: number): void {
    this.blow[k] = low; if (this.bk[k] >= 0) this.deckLow[this.bk[k]] = low;
    const m = this.bm[k], i = this.bi[k];
    if (m === null) return;
    const d = i < 0 ? m.t : m.a, o = (i < 0 ? -1 - i : i) * STRIDE;
    d[o + 6] = this.bl[k * 10 + 8] * low; d[o + 18] = 1 / low;
  }
  private out(on: number, off: number, up: number, half: number, high: number, box: boolean): number {
    let m = 0;
    for (let i = 0, n = box ? 2 : 6; i < n; i++) {
      const u = off + half * (box ? 1 : RING_C[i]), v = up + high * (box ? 1 - 2 * i : RING_S[i]);
      m = Math.max(m, u * u + v * v);
    }
    return (m + on * on) * 1.04;
  }
  private skin(px: number, py: number, x: number, y: number, c: number, s: number, len: number, half: number, z: number, high: number, taper: number, box: boolean, low = 1): number {
    const dx = px - x, dy = py - y, on = dx * c + dy * s;
    if (on < -1e-6 * len || on > 1.000001 * len) return NONE;
    const k = 1 + (taper - 1) * on / len, u = (dy * c - dx * s) / (half * k);
    return u > 0.950001 || u < -0.950001 ? NONE : z + high * (low === 1 ? k : low + (taper - low) * on / len) * (box ? 1 : Math.sqrt(1 - u * u));
  }
  private apart(x: number, y: number, c: number, s: number, len: number, half: number, z: number, high: number, taper: number, mine: boolean, tied: boolean, room: number): number {
    const L = this.bl, ball = this.hs < 3 && this.hr > 0, tall = this.hzT - this.axis, full = half * Math.max(1, taper), x1 = x + c * len / 2, y1 = y + s * len / 2;
    let up = 0, dir = 0;
    for (let pass = 0; pass < 3; pass++) {
      let moved = false;
      for (let i = this.bn > KEPT ? this.bn - KEPT : 0; i < this.bn; i++) {
        const k = i % KEPT, o = k * 10, box = this.bq[k] === 1, flat = box && mine, wide = L[o + 5] * Math.max(1, L[o + 9]), same = L[o + 2] * c + L[o + 3] * s;
        if (same < 0.9 && !flat) continue;
        const n = flat ? Math.min(full, wide) : Math.min(half, L[o + 5]), need = flat ? Math.max(0.025 * n, Math.min(0.7, 0.12 * n)) : 0.07 * n, slope = !flat && half < 0.5 * L[o + 5];
        if (!flat && !slope && Math.abs(z + up + high - L[o + 6]) > 0.45 * half) continue;
        if (z + up + high * Math.min(1, taper) > L[o + 7] + L[o + 8] * Math.max(1, L[o + 9]) + need || (flat && z + up + high * Math.max(1, taper) < L[o + 7] + L[o + 8] * Math.min(this.blow[k], L[o + 9]) - need)) continue;
        const X = x1 - L[o] - L[o + 2] * L[o + 4] / 2, Y = y1 - L[o + 1] - L[o + 3] * L[o + 4] / 2, turn = Math.sqrt(Math.max(0, 1 - same * same)), way = Math.abs(same);
        if (Math.abs(X * L[o + 2] + Y * L[o + 3]) > L[o + 4] / 2 + len / 2 * way + full * turn || Math.abs(Y * L[o + 2] - X * L[o + 3]) > wide + len / 2 * turn + full * way) continue;
        let lo = 1e9, hi = -1e9, near = 0;
        for (let a = 0.06; a < 1; a += 0.11) for (let v = flat ? -0.93 : slope ? -0.8 : -0.7; v < 0.95; v += flat ? 0.31 : slope ? 0.2 : 0.35) {
          const w = half * (1 + (taper - 1) * a) * v, px = x + c * len * a - s * w, py = y + s * len * a + c * w;
          const p = this.skin(px, py, x, y, c, s, len, half, z + up, high, taper, mine), q = this.skin(px, py, L[o], L[o + 1], L[o + 2], L[o + 3], L[o + 4], L[o + 5], L[o + 7], L[o + 8], L[o + 9], box, this.blow[k]);
          if (p <= NONE || q <= NONE) continue;
          if (ball) { const d = ((px - this.hx) * (px - this.hx) + (py - this.hy) * (py - this.hy)) / (this.hr * this.hr); if (d < 1 && this.axis + tall * Math.sqrt(1 - d) > Math.max(p, q)) continue; }
          const d = p - q;
          if (d < lo) lo = d;
          if (d > hi) hi = d;
          if (d < need && d > -need) near++;
        }
        if (near < 2 || lo > 0.6 * need || hi < -0.6 * need) continue;
        const a = need - lo, b = need + hi, most = 0.32 * half;
        if (flat) {
          const cross = hi - lo >= 2 * need;
          if (cross && tied && taper > 1.5 && high * (taper - 1) > 0.1 * len) continue;
          if (cross && (dir < 0 || lo < (tied && same > 0.995 ? -0.5 * need : -0.15 * half) || up + a > room)) continue;
          if (cross || (dir >= 0 && a <= 1.5 * b && up + a <= room)) { up += a; dir = 1; } else { up -= b; dir = -1; }
          moved = true;
          continue;
        }
        if (Math.min(a, b) > most) continue;
        up += a <= 1.5 * b && a <= most ? a : -b; moved = true;
      }
      if (!moved) break;
    }
    return up;
  }
  private bp = new Float64Array(KEPT);
  private laid = 0;
  private tl = new Float64Array(HOLES * 10); private tm: (Rec | null)[] = new Array(HOLES).fill(null); private ti = new Int32Array(HOLES); private tn = 0; private bt = new Int32Array(KEPT);
  private blacken(m: Rec | null, i: number, thru: boolean, only = false): void {
    if (m === null) return;
    const d = i < 0 ? m.t : m.a, o = (i < 0 ? -1 - i : i) * STRIDE + 16;
    if (!only || d[o] > THRU) d[o] = thru ? THRU : MOUTH;
  }
  private comesOut(x: number, y: number, c: number, s: number, len: number, m: number, X: number, Y: number, C: number, S: number, L: number): boolean {
    const on = (X - x) * c + (Y - y) * s;
    return c * C + s * S > 0.995 && Math.abs((Y - y) * c - (X - x) * s) < 0.3 * m && on < len + 0.1 * m && on + L > len + 0.12 * m;
  }
  private showsIn(x: number, y: number, c: number, s: number, len: number, m: number, X: number, Y: number, C: number, S: number, L: number, W: number): boolean {
    const e = Math.min(len, DEEP * m) / 2, f = HOLE * m, l = L / 2, dx = X + C * l - x - c * (len - e), dy = Y + S * l - y - s * (len - e), a = Math.abs(c * C + s * S), b = Math.abs(c * S - s * C);
    return Math.abs(dx * c + dy * s) < e + l * a + W * b && Math.abs(dy * c - dx * s) < f + l * b + W * a && Math.abs(dx * C + dy * S) < l + e * a + f * b && Math.abs(dy * C - dx * S) < W + e * b + f * a;
  }
  private slimmer(half: number): number { const from = 0.7 * this.hr; return half > from ? from + (half - from) * 0.4 : half; }
  private deepen(k: number, at: number, gun: boolean): void {
    let m = this.bm[k]!, i = this.bi[k];
    const thin = i < 0;
    if (thin) i = -1 - i;
    if (gun && this.bd[k] === 1) {
      const to = m === this.boxLid ? this.box : m === this.lidSmall ? this.tubeSmall : m === this.lidFine ? this.tubeFine : this.tubeBig;
      const from = thin ? m.t : m.a, o = i * STRIDE, at1 = thin ? to.tn : to.n, d = this.room(to, thin);
      for (let q = 0; q < STRIDE; q++) d[at1 * STRIDE + q] = from[o + q];
      from[o + 4] = from[o + 5] = from[o + 6] = 1e-6;
      this.bm[k] = m = to; this.bi[k] = thin ? -1 - at1 : at1; this.bd[k] = 0; i = at1;
      this.tm[this.bt[k]] = to; this.ti[this.bt[k]] = this.bi[k];
    }
    const d = thin ? m.t : m.a, o = i * STRIDE + 16;
    if (d[o] < at && d[o] !== THRU) d[o] = darkAt(at);
  }
  private room(m: Rec, thin: boolean): Float32Array {
    let d = thin ? m.t : m.a;
    const n = thin ? m.tn++ : m.n++;
    if ((n + 1) * STRIDE > d.length) { const w = new Float32Array(Math.max(d.length * 2, 8 * STRIDE)); w.set(d); d = w; if (thin) m.t = d; else m.a = d; }
    return d;
  }

  private gunList: GunRec[] = []; private gunN = 0; private tankAt = 0;
  private tiny = 0;
  bias = 0;
  clearOf(own: GunRec, x: number, y: number, z: number, r: number, vx: number, vy: number, vz: number): number {
    let most = 0;
    for (let i = own.tank; i < this.gunN; i++) {
      const g = this.gunList[i];
      if (g.tank !== own.tank) break;
      if (g === own) continue;
      const dx = x - g.x, dy = y - g.y, on = dx * g.c + dy * g.s;
      if (on < -r || on > g.len + r) continue;
      const a = on < 0 ? 0 : on > g.len ? g.len : on, w = g.half * (1 + (g.taper - 1) * a / Math.max(g.len, 1e-3)), l = Math.abs(dy * g.c - dx * g.s);
      const at = g.z + g.tip * a;
      if (l > r + w || Math.abs(z - at) > r + g.high) continue;
      if (g.c * own.c + g.s * own.s > 0.995 && Math.abs((own.y - g.y) * g.c - (own.x - g.x) * g.s) < 0.3 * g.half) continue;
      const near = (dx - g.c * a) * vx + (dy - g.s * a) * vy + (z - at) * vz, step = near >= 0 ? Math.max(0, w - near) + 1 : -Math.max(0, r + near) - 1;
      if (Math.abs(step) > Math.abs(most)) most = step;
    }
    return most;
  }

  wayOut(own: GunRec, x: number, y: number, r: number): number {
    const c = own.c, s = own.s, mx = own.mx - x, my = own.my - y, side = my * c - mx * s, w0 = own.wide + r;
    let far = Math.abs(side) < w0 ? mx * c + my * s + Math.sqrt(w0 * w0 - side * side) : 0;
    for (let i = own.tank; i < this.gunN; i++) {
      const g = this.gunList[i];
      if (g.tank !== own.tank) break;
      const dx = g.x - x, dy = g.y - y, w = g.half * Math.max(1, g.taper), turn = g.s * c - g.c * s, a = dy * c - dx * s, b = a + g.len * turn;
      if (Math.min(a, b) - w > r || Math.max(a, b) + w < -r) continue;
      far = Math.max(far, dx * c + dy * s + Math.max(0, g.len * (g.c * c + g.s * s)) + w * Math.abs(turn));
    }
    return Math.max(0, far) + r;
  }

  gunOf(t: Turret): GunRec | null {
    const q = this.guns.get(t);
    return q !== undefined && this.frame - q.frame <= 1 ? q.same ?? q : null;
  }

  private look3 = 0;
  private put(m: Rec, x: number, y: number, z: number, turn: number, sx: number, sy: number, sz: number, taper: number,
    r: number, g: number, b: number, alpha: number, flash: number, own: number, rolls = false, tx = 0, ty = 0, lean = 1): void {
    const op = alpha * this.op;
    if (!(op > 0.004)) return;
    const thin = !(op >= 0.996), o = (thin ? m.tn : m.n) * STRIDE, d = this.room(m, thin);
    const k = this.k;
    if (k !== 1) {
      x = this.ex + (x - this.ex) * k; y = this.ey + (y - this.ey) * k; z = this.zk + (z - this.zk) * k;
      sx *= k; sy *= k; sz *= k;
    }
    d[o] = x - this.cx + this.besX; d[o + 1] = y - this.cy + this.besY; d[o + 2] = z; d[o + 3] = turn;
    d[o + 4] = sx; d[o + 5] = sy; d[o + 6] = sz; d[o + 7] = taper;
    d[o + 8] = r; d[o + 9] = g; d[o + 10] = b; d[o + 11] = op >= 0.996 ? 1 : op;
    d[o + 12] = flash; d[o + 13] = this.lw; d[o + 14] = own; d[o + 15] = rolls ? this.shut ? -1 - SHUT : -1 : this.shut ? this.nestNo + SHUT : this.nestNo;
    if (this.shut) m.odd = true;
    d[o + 16] = tx; d[o + 17] = rolls ? ty : this.bias + this.ord; d[o + 18] = lean; d[o + 19] = this.look3;
  }
  private zk = 0;
  shrinkTo(z: number): void { this.zk = z; }
  beside(x: number, y: number): void { this.besX = x; this.besY = y; }
  private besX = 0; private besY = 0;
}

export { TAU };

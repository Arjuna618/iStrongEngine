import type { GameLogic } from '../GameLogic';
import type { AIBehavior, BodyLayer, Bullet, EnemyTank, FloatingPolygon, TeamId, Turret } from '../../types';
import { tankDeathAlpha, tankDeathScale } from '../../utils/motionArras';
import { getRealSizeFactor } from '../../utils/p5Utils';
import { layerIsPlaced } from '../../utils/canvasParts';
import { solidOf } from '../../utils/solidArras';
import { BOSS_SPAWN_FEATURE } from '../BossSpawn';
import { shouldSkipTeamCollision } from '../teamCollision';
import { EYE, LOOKS_OVER } from './chase';
import type { View3D } from './index';
import type { Aimed } from './steer';
import type { Sink } from './sink';

export interface GameDraw {
  rd: { alpha: number; sizePx: number; posX: number; posY: number; bodyLayers: readonly BodyLayer[] | null; turrets: readonly Turret[] | null };
  fillEnemy(e: EnemyTank, logic: GameLogic): void;
  fillPlayer(logic: GameLogic): void;
  tank(sink: Sink): void;
  builtRound(sink: Sink, b: Bullet, alpha: number): void;
  plainRound(sink: Sink, b: Bullet): void;
  roundReach(b: Bullet): number;
  roundColours(logic: GameLogic, idx: Int32Array, n: number, all: Bullet[]): void;
  ghostly(b: Bullet, ghostMode: boolean, playerId: string): boolean;
  playerShown(logic: GameLogic): number;
  hisReach(e: EnemyTank): number;
  shapeColour(logic: GameLogic, p: FloatingPolygon, out: Float32Array): void;
  shapeLook(sink: Sink, p: FloatingPolygon, logic: GameLogic): void;
  shapeShare(logic: GameLogic, p: FloatingPolygon): number;
  nestShrink(sides: number): number;
  polyKey(sides: number): string;
  walls(sink: Sink, logic: GameLogic): void;
  rocks(sink: Sink, logic: GameLogic, l: number, r: number, t: number, b: number): void;
  eyes(sink: Sink, logic: GameLogic, l: number, r: number, t: number, b: number): void;
  extras(sink: Sink, logic: GameLogic): void;
  auras(sink: Sink, logic: GameLogic): void;
  cleanUp(id: string): void;
  photo: boolean;
  born: boolean;
}

const _rgb = new Float32Array(3);
const STANDS = 2, IN_WALLS = 16777216, WALLED = 1073741824;
const FACE_NEAR = 0.3, FACE_AGAIN = 40;

interface Kept { id: Float64Array; at: Float64Array; z: Float32Array; k: Float32Array; in: Uint8Array; near: Uint8Array;
  slot: Uint8Array;
  hold: Float32Array; fall: Float32Array; from: Float32Array; x: Float64Array; y: Float64Array;
  rx: Float64Array; ry: Float64Array; da: Float32Array; de: Float32Array; back: Float32Array }
const RIM_MID = 0.58;
const GLIDE = 3.5;
const OUT_BY = 300;
const STEEP = 1, STEEPEST = 2;
const FLAT_STEP = 1.2;
const TO_LINE = 0.2, TO_LINE_A = 0.08;
const kept = (n: number): Kept => ({ id: new Float64Array(n), at: new Float64Array(n), z: new Float32Array(n), k: new Float32Array(n), in: new Uint8Array(n), near: new Uint8Array(n), slot: new Uint8Array(n),
  hold: new Float32Array(n), fall: new Float32Array(n), from: new Float32Array(n), x: new Float64Array(n), y: new Float64Array(n), rx: new Float64Array(n), ry: new Float64Array(n), da: new Float32Array(n), de: new Float32Array(n), back: new Float32Array(n) });

class Rounds {
  s = kept(1024); private spare = kept(1024); private used = 0; private now = 0;
  begin(n: number): void {
    this.now++;
    const from = this.s, cap = from.id.length;
    if ((this.used + n) * 2 < cap) return;
    let big = cap; while (big < n * 8) big *= 2;
    const to = this.spare.id.length === big ? this.spare : kept(big);
    to.id.fill(0); this.s = to; this.used = 0;
    for (let q = 0; q < cap; q++) {
      if (from.id[q] === 0 || this.now - from.at[q] > 2) continue;
      const w = this.of(from.id[q] - 1); to.at[w] = from.at[q]; to.z[w] = from.z[q]; to.k[w] = from.k[q]; to.in[w] = from.in[q]; to.near[w] = from.near[q]; to.slot[w] = from.slot[q];
      to.hold[w] = from.hold[q]; to.fall[w] = from.fall[q]; to.from[w] = from.from[q]; to.x[w] = from.x[q]; to.y[w] = from.y[q]; if ((to.back[w] = from.back[q]) < 1) { to.rx[w] = from.rx[q]; to.ry[w] = from.ry[q]; to.da[w] = from.da[q]; to.de[w] = from.de[q]; }
    }
    this.spare = cap === big ? from : kept(big);
  }
  of(id: number): number {
    const s = this.s, key = id + 1, m = s.id.length - 1;
    let q = id & m;
    while (s.id[q] !== 0) { if (s.id[q] === key) { s.at[q] = this.now; return q; } q = (q + 1) & m; }
    s.id[q] = key; s.at[q] = this.now; s.z[q] = -1; s.k[q] = 1; s.in[q] = 0; s.near[q] = 1; s.slot[q] = 0; s.hold[q] = 0; s.fall[q] = 1; s.back[q] = 1; this.used++;
    return q;
  }
}

function numberOf(name: string): number {
  let h = 7;
  for (let i = Math.max(0, name.length - 8); i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 8191;
  return h + 1;
}

const VEIL_NEAR = 10, VEIL = 0.22, VEIL_S = 0.07;

export class Walk implements Aimed {
  private readonly veilOf: (string | null)[] = new Array(8).fill(null); private readonly veilAt = new Float64Array(8); private readonly veilNow = new Float64Array(8); private frame = 0;
  private veil(id: string): number { for (let i = 0; i < 8; i++) if (this.veilOf[i] === id) return this.frame - this.veilNow[i] > 2 ? 0 : this.veilAt[i]; return 0; }
  private veils(s: Sink, id: string, x: number, y: number, z: number, dt: number): void {
    const hit = s.holds(x, y, z, VEIL_NEAR); let at = -1;
    for (let i = 0; i < 8; i++) if (this.veilOf[i] === id) { at = i; break; }
    if (at < 0) {
      if (!hit) return;
      for (let i = 0; i < 8; i++) if (this.veilOf[i] === null || this.frame - this.veilNow[i] > 2) { at = i; break; }
      if (at < 0) return;
      this.veilOf[at] = id; this.veilAt[at] = 0;
    }
    if (this.frame - this.veilNow[at] > 2) this.veilAt[at] = 0;
    this.veilNow[at] = this.frame; this.veilAt[at] += ((hit ? 1 : 0) - this.veilAt[at]) * (1 - Math.exp(-dt / VEIL_S));
    if (!hit && this.veilAt[at] < 0.01) this.veilOf[at] = null;
  }
  private doors = new Map<string, { x: number; y: number; turn: number; out: number; at: number; on: boolean }>();
  private doorOf(e: EnemyTank): { turn: number; out: number } | null {
    if ((e._mevF & (STANDS | IN_WALLS)) !== (STANDS | IN_WALLS) || e.turrets.length > 0) return null;
    const x = e.position.x, y = e.position.y, s = this.view.sink, n = s.boxWasN;
    let d = this.doors.get(e.id);
    if (d !== undefined && Math.abs(d.x - x) + Math.abs(d.y - y) < 0.5 && this.frame - d.at < FACE_AGAIN) return d.on ? d : null;
    if (d === undefined) { if (this.doors.size > 200) this.doors.clear(); d = { x, y, turn: 0, out: 0, at: 0, on: false }; this.doors.set(e.id, d); }
    d.x = x; d.y = y; d.at = n === 0 ? -FACE_AGAIN : this.frame; d.on = false;
    let best = FACE_NEAR * e.size;
    for (let i = 0; i < n; i++) {
      const w = s.boxes[i];
      for (let q = 0; q < 4; q++) {
        const c = q === 0 ? 1 : q === 2 ? -1 : 0, a = q === 1 ? 1 : q === 3 ? -1 : 0;
        if (c !== 0 ? y < w.y0 || y > w.y1 : x < w.x0 || x > w.x1) continue;
        const out = c > 0 ? w.x1 - x : c < 0 ? x - w.x0 : a > 0 ? w.y1 - y : y - w.y0;
        if (Math.abs(out) >= best || this.walledAt(x + c * (out + 2), y + a * (out + 2))) continue;
        best = Math.abs(out); d.turn = Math.atan2(a, c); d.out = out; d.on = true;
      }
    }
    if (!d.on) for (let i = 0, near = e.size; i < n; i++) {
      const w = s.boxes[i];
      for (let q = 0; q < 4; q++) {
        const c = q === 0 ? 1 : q === 2 ? -1 : 0, a = q === 1 ? 1 : q === 3 ? -1 : 0, m = 0.25 * e.size;
        if (c !== 0 ? y < w.y0 - m || y > w.y1 + m : x < w.x0 - m || x > w.x1 + m) continue;
        const out = c > 0 ? w.x1 - x : c < 0 ? x - w.x0 : a > 0 ? w.y1 - y : y - w.y0;
        if (out <= 0 || out >= near) continue;
        const X = x + c * (out + 2), Y = y + a * (out + 2);
        if (this.walledAt(X + a * m, Y + c * m) && this.walledAt(X - a * m, Y - c * m)) continue;
        near = out; d.turn = Math.atan2(a, c); d.out = out; d.on = true;
      }
    }
    return d.on ? d : null;
  }
  private walledAt(x: number, y: number): boolean {
    const s = this.view.sink;
    for (let i = 0; i < s.boxWasN; i++) { const w = s.boxes[i]; if (x > w.x0 && x < w.x1 && y > w.y0 && y < w.y1) return true; }
    return false;
  }
  private rounds = new Rounds();
  private under = 0; private over = 0; private cx = 0; private cy = 0;
  private whose = new Int32Array(64); private tanks = 0; private tanksWas = 0;

  private lg: GameLogic | null = null; private heals = false; private team: TeamId = 'player'; private beh: AIBehavior | null = null; private pointN = 0;
  aims(logic: GameLogic, heals: boolean): this { this.lg = logic; this.heals = heals; this.team = logic.getPlayerTeam(); this.beh = logic['_plHitBeh'](); return this; }
  get things(): Float32Array { return this.view.sink.solidsWas; }
  get thingN(): number { return Math.min(this.pointN, this.view.sink.solidWasN); }
  get tankN(): number { return this.tanks; }
  mayPoint(tank: number): boolean {
    const who = this.whose[tank], l = this.lg; if (who < 0 || l === null) return false;
    const e = l.state.enemyTanks[who]; if (e === undefined || !e.active || e.isDying) return false;
    return this.heals || !shouldSkipTeamCollision(this.team, this.beh, l.playerGroupId, e.team, e.aiBehavior, e.groupId, 0, e.camp ?? 0);
  }
  shows(x: number, y: number, z: number): boolean { this.view.at(x, y, z); return this.view.s > 0.5; }

  constructor(private view: View3D, private g: GameDraw) {}

  private count(layers: readonly BodyLayer[] | null | undefined): void {
    this.under = 0; this.over = 0;
    if (layers) for (let i = 0; i < layers.length; i++) if (layers[i].renderOrder >= 0) this.under++; else this.over++;
  }

  run(logic: GameLogic, cx: number, cy: number, idx: Int32Array, n: number, dt: number): void {
    const g = this.g, s = this.view.sink, cam = this.view.cam, now = logic.gameNow();
    this.cx = cx; this.cy = cy; this.tanksWas = this.tanks; this.tanks = 0;
    if (logic.state.paused) dt = 0;
    while (this.tanks < s.solidN) this.belongs(-2);
    const enemies = logic.state.enemyTanks; this.frame++;
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!e.active) continue;
      let alpha = 1, scale = 1, ground = 0;
      if (g.born && e.isSpawning) { alpha = Math.max(0, Math.min(1, (now - e.spawnStartTime) / 500)); scale = alpha; }
      else if (e.isDying) { const ms = now - e.deathStartTime; alpha = tankDeathAlpha(ms); scale = tankDeathScale(ms); ground = 0.36 * e.size; }
      if (alpha <= 0.01) { if (e.isDying) g.cleanUp(e.id); continue; }
      const reach = g.hisReach(e) * Math.max(1, scale);
      if (!cam.sees(e.position.x - cx, e.position.y - cy, reach, e.size)) continue;
      g.fillEnemy(e, logic);
      const ex = cx + cam.ex, ey = cy + cam.ey, close = cam.chase > 0 && Math.abs(e.position.x - ex) < reach + VEIL_NEAR && Math.abs(e.position.y - ey) < reach + VEIL_NEAR && Math.hypot(e.position.x - cx, e.position.y - cy) > 2;
      const door = this.doorOf(e);
      if ((e._mevF & WALLED) !== 0 || (door !== null && (cx - e.position.x) * Math.cos(door.turn) + (cy - e.position.y) * Math.sin(door.turn) <= door.out)) s.walled(true, e.position.x, e.position.y);
      this.tank(s, alpha, scale, ground, numberOf(e.id), close ? 1 - (1 - VEIL) * this.veil(e.id) : 1, door);
      s.walled(false);
      if (close) this.veils(s, e.id, ex, ey, cam.ez, dt);
      if (s.solidN > this.tanks) this.belongs(e.isDying ? -2 : i);
    }
    if (!g.photo && !logic.controlling) {
      const ghost = (logic.playerGhostLook ? 0.3 : 1) * g.playerShown(logic);
      let alpha = ghost, scale = 1, ground = 0;
      if (logic.tankDying) { const ms = now - logic.tankDeathStartTime; alpha *= tankDeathAlpha(ms); scale = tankDeathScale(ms); ground = 1; }
      else if (g.born && logic.state.tankSpawning) { const p = Math.min(Math.max((now - logic.state.tankSpawnStartTime) / 500, 0), 1); scale = 1 - Math.pow(1 - p, 3); alpha *= scale; }
      if (alpha > 0.004) {
        g.fillPlayer(logic);
        g.rd.alpha = 1;
        this.tank(s, alpha, scale, ground > 0 ? 0.36 * g.rd.sizePx : 0, 0);
        if (s.solidN > this.tanks) this.belongs(logic.tankDying ? -2 : -1);
      }
    }
    s.near = 1;
    this.shots(logic, cx, cy, idx, n, dt); s.near = 1;
    this.food(logic, cx, cy); s.walled(false);
    this.pointN = s.solidN;
    const hw = cam.reachX() * 1.02, hh = cam.reachY() * 1.02;
    if (logic.mapState) {
      s.free();
      g.rocks(s, logic, cx - hw, cx + hw, cy - hh, cy + hh);
      s.walls();
      g.walls(s, logic);
      g.eyes(s, logic, cx - hw, cx + hw, cy - hh, cy + hh);
      g.extras(s, logic);
    }
    s.free();
    g.auras(s, logic);
  }

  private tank(s: Sink, alpha: number, scale: number, mid: number, id: number, veil = 1, door: { turn: number; out: number } | null = null): void {
    const rd = this.g.rd;
    rd.alpha *= alpha;
    if (!(rd.alpha > 0)) return;
    this.count(rd.bodyLayers);
    const cam = this.view.cam;
    if (cam.chase > 0) { cam.project(rd.posX - this.cx, rd.posY - this.cy, 0.5 * rd.sizePx); s.near = cam.depth > 0.1 * cam.D0 ? Math.min(6, Math.max(1, cam.D0 / cam.depth)) : 6; } else s.near = 1;
    s.tank(rd.posX, rd.posY, rd.sizePx, 0, scale, id, this.under, this.over);
    s.shrinkTo(mid); s.parts = rd.turrets;
    if (door !== null) s.knob(door.turn, door.out);
    const told = rd.alpha > 0.5 && scale > 0.5, mine = Math.abs(rd.posX - this.cx) < 2 && Math.abs(rd.posY - this.cy) < 2;
    rd.alpha *= veil;
    this.g.tank(s);
    if (told) {
      const hull = rd.sizePx * 0.5 * scale, l = rd.bodyLayers; let wide = hull;
      if (l !== null && l !== undefined) for (let i = 0; i < l.length; i++) if (!l[i].intangible && !layerIsPlaced(l[i])) wide = Math.max(wide, hull * l[i].sizeRatio);
      if (mine) wide += (hull - wide) * this.view.own;
      this.rim = wide > 1.05 * hull ? s.rim(rd.posX, rd.posY, hull) / RIM_MID : 1.6 * hull;
      s.solid(rd.posX, rd.posY, wide, Math.max(1.6 * hull, s.peak()));
    }
    if (mine) { this.view.tall = s.peak(); this.view.lifted = s.lifted(); this.view.brow = s.brow(rd.posX, rd.posY, EYE * rd.sizePx / 2, LOOKS_OVER); }
  }

  private belongs(who: number): void {
    if (this.tanks >= this.whose.length) { const m = new Int32Array(this.whose.length * 2); m.set(this.whose); this.whose = m; }
    if (this.tanks >= this.rims.length) { const m = new Float32Array(this.rims.length * 2); m.set(this.rims); this.rims = m; }
    this.rims[this.tanks] = this.rim > 0 ? this.rim : this.view.sink.solids[this.tanks * 4 + 3]; this.rim = 0;
    this.whose[this.tanks++] = who;
  }
  private rims = new Float32Array(64); private rim = 0;

  private hitD = 0; private hitZ = -1;
  private ahead(logic: GameLogic, b: Bullet, x: number, y: number, c: number, n: number, half: number, z: number, reach: number): void {
    const s = this.view.sink; let best = reach, high = 0;
    const T = s.solids;
    for (let q = 0; q < this.tanks; q++) {
      const o = q * 4, dx = T[o] - x, dy = T[o + 1] - y, a = dx * c + dy * n, w = T[o + 2] + half;
      if (a <= 0 || a - w > best) continue;
      const side = dx * n - dy * c; if (side * side >= w * w) continue;
      const d = a - Math.sqrt(w * w - side * side); if (d >= best) continue;
      if (this.spares(logic, b, this.whose[q])) continue;
      best = d; high = this.rims[q];
    }
    const F = s.solidsWas;
    const noFood = (b._healsOnly && b.motionType !== 'minion') || b.ownerIsSentry || (BOSS_SPAWN_FEATURE !== 0 && b.ownerIsBoss);
    for (let q = noFood ? Math.max(this.tanksWas, this.pointN) : this.tanksWas; q < s.solidWasN; q++) {
      const o = q * 4, dx = F[o] - x, dy = F[o + 1] - y, a = dx * c + dy * n, w = F[o + 2] + half;
      if (a <= 0 || a - w > best) continue;
      const side = dx * n - dy * c; if (side * side >= w * w) continue;
      const d = a - Math.sqrt(w * w - side * side); if (d < best) { best = d; high = F[o + 3]; }
    }
    const wall = this.view.wallTop();
    if (z > 0.85 * wall) for (let q = 0; q < s.boxWasN; q++) {
      const w = s.boxes[q], x0 = w.x0 - half - x, x1 = w.x1 + half - x, y0 = w.y0 - half - y, y1 = w.y1 + half - y;
      let t0 = 0, t1 = best;
      if (Math.abs(c) > 1e-6) { const p = x0 / c, r = x1 / c; t0 = Math.max(t0, Math.min(p, r)); t1 = Math.min(t1, Math.max(p, r)); } else if (x0 > 0 || x1 < 0) continue;
      if (Math.abs(n) > 1e-6) { const p = y0 / n, r = y1 / n; t0 = Math.max(t0, Math.min(p, r)); t1 = Math.min(t1, Math.max(p, r)); } else if (y0 > 0 || y1 < 0) continue;
      if (t0 < t1 && t0 < best) { best = t0; high = wall; }
    }
    this.hitD = Math.max(0, best); this.hitZ = high > 0 && z > 0.8 * high ? RIM_MID * high : -1;
  }
  private spares(logic: GameLogic, b: Bullet, who: number): boolean {
    if (who === -2) return true;
    if (who === -1) {
      if (b.ownerId === logic.state.playerId) return true;
      return (b.groupId !== 0 && b.groupId === logic.playerGroupId) || (b.ownerBehavior !== 'FFA' && b.ownerBehavior !== 'Neutral' && b.team === logic.getPlayerTeam()) ? !b.healer : b._healsOnly === true;
    }
    const E = logic.state.enemyTanks, e = E[who];
    if (e === undefined || b.ownerId === e.id) return true;
    let camp = 0; for (let q = 0; q < E.length; q++) if (E[q].id === b.ownerId) { camp = E[q].camp ?? 0; break; }
    return shouldSkipTeamCollision(b.team, b.ownerBehavior, b.groupId, e.team, e.aiBehavior, e.groupId, camp, e.camp ?? 0) ? !b.healer : b._healsOnly === true;
  }

  private lastE = 0; private lastB = 0;
  private ownerOf(logic: GameLogic, id: string): Turret[] | null {
    const l = logic.state.enemyTanks, q = this.lastE;
    if (q < l.length && l[q].active && l[q].id === id) return l[q].turrets;
    for (let i = 0; i < l.length; i++) if (l[i].active && l[i].id === id) { this.lastE = i; return l[i].turrets; }
    return null;
  }
  private carrierOf(logic: GameLogic, id: number): Bullet | null {
    const l = logic.bullets, q = this.lastB;
    if (q < l.length && l[q].active && l[q].bulletId === id) return l[q];
    for (let i = 0; i < l.length; i++) if (l[i].active && l[i].bulletId === id) { this.lastB = i; return l[i]; }
    return null;
  }

  private barrelOf(logic: GameLogic, b: Bullet): Turret | null {
    const st = logic.state, i = b.exitTurretIdx;
    let list: Turret[] | null | undefined = null;
    switch (b.exitOwnerType) {
      case 0: case 3: list = st.turrets; break;
      case 1: case 4: { list = this.ownerOf(logic, b.ownerId); break; }
      default: {
        const p = this.carrierOf(logic, b.parentBulletId);
        const sub = p !== null && p.subTurrets && i >= 0 && i < p.subTurrets.length ? p.subTurrets[i].turretData : null;
        if (!sub) return null;
        return b.exitOwnerType === 5 ? (sub.autoSubTurrets && sub.autoSubTurrets[b.exitSubTurretIdx]) || null : sub;
      }
    }
    const t = list && i >= 0 && i < list.length ? list[i] : null;
    if (!t) return null;
    return b.exitOwnerType >= 3 ? (t.autoSubTurrets && t.autoSubTurrets[b.exitSubTurretIdx]) || null : t;
  }

  private over1 = new Float32Array(256); private cellAt = new Int32Array(1024); private cellNext = new Int32Array(256); private flat = new Uint8Array(256);
  private atX = new Float64Array(256); private atY = new Float64Array(256); private atR = new Float64Array(256); private place = new Int32Array(256);
  private inEachOther(all: GameLogic['bullets'], idx: Int32Array, n: number, cx: number, cy: number): void {
    if (this.over1.length < n) { const m = Math.max(n, this.over1.length * 2); this.over1 = new Float32Array(m); this.cellNext = new Int32Array(m); this.flat = new Uint8Array(m); this.atX = new Float64Array(m); this.atY = new Float64Array(m); this.atR = new Float64Array(m); this.place = new Int32Array(m); }
    const N = this.over1, C = this.cellAt, X = this.cellNext, F = this.flat, R = this.rounds.s, PX = this.atX, PY = this.atY, PR = this.atR, PL = this.place, cam = this.view.cam;
    const fx = cam.reachX() * 1.02 + OUT_BY, fy = cam.reachY() * 1.02 + OUT_BY;
    let wide = 0;
    C.fill(-1);
    for (let q = 0; q < n; q++) {
      const b = all[idx[q]], r = b.size * b.growth / 2, x = b.position.x, y = b.position.y;
      N[q] = 0; PL[q] = this.rounds.of(b.bulletId);
      if (r < 4 || b.inExitPhase || Math.abs(x - cx) > fx + r || Math.abs(y - cy) > fy + r) { X[q] = -2; continue; }
      F[q] = b.projectileVisual === 'trap' || b.shapeSides >= 3 ? 1 : 0;
      PX[q] = x; PY[q] = y; PR[q] = r;
      if (F[q] === 1 && r > wide) wide = r;
      const c = (Math.imul(Math.floor(x / 48), 73856093) ^ Math.imul(Math.floor(y / 48), 19349663)) & 1023;
      X[q] = C[c]; C[c] = q;
    }
    for (let q = 0; q < n; q++) {
      if (X[q] === -2) continue;
      const me = all[idx[q]].bulletId, r = PR[q], x = PX[q], y = PY[q], flat = F[q] === 1, w = flat ? Math.min(1.15 * (r + wide), 240) : 0.5 * r;
      const x1 = Math.floor((x + w) / 48), y1 = Math.floor((y + w) / 48);
      let sum = 0, taken = 0;
      for (let i = Math.floor((x - w) / 48); i <= x1; i++) for (let j = Math.floor((y - w) / 48); j <= y1; j++) {
        for (let p = C[(Math.imul(i, 73856093) ^ Math.imul(j, 19349663)) & 1023]; p >= 0; p = X[p]) {
          if (p === q || F[p] !== F[q]) continue;
          const ox = PX[p], oy = PY[p], t = PR[p], dx = ox - x, dy = oy - y;
          if (Math.floor(ox / 48) !== i || Math.floor(oy / 48) !== j) continue;
          if (flat) {
            if (p > q) continue;
            const e = 1.15 * (r + t);
            if (dx * dx + dy * dy < e * e) taken |= 1 << R.slot[PL[p]];
            continue;
          }
          const m = Math.min(r, t);
          if (dx * dx + dy * dy >= 0.25 * m * m) continue;
          if (r > 1.05 * t ? false : t > 1.05 * r || me < all[idx[p]].bulletId) continue;
          const zq = R.z[PL[q]], zp = R.z[PL[p]], dz = zq > 0 && zp > 0 ? zq - zp : 0;
          const d = Math.sqrt(dx * dx + dy * dy + dz * dz), f = Math.max(0, Math.min(1, (0.5 - d / m) / 0.2));
          sum += f * f * (3 - 2 * f) * Math.max(0, 1.1 * d + 0.03 * m - Math.max(0, r - t));
        }
      }
      if (flat) {
        const k = PL[q];
        if (taken >> R.slot[k] & 1) for (let i = 0; i < 8; i++) if (!(taken >> i & 1)) { R.slot[k] = i; break; }
        N[q] = FLAT_STEP * R.slot[k];
      } else N[q] = Math.min(sum, r);
    }
  }

  private shots(logic: GameLogic, cx: number, cy: number, idx: Int32Array, n: number, dt: number): void {
    const g = this.g, s = this.view.sink, cam = this.view.cam, all = logic.bullets;
    if (n === 0) return;
    this.rounds.begin(n);
    const R = this.rounds.s;
    this.inEachOther(all, idx, n, cx, cy);
    g.roundColours(logic, idx, n, all);
    const ghostMode = logic.state.ghostMode, me = logic.state.playerId;
    const ease = 1 - Math.exp(-dt * 7), quick = 1 - Math.exp(-dt * 22);
    for (let q = 0; q < n; q++) {
      const b = all[idx[q]], i = this.place[q], own = b.bulletId + 7;
      const half = b.size * b.growth / 2;
      const layers = b._bulletBodyLayers, built = (b.subTurrets && b.subTurrets.length > 0) || (layers !== null && layers.length > 0);
      const lies = b.projectileVisual === 'trap';
      const rest = built ? 0.72 * half : lies ? half * 0.45 + 0.5 : b.shapeSides >= 3 ? half * 0.6 + 4 : half + 3;
      let z = R.z[i], k = R.k[i], line = 1;
      const born = z < 0 && b.exitBarrelLen > 0 && !b.inExitPhase;
      const t = born || b.inExitPhase || R.in[i] === 1 || R.near[i] === 1 ? this.barrelOf(logic, b) : null;
      let gun = t !== null ? s.gunOf(t) : null;
      const gx = gun !== null ? b.position.x - gun.x : 0, gy = gun !== null ? b.position.y - gun.y : 0;
      if (born && gun !== null) { const m = gun.mouth + 3 * half + 25; if (gx * gx + gy * gy > m * m) gun = null; }
      let step = 1;
      R.in[i] = 0;
      let ox = 0, oy = 0, w = 0;
      if (gun !== null && (b.inExitPhase || born)) {
        const far = Math.sqrt(gx * gx + gy * gy), side = gy * gun.c - gx * gun.s, room = Math.max(0, gun.half * Math.max(1, gun.taper) * 0.8 - half);
        if (gx * gun.c + gy * gun.s < 0 || Math.abs(side) > room + 0.5) {
          const l = side > room ? room : side < -room ? -room : side, a = Math.sqrt(Math.max(0, far * far - l * l));
          ox = gun.x + gun.c * a - gun.s * l - b.position.x; oy = gun.y + gun.s * a + gun.c * l - b.position.y;
        }
        R.back[i] = 1;
        if (ox !== 0 || oy !== 0) {
          const hx = gx + ox, hy = gy + oy;
          R.rx[i] = gun.x; R.ry[i] = gun.y; R.da[i] = Math.atan2(gx * hy - gy * hx, gx * hx + gy * hy); R.de[i] = Math.sqrt(hx * hx + hy * hy) - far; R.back[i] = 0;
        }
      } else if (R.back[i] < 1) {
        const f = R.back[i] = Math.min(1, R.back[i] + dt / (TO_LINE + TO_LINE_A * Math.abs(R.da[i])));
        w = 1 - f * f * (3 - 2 * f);
        const hx = b.position.x - R.rx[i], hy = b.position.y - R.ry[i], l = Math.sqrt(hx * hx + hy * hy), k = l > 1 ? 1 + R.de[i] * w / l : 1, c = Math.cos(R.da[i] * w) * k, n = Math.sin(R.da[i] * w) * k;
        ox = hx * c - hy * n - hx; oy = hx * n + hy * c - hy;
      }
      const px = b.position.x + ox, py = b.position.y + oy;
      if (b.inExitPhase || (gun !== null && (born || k < 0.999))) {
        if (gun !== null) {
          const hx = px - gun.x, hy = py - gun.y;
          let on = hx * gun.c + hy * gun.s;
          if (on < 0 || Math.abs(hy * gun.c - hx * gun.s) > gun.half + half) on = Math.sqrt(hx * hx + hy * hy);
          const f = Math.max(0, Math.min(1, on / Math.max(gun.len, 1e-3)));
          const wide = 1 + (gun.taper - 1) * f;
          const hole = (gun.up > 0 ? gun.upHigh : gun.inner > 0 ? gun.inner : Math.min(gun.half, gun.high) * wide) * 0.8 * 0.93;
          const fit = Math.min(1, hole / Math.max(half, 1e-3)), past = on - gun.mouth;
          let u = gun.open ? (past + half * fit) / (half * 1.25) : 1;
          u = u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u);
          z = (gun.up > 0 ? gun.up : gun.z) + gun.tip * Math.max(0, Math.min(on, gun.len)); k = fit + (1 - fit) * u; line = u > 0.02 ? 1 : 0; step = u;
          R.hold[i] = s.wayOut(gun, px, py, half); R.fall[i] = 0; R.from[i] = z;
          if (gun.inner > 0 || gun.hid) R.in[i] = 1;
        } else if (z < 0) z = rest;
      } else {
        if (z < 0) z = rest;
        else if (R.fall[i] >= 1) z += (rest - z) * ease;
        else {
          const dx = b.position.x - R.x[i], dy = b.position.y - R.y[i], went = Math.min(200, Math.sqrt(dx * dx + dy * dy)), slow = went < 90 * dt, was = z;
          if (R.hold[i] > 0 && !slow) R.hold[i] -= Math.max(went, 60 * dt);
          else {
            const drop = Math.max(0, R.from[i] - rest), f = Math.min(1, R.fall[i] + went / (GLIDE * drop + 70) + dt * (slow || lies ? 1.5 : 0.25));
            R.fall[i] = f; z = rest + (R.from[i] - rest) * (1 - f * f * (3 - 2 * f));
          }
          if (went > 0.01 && was > rest + 2) {
            const hold = Math.max(0, R.hold[i]);
            this.ahead(logic, b, b.position.x, b.position.y, dx / went, dy / went, half, was, hold + GLIDE * (was - rest) + went);
            const to = this.hitZ < 0 ? was : Math.max(rest, this.hitZ), d = this.hitD;
            if (to < was - 0.5 && d - hold < GLIDE * (was - to)) {
              const end = Math.min(hold, d), over = hold > 0 ? Math.min(was, to + STEEP * (d - end)) : to, way = hold > 0 ? end : d;
              const low = Math.max(was - STEEPEST * went, over + (was - over) * way / (way + went));
              if (low < z) { z = low; R.from[i] = z; R.fall[i] = z > rest + 0.5 ? 0 : 1; }
            }
          }
        }
        k += (1 - k) * quick; if (k > 0.995) k = 1;
      }
      R.z[i] = z; R.k[i] = k; R.x[i] = b.position.x; R.y[i] = b.position.y;
      if (R.near[i] === 1 && step > 0) {
        if (gun !== null) { cam.toEye(px - cx, py - cy, z); step *= s.clearOf(gun, px, py, z, half * k, cam.vx, cam.vy, cam.vz); } else step = 0;
        if (step === 0 && !b.inExitPhase) R.near[i] = 0;
      } else step = 0;
      if (!cam.sees(px - cx, py - cy, half * 1.6 + 4, z + half) && !(built && cam.sees(px - cx, py - cy, g.roundReach(b), z + half))) continue;
      if (cam.chase > 0) { cam.project(px - cx, py - cy, z); s.near = cam.depth > 0.1 * cam.D0 ? Math.min(6, Math.max(1, cam.D0 / cam.depth)) : 6; }
      s.beside(ox, oy);
      const share = (b.opacity / 255) * (g.ghostly(b, ghostMode, me) ? 0.3 : 1) * b._lookAlpha;
      if (built) {
        this.count(layers);
        s.tank(b.position.x, b.position.y, b.size * b.growth, z - 0.72 * half, k, own, this.under, this.over); s.parts = null;
        s.shrinkTo(z); s.fade(1, line); s.bias = step;
        g.builtRound(s, b, share);
      } else {
        s.round(b.position.x, b.position.y, half, z, k, own, share, line);
        if (this.over1[q] > 0) s.nearerBy(this.over1[q]);
        s.shrinkTo(z); s.bias = step;
        g.plainRound(s, b);
      }
      s.beside(0, 0);
    }
  }

  private food(logic: GameLogic, cx: number, cy: number): void {
    const g = this.g, s = this.view.sink, cam = this.view.cam;
    const a = logic.floatingPolygons, b = logic.shapePuffs, c = logic.spawnerProps;
    for (let i = 0, n = a.length + b.length + c.length; i < n; i++) {
      const p = i < a.length ? a[i] : i < a.length + b.length ? b[i - a.length] : c[i - a.length - b.length];
      if (!p.active || p.opacity <= 0) continue;
      const size = p.size * p.growth;
      const solid = p.isPolyhedron ? solidOf(p.polyhedronType) ?? null : null;
      const reach = p.look !== null ? Math.max(size, size * p.look.reach / 2) : solid !== null ? size * 0.5 * solid.circumradius : size;
      if (!cam.sees(p.position.x - cx, p.position.y - cy, reach, reach)) continue;
      const share = (p.opacity / 255) * g.shapeShare(logic, p);
      if (!(share > 0.004)) continue;
      const sides = p.baseSides, half = size / 2 * (sides >= 3 ? getRealSizeFactor(sides) : 1);
      s.walled(p._walled === true, p.position.x, p.position.y);
      s.food(p.position.x, p.position.y, p.look !== null ? reach : size / 2, numberOf(p.id), share);
      if (share > 0.5) s.solid(p.position.x, p.position.y, solid !== null ? 0.9 * reach : sides >= 3 ? half * (0.5 + 0.5 * Math.cos(Math.PI / sides)) : half, solid !== null ? 1.8 * reach : sides >= 3 ? s.hzT : 1.8 * Math.min(half, s.hzT));
      if (p.look !== null) { if (p._rollR > 0) s.rollsTo(numberOf(p.id), p.position.x, p.position.y, size / 2, p.rotation); g.shapeLook(s, p, logic); continue; }
      g.shapeColour(logic, p, _rgb);
      const r = _rgb[0], gr = _rgb[1], bl = _rgb[2];
      if (solid !== null) { s.rolling(solid, p.position.x, p.position.y, size / 2, r, gr, bl, p.damageOverlay); continue; }
      const key = g.polyKey(sides), turn = sides >= 3 ? p.rotation + (sides >= 4 && sides % 2 === 0 ? -Math.PI / sides : 0) : 0;
      s.pushGeomInstance(key, p.position.x, p.position.y, turn, half, half, r, gr, bl, p.damageOverlay, 0, 1, 1);
      if (p.labyLevel > 0) {
        const ds = g.nestShrink(sides);
        for (let l = 1, h = half * ds; l <= p.labyLevel; l++, h *= ds) s.pushGeomInstance(key, p.position.x, p.position.y, sides >= 3 && l % 2 !== 0 ? turn + Math.PI / sides : turn, h, h, r, gr, bl, p.damageOverlay, 0, 1, 1);
      }
    }
  }
}

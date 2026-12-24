import type { TankConfig, Turret, BodyLayer, PlacedLook, CustomProjectileDesign } from '../types';
import { getRealSizeFactor } from './p5Utils';
import { bodyColorIn, bodyFillIn, turretFillIn, healerCrossFillIn } from './gameColors';
import { cmMapOf } from './colorMap';
import { lookList, lookUnit } from './placedLook';
import { outlineFansFromMiddle, cleanOutline } from './halloween';
import { outlineFillTriangles } from './outlineFill';
import { layerOutlineOf, layerSolidOf } from './layerOutline';
import type { ArrasSolid } from './solidArras';
import { layerIsPlaced } from './canvasParts';
import { partOpacityOf } from './partOpacity';
import { SMALL_FIX } from '../game/smallFixSwitch';
import { layerColourOf, LAYER_BODY, LAYER_TEAM } from '../game/teamColourSwitch';
import { autoBaseDepth, autoBaseTurn } from './autoBaseShape';
import { crasherFacingOffsetOf } from './roundHeading';
import { labyDownscale } from '../game/ShapeRegistry';
import {
  GRID_SPACING, HEALER_CROSS_SCALE, mapVal,
  sortTurretsByLayer, bodyLayerCmp, buildTurretLayerFlags, getTurretOnLayer, getTurretLayerOrder, getTurretLayerRef,
} from '../components/shared/tankIconRenderer';
import { computeCircumcircle } from '../components/TankPreview';

export const CT_ICON_FACING = -Math.PI / 4;

export const CT_MESH_BARREL = 0;
export const CT_MESH_CIRCLE = 1;
export const CT_MESH_POLY0 = 2;
export const CT_MESH_POLY_MAX_SIDES = 16;
export const CT_MESH_CROSS = 16;
export const CT_MESH_STAR0 = 17;
export const ctStarMeshes: { sides: number; depth: number; curved: boolean; outline?: [number, number][]; line?: boolean; solid?: ArrasSolid; solidLines?: boolean }[] = [];
const _starIds = new Map<string, number>();

const _solidIds = new WeakMap<ArrasSolid, number>();
export function ctSolidMesh(s: ArrasSolid, lines: boolean): number {
  let id = _solidIds.get(s);
  if (id === undefined) {
    id = CT_MESH_STAR0 + ctStarMeshes.length;
    ctStarMeshes.push({ sides: 0, depth: 0, curved: false, solid: s, solidLines: false }, { sides: 0, depth: 0, curved: false, solid: s, solidLines: true });
    _solidIds.set(s, id);
  }
  return lines ? id + 1 : id;
}

export function ctSolidsOf(layers: readonly BodyLayer[] | null | undefined): (ArrasSolid | null)[] | null {
  let out: (ArrasSolid | null)[] | null = null;
  if (layers) for (let i = 0; i < layers.length; i++) {
    const L = layers[i];
    if (!L || L.solidId === undefined) continue;
    (out ??= []).push(layerSolidOf(L));
  }
  return out;
}
export function ctSolidsSame(layers: readonly BodyLayer[] | null | undefined, kept: readonly (ArrasSolid | null)[] | null): boolean {
  let j = 0;
  if (layers) for (let i = 0; i < layers.length; i++) {
    const L = layers[i];
    if (!L || L.solidId === undefined) continue;
    if (kept === null || j >= kept.length || layerSolidOf(L) !== kept[j]) return false;
    j++;
  }
  return kept === null ? j === 0 : j === kept.length;
}
const _solidSerial = new WeakMap<ArrasSolid, number>();
let _nextSolidSerial = 1;
export function ctSolidKey(layers: readonly BodyLayer[] | null | undefined): string {
  if (!layers) return '';
  let key = '';
  for (let i = 0; i < layers.length; i++) {
    const L = layers[i];
    if (!L || L.solidId === undefined) continue;
    const s = layerSolidOf(L);
    let n = 0;
    if (s !== null) { n = _solidSerial.get(s) ?? 0; if (n === 0) { n = _nextSolidSerial++; _solidSerial.set(s, n); } }
    key += '|s' + n;
  }
  return key;
}

export function ctOutlineMesh(pts: [number, number][]): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < pts.length; i++) { h = Math.imul(h ^ Math.round(pts[i][0] * 4096), 16777619) >>> 0; h = Math.imul(h ^ Math.round(pts[i][1] * 4096), 16777619) >>> 0; }
  const key = 'o' + pts.length + '_' + h.toString(36);
  let id = _starIds.get(key);
  if (id === undefined) { id = CT_MESH_STAR0 + ctStarMeshes.length; ctStarMeshes.push({ sides: 0, depth: 0, curved: false, outline: pts }); _starIds.set(key, id); }
  return id;
}
export function ctLineMesh(): number {
  let id = _starIds.get('line');
  if (id === undefined) { id = CT_MESH_STAR0 + ctStarMeshes.length; ctStarMeshes.push({ sides: 0, depth: 0, curved: false, line: true }); _starIds.set('line', id); }
  return id;
}

export function ctStarMesh(sides: number, depth: number, curved: boolean): number {
  const q = Math.round(depth * 100);
  const key = (curved ? 'c' : 's') + sides + '_' + q;
  let id = _starIds.get(key);
  if (id === undefined) {
    id = CT_MESH_STAR0 + ctStarMeshes.length;
    ctStarMeshes.push({ sides, depth: q / 100, curved });
    _starIds.set(key, id);
  }
  return id;
}

export function polyMesh(sides: number): number {
  return sides >= 3 && sides <= CT_MESH_POLY_MAX_SIDES ? CT_MESH_POLY0 + sides - 3 : CT_MESH_CIRCLE;
}

export function ctLookMesh(p: { kind: string; sides?: number; inner?: number; points?: [number, number][] }): number {
  if (p.kind === 'circle') return CT_MESH_CIRCLE;
  if (p.kind === 'polygon') return polyMesh(p.sides as number);
  if (p.kind === 'star') return ctStarMesh(p.sides as number, 1 - (p.inner as number), false);
  if (p.kind === 'line') return ctLineMesh();
  if (p.kind === 'outline') {
    const pts = cleanOutline(p.points as [number, number][]);
    if (outlineFansFromMiddle(pts) || outlineFillTriangles(pts) !== null) return ctOutlineMesh(pts);
  }
  return -1;
}

export const CT_PART_STRIDE = 10;

const _glassOf = new WeakMap<readonly number[], number[]>();
export function ctGlassOf(parts: readonly number[]): readonly number[] | null { return _glassOf.get(parts) ?? null; }

function mapBody(c: string, dark: boolean): string { return bodyColorIn(c, dark); }
const _rgb = new Map<string, [number, number, number]>();
function rgbOf(hex: string): [number, number, number] {
  let v = _rgb.get(hex);
  if (!v) {
    let c = hex.charCodeAt(0) === 35 ? hex.slice(1) : hex;
    if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
    const n = parseInt(c, 16) || 0;
    v = [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
    _rgb.set(hex, v);
  }
  return v;
}
const BLACK_RGB: [number, number, number] = [0, 0, 0];

export function ctIconSpan(config: TankConfig): number {
  const sizePx = mapVal(config.tankSize ?? 9, 1, 100, GRID_SPACING, 10 * GRID_SPACING);
  const cc = computeCircumcircle(config.turrets || [], sizePx, config.tankSides ?? 0, config.bodyLayers, config.tankOpacity);
  return sizePx > 0 && cc.radius > 0 ? (2 * cc.radius) / sizePx : 1;
}

export function ctIconParts(config: TankConfig, dark: boolean, bodyOverride: string | undefined, out: number[], layerTeam?: string, barrels?: { t: Turret; at: number }[], nests = 0): void {
  const tankSides = config.tankSides ?? 0;
  const turrets: Turret[] = config.turrets || [];
  const layers: BodyLayer[] | undefined = config.bodyLayers;
  const sizePx = mapVal(config.tankSize ?? 9, 1, 100, GRID_SPACING, 10 * GRID_SPACING);

  const cc = computeCircumcircle(turrets, sizePx, tankSides, layers, config.tankOpacity);
  const k = cc.radius > 0 ? 1 / (2 * cc.radius) : 0;
  const cF = Math.cos(CT_ICON_FACING), sF = Math.sin(CT_ICON_FACING);
  let shOn = false, shX = 0, shY = 0;
  const emit = (mesh: number, x: number, y: number, rot: number, sx: number, sy: number,
    col: readonly number[], aspect: number) => {
    const dx = (shOn ? x + shX : x) - cc.centerX, dy = (shOn ? y + shY : y) - cc.centerY;
    out.push(mesh, k * (dx * cF - dy * sF), k * (dx * sF + dy * cF), rot + CT_ICON_FACING,
      k * sx, k * sy, col[0], col[1], col[2], aspect);
  };

  let glass: number[] | null = null;
  const see = (op: number | undefined): number => {
    const a = SMALL_FIX.R1267 !== 0 ? partOpacityOf(op) : 1;
    if (a >= 1) return -1;
    if (a <= 0) return -2;
    if (glass === null) { glass = _glassOf.get(out) ?? []; _glassOf.set(out, glass); }
    glass.push(out.length / CT_PART_STRIDE, 0, a);
    return glass.length - 3;
  };
  const seen = (at: number): void => {
    if (at < 0 || glass === null) return;
    const end = out.length / CT_PART_STRIDE;
    if (end > glass[at]) glass[at + 1] = end; else glass.length = at;
    if (glass.length === 0) { _glassOf.delete(out); glass = null; }
  };

  const body = rgbOf(bodyOverride !== undefined ? mapBody(bodyOverride, dark)
    : bodyFillIn(config.tankColor ?? '#3ca4cb', cmMapOf(config.tankColorMap), dark));
  const turretCol = (t: Turret) => rgbOf(turretFillIn(t.color, cmMapOf(t.colorMap), dark));

  const look = (lk: PlacedLook, cx: number, cy: number, facing: number, bodySz: number) => {
    const g = see(lk.alpha);
    if (g === -2) return;
    const items = lookList(lk).items; const unit = lookUnit(lk, bodySz);
    const cF2 = Math.cos(facing), sF2 = Math.sin(facing);
    for (let i = 0; i < items.length; i++) {
      const it = items[i], p = it.part;
      const mesh = ctLookMesh(p);
      if (mesh < 0) continue;
      const R = p.radius * unit;
      emit(mesh, cx + (it.lx * cF2 - it.ly * sF2) * unit, cy + (it.lx * sF2 + it.ly * cF2) * unit,
        p.kind === 'circle' ? 0 : facing + it.rot, R, p.kind === 'line' ? 1 : R, rgbOf(bodyFillIn(p.color, p.colorMap, dark)), 1);
    }
    seen(g);
  };
  const barrel = (t: Turret, sz: number, angle: number) => {
    const mx = t.xOffset * sz / 2, my = t.yOffset * sz / 2;
    const c = Math.cos(angle), s = Math.sin(angle);
    if (t.look !== undefined) { look(t.look, mx * c - my * s, mx * s + my * c, angle + t.angle, sz); return; }
    if (barrels !== undefined) barrels.push({ t, at: out.length });
    emit(CT_MESH_BARREL, mx * c - my * s, mx * s + my * c, angle + t.angle,
      mapVal(t.length, 1, 100, sz * 0.01, sz / 2 + sz * 10), mapVal(t.width, 0, 50, 0, sz * 0.96), turretCol(t), t.aspect ?? 1);
  };
  const auto = (t: Turret, sz: number, angle: number) => {
    const wa = angle + t.angle;
    const mx = t.xOffset * sz / 2, my = t.yOffset * sz / 2;
    const c = Math.cos(angle), s = Math.sin(angle);
    const wx = mx * c - my * s, wy = mx * s + my * c;
    const r = mapVal(t.autoCircleSize ?? 25, 0, 50, 0, sz * 0.96) * 0.7;
    const subs = t.autoSubTurrets && t.autoSubTurrets.length > 1
      ? t.autoSubTurrets.slice().sort((p, q) => (p.renderLayer ?? 0) - (q.renderLayer ?? 0)) : t.autoSubTurrets;
    const subsOf = (above: boolean) => {
      if (!subs || subs.length === 0) return;
      const ssz = r * 2;
      const ca = Math.cos(wa), sa = Math.sin(wa);
      for (let i = 0; i < subs.length; i++) {
        const u = subs[i];
        if ((u.aboveBase === true) !== above) continue;
        const g = see(u.opacity);
        if (g === -2) continue;
        const ux = u.xOffset * ssz / 2, uy = u.yOffset * ssz / 2;
        if (u.look !== undefined) { look(u.look, wx + ux * ca - uy * sa, wy + ux * sa + uy * ca, wa + u.angle, sz); seen(g); continue; }
        if (barrels !== undefined) barrels.push({ t: u, at: out.length });
        emit(CT_MESH_BARREL, wx + ux * ca - uy * sa, wy + ux * sa + uy * ca, wa + u.angle,
          mapVal(u.length, 1, 100, ssz * 0.01, ssz / 2 + ssz * 10), mapVal(u.width, 0, 50, 0, ssz * 0.96), turretCol(u), u.aspect ?? 1);
        seen(g);
      }
    };
    subsOf(false);
    if (!t.autoCircleHidden) {
      const col = t.autoCircleColorMatch ? body : turretCol(t);
      const ab = t.autoCircleBaseSides ?? 0;
      const abd = autoBaseDepth(ab, t.autoCircleBaseDepth);
      if (ab >= 3) emit(abd > 0 ? ctStarMesh(Math.floor(ab), abd, false) : polyMesh(ab), wx, wy, wa + autoBaseTurn(ab, abd), r, r, col, 1);
      else emit(CT_MESH_CIRCLE, wx, wy, 0, r, r, col, 1);
      if (t.autoCircleHealer) emit(CT_MESH_CROSS, wx, wy, wa, HEALER_CROSS_SCALE * r * 2, HEALER_CROSS_SCALE * r * 2, rgbOf(healerCrossFillIn(dark)), 1);
    }
    subsOf(true);
  };
  const turret = (t: Turret, sz: number, angle: number) => {
    const g = see(t.opacity);
    if (g === -2) return;
    if (t.turretType === 'auto') auto(t, sz, angle); else barrel(t, sz, angle);
    seen(g);
  };

  const sorted: Turret[] = turrets.length > 0 ? sortTurretsByLayer(turrets).slice() : [];
  buildTurretLayerFlags(sorted, layers);
  const onLayer = getTurretOnLayer().slice(0, sorted.length);
  const layerOf = getTurretLayerOrder().slice(0, sorted.length); void layerOf;
  const ownerOf = getTurretLayerRef().slice(0, sorted.length);
  const layerList: BodyLayer[] = layers && layers.length > 0 ? layers.slice().sort(bodyLayerCmp) : [];

  const layer = (L: BodyLayer) => {
    const lsz = sizePx * L.sizeRatio;
    shOn = layerIsPlaced(L); shX = shOn ? (L.x || 0) * sizePx / 2 : 0; shY = shOn ? (L.y || 0) * sizePx / 2 : 0;
    const lw = layerColourOf(L, bodyOverride !== undefined, layerTeam !== undefined);
    let col = lw === LAYER_BODY ? body : lw === LAYER_TEAM ? rgbOf(mapBody(layerTeam!, dark)) : rgbOf(bodyFillIn(L.color, cmMapOf(L.colorMap), dark));
    if (dark && L.intangible) col = BLACK_RGB;
    for (let i = 0; i < sorted.length; i++) if (!sorted[i].aboveTankBody && ownerOf[i] === L) turret(sorted[i], lsz, 0);
    const half = lsz / 2;
    const init = L.initialAngle || 0;
    const lo = layerOutlineOf(L) !== null ? ctLookMesh({ kind: 'outline', points: L.outline }) : -1;
    const ls = layerSolidOf(L);
    const g = see(L.opacity);
    if (g === -2) {
    } else if (ls !== null) {
      const sf = ctSolidMesh(ls, false), sl = ctSolidMesh(ls, true), n = L.copies > 1 ? L.copies : 1;
      for (let c = 0; c < n; c++) { const a = (Math.PI * 2 * c) / n + init; emit(sf, 0, 0, a, half, half, col, 1); emit(sl, 0, 0, a, half, half, col, 1); }
    } else if (lo >= 0) {
      const n = L.copies > 1 ? L.copies : 1;
      for (let c = 0; c < n; c++) emit(lo, 0, 0, (Math.PI * 2 * c) / n + init, half, half, col, 1);
    } else if (L.sides < 3) {
      emit(CT_MESH_CIRCLE, 0, 0, 0, half, half, col, 1);
    } else {
      const vh = half * getRealSizeFactor(L.sides);
      const mesh = L.starDepth > 0 ? ctStarMesh(L.sides, L.starDepth, L.starCurved) : polyMesh(L.sides);
      const n = L.copies > 1 ? L.copies : 1;
      for (let c = 0; c < n; c++) emit(mesh, 0, 0, (Math.PI * 2 * c) / n + init, vh, vh, col, 1);
    }
    if (L.showHealerCross && g !== -2) emit(CT_MESH_CROSS, 0, 0, init, HEALER_CROSS_SCALE * lsz, HEALER_CROSS_SCALE * lsz, rgbOf(healerCrossFillIn(dark)), 1);
    seen(g);
    for (let i = 0; i < sorted.length; i++) if (sorted[i].aboveTankBody && ownerOf[i] === L) turret(sorted[i], lsz, 0);
    shOn = false; shX = 0; shY = 0;
  };

  for (const L of layerList) if (L.renderOrder >= 0) layer(L);
  for (let i = 0; i < sorted.length; i++) if (!sorted[i].aboveTankBody && !onLayer[i]) turret(sorted[i], sizePx, 0);
  const bg = see(config.tankOpacity);
  if (bg === -2) {
  } else if (tankSides < 3) {
    emit(CT_MESH_CIRCLE, 0, 0, 0, sizePx / 2, sizePx / 2, body, 1);
    for (let i = 1; i <= nests; i++) { const v = sizePx / 2 * Math.pow(labyDownscale(tankSides), i); emit(CT_MESH_CIRCLE, 0, 0, 0, v, v, body, 1); }
  } else {
    const n = Math.floor(tankSides);
    const vh = (sizePx / 2) * getRealSizeFactor(n);
    const rot = ((n >= 4 && n % 2 === 0) ? -Math.PI / n : 0) + (tankSides % 1) * Math.PI * 2;
    const depth = config.tankShapeDepth ?? 0;
    emit(depth > 0 ? ctStarMesh(n, depth, config.tankShapeCurved ?? false) : polyMesh(n), 0, 0, rot, vh, vh, body, 1);
    for (let i = 1; i <= nests; i++) { const v = vh * Math.pow(labyDownscale(n), i); emit(polyMesh(n), 0, 0, i % 2 !== 0 ? rot + Math.PI / n : rot, v, v, body, 1); }
  }
  if (config.isHealer && bg !== -2) emit(CT_MESH_CROSS, 0, 0, 0, HEALER_CROSS_SCALE * sizePx, HEALER_CROSS_SCALE * sizePx, rgbOf(healerCrossFillIn(dark)), 1);
  seen(bg);
  for (let i = 0; i < sorted.length; i++) if (sorted[i].aboveTankBody && !onLayer[i]) turret(sorted[i], sizePx, 0);
  for (const L of layerList) if (L.renderOrder < 0) layer(L);
}

export function ctProjectileConfig(d: Partial<CustomProjectileDesign>, color: string | undefined, colorMap: number | undefined): TankConfig {
  return {
    tankSides: d.shape ?? 0, tankShapeDepth: d.trapDepth ?? 0, tankShapeCurved: d.trapCurved ?? false, tankSize: 9,
    tankColor: color, tankColorMap: colorMap, turrets: d.turrets || [], bodyLayers: d.bodyLayers || [],
  } as unknown as TankConfig;
}

const SHOT_OFF = 0.13;
const SHOT_LEAST = 0.2, SHOT_LEAST_RICH = 0.3;
const far = (x: number, y: number): number => Math.sqrt(x * x + y * y);
function reachOf(out: readonly number[], from: number, x: number, y: number): number {
  let m = 0;
  for (let o = from; o < out.length; o += CT_PART_STRIDE) {
    const dx = out[o + 1] - x, dy = out[o + 2] - y, len = out[o + 4];
    if (out[o] !== CT_MESH_BARREL) { m = Math.max(m, far(dx, dy) + len); continue; }
    const c = Math.cos(out[o + 3]), s = Math.sin(out[o + 3]), w = out[o + 5] / 2, t = w * out[o + 9], tx = dx + c * len, ty = dy + s * len;
    m = Math.max(m, far(dx - s * w, dy + c * w), far(dx + s * w, dy - c * w), far(tx - s * t, ty + c * t), far(tx + s * t, ty - c * t));
  }
  return m;
}
function offPart(out: readonly number[], o: number, x: number, y: number): number {
  const dx = x - out[o + 1], dy = y - out[o + 2], len = out[o + 4];
  if (out[o] !== CT_MESH_BARREL) return far(dx, dy) - len;
  const c = Math.cos(out[o + 3]), s = Math.sin(out[o + 3]), u = dx * c + dy * s, v = Math.abs(dy * c - dx * s), a = out[o + 5] / 2, b = a * out[o + 9];
  if (u >= 0 && u <= len && v <= a + ((b - a) * u) / (len || 1)) return 0;
  const q = len * len + (b - a) * (b - a), k = q > 0 ? Math.max(0, Math.min(1, (u * len + (v - a) * (b - a)) / q)) : 0;
  return Math.min(far(u, Math.max(0, v - a)), far(u - len, Math.max(0, v - b)), far(u - k * len, v - a - k * (b - a)));
}
function middleOf(out: readonly number[], from: number, x0: number, y0: number, x1: number, y1: number): number {
  let lo = 0, hi = 1;
  for (let i = 0; i < 24; i++) {
    const a = lo + (hi - lo) / 3, b = hi - (hi - lo) / 3;
    if (reachOf(out, from, x0 + (x1 - x0) * a, y0 + (y1 - y0) * a) <= reachOf(out, from, x0 + (x1 - x0) * b, y0 + (y1 - y0) * b)) hi = b; else lo = a;
  }
  return (lo + hi) / 2;
}
function layParts(out: number[], from: number, x: number, y: number, turn: number, k: number, tx: number, ty: number): void {
  const c = Math.cos(turn) * k, s = Math.sin(turn) * k;
  for (let o = from; o < out.length; o += CT_PART_STRIDE) {
    const dx = out[o + 1] - x, dy = out[o + 2] - y;
    out[o + 1] = tx + dx * c - dy * s; out[o + 2] = ty + dx * s + dy * c;
    out[o + 3] += turn; out[o + 4] *= k; out[o + 5] *= k;
  }
}

export function ctIconPartsShot(config: TankConfig, dark: boolean, bodyOverride: string | undefined, out: number[], guns: readonly string[]): number {
  const S = CT_PART_STRIDE, cF = Math.cos(CT_ICON_FACING), sF = Math.sin(CT_ICON_FACING), barrels: { t: Turret; at: number }[] = [];
  ctIconParts(config, dark, bodyOverride, out, undefined, barrels);
  const sizePx = mapVal(config.tankSize ?? 9, 1, 100, GRID_SPACING, 10 * GRID_SPACING);
  const cc = computeCircumcircle(config.turrets || [], sizePx, config.tankSides ?? 0, config.bodyLayers, config.tankOpacity), k = cc.radius > 0 ? 1 / (2 * cc.radius) : 0;
  const ox = k * (cc.centerY * sF - cc.centerX * cF), oy = -k * (cc.centerX * sF + cc.centerY * cF), wide = k * sizePx;
  let gun: Turret | null = null, g = 0, best = Infinity;
  for (const b of barrels) {
    if (guns.indexOf(b.t.id) < 0) continue;
    const a = out[b.at + 3] - CT_ICON_FACING, side = Math.abs((out[b.at + 2] - oy) * cF - (out[b.at + 1] - ox) * sF);
    const rank = Math.round(Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) * 1000) * 1000 + Math.round(side * 1000) - out[b.at + 4] / 2;
    if (rank < best) { best = rank; gun = b.t; g = b.at; }
  }
  const pt = gun !== null ? gun.projectileType : undefined;
  if (gun === null || !pt || pt.tankAsProjectile) return 1;
  const design = pt.customProjectileDesign, food = pt.foodShape, turrets = design?.turrets ?? [], bodyLayers = design?.bodyLayers ?? [];
  const own = pt.color !== 'inherit' && !!pt.color, bare = turrets.length === 0 && bodyLayers.length === 0;
  const shot = ctProjectileConfig(food ? { shape: food.sides + crasherFacingOffsetOf(food.sides) / (Math.PI * 2), turrets, bodyLayers }
    : { shape: pt.shape, trapDepth: pt.trapDepth, trapCurved: pt.trapCurved, turrets, bodyLayers },
  own ? pt.color : config.tankColor, own ? pt.colorMap : config.tankColorMap);
  const from = out.length, nests = food && (bare || SMALL_FIX.C155 !== 0) ? Math.min(5, food.nested || 0) : 0;
  ctIconParts(shot, dark, bodyOverride, out, undefined, undefined, nests);
  const m = middleOf(out, from, -cF, -sF, cF, sF) * 2 - 1, half = reachOf(out, from, m * cF, m * sF);
  const c = Math.cos(out[g + 3]), s = Math.sin(out[g + 3]), mx = out[g + 1] + c * out[g + 4], my = out[g + 2] + s * out[g + 4];
  const real = out[g + 5] * (pt.size || 1) * ctIconSpan(shot) * 2 * half, most = Math.max(real, wide), least = bare && nests === 0 ? SHOT_LEAST : SHOT_LEAST_RICH;
  const away = (w: number): number => {
    let t = SHOT_OFF + w / 2;
    for (let i = 0; i < 60; i++) {
      let near = Infinity;
      for (let o = 0; o < from; o += S) near = Math.min(near, offPart(out, o, mx + c * t, my + s * t));
      if (near >= SHOT_OFF + w / 2 - 1e-4) break;
      t += Math.max(SHOT_OFF + w / 2 - near, 0.002);
    }
    return t;
  };
  const share = (w: number): number => { const t = away(w); return Math.min(1, 1 / (0.5 + far(mx + c * t, my + s * t) + w / 2)); };
  let w = real;
  for (let i = 0; i < 12 && w < most && w * share(w) < least; i++) w = Math.min(most, 1.02 * least / share(w));
  const t = away(w), tx = mx + c * t, ty = my + s * t;
  layParts(out, from, m * cF, m * sF, out[g + 3] - CT_ICON_FACING, w / (2 * half), tx, ty);
  if (reachOf(out, 0, 0, 0) <= 0.5 + 1e-6) return 1;
  const q = middleOf(out, 0, 0, 0, tx, ty), fit = Math.min(1, 0.5 / reachOf(out, 0, q * tx, q * ty));
  layParts(out, 0, q * tx, q * ty, 0, fit, 0, 0);
  return fit;
}

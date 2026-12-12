import type { PackData, PackPiece } from './packBuild';
import { inDrawnBody } from './realmBody';

export const LOOK_ON_GUN = 0.15;
export const LOOK_STACK = 0.15;
const N = 16;
const SAMPLE_MARGIN = 0.03;

const mapVal = (v: number, a: number, b: number, c: number, d: number): number => c + ((v - a) / (b - a)) * (d - c);
const num = (v: unknown, d: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);

interface LookPart { id: string; piece: PackPiece; auto: boolean; under: boolean; x: number; y: number; r: number; sweep: number; ux: number; uy: number; len: number; hw: number; fires: boolean; }

export function pieceFires(t: PackPiece): boolean {
  if (!t) return false;
  if (t.turretType === 'auto') return (t.autoSubTurrets || []).some((s) => s.turretType !== 'decorative' && num(s.bps, 0) > 0);
  return t.turretType !== 'decorative' && num(t.bps, 0) > 0;
}

function partsOf(d: PackData): LookPart[] {
  const layers = Array.isArray(d.bodyLayers) ? d.bodyLayers : [];
  const plateOf = (t: PackPiece) => { for (const L of layers) if (Array.isArray(L.turretIds) && L.turretIds.indexOf(t.id) >= 0) return L; return null; };
  const list: { t: PackPiece; i: number }[] = [];
  const ts = d.turrets || [];
  for (let i = 0; i < ts.length; i++) if (ts[i] && !ts[i].mountedTurretId) list.push({ t: ts[i], i });
  list.sort((p, q) => ((p.t.aboveTankBody ? 1 : 0) - (q.t.aboveTankBody ? 1 : 0)) || (num(p.t.renderLayer, 0) - num(q.t.renderLayer, 0)) || (p.i - q.i));
  const out: LookPart[] = [];
  for (const { t } of list) {
    const L = plateOf(t), s = L ? num(L.sizeRatio, 1) : 1, ox = L ? num(L.x, 0) : 0, oy = L ? num(L.y, 0) : 0;
    const x = ox + num(t.xOffset, 0) * s, y = oy + num(t.yOffset, 0) * s, under = !t.aboveTankBody;
    if (t.turretType === 'auto') {
      const r = mapVal(num(t.autoCircleSize, 25), 0, 50, 0, 1.92) * 0.7 * s;
      let sweep = t.autoCircleHidden ? 0 : r;
      for (const u of t.autoSubTurrets || []) {
        const reach = Math.hypot(num(u.xOffset, 0), num(u.yOffset, 0)) * r + mapVal(num(u.length, 1), 1, 100, 0.02, 21) * r;
        const hw = mapVal(num(u.width, 0), 0, 50, 0, 1.92) * r * Math.max(1, num(u.aspect, 1)) / 2;
        sweep = Math.max(sweep, Math.hypot(reach, hw));
      }
      out.push({ id: t.id, piece: t, auto: true, under, x, y, r: t.autoCircleHidden ? 0 : r, sweep, ux: 1, uy: 0, len: 0, hw: 0, fires: pieceFires(t) });
    } else {
      const a = num(t.angle, 0), len = mapVal(num(t.length, 1), 1, 100, 0.02, 21) * s;
      const hw = mapVal(num(t.width, 0), 0, 50, 0, 1.92) * s * Math.max(1, num(t.aspect, 1)) / 2;
      out.push({ id: t.id, piece: t, auto: false, under, x, y, r: 0, sweep: 0, ux: Math.cos(a), uy: Math.sin(a), len, hw, fires: pieceFires(t) });
    }
  }
  return out;
}

const inDisc = (px: number, py: number, cx: number, cy: number, r: number): boolean => (px - cx) * (px - cx) + (py - cy) * (py - cy) <= r * r;
const inGun = (px: number, py: number, g: LookPart): boolean => {
  const dx = px - g.x, dy = py - g.y;
  const al = dx * g.ux + dy * g.uy, ac = Math.abs(-dx * g.uy + dy * g.ux);
  return al >= 0 && al <= g.len && ac <= g.hw;
};
type Box = [number, number, number, number];
const gunBox = (g: LookPart): Box => { const ex = g.x + g.ux * g.len, ey = g.y + g.uy * g.len, m = g.hw; return [Math.min(g.x, ex) - m, Math.min(g.y, ey) - m, Math.max(g.x, ex) + m, Math.max(g.y, ey) + m]; };
const discBox = (x: number, y: number, r: number): Box => [x - r, y - r, x + r, y + r];
const boxesMeet = (a: Box, b: Box): boolean => a[0] <= b[2] && b[0] <= a[2] && a[1] <= b[3] && b[1] <= a[3];

function share(lowIn: (x: number, y: number) => boolean, lowBox: Box, highIn: (x: number, y: number) => boolean, highBox: Box, hidden: ((x: number, y: number) => boolean) | null): number {
  if (!boxesMeet(lowBox, highBox)) return 0;
  const [x0, y0, x1, y1] = lowBox;
  let n = 0, hit = 0;
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
    const px = x0 + (x1 - x0) * i / N, py = y0 + (y1 - y0) * j / N;
    if (!lowIn(px, py) || (hidden !== null && hidden(px, py))) continue;
    n++; if (highIn(px, py)) hit++;
  }
  return n ? hit / n : 0;
}

function standsInAir(d: PackData, t: PackPiece): boolean {
  if (!t || t.turretType !== 'auto' || t.mountedTurretId) return false;
  const x = num(t.xOffset, 0), y = num(t.yOffset, 0), dist = Math.hypot(x, y);
  let reach = 1;
  for (const L of d.bodyLayers || []) { const s = num(L.sizeRatio, 1) + Math.hypot(num(L.x, 0), num(L.y, 0)); if (Number.isFinite(s) && s > reach) reach = s; }
  if (dist <= reach) return false;
  const r = mapVal(num(t.autoCircleSize, 25), 0, 50, 0, 1.92) * 0.7;
  for (const b of d.turrets || []) {
    if (b.turretType === 'auto' || b.mountedTurretId) continue;
    const a = num(b.angle, 0), ux = Math.cos(a), uy = Math.sin(a);
    const len = mapVal(num(b.length, 1), 1, 100, 0.02, 21), hw = (mapVal(num(b.width, 0), 0, 50, 0, 1.92) * Math.max(1, num(b.aspect, 1))) / 2;
    const px = x - num(b.xOffset, 0), py = y - num(b.yOffset, 0);
    const along = px * ux + py * uy, across = Math.abs(-px * uy + py * ux);
    if (along >= -r / 2 && along <= len + r / 2 && across <= hw + r / 2) return false;
  }
  return true;
}

export interface LookResult { ok: boolean; why: string | null; dropped: number; pair: [string, string] | null; }

export function realmLookFix(d: PackData, groups: ReadonlyMap<string, ReadonlySet<string>>): LookResult {
  const ts = d.turrets || [];
  const added = new Set<string>();
  for (const g of groups.values()) for (const id of g) added.add(id);
  if (added.size === 0) return { ok: true, why: null, dropped: 0, pair: null };
  const isAdded = (id: string) => added.has(id);
  const groupOf = new Map<string, string>();
  for (const [slot, ids] of groups) for (const id of ids) groupOf.set(id, slot);
  let dropped = 0;
  {
    const parts = partsOf(d);
    const hidden = (px: number, py: number) => inDrawnBody(px, py, num(d.tankSides, 0));
    const off = new Set<string>();
    for (const A of parts) {
      if (!A.auto || !isAdded(A.id) || A.r <= 0) continue;
      for (const G of parts) {
        if (G.auto || isAdded(G.id) || !G.fires) continue;
        const gunSeen = G.under ? (px: number, py: number) => inGun(px, py, G) && !hidden(px, py) : (px: number, py: number) => inGun(px, py, G);
        const s = share((px, py) => inDisc(px, py, A.x, A.y, A.r), discBox(A.x, A.y, A.r), gunSeen, gunBox(G), A.under ? hidden : null);
        if (s > LOOK_ON_GUN - SAMPLE_MARGIN) { off.add(A.id); break; }
      }
    }
    if (off.size) {
      for (const A of parts) {
        if (!off.has(A.id)) continue;
        for (const B of parts) if (B.auto && isAdded(B.id) && !off.has(B.id) && Math.abs(B.x - A.x) < 0.05 && Math.abs(B.y + A.y) < 0.05) off.add(B.id);
      }
      d.turrets = ts.filter((t) => !off.has(t.id));
      dropped = off.size;
      for (const L of d.bodyLayers || []) if (Array.isArray(L.turretIds)) L.turretIds = L.turretIds.filter((id) => !off.has(id));
      if (d.primaryTurretId && off.has(d.primaryTurretId)) d.primaryTurretId = null;
    }
  }
  for (const [slot, ids] of groups) {
    const left = d.turrets.filter((t) => ids.has(t.id));
    if (left.length === 0 || !left.some(pieceFires)) return { ok: false, why: 'the ' + slot + ' add-on is left with no piece that fires', dropped, pair: null };
    if (slot === 'ring' && left.filter((t) => t.turretType === 'auto').length < 2 && ts.filter((t) => ids.has(t.id) && t.turretType === 'auto').length >= 2) return { ok: false, why: 'the ring is left with one turret', dropped, pair: null };
  }
  {
    const onLayer = new Set<string>();
    for (const L of d.bodyLayers || []) for (const id of L.turretIds || []) onLayer.add(id);
    let lowUnder = 0, lowOver = 0;
    for (const t of d.turrets) {
      if (isAdded(t.id) && t.turretType === 'auto') continue;
      if (onLayer.has(t.id)) continue;
      if (t.aboveTankBody) lowOver = Math.min(lowOver, num(t.renderLayer, 0)); else lowUnder = Math.min(lowUnder, num(t.renderLayer, 0));
    }
    for (const t of d.turrets) {
      if (!isAdded(t.id) || t.turretType !== 'auto' || t.alwaysAbove === true || onLayer.has(t.id)) continue;
      t.renderLayer = (t.aboveTankBody ? lowOver : lowUnder) - 1;
    }
  }
  {
    const parts = partsOf(d);
    const hidden = (px: number, py: number) => inDrawnBody(px, py, num(d.tankSides, 0));
    for (let hi = 0; hi < parts.length; hi++) for (let lo = 0; lo < hi; lo++) {
      const H = parts[hi], L = parts[lo];
      if ((groupOf.get(H.id) ?? '') === (groupOf.get(L.id) ?? '')) continue;
      const hid = L.under ? hidden : null;
      let s = 0, kind = '';
      if (H.auto && !L.auto) {
        if (H.r > 0) { s = share((px, py) => inGun(px, py, L), gunBox(L), (px, py) => inDisc(px, py, H.x, H.y, H.r), discBox(H.x, H.y, H.r), hid); kind = 'ON-GUN'; }
        if (s <= LOOK_STACK - SAMPLE_MARGIN && H.under === L.under) { s = share((px, py) => inGun(px, py, L), gunBox(L), (px, py) => inDisc(px, py, H.x, H.y, H.sweep) && !inDisc(px, py, H.x, H.y, H.r), discBox(H.x, H.y, H.sweep), hid); kind = 'CROSS'; }
      } else if (H.auto && L.auto && L.r > 0) {
        s = share((px, py) => inDisc(px, py, L.x, L.y, L.r), discBox(L.x, L.y, L.r), (px, py) => inDisc(px, py, H.x, H.y, H.sweep) && !inDisc(px, py, H.x, H.y, H.r), discBox(H.x, H.y, H.sweep), hid); kind = 'SWEEP';
      } else if (!H.auto && L.auto && L.r > 0) {
        s = share((px, py) => inDisc(px, py, L.x, L.y, L.r), discBox(L.x, L.y, L.r), (px, py) => inGun(px, py, H), gunBox(H), hid); kind = 'GUN-ON';
      }
      if (s > LOOK_STACK - SAMPLE_MARGIN) return { ok: false, why: kind + ' ' + s.toFixed(2) + ': ' + H.id + ' over ' + L.id, dropped, pair: [H.id, L.id] };
    }
    for (const t of d.turrets) if (isAdded(t.id) && standsInAir(d, t)) return { ok: false, why: 'AIR: ' + t.id, dropped, pair: null };
  }
  return { ok: true, why: null, dropped, pair: null };
}

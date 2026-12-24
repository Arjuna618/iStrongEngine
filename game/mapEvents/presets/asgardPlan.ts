export interface PlanRect { gx: number; gy: number; cw: number; ch: number; }
export type PlanSide = 'left' | 'right' | 'top' | 'bottom';

export const ASGARD_PLAN = {
  MAP_SCALE: 8,
  MARGIN: 5,
  ROOM_W: 19, ROOM_H: 13, LAST_W: 27,
  CORRIDOR: 4, SHORT: 2,
  HALL_W: 8, FORGE: 7, FORGE_TOP_H: 5, FORGE_LAST: 9,
  DOOR: 3,
} as const;

export interface PlanRoom { readonly name: string; readonly region: number; readonly col: number; readonly row: number; readonly forge: PlanSide | null; readonly blocks: readonly (readonly [number, number, number, number])[]; }
export const ASGARD_ROOMS: readonly PlanRoom[] = Object.freeze([
  { name: 'Crasher Hall', region: 0, col: 0, row: 0, forge: null, blocks: [[4, 3, 2, 2], [13, 3, 2, 2], [4, 8, 2, 2], [13, 8, 2, 2]] },
  { name: 'Sentry Yard', region: 0, col: 1, row: 0, forge: null, blocks: [[5, 2, 1, 3], [13, 2, 1, 3], [5, 8, 1, 3], [13, 8, 1, 3], [9, 6, 1, 1]] },
  { name: 'Sentinel Court', region: 0, col: 2, row: 0, forge: null, blocks: [[5, 3, 3, 1], [11, 3, 3, 1], [5, 9, 3, 1], [11, 9, 3, 1], [8, 6, 3, 1]] },
  { name: 'Elite Arena', region: 0, col: 3, row: 0, forge: 'right', blocks: [[4, 3, 3, 1], [4, 4, 1, 1], [12, 3, 3, 1], [14, 4, 1, 1], [4, 9, 3, 1], [4, 8, 1, 1], [12, 9, 3, 1], [14, 8, 1, 1]] },
  { name: 'Mystical Garden', region: 1, col: 3, row: 1, forge: 'right', blocks: [[4, 3, 1, 1], [14, 3, 1, 1], [4, 9, 1, 1], [14, 9, 1, 1], [7, 6, 1, 1], [11, 6, 1, 1]] },
  { name: 'Nester Hive', region: 2, col: 2, row: 1, forge: 'top', blocks: [[4, 3, 4, 1], [11, 3, 4, 1], [4, 9, 4, 1], [11, 9, 4, 1], [9, 6, 1, 1]] },
  { name: 'Rogue Alley', region: 3, col: 1, row: 1, forge: 'top', blocks: [[4, 2, 1, 4], [14, 7, 1, 4], [4, 9, 3, 1], [12, 3, 3, 1], [9, 5, 1, 3]] },
  { name: 'Terrestrial Field', region: 4, col: 0, row: 1, forge: 'left', blocks: [[5, 4, 3, 1], [11, 4, 3, 1], [5, 8, 3, 1], [11, 8, 3, 1]] },
  { name: 'Celestial Temple', region: 5, col: 0, row: 2, forge: 'left', blocks: [[9, 3, 1, 2], [9, 8, 1, 2], [5, 6, 2, 1], [12, 6, 2, 1]] },
  { name: 'Eternal Throne', region: 6, col: 1, row: 2, forge: 'top', blocks: [[3, 3, 1, 1], [15, 3, 1, 1], [3, 9, 1, 1], [15, 9, 1, 1]] },
  { name: 'Legionary Keep', region: 7, col: 2, row: 2, forge: 'right', blocks: [[6, 3, 2, 2], [19, 3, 2, 2], [6, 8, 2, 2], [19, 8, 2, 2], [13, 3, 1, 1], [13, 9, 1, 1]] },
] as const);

export interface PlanButton { readonly gx: number; readonly gy: number; readonly face: PlanSide; readonly eye: PlanRect | null; }
export interface PlanWay { readonly doorA: PlanRect; readonly corridor: PlanRect; readonly doorB: PlanRect; readonly button: PlanButton; }
export interface PlanForge { readonly room: PlanRect; readonly door: PlanRect; readonly corridor: PlanRect; readonly button: PlanButton; }
export interface PlanRoomAt extends PlanRoom {
  readonly rect: PlanRect;
  readonly entry: PlanSide;
  readonly inside: PlanRect;
  readonly arrive: PlanRect;
  readonly way: PlanWay;
  readonly forgeAt: PlanForge | null;
}
export interface AsgardLayout {
  readonly gridCells: number; readonly gridCellsY: number;
  readonly hall: PlanRect; readonly rooms: readonly PlanRoomAt[];
  readonly walls: readonly PlanRect[]; readonly eyes: readonly PlanRect[];
  readonly open: (x: number, y: number) => boolean;
  readonly wall: (x: number, y: number) => boolean;
  readonly guns: readonly (readonly [number, number])[];
}

const rect = (gx: number, gy: number, cw: number, ch: number): PlanRect => ({ gx, gy, cw, ch });
const opposite: Readonly<Record<PlanSide, PlanSide>> = { left: 'right', right: 'left', top: 'bottom', bottom: 'top' };

export function joinSquares(has: (x: number, y: number) => boolean, w: number, h: number): PlanRect[] {
  const out: { gx: number; gy: number; cw: number; ch: number }[] = [];
  let above = new Map<string, { gx: number; gy: number; cw: number; ch: number }>();
  for (let y = 0; y < h; y++) {
    const now = new Map<string, { gx: number; gy: number; cw: number; ch: number }>();
    for (let x = 0; x < w; x++) {
      if (!has(x, y)) continue;
      const x0 = x;
      while (x + 1 < w && has(x + 1, y)) x++;
      const k = x0 + ':' + x, b = above.get(k);
      if (b) { b.ch++; now.set(k, b); } else { const nb = { gx: x0, gy: y, cw: x - x0 + 1, ch: 1 }; out.push(nb); now.set(k, nb); }
    }
    above = now;
  }
  return out;
}

function passage(from: PlanRect, side: PlanSide, length: number): { doorA: PlanRect; corridor: PlanRect; doorB: PlanRect } {
  const D = ASGARD_PLAN.DOOR, cx = from.gx + ((from.cw - D) >> 1), cy = from.gy + ((from.ch - D) >> 1);
  if (side === 'right') { const x = from.gx + from.cw; return { doorA: rect(x, cy, 1, D), corridor: rect(x + 1, cy, length, D), doorB: rect(x + 1 + length, cy, 1, D) }; }
  if (side === 'left') { const x = from.gx - 1; return { doorA: rect(x, cy, 1, D), corridor: rect(x - length, cy, length, D), doorB: rect(x - length - 1, cy, 1, D) }; }
  if (side === 'bottom') { const y = from.gy + from.ch; return { doorA: rect(cx, y, D, 1), corridor: rect(cx, y + 1, D, length), doorB: rect(cx, y + 1 + length, D, 1) }; }
  const y = from.gy - 1; return { doorA: rect(cx, y, D, 1), corridor: rect(cx, y - length, D, length), doorB: rect(cx, y - length - 1, D, 1) };
}
function buttonBy(door: PlanRect, side: PlanSide, eye: boolean): PlanButton {
  const across = side === 'left' || side === 'right';
  const gx = across ? door.gx : door.gx + door.cw, gy = across ? door.gy + door.ch : door.gy;
  return { gx, gy, face: opposite[side], eye: eye ? rect(across ? gx : gx + 1, across ? gy + 1 : gy, 1, 1) : null };
}

let _made: AsgardLayout | null = null;
export function asgardLayout(): AsgardLayout {
  if (_made) return _made;
  const P = ASGARD_PLAN, M = P.MARGIN;
  const x0 = M + 1 + P.HALL_W + 1 + P.SHORT + 1, y0 = M + 1;
  const pitchX = P.ROOM_W + P.CORRIDOR + 2, gapY = 1 + P.SHORT + 1 + P.FORGE_TOP_H + 1, pitchY = P.ROOM_H + gapY;
  const hall = rect(M + 1, y0, P.HALL_W, P.ROOM_H);
  const rectOf = (r: PlanRoom, i: number): PlanRect => rect(x0 + r.col * pitchX, y0 + r.row * pitchY, i === ASGARD_ROOMS.length - 1 ? P.LAST_W : P.ROOM_W, P.ROOM_H);
  const rooms: PlanRoomAt[] = [];
  for (let i = 0; i < ASGARD_ROOMS.length; i++) {
    const r = ASGARD_ROOMS[i], at = rectOf(r, i);
    const before = i === 0 ? null : ASGARD_ROOMS[i - 1], from = i === 0 ? hall : rooms[i - 1].rect;
    const side: PlanSide = before === null ? 'right' : before.row !== r.row ? 'bottom' : before.col < r.col ? 'right' : 'left';
    const p = passage(from, side, before === null ? P.SHORT : side === 'bottom' ? gapY - 2 : P.CORRIDOR);
    const entry = opposite[side];
    const inside = entry === 'left' ? rect(at.gx + 2, at.gy, at.cw - 2, at.ch) : entry === 'right' ? rect(at.gx, at.gy, at.cw - 2, at.ch) : rect(at.gx, at.gy + 2, at.cw, at.ch - 2);
    const D = P.DOOR, my = at.gy + ((at.ch - D) >> 1), mx = at.gx + ((at.cw - D) >> 1);
    const arrive = entry === 'left' ? rect(at.gx + 1, my, 3, D) : entry === 'right' ? rect(at.gx + at.cw - 4, my, 3, D) : rect(mx, at.gy + 1, D, 3);
    let forgeAt: PlanForge | null = null;
    if (r.forge) {
      const f = passage(at, r.forge, P.SHORT), n = i === ASGARD_ROOMS.length - 1 ? P.FORGE_LAST : P.FORGE, h = r.forge === 'top' ? P.FORGE_TOP_H : n;
      const room = r.forge === 'right' ? rect(f.doorB.gx + 1, at.gy + ((at.ch - n) >> 1), n, n) : r.forge === 'left' ? rect(f.doorB.gx - n, at.gy + ((at.ch - n) >> 1), n, n) : rect(at.gx + ((at.cw - n) >> 1), f.doorB.gy - h, n, h);
      const c = f.corridor, b = f.doorB;
      const corridor = r.forge === 'right' ? rect(c.gx, c.gy, c.cw + 1, c.ch) : r.forge === 'left' ? rect(b.gx, c.gy, c.cw + 1, c.ch) : rect(c.gx, b.gy, c.cw, c.ch + 1);
      forgeAt = { room, door: f.doorA, corridor, button: buttonBy(f.doorA, r.forge, true) };
    }
    rooms.push({ ...r, rect: at, entry, inside, arrive, way: { ...p, button: buttonBy(p.doorA, side, false) }, forgeAt });
  }
  let gx1 = 0, gy1 = 0;
  const all: PlanRect[] = [hall];
  for (const r of rooms) { all.push(r.rect, r.way.doorA, r.way.corridor, r.way.doorB); if (r.forgeAt) all.push(r.forgeAt.room, r.forgeAt.door, r.forgeAt.corridor); }
  for (const a of all) { gx1 = Math.max(gx1, a.gx + a.cw); gy1 = Math.max(gy1, a.gy + a.ch); }
  const W = gx1 + 1 + M, H = gy1 + 1 + M;
  const ground = new Uint8Array(W * H);
  const fill = (a: PlanRect, v: number): void => { for (let x = a.gx; x < a.gx + a.cw; x++) for (let y = a.gy; y < a.gy + a.ch; y++) ground[x * H + y] = v; };
  for (const a of all) fill(a, 1);
  for (const r of rooms) for (const [x, y, w, h] of r.blocks) fill(rect(r.rect.gx + x, r.rect.gy + y, w, h), 2);
  const at = (x: number, y: number): number => (x < 0 || y < 0 || x >= W || y >= H ? 0 : ground[x * H + y]);
  const open = (x: number, y: number): boolean => at(x, y) === 1;
  const wall = (x: number, y: number): boolean => {
    const v = at(x, y);
    if (v === 2) return true;
    if (v === 1 || x < 0 || y < 0 || x >= W || y >= H) return false;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (at(x + i, y + j) === 1) return true;
    return false;
  };
  const eyes: PlanRect[] = [];
  for (const r of rooms) if (r.forgeAt?.button.eye) eyes.push(r.forgeAt.button.eye);
  const eyeAt = (x: number, y: number): boolean => eyes.some(e => e.gx === x && e.gy === y);
  const walls = joinSquares((x, y) => wall(x, y) && !eyeAt(x, y), W, H);
  const guns: [number, number][] = [];
  const clear = (x: number, y: number): boolean => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (x + i < 0 || y + j < 0 || x + i >= W || y + j >= H || at(x + i, y + j) !== 0 || wall(x + i, y + j)) return false; return true; };
  const STEP = 12;
  for (let x = 2; x < W - 1; x++) for (let y = 2; y < H - 1; y++) if (clear(x, y) && !guns.some(([a, b]) => Math.max(Math.abs(a - x), Math.abs(b - y)) < STEP)) guns.push([x, y]);
  _made = { gridCells: W, gridCellsY: H, hall, rooms, walls, eyes, open, wall, guns };
  return _made;
}

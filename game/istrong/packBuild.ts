export interface PackPiece {
  id: string;
  autoSubTurrets?: PackPiece[];
  primarySubTurretId?: string;
  bulletDamage?: number;
  bps?: number;
  healer?: boolean;
  partPool?: string;
  partPoolMax?: number;
  [key: string]: unknown;
}
export interface PackLayer { turretIds?: string[]; stationary?: boolean; spinEnabled?: boolean; [key: string]: unknown; }
export interface PackData {
  turrets: PackPiece[];
  primaryTurretId?: string | null;
  bodyLayers?: PackLayer[];
  globalMaxAliveEnabled?: boolean;
  globalMaxAlive?: number;
  recorded?: unknown;
  [key: string]: unknown;
}
export interface PackFile { type: string; name: string; data: PackData; category?: string; source?: string; timestamp?: number; [key: string]: unknown; }

export interface TankRecipe {
  k: string;
  n: string;
  b: string;
  x?: string[];
  a?: [string, string, string[]][];
  p?: string | null;
  f?: number;
}
export interface BossRecipe {
  k: string;
  n: string;
  b: string;
  r: string[];
  l: string;
  g: string;
  f?: number;
}

export interface PackSource {
  fileOf(key: string): PackFile | null;
  recipeOf(key: string): TankRecipe | null;
  bases: Map<string, PackFile>;
}
export interface PackBuilt { file: PackFile | null; error: string | null; }

export const PACK_TANK_CATEGORY = 'iStrong Arms Race';
export const PACK_BOSS_CATEGORY = 'iStrong Bosses';
export const PACK_SOURCE = 'istrong-pack';

const clone = <T>(o: T): T => JSON.parse(JSON.stringify(o)) as T;
const isBarrelObj = (o: unknown): o is PackPiece => !!o && typeof o === 'object' && !Array.isArray(o) && 'bulletDamage' in (o as object) && 'bps' in (o as object);
function scaleAll(o: unknown, f: number): void {
  if (Array.isArray(o)) { for (const v of o) scaleAll(v, f); return; }
  if (!o || typeof o !== 'object') return;
  if (isBarrelObj(o) && !o.healer && Math.abs(o.bulletDamage as number) > 0) o.bulletDamage = (o.bulletDamage as number) * f;
  for (const v of Object.values(o as Record<string, unknown>)) scaleAll(v, f);
}
function idsIn(x: unknown, out: string[]): void {
  if (Array.isArray(x)) { for (const v of x) idsIn(v, out); return; }
  if (!x || typeof x !== 'object') return;
  const id = (x as { id?: unknown }).id;
  if (typeof id === 'string') out.push(id);
  for (const v of Object.values(x as Record<string, unknown>)) idsIn(v, out);
}
const replaceAllText = (text: string, from: string, to: string): string => text.split(from).join(to);
function stamp(T: PackFile, name: string, category: string): void {
  T.name = name; T.category = category; T.source = PACK_SOURCE; T.timestamp = 0; T.data.recorded = null;
}

export function underTheGuns(d: PackData, added: PackPiece[]): void {
  const moved = added.filter((t) => t.turretType === 'auto' && t.alwaysAbove !== true && Math.hypot(Number(t.xOffset) || 0, Number(t.yOffset) || 0) > 1);
  if (!moved.length) return;
  const onLayer = new Set<string>();
  for (const L of d.bodyLayers || []) for (const id of L.turretIds || []) onLayer.add(id);
  let low = 0;
  for (const t of d.turrets) if (moved.indexOf(t) < 0 && !onLayer.has(t.id) && t.aboveTankBody !== true) low = Math.min(low, Number(t.renderLayer) || 0);
  for (const t of moved) { t.aboveTankBody = false; t.renderLayer = low - 1; }
}

export function roundKind(t: PackPiece): string {
  const r = t.projectileType as { visual?: string; motionType?: string } | undefined, v = r?.visual;
  return v === 'trap' || v === 'swarm' ? v : v === 'drone' || v === 'minion' || r?.motionType === 'chase' || r?.motionType === 'motor' ? 'drone' : 'bullet';
}

function buildTankUnfixed(r: TankRecipe, src: PackSource, depth: number): PackBuilt {
  if (depth > 12) return { file: null, error: 'bases nest too deep at ' + r.k };
  let T: PackFile;
  let basePrefix: string;
  const baseRecipe = src.recipeOf(r.b);
  if (baseRecipe) {
    let kept = src.bases.get(r.b);
    if (!kept) {
      const b = buildTankUnfixed(baseRecipe, src, depth + 1);
      if (!b.file) return b;
      kept = b.file;
      src.bases.set(r.b, kept);
    }
    T = clone(kept); basePrefix = r.b;
  } else {
    const F = src.fileOf(r.b);
    if (!F) return { file: null, error: 'no base file ' + r.b };
    T = clone(F); basePrefix = r.b;
  }
  const d = T.data;
  if (r.x && r.x.length) { const drop = new Set(r.x); d.turrets = d.turrets.filter((t) => !drop.has(t.id)); }
  const added: PackPiece[] = [];
  for (const [slot, donor, ids] of r.a || []) {
    const D = src.fileOf(donor);
    if (!D) return { file: null, error: 'no donor file ' + donor };
    for (const id of ids) {
      const piece = D.data.turrets.find((t) => t.id === id);
      if (!piece) return { file: null, error: 'no piece ' + id + ' in ' + donor };
      const p = JSON.parse(replaceAllText(JSON.stringify(piece), '"' + donor + '__', '"NEWKEY__' + slot + '-' + donor + '-')) as PackPiece;
      d.turrets.push(p); added.push(p);
    }
    if (D.data.globalMaxAliveEnabled && !d.globalMaxAliveEnabled) { d.globalMaxAliveEnabled = true; d.globalMaxAlive = D.data.globalMaxAlive; }
  }
  underTheGuns(d, added);
  let text = replaceAllText(JSON.stringify(T), '"' + basePrefix + '__', '"' + r.k + '__');
  if (r.a && r.a.length) text = replaceAllText(text, '"NEWKEY__', '"' + r.k + '__');
  const T2 = JSON.parse(text) as PackFile;
  if (r.p !== undefined) T2.data.primaryTurretId = r.p;
  stamp(T2, r.n, PACK_TANK_CATEGORY);
  const all: string[] = [];
  idsIn(T2.data.turrets, all);
  const seen = new Set<string>();
  for (const id of all) { if (seen.has(id)) return { file: null, error: 'two pieces with id ' + id }; seen.add(id); }
  const prim = T2.data.primaryTurretId;
  if (prim != null && !seen.has(prim)) return { file: null, error: 'no main gun ' + prim };
  return { file: T2, error: null };
}

export function buildPackTank(r: TankRecipe, src: PackSource): PackBuilt {
  const b = buildTankUnfixed(r, src, 0);
  if (!b.file) return b;
  const f = r.f ?? 1;
  if (f !== 1) scaleAll(b.file.data.turrets, f);
  return b;
}

const isRingBarrel = (g: PackPiece): boolean => !(g.autoSubTurrets && g.autoSubTurrets.length) && 'bulletDamage' in g;

export function buildPackBoss(r: BossRecipe, src: PackSource): PackBuilt {
  const tpl = src.fileOf(r.b);
  if (!tpl) return { file: null, error: 'no template ' + r.b };
  let bs: PackPiece[];
  let prim: number;
  const hash = r.l.indexOf('#');
  if (hash < 0) {
    const L = src.fileOf(r.l);
    if (!L) return { file: null, error: 'no line tank ' + r.l };
    bs = clone(L.data.turrets).filter(isRingBarrel);
    prim = Math.max(0, bs.findIndex((g) => g.id === L.data.primaryTurretId));
  } else {
    const B = src.fileOf(r.l.slice(0, hash)), tid = r.l.slice(hash + 1);
    const rt = B ? B.data.turrets.find((t) => t.id === tid) : undefined;
    if (!rt || !rt.autoSubTurrets) return { file: null, error: 'no ring ' + r.l };
    bs = clone(rt.autoSubTurrets).filter(isRingBarrel);
    prim = Math.max(0, bs.findIndex((g) => g.id === rt.primarySubTurretId));
  }
  if (!bs.length) return { file: null, error: 'no barrels in ' + r.l };
  const T = clone(tpl), ring = new Set(r.r);
  let n = 0;
  for (const t of T.data.turrets) {
    if (!ring.has(t.id)) continue;
    t.autoSubTurrets = bs.map((b, k) => ({ ...clone(b), id: t.id + r.g + k }));
    t.primarySubTurretId = t.autoSubTurrets[prim].id;
    n++;
  }
  if (n !== r.r.length) return { file: null, error: 'ring ' + n + ' of ' + r.r.length + ' in ' + r.b };
  stamp(T, r.n, PACK_BOSS_CATEGORY);
  const seen = new Set<string>();
  for (const t of T.data.turrets) for (const id of [t.id, ...(t.autoSubTurrets || []).map((u) => u.id)]) {
    if (seen.has(id)) return { file: null, error: 'two pieces with id ' + id };
    seen.add(id);
  }
  const f = r.f ?? 1;
  if (f !== 1) {
    const hit = (u: PackPiece) => { if (typeof u.id === 'string' && u.id.includes(r.g) && Math.abs(Number(u.bulletDamage)) > 0 && !u.healer) u.bulletDamage = Number(u.bulletDamage) * f; };
    for (const t of T.data.turrets) { hit(t); for (const u of t.autoSubTurrets || []) hit(u); }
  }
  return { file: T, error: null };
}

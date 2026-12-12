import type { PackData, PackFile, PackLayer, PackPiece } from './packBuild';
import type { RealmSource } from './realmTypes';
import { nestGrowth, growRounds, takeLayerGunWhy, layerMountIdsOf } from './realmRounds';
import { inDrawnBody } from './realmBody';
import { SMALL_FIX } from '../smallFixSwitch';

type Obj = Record<string, unknown>;

const BOSS_CATEGORY = 'iStrong Bosses';
const BOSS_SOURCE = 'istrong-pack';
const MAX_UPGRADES = 36;
const LOOK_STACK = 0.15;
const KEY_PART = /^[A-Za-z0-9_-]+$/;
const OWN = '-';

const FAMILIES: readonly { family: string; label: string; code: string }[] = [
  { family: 'elites', label: 'Elites', code: 'E' },
  { family: 'mysticals', label: 'Mysticals', code: 'M' },
  { family: 'nesters', label: 'Nesters', code: 'N' },
  { family: 'rogues', label: 'Rogues', code: 'R' },
  { family: 'rammers', label: 'Rammers', code: 'X' },
  { family: 'celestials', label: 'Celestials', code: 'C' },
];

const E_FORM_FILE: Record<string, string> = { s: 'sentryGun', l: 'sprayerLegion', e: 'eliteSprayer', d: 'deltaSprayer', g: 'legionaryCrasher' };
const E_FORM_TIER: Record<string, number> = { l: 2, e: 3, d: 4, g: 5, own: 5 };
const E_SLOTS: Record<string, [number, number]> = { s: [0, 1], l: [3, 0], e: [6, 1], d: [9, 1], g: [3, 3] };
const E_WORD: Record<string, string> = { e: 'Elite', d: 'Delta', g: 'Legionary' };
const E_OWN_LEGIONARY = 'legionaryCrasher';
const E_OWN_LINE = 'sprayer';
const MYSTICALS = ['sorcerer', 'witch', 'enchantress', 'summoner', 'exorcistor', 'shaman'];
const THAUM_FROM = 'summoner';
const THAUM_TO = 'thaumaturge';
const MYST_AUTO_FROM = 'eliteSprayer';
const NESTERS = ['nestKeeper', 'nestWarden', 'nestGuardian', 'nestChampion', 'nestDeacon', 'nestCurator'];
const ROGUES = ['roguePalisade', 'rogueAlcazar', 'genghis', 'julius', 'napoleon'];
const RAMMERS = ['bob', 'nemesis'];
const RAM_LINE = 'smasher';
const RAM_TOP = 2;
const TERRESTRIALS = ['ares', 'eris', 'ezekiel', 'gersemi', 'selene'];
const C_FORMS = ['paladin', 'ragnarok'];
const CELESTIALS = ['paladin', 'aether', 'alcis', 'anubis', 'apollo', 'atlas', 'baldr', 'dellingr', 'eros', 'freyja', 'freyr', 'hera',
  'hjordis', 'horus', 'hyperion', 'iapetus', 'isis', 'khonsu', 'nephthys', 'nyx', 'osiris', 'ptah', 'sif', 'styx', 'tethys', 'theia', 'tyr',
  'ullr', 'vor', 'zaphkiel'];
const ETERNALS = ['ragnarok', 'kronos', 'amun'];
const C_TPLS: readonly string[] = [...TERRESTRIALS, ...CELESTIALS, ...ETERNALS];
const CAP_FILE: Record<string, string> = { E: 'eliteSpawner', X: 'eliteSpawner', N: 'nestKeeper', R: 'roguePalisade', C: 'ares' };
const NEST_LABEL = ['', 'Beta', 'Alpha'];
const SHAPE_WORD: Record<number, string> = { 0: 'egg', 3: 'triangle', 4: 'square', 5: 'pentagon', 6: 'hexagon' };
const NEST_TOP = 2;
const RING_WORD = ['', 'Inner', 'Core', 'Heart'];
const ROUND_NOUN: Record<string, string> = { drone: 'Drones', minion: 'Minions', trap: 'Traps', swarm: 'Swarms', bullet: 'Bullets' };

const mapVal = (v: number, a: number, b: number, c: number, d: number): number => c + ((v - a) / (b - a)) * (d - c);
const num = (v: unknown, d: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const clone = <T>(o: T): T => JSON.parse(JSON.stringify(o)) as T;
const objOf = (v: unknown): Obj | null => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : null);
const ptOf = (t: PackPiece): Obj | null => objOf(t.projectileType);
const distOf = (t: PackPiece): number => Math.hypot(num(t.xOffset, 0), num(t.yOffset, 0));

const firesPiece = (t: PackPiece): boolean => t.turretType !== 'decorative' && num(t.bps, 0) > 0;
const isBarrel = (t: PackPiece): boolean => !(t.autoSubTurrets && t.autoSubTurrets.length) && 'bulletDamage' in t;
function enginePool(t: PackPiece): boolean {
  const p = ptOf(t);
  return !!p && (p.statCalculatorType === 'drone' || p.statCalculatorType === 'necro' || p.motionType === 'chase' || p.motionType === 'minion');
}
const spawnsTanks = (t: PackPiece): boolean => { const p = ptOf(t); return !!p && typeof p.tankAsProjectile === 'string' && p.tankAsProjectile !== ''; };
const isPool = (t: PackPiece): boolean => enginePool(t) || spawnsTanks(t);
function clsOf(t: PackPiece): string {
  if (isPool(t)) return 'pool';
  const p = ptOf(t) || {};
  if (p.statCalculatorType === 'swarm' || p.motionType === 'swarm' || p.visual === 'swarm') return 'swarm';
  if (p.visual === 'trap' || p.statCalculatorType === 'trap') return 'trap';
  return 'bullet';
}
function layerIndexOf(d: PackData): Map<string, number> {
  const m = new Map<string, number>();
  (d.bodyLayers || []).forEach((L, i) => { for (const id of L.turretIds || []) m.set(id, i); });
  return m;
}
function reachOf(bs: readonly PackPiece[]): number {
  let m = 0;
  for (const b of bs) {
    const reach = Math.hypot(num(b.xOffset, 0), num(b.yOffset, 0)) + mapVal(num(b.length, 1), 1, 100, 0.02, 21);
    const hw = mapVal(num(b.width, 0), 0, 50, 0, 1.92) * Math.max(1, num(b.aspect, 1)) / 2;
    m = Math.max(m, Math.hypot(reach, hw));
  }
  return m;
}
const kindOf = (x: unknown): string => JSON.stringify(x ?? null, (k, v) => (typeof v === 'number' && k !== 'shape' && k !== 'nested' ? undefined : v));
const r3 = (v: unknown, d: number): number => Math.round(num(v, d) * 1000) / 1000;
const delayed = (b: PackPiece): boolean => SMALL_FIX.R1187G === 0 && num(b.delay, 0) > 0;
const lookSig = (bs: readonly PackPiece[]): string => JSON.stringify(bs.map((b) => [r3(b.length, 1), r3(b.width, 0), r3(b.aspect, 1), r3(b.xOffset, 0), r3(b.yOffset, 0), r3(b.angle, 0), delayed(b), clsOf(b), kindOf(b.projectileType), kindOf(b.projectileBehaviors)]));

function retag<T>(o: T, donor: string, tag: string): T {
  const p = JSON.parse(JSON.stringify(o).split('"' + donor + '__').join('"' + tag + '__')) as T;
  const r = objOf(p);
  if (r && typeof r.id === 'string' && !r.id.startsWith(tag + '__')) r.id = tag + '__' + r.id;
  return p;
}

interface Part { id: string; auto: boolean; under: boolean; x: number; y: number; r: number; sweep: number; ux: number; uy: number; len: number; hw: number; }
function partsOf(d: PackData): Part[] {
  const layers: PackLayer[] = d.bodyLayers || [];
  const plateOf = (id: string): PackLayer | null => { for (const L of layers) if (Array.isArray(L.turretIds) && L.turretIds.includes(id)) return L; return null; };
  const list = d.turrets.map((t, i) => ({ t, i })).filter(({ t }) => t && !t.mountedTurretId);
  list.sort((p, q) => ((p.t.aboveTankBody ? 1 : 0) - (q.t.aboveTankBody ? 1 : 0)) || (num(p.t.renderLayer, 0) - num(q.t.renderLayer, 0)) || (p.i - q.i));
  const out: Part[] = [];
  for (const { t } of list) {
    const L = plateOf(t.id), s = L ? num(L.sizeRatio, 1) : 1, ox = L ? num(L.x, 0) : 0, oy = L ? num(L.y, 0) : 0;
    const x = ox + num(t.xOffset, 0) * s, y = oy + num(t.yOffset, 0) * s, under = !t.aboveTankBody;
    if (t.turretType === 'auto') {
      const r = mapVal(num(t.autoCircleSize, 25), 0, 50, 0, 1.92) * 0.7 * s;
      let sweep = t.autoCircleHidden ? 0 : r;
      for (const u of t.autoSubTurrets || []) {
        const reach = Math.hypot(num(u.xOffset, 0), num(u.yOffset, 0)) * r + mapVal(num(u.length, 1), 1, 100, 0.02, 21) * r;
        const hw = mapVal(num(u.width, 0), 0, 50, 0, 1.92) * r * Math.max(1, num(u.aspect, 1)) / 2;
        sweep = Math.max(sweep, Math.hypot(reach, hw));
      }
      out.push({ id: t.id, auto: true, under, x, y, r: t.autoCircleHidden ? 0 : r, sweep, ux: 0, uy: 0, len: 0, hw: 0 });
    } else {
      const a = num(t.angle, 0), len = mapVal(num(t.length, 1), 1, 100, 0.02, 21) * s;
      const hw = mapVal(num(t.width, 0), 0, 50, 0, 1.92) * s * Math.max(1, num(t.aspect, 1)) / 2;
      out.push({ id: t.id, auto: false, under, x, y, r: 0, sweep: 0, ux: Math.cos(a), uy: Math.sin(a), len, hw });
    }
  }
  return out;
}
const inDisc = (px: number, py: number, cx: number, cy: number, r: number): boolean => (px - cx) * (px - cx) + (py - cy) * (py - cy) <= r * r;
function inGun(px: number, py: number, g: Part): boolean {
  const dx = px - g.x, dy = py - g.y;
  const al = dx * g.ux + dy * g.uy, ac = Math.abs(-dx * g.uy + dy * g.ux);
  return al >= 0 && al <= g.len && ac <= g.hw;
}
function boxOf(p: Part): [number, number, number, number] {
  if (p.auto) return [p.x - p.r, p.y - p.r, p.x + p.r, p.y + p.r];
  const ex = p.x + p.ux * p.len, ey = p.y + p.uy * p.len, m = p.hw;
  return [Math.min(p.x, ex) - m, Math.min(p.y, ey) - m, Math.max(p.x, ex) + m, Math.max(p.y, ey) + m];
}
function coverShare(lowIn: (x: number, y: number) => boolean, box: readonly number[], highIn: (x: number, y: number) => boolean, hidden: (x: number, y: number) => boolean): number {
  const N = 36, x0 = box[0], y0 = box[1], x1 = box[2], y1 = box[3];
  let n = 0, hit = 0;
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
    const px = x0 + (x1 - x0) * i / N, py = y0 + (y1 - y0) * j / N;
    if (!lowIn(px, py) || hidden(px, py)) continue;
    n++;
    if (highIn(px, py)) hit++;
  }
  return n ? hit / n : 0;
}
function armAllow(d: PackData, ids: readonly string[]): number { return drain(armAllowGen(d, ids)); }
function drain<X>(gen: Generator<void, X, void>): X { let r = gen.next(); while (!r.done) r = gen.next(); return r.value; }
function* armAllowGen(d: PackData, ids: readonly string[]): Generator<void, number, void> {
  const parts = partsOf(d), sides = num(d.tankSides, 0), N = 36;
  let allow = Infinity;
  for (let hi = 0; hi < parts.length; hi++) {
    const H = parts[hi];
    if (!ids.includes(H.id) || !(H.r > 0)) continue;
    for (let lo = 0; lo < hi; lo++) {
      const L = parts[lo];
      if (L.auto && !(L.r > 0)) continue;
      const box = boxOf(L), both = H.under && L.under, far: number[] = [];
      let n = 0;
      for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
        const px = box[0] + (box[2] - box[0]) * i / N, py = box[1] + (box[3] - box[1]) * j / N;
        if (!(L.auto ? inDisc(px, py, L.x, L.y, L.r) : inGun(px, py, L)) || (both && inDrawnBody(px, py, sides))) continue;
        n++;
        const r = Math.hypot(px - H.x, py - H.y);
        if (r > H.r) far.push(r);
      }
      yield;
      if (!n) continue;
      far.sort((p, q) => p - q);
      let own = 0;
      while (own < far.length && far[own] <= H.sweep) own++;
      const may = Math.max(Math.floor(LOOK_STACK * n + 1e-9), own);
      if (may < far.length) allow = Math.min(allow, (far[may] - 1e-9) / H.r);
    }
  }
  return allow;
}

interface Gun {
  key: string;
  name: string;
  tier: number;
  bs: PackPiece[];
  prim: number;
  sig: string;
  reach: number;
  pool: number;
  share: number;
  main: PackPiece;
  cls: string;
  mainSig: string;
  ok: boolean;
  fwd: boolean;
}
const FORWARD_ARC = 85;
interface Slot { arm: boolean; ids: string[]; layer: number; cls: string; pool: number; role: string; at: number; }
interface ESlots { R: string[]; C: string[]; allowR: number; allowC: number; budget: number; cycle: number; topR: boolean; topC: boolean; }
interface Cache {
  guns: Map<string, Gun | null>;
  slots: Map<string, Slot[] | null>;
  allow: Map<string, number>;
  eslots: Map<string, ESlots | null>;
  lists: Map<string, string[]>;
  t1: string[] | null;
  parents: Map<string, string[]> | null;
  legions: Set<string> | null;
}
const CACHES = new WeakMap<RealmSource, Cache>();
function cacheOf(src: RealmSource): Cache {
  let c = CACHES.get(src);
  if (!c) { c = { guns: new Map(), slots: new Map(), allow: new Map(), eslots: new Map(), lists: new Map(), t1: null, parents: null, legions: null }; CACHES.set(src, c); }
  return c;
}

function gunOf(src: RealmSource, key: string): Gun | null {
  const C = cacheOf(src);
  if (C.guns.has(key)) return C.guns.get(key) ?? null;
  let g: Gun | null = null;
  const F = KEY_PART.test(key) && src.arTier(key) >= 0 ? src.fileOf(key) : null;
  if (F && F.data && Array.isArray(F.data.turrets)) {
    const onL = layerIndexOf(F.data);
    const bs = F.data.turrets.filter((t) => isBarrel(t) && !onL.has(t.id));
    const firing = bs.filter(firesPiece);
    if (bs.length && firing.length) {
      const prim = Math.max(0, bs.findIndex((t) => t.id === F.data.primaryTurretId));
      const main = firesPiece(bs[prim]) ? bs[prim] : firing[0];
      const pool = bs.filter(isPool).length;
      let share = 0;
      if (F.data.globalMaxAliveEnabled && num(F.data.globalMaxAlive, 0) > 0 && pool > 0) share = Math.max(1, Math.floor(num(F.data.globalMaxAlive, 0) / pool));
      else for (const b of bs) if (isPool(b)) share = Math.max(share, num(ptOf(b)?.maxAlive, 0));
      g = {
        key, name: F.name, tier: src.arTier(key), bs, prim, sig: lookSig(bs), reach: reachOf(bs), pool, share, main, cls: clsOf(main),
        mainSig: clsOf(main) + '|' + kindOf(main.projectileType) + '|' + kindOf(main.projectileBehaviors),
        ok: !bs.some((b) => b.healer === true),
        fwd: firing.every((b) => { const a = Math.abs((((num(b.angle, 0) * 180 / Math.PI) % 360) + 540) % 360 - 180); return a <= FORWARD_ARC; }),
      };
    }
  }
  C.guns.set(key, g);
  return g;
}
const nameOfKey = (src: RealmSource, key: string): string => src.fileOf(key)?.name ?? key;
function t1Of(src: RealmSource): string[] {
  const C = cacheOf(src);
  if (!C.t1) { const all = src.arAll(); C.t1 = all.length ? src.arChildren(all[0]).filter((k) => src.arTier(k) === 1) : []; }
  return C.t1;
}
function lineAt(src: RealmSource, key: string, tier: number): string | null {
  let x: string | null = key;
  for (let i = 0; i < 16 && x && src.arTier(x) > tier; i++) x = src.arParent(x);
  return x && src.arTier(x) === tier ? x : null;
}
function upOf(src: RealmSource, key: string, tier: number, swap: string | null): string[] {
  const C = cacheOf(src), ck = 'up|' + key + '|' + tier + '|' + (swap || '');
  const kept = C.lists.get(ck);
  if (kept) return kept;
  const out: string[] = [], seen = new Set<string>();
  const parent = gunOf(src, key);
  if (parent) seen.add(swap ? parent.mainSig : parent.sig);
  for (const c of src.arChildren(key)) {
    if (src.arTier(c) !== tier) continue;
    const g = gunOf(src, c);
    if (!g || !g.ok || (swap && (g.cls !== swap || !firesPiece(g.main)))) continue;
    const s = swap ? g.mainSig : g.sig;
    if (seen.has(s)) continue;
    seen.add(s);
    out.push(c);
  }
  C.lists.set(ck, out);
  return out;
}
const SHRINK_FLOOR = 0.727;
const shrinkOf = (g: Gun, allow: number): number => (g.reach <= 1 || g.reach <= allow + 1e-9 ? 1 : allow / g.reach);
const fitsReach = (g: Gun, allow: number): boolean => allow >= 0 && shrinkOf(g, allow) >= SHRINK_FLOOR;
const ETERNAL_FLOOR = SHRINK_FLOOR * 0.92;

function ownBudget(d: PackData): number {
  let b = d.globalMaxAliveEnabled ? num(d.globalMaxAlive, 0) : 0;
  for (const L of d.bodyLayers || []) if (L.maxAliveEnabled === true) b = Math.max(b, num(L.maxAlive, 0));
  if (!(b > 0)) {
    const onL = layerIndexOf(d);
    let s = 0;
    for (const t of d.turrets) if (!onL.has(t.id) && t.turretType !== 'auto' && isPool(t) && firesPiece(t)) s += Math.max(0, num(ptOf(t)?.maxAlive, 0));
    b = s;
  }
  return b;
}
function poolHeld(d: PackData): number {
  const onL = layerIndexOf(d);
  const hull = d.turrets.filter((t) => !onL.has(t.id) && t.turretType !== 'auto' && isPool(t) && firesPiece(t));
  let held = !hull.length ? 0 : d.globalMaxAliveEnabled && num(d.globalMaxAlive, 0) > 0 ? num(d.globalMaxAlive, 0) : hull.reduce((a, t) => a + Math.max(0, num(ptOf(t)?.maxAlive, 0)), 0);
  (d.bodyLayers || []).forEach((L, i) => { if (L.maxAliveEnabled === true && num(L.maxAlive, 0) > 0 && d.turrets.some((t) => onL.get(t.id) === i && isPool(t))) held += num(L.maxAlive, 0); });
  for (const t of d.turrets) if (t.turretType === 'auto') for (const u of t.autoSubTurrets || []) if (spawnsTanks(u) && firesPiece(u)) held += Math.max(0, num(ptOf(u)?.maxAlive, 0));
  return held;
}
function subBudgetOf(src: RealmSource, code: string, baseKey: string): number {
  const B = src.fileOf(baseKey);
  const own = Math.max(0, budgetOf(src, code, baseKey) - (B ? poolHeld(B.data) : 0));
  const lv = code === 'C' ? cFormIndex(baseKey) : -1;
  if (lv <= 0) return own;
  const C = cacheOf(src), ck = 'sub|' + baseKey;
  const kept = C.allow.get(ck);
  if (kept !== undefined) return kept;
  let m = own;
  for (const t of lv === 1 ? TERRESTRIALS : CELESTIALS) if (t !== baseKey && carryMap(src, t, baseKey, null)) m = Math.max(m, subBudgetOf(src, code, t));
  C.allow.set(ck, m);
  return m;
}
function budgetOf(src: RealmSource, code: string, baseKey: string): number {
  const B = src.fileOf(baseKey);
  const own = B ? ownBudget(B.data) : 0;
  if (own > 0) return own;
  const ref = CAP_FILE[code] ? src.fileOf(CAP_FILE[code]) : null;
  const b = ref ? ownBudget(ref.data) : 0;
  return b > 0 ? b : 1;
}

function armInto(d: PackData, ids: readonly string[], g: Gun, k: number): void {
  for (const t of d.turrets) {
    if (!ids.includes(t.id)) continue;
    const subs = g.bs.map((b, n) => retag(b, g.key, t.id + '~' + n));
    for (const u of subs) {
      const p = ptOf(u);
      if (p && isPool(u) && !(num(p.maxAlive, 0) > 0) && g.share > 0) p.maxAlive = g.share;
      if (k >= 1) continue;
      u.xOffset = num(u.xOffset, 0) * k; u.yOffset = num(u.yOffset, 0) * k; u.width = num(u.width, 0) * k;
      u.length = Math.max(1, mapVal(mapVal(num(u.length, 1), 1, 100, 0.02, 21) * k, 0.02, 21, 1, 100));
    }
    t.autoSubTurrets = subs;
    t.primarySubTurretId = subs[g.prim].id;
  }
}
function swapInto(d: PackData, ids: readonly string[], g: Gun): void {
  const FIRE = ['bps', 'speed', 'knockback', 'spread', 'shudder', 'bulletDamage', 'bulletHealthBase', 'bulletPenetration', 'bulletLifetime', 'shootResist', 'shootDensity', 'projectileType', 'projectileBehaviors'];
  for (const t of d.turrets) {
    if (!ids.includes(t.id)) continue;
    const keep = num(ptOf(t)?.maxAlive, 0);
    const m = retag(g.main, g.key, t.id + '~w') as Obj;
    for (const f of FIRE) if (f in m) (t as Obj)[f] = m[f];
    const p = ptOf(t);
    if (p && keep > 0) p.maxAlive = keep;
  }
}
function swapLookWhy(src: RealmSource, d: PackData, s: Slot, g: Gun, i: number): string {
  const DF = src.fileOf(g.key);
  if (!DF || typeof g.main.id !== 'string') return 'no donor file';
  const L = s.layer >= 0 ? (d.bodyLayers || [])[s.layer] : undefined;
  if (s.layer >= 0 && !L) return 'no body layer ' + s.layer;
  const onL = L ? new Set(L.turretIds || []) : null;
  const frame: PackData = L && onL ? { ...d, tankSides: num(L.sides, 0), bodyLayers: [], turrets: d.turrets.filter((t) => onL.has(t.id)) } : d;
  const ids = new Set(s.ids), mounts = layerMountIdsOf(frame, s.ids[0]);
  const fireOf = (id: string): boolean => { const t = frame.turrets.find((u) => u.id === id); return !!t && firesPiece(t); };
  if (!mounts || mounts.length !== s.ids.length || !mounts.every((m) => m.filter((id) => ids.has(id)).length === 1 && m.every((id) => ids.has(id) || !fireOf(id)))) return 'its turrets are not exactly the group';
  const r = takeLayerGunWhy(frame, s.ids[0], DF.data, g.main.id, '~sw' + i + '-', true);
  if (!r.data) return r.why || 'refused';
  const before = new Set(frame.turrets.map((t) => t.id));
  const added = r.data.turrets.filter((t) => !before.has(t.id)).map((t) => t.id);
  const others = new Set<string>();
  for (const t of d.turrets) if (!(onL ? onL.has(t.id) : true)) { others.add(t.id); for (const u of t.autoSubTurrets || []) others.add(u.id); }
  if (added.some((id) => others.has(id))) return 'a new piece\'s id is taken';
  if (!L || !onL) { d.turrets = r.data.turrets; d.primaryTurretId = r.data.primaryTurretId; return ''; }
  const at = d.turrets.findIndex((t) => onL.has(t.id));
  const rest = d.turrets.filter((t) => !onL.has(t.id));
  rest.splice(at, 0, ...r.data.turrets);
  d.turrets = rest;
  L.turretIds = r.data.turrets.map((t) => t.id);
  if (typeof d.primaryTurretId === 'string' && onL.has(d.primaryTurretId)) d.primaryTurretId = r.data.primaryTurretId;
  return '';
}
function capAll(d: PackData, budget: number, subBudget: number): void {
  const onL = layerIndexOf(d);
  const capped = (t: PackPiece): boolean => num(ptOf(t)?.maxAlive, 0) > 0;
  const own = (t: PackPiece, n: number): void => { const p = ptOf(t); if (p && !capped(t)) p.maxAlive = Math.max(1, n); };
  const hull = d.turrets.filter((t) => !onL.has(t.id) && t.turretType !== 'auto' && isPool(t) && firesPiece(t));
  if (hull.some((t) => enginePool(t) && !capped(t)) && !(d.globalMaxAliveEnabled && num(d.globalMaxAlive, 0) > 0)) { d.globalMaxAliveEnabled = true; d.globalMaxAlive = budget; }
  for (const t of hull) if (!enginePool(t)) own(t, Math.floor(budget / hull.length));
  (d.bodyLayers || []).forEach((L, i) => {
    const guns = d.turrets.filter((t) => onL.get(t.id) === i && t.turretType !== 'auto' && isPool(t) && firesPiece(t));
    if (guns.some((t) => enginePool(t) && !capped(t)) && !(L.maxAliveEnabled === true && num(L.maxAlive, 0) > 0)) { L.maxAliveEnabled = true; L.maxAlive = budget; }
    for (const t of guns) if (!enginePool(t)) own(t, Math.floor(budget / guns.length));
  });
  const subs: Obj[] = [];
  for (const t of d.turrets) if (t.turretType === 'auto') for (const u of t.autoSubTurrets || []) if (isPool(u) && firesPiece(u)) {
    const p = ptOf(u);
    if (!p) continue;
    if (spawnsTanks(u)) { if (!(num(p.maxAlive, 0) > 0)) p.maxAlive = 1; continue; }
    subs.push(p);
  }
  if (!subs.length) return;
  const even = Math.max(1, Math.floor(subBudget / subs.length));
  const want = subs.map((p) => (num(p.maxAlive, 0) > 0 ? num(p.maxAlive, 0) : even));
  if (want.reduce((a, b) => a + b, 0) <= subBudget || subs.length >= subBudget) { subs.forEach((p, i) => { p.maxAlive = subs.length >= subBudget ? 1 : want[i]; }); return; }
  const rest = subBudget - subs.length, over = want.map((w) => w - 1), S = over.reduce((a, b) => a + b, 0);
  const got = over.map((o) => Math.floor(rest * o / S));
  let left = rest - got.reduce((a, b) => a + b, 0);
  const order = over.map((o, i) => ({ i, f: rest * o / S - got[i] })).sort((a, b) => (b.f - a.f) || (a.i - b.i));
  for (const { i } of order) { if (left <= 0) break; got[i]++; left--; }
  subs.forEach((p, i) => { p.maxAlive = 1 + got[i]; });
}
function stamp(T: PackFile, name: string): PackFile {
  T.name = name; T.category = BOSS_CATEGORY; T.source = BOSS_SOURCE; T.timestamp = 0; T.data.recorded = null;
  return T;
}
function idsUnique(d: PackData): boolean {
  const seen = new Set<string>();
  for (const t of d.turrets) for (const id of [t.id, ...(t.autoSubTurrets || []).map((u) => u.id)]) {
    if (seen.has(id)) return false;
    seen.add(id);
  }
  return true;
}

interface EState { f: 'E'; form: string; ring: string; centre: string; }
interface MState { f: 'M'; base: string; T: number; n: number; auto: string; }
interface GState { f: 'N' | 'R' | 'C'; tpl: string; slots: string[]; }
interface XState { f: 'X'; base: string; groups: string[]; }
type State = EState | MState | GState | XState;

function decode(key: string): State | null {
  if (typeof key !== 'string' || !key.startsWith('rb~')) return null;
  const p = key.split('~');
  if (p.length < 5 || !/^(0|[1-9][0-9]*)$/.test(p[2])) return null;
  const list = (s: string): string[] | null => { const a = s.split('.'); return a.every((x) => x === OWN || KEY_PART.test(x)) ? a.map((x) => (x === OWN ? '' : x)) : null; };
  switch (p[1]) {
    case 'E': {
      if (p.length !== 5) return null;
      const form = p[3], gs = p[4].split('.');
      if (!(form in E_SLOTS) && form !== 'own') return null;
      if (!gs.every((x) => KEY_PART.test(x)) || gs.length > 2 || (gs.length === 2 && (form === 's' || form === 'l' || form === 'own'))) return null;
      return { f: 'E', form, ring: gs[0], centre: gs[1] ?? gs[0] };
    }
    case 'M': {
      if (p.length !== 7 || !KEY_PART.test(p[3]) || !/^[01]$/.test(p[4]) || !/^[0-9]$/.test(p[5]) || !(p[6] === OWN || KEY_PART.test(p[6]))) return null;
      return { f: 'M', base: p[3], T: Number(p[4]), n: Number(p[5]), auto: p[6] === OWN ? '' : p[6] };
    }
    case 'N': case 'R': case 'C': {
      if (p.length !== 5 || !KEY_PART.test(p[3])) return null;
      const slots = list(p[4]);
      return slots ? { f: p[1] as 'N' | 'R' | 'C', tpl: p[3], slots } : null;
    }
    case 'X': {
      if (p.length !== 5 || !KEY_PART.test(p[3])) return null;
      const groups = list(p[4]);
      return groups ? { f: 'X', base: p[3], groups } : null;
    }
  }
  return null;
}
function encode(src: RealmSource, st: State): string | null {
  const tierOf = (k: string): number => (k ? src.arTier(k) : 0);
  const steps = (ks: readonly string[]): number => {
    let s = 0;
    for (const k of ks) {
      if (!k) continue;
      if (isBossGun(k)) { const r = bossRank(src, k); if (r < 0) return -1; s += deepTier(src) + r - 1; continue; }
      const t = tierOf(k);
      if (t < 0) return -1;
      s += t - 1;
    }
    return s;
  };
  const enc = (ks: readonly string[]): string => ks.map((k) => k || OWN).join('.');
  switch (st.f) {
    case 'E': {
      let tier: number;
      if (st.form === 's') tier = tierOf(st.ring) - 1;
      else tier = E_FORM_TIER[st.form];
      if (!(tier >= 0)) return null;
      const two = st.form === 'e' || st.form === 'd' || st.form === 'g';
      return 'rb~E~' + tier + '~' + st.form + '~' + st.ring + (two && st.centre !== st.ring ? '.' + st.centre : '');
    }
    case 'M': {
      const at = st.auto ? tierOf(st.auto) : -1;
      if (st.auto && at < 0) return null;
      return 'rb~M~' + (st.T + st.n + (st.auto ? at + 1 : 0)) + '~' + st.base + '~' + st.T + '~' + st.n + '~' + (st.auto || OWN);
    }
    case 'N': case 'R': case 'C': {
      const s = steps(st.slots);
      if (s < 0) return null;
      return 'rb~' + st.f + '~' + (s + (st.f === 'C' ? cFormIndex(st.tpl) : 0)) + '~' + st.tpl + '~' + enc(st.slots);
    }
    case 'X': {
      const s = steps(st.groups);
      if (s < 0) return null;
      return 'rb~X~' + s + '~' + st.base + '~' + enc(st.groups);
    }
  }
}
function baseOf(src: RealmSource, st: State): string {
  switch (st.f) {
    case 'E': return st.form === 'own' ? st.ring : (eOwnKey(src, st.form, st.ring, st.centre) || E_FORM_FILE[st.form]);
    case 'M': return st.T && st.base === THAUM_FROM ? THAUM_TO : st.base;
    case 'X': return st.base;
    default: return st.tpl;
  }
}

function eName(form: string, ring: string, centre: string | null): string {
  const both = ring + (centre && centre !== ring ? ' ' + centre : '');
  if (form === 's') return ring + ' Sentry';
  if (form === 'l') return ring + ' Legion';
  return E_WORD[form] + ' ' + both;
}
function eOwnKey(src: RealmSource, form: string, ring: string, centre: string): string | null {
  if (ring !== centre || !(form in E_WORD || form === 'l')) return null;
  const cap = ring.charAt(0).toUpperCase() + ring.slice(1);
  const k = form === 'l' ? ring + 'Legion' : form === 'e' ? 'elite' + cap : form === 'd' ? 'delta' + cap : 'legionary' + cap;
  const F = src.fileOf(k), G = src.fileOf(ring);
  return F && G && F.name === eName(form, G.name, null) ? k : null;
}
function eSlotsOf(src: RealmSource, form: string): ESlots | null { return drain(eSlotsOfGen(src, form)); }
function* eSlotsOfGen(src: RealmSource, form: string): Generator<void, ESlots | null, void> {
  const C = cacheOf(src);
  if (C.eslots.has(form)) return C.eslots.get(form) ?? null;
  let out: ESlots | null = null;
  const F = src.fileOf(E_FORM_FILE[form]);
  if (F) {
    const d = F.data, onL = layerIndexOf(d);
    const autos = d.turrets.filter((t) => t.turretType === 'auto' && !onL.has(t.id) && !t.autoCircleHidden && !t.mountedTurretId && (t.autoSubTurrets || []).some(firesPiece));
    let R: PackPiece[] = [], Cn: PackPiece[] = [];
    if (form === 's') Cn = autos;
    else if (form === 'l') R = autos;
    else if (form === 'e' || form === 'd') { Cn = autos.filter((t) => distOf(t) < 0.1); R = autos.filter((t) => distOf(t) >= 0.1); }
    else { R = autos.filter((t) => distOf(t) >= 0.3 && !t.aboveTankBody); Cn = autos.filter((t) => distOf(t) >= 0.3 && t.aboveTankBody === true); }
    let cycle = 0;
    for (const t of d.turrets) for (const u of t.autoSubTurrets || []) { const p = ptOf(u); if (p && spawnsTanks(u) && Array.isArray(p.tankAsProjectileCycle)) cycle = p.tankAsProjectileCycle.length; }
    const want = E_SLOTS[form];
    if (R.length === want[0] && Cn.length === want[1] && (form !== 'g' || cycle > 0)) {
      const r = R.map((t) => t.id), c = Cn.map((t) => t.id);
      const top = (ts: PackPiece[]): boolean => ts.length === 1 && distOf(ts[0]) < 0.1;
      const allowR = r.length ? yield* armAllowGen(d, r) : Infinity;
      const allowC = c.length ? yield* armAllowGen(d, c) : Infinity;
      out = { R: r, C: c, allowR, allowC, budget: subBudgetOf(src, 'E', E_FORM_FILE[form]), cycle, topR: top(R), topC: top(Cn) };
    }
  }
  C.eslots.set(form, out);
  return out;
}
function eFits(src: RealmSource, form: string, ring: string, centre: string): boolean {
  if (eOwnKey(src, form, ring, centre)) return true;
  const gR = gunOf(src, ring), gC = gunOf(src, centre), sl = eSlotsOf(src, form);
  if (!gR || !gC || !gR.ok || !gC.ok || !sl) return false;
  const onR = form === 's' ? null : gR, onC = form === 's' ? gR : form === 'l' ? null : gC;
  if (sl.R.length && !(onR && fitsReach(onR, sl.allowR) && (sl.topR || onR.fwd))) return false;
  if (sl.C.length && !(onC && fitsReach(onC, sl.allowC) && (sl.topC || onC.fwd))) return false;
  return (onR ? onR.pool * sl.R.length : 0) + (onC ? onC.pool * sl.C.length : 0) <= sl.budget;
}
function legionLine(src: RealmSource, g: string): string[] {
  const out = [g];
  for (const p of t1Of(src)) if (src.arChildren(p).includes(g)) for (const c of src.arChildren(p)) if (src.arTier(c) === 2 && !out.includes(c)) out.push(c);
  return out;
}
function upOrSelf(src: RealmSource, k: string): string[] { const u = upOf(src, k, 4, null); return u.length ? u : src.arTier(k) >= 3 ? [k] : []; }
function downOf(src: RealmSource, key: string): string[] {
  const C = cacheOf(src);
  if (!C.parents) {
    const P = new Map<string, string[]>();
    for (const p of src.arAll()) for (const c of src.arChildren(p)) { let l = P.get(c); if (!l) P.set(c, (l = [])); if (!l.includes(p)) l.push(p); }
    C.parents = P;
  }
  const t = src.arTier(key);
  return (C.parents.get(key) || []).filter((p) => src.arTier(p) === t - 1 && upOf(src, p, t, null).includes(key));
}
function treeLegions(src: RealmSource): Set<string> {
  const C = cacheOf(src);
  if (!C.legions) {
    const L = new Set<string>();
    const q: EState[] = [];
    for (const k of t1Of(src)) { const r: EState = { f: 'E', form: 's', ring: k, centre: k }; if (eCheck(src, r)) q.push(r); }
    for (let i = 0; i < q.length && i < 4096; i++) for (const c of eChildren(src, q[i]) as EState[]) { if (c.form === 's') q.push(c); else if (c.form === 'l') L.add(c.ring); }
    C.legions = L;
  }
  return C.legions;
}
function legionCycle(src: RealmSource, st: EState): string[] {
  const sl = eSlotsOf(src, 'g');
  if (!sl) return [];
  const from3 = (k: string): string[] => {
    if (src.arTier(k) === 3) return upOf(src, k, 4, null).length ? [] : [k];
    const all = downOf(src, k), main = lineAt(src, k, 3);
    return main && all.includes(main) ? [main, ...all.filter((x) => x !== main)] : all;
  };
  const A = from3(st.ring), B = from3(st.centre), legions = treeLegions(src);
  const elites: EState[] = [], lines: string[] = [];
  const addE = (a: string, b: string): void => {
    const e: EState = { f: 'E', form: 'e', ring: a, centre: b };
    if (!eCheck(src, e)) return;
    const ls = downOf(src, a).filter((L) => legions.has(L) && (a === b || downOf(src, b).includes(L)));
    if (!ls.length) return;
    elites.push(e);
    for (const L of ls) if (!lines.includes(L)) lines.push(L);
  };
  for (const a of A) for (const b of B) addE(a, b);
  const out: string[] = [];
  const put = (c: EState): void => { if (out.length >= sl.cycle) return; const ref = eOwnKey(src, c.form, c.ring, c.centre) || encode(src, c); if (ref && !out.includes(ref)) out.push(ref); };
  for (const e of elites) put(e);
  for (const L of lines) put({ f: 'E', form: 'l', ring: L, centre: L });
  return out;
}
function eCheck(src: RealmSource, st: EState): boolean {
  const t = (k: string): number => src.arTier(k);
  switch (st.form) {
    case 'own': return st.ring === E_OWN_LEGIONARY && !!src.fileOf(st.ring);
    case 's': return (t(st.ring) === 1 || t(st.ring) === 2) && eFits(src, 's', st.ring, st.ring);
    case 'l': return t(st.ring) === 2 && eFits(src, 'l', st.ring, st.ring);
    case 'e': return t(st.ring) === 3 && t(st.centre) === 3 && eFits(src, 'e', st.ring, st.centre);
    default: {
      const end = (k: string): boolean => t(k) === 4 || (t(k) === 3 && upOf(src, k, 4, null).length === 0);
      if (!end(st.ring) || !end(st.centre) || !eFits(src, st.form, st.ring, st.centre)) return false;
      return st.form !== 'g' || legionCycle(src, st).length > 0;
    }
  }
}
function eChildren(src: RealmSource, st: EState): State[] {
  const out: State[] = [];
  const add = (form: string, ring: string, centre: string): void => { if (eFits(src, form, ring, centre)) out.push({ f: 'E', form, ring, centre }); };
  switch (st.form) {
    case 's':
      if (src.arTier(st.ring) === 1) for (const c of upOf(src, st.ring, 2, null)) add('s', c, c);
      else for (const g of legionLine(src, st.ring)) add('l', g, g);
      break;
    case 'l': {
      const kids = upOf(src, st.ring, 3, null);
      for (const a of kids) add('e', a, a);
      for (const a of kids) for (const b of kids) if (a !== b) add('e', a, b);
      break;
    }
    case 'e': {
      const A = upOrSelf(src, st.ring), B = upOrSelf(src, st.centre);
      if (st.ring === st.centre) {
        for (const x of A) add('d', x, x);
        for (const x of A) for (const y of A) if (x !== y) add('d', x, y);
      } else for (const x of A) for (const y of B) add('d', x, y);
      break;
    }
    case 'd': {
      const g: EState = { f: 'E', form: 'g', ring: st.ring, centre: st.centre };
      if (eCheck(src, g)) out.push(g);
      if (src.fileOf(E_OWN_LEGIONARY) && [st.ring, st.centre].some((k) => lineAt(src, k, 2) === E_OWN_LINE)) out.push({ f: 'E', form: 'own', ring: E_OWN_LEGIONARY, centre: E_OWN_LEGIONARY });
      break;
    }
  }
  return out;
}
function eDesign(src: RealmSource, st: EState): PackFile | null {
  if (st.form === 'own') { const F = src.fileOf(st.ring); return F ? clone(F) : null; }
  const own = eOwnKey(src, st.form, st.ring, st.centre);
  if (own) { const F = src.fileOf(own); return F ? clone(F) : null; }
  const tpl = src.fileOf(E_FORM_FILE[st.form]), sl = eSlotsOf(src, st.form), gR = gunOf(src, st.ring), gC = gunOf(src, st.centre);
  if (!tpl || !sl || !gR || !gC) return null;
  const T = clone(tpl);
  if (st.form === 's') armInto(T.data, sl.C, gR, shrinkOf(gR, sl.allowC));
  else { armInto(T.data, sl.R, gR, shrinkOf(gR, sl.allowR)); if (sl.C.length) armInto(T.data, sl.C, gC, shrinkOf(gC, sl.allowC)); }
  if (st.form === 'g') {
    const cyc = legionCycle(src, st);
    let set = false;
    for (const t of T.data.turrets) for (const u of t.autoSubTurrets || []) {
      const p = ptOf(u);
      if (!p || !spawnsTanks(u)) continue;
      p.tankAsProjectile = cyc[0]; p.tankAsProjectileCycle = cyc.slice(); p.cycleProjectilesEnabled = cyc.length > 1;
      set = true;
    }
    if (!cyc.length || !set) return null;
  }
  return T;
}

const hullPool = (d: PackData): PackPiece[] => { const onL = layerIndexOf(d); return d.turrets.filter((t) => !onL.has(t.id) && t.turretType !== 'auto' && isPool(t) && firesPiece(t)); };
function mShape(src: RealmSource, base: string): number { const F = src.fileOf(base); const g = F ? hullPool(F.data)[0] : undefined; return g ? num(ptOf(g)?.shape, -1) : -1; }
const mMains = (d: PackData, shape: number): PackPiece[] => hullPool(d).filter((t) => !t.id.includes('~e') && num(ptOf(t)?.shape, -1) === shape);
function nestLook(sides: number, nested: number): Obj | null {
  const w = SHAPE_WORD[sides];
  if (!w || !(nested >= 1 && nested <= NEST_TOP)) return null;
  const label = NEST_LABEL[nested], cap = w.charAt(0).toUpperCase() + w.slice(1);
  return { id: w === 'pentagon' ? 'laby' + label + cap : label.toLowerCase() + cap, name: label + ' ' + cap, sides, nested, color: '', opacity: 1, anim: '' };
}
function stepFields(dst: Obj, from: Obj, to: Obj, skip: ReadonlySet<string>, offs: ReadonlyMap<string, number> = NO_OFFSET): void {
  for (const k of Object.keys(to)) {
    if (skip.has(k)) continue;
    const a = from[k], b = to[k], v = dst[k];
    if (typeof a === 'number' && typeof b === 'number') {
      if (a === b || typeof v !== 'number') continue;
      const o = offs.get(k) ?? 0;
      dst[k] = a + o > 0 && b + o > 0 ? (v + o) * ((b + o) / (a + o)) - o : b;
    } else {
      const ao = objOf(a), bo = objOf(b), vo = objOf(v);
      if (ao && bo && vo) stepFields(vo, ao, bo, skip, offs);
    }
  }
}
const NO_OFFSET: ReadonlyMap<string, number> = new Map();
const GUN_OFFSET: ReadonlyMap<string, number> = new Map([['speed', 5]]);
const GUN_SKIP = new Set(['id', 'length', 'width', 'aspect', 'xOffset', 'yOffset', 'angle', 'maxAlive', 'shape', 'delay']);
const BODY_SKIP = new Set(['turrets', 'bodyLayers', 'primaryTurretId', 'globalMaxAlive', 'globalMaxAliveEnabled', 'recorded', 'tankSides', 'preDefinedSkills']);
function gunCover(d: PackData, id: string, others: ReadonlySet<string>): number {
  const parts = partsOf(d), sides = num(d.tankSides, 0);
  const P = parts.find((p) => p.id === id);
  if (!P) return 1;
  const O = parts.filter((p) => others.has(p.id) && !p.auto);
  return coverShare((x, y) => inGun(x, y, P), boxOf(P), (x, y) => O.some((q) => inGun(x, y, q)), (x, y) => P.under && inDrawnBody(x, y, sides));
}
function thaumInto(d: PackData, sm: PackData, th: PackData, shape: number, budget: number): boolean {
  const sm0 = hullPool(sm)[0], smShape = sm0 ? num(ptOf(sm0)?.shape, -1) : -1, smMain = mMains(sm, smShape)[0];
  const thMains = hullPool(th).filter((t) => num(ptOf(t)?.shape, -1) === smShape);
  const thEggs = hullPool(th).filter((t) => num(ptOf(t)?.shape, -1) !== smShape);
  const th0 = thMains[0];
  if (!smMain || !th0 || !thEggs.length) return false;
  stepFields(d as Obj, sm as Obj, th as Obj, BODY_SKIP);
  const mains = mMains(d, shape);
  if (!mains.length) return false;
  for (const m of mains) stepFields(m as Obj, smMain as Obj, th0 as Obj, GUN_SKIP, GUN_OFFSET);
  d.globalMaxAliveEnabled = false;
  mains.forEach((m, i) => { const p = ptOf(m); if (p) p.maxAlive = Math.max(1, Math.floor(budget / mains.length) + (i < budget % mains.length ? 1 : 0)); });
  const a0 = num(th0.angle, 0), mine = thEggs.filter((e) => Math.abs(num(e.angle, 0) - a0) < 1e-6);
  const rel = mine.map((e) => {
    const dx = num(e.xOffset, 0) - num(th0.xOffset, 0), dy = num(e.yOffset, 0) - num(th0.yOffset, 0);
    return { e, x: dx * Math.cos(-a0) - dy * Math.sin(-a0), y: dx * Math.sin(-a0) + dy * Math.cos(-a0), turn: num(e.angle, 0) - a0 };
  });
  let bar = LOOK_STACK;
  for (const e of thEggs) {
    const own = thMains.reduce((b, m) => (Math.abs(num(m.angle, 0) - num(e.angle, 0)) < 1e-6 ? m : b), th0);
    const others = new Set(th.turrets.filter((t) => t.id !== e.id && t.id !== own.id).map((t) => t.id));
    bar = Math.max(bar, gunCover(th, e.id, others));
  }
  const eggAt = (m: PackPiece, q: (typeof rel)[number], j: number, turnK: number): PackPiece => {
    const a = num(m.angle, 0), mx = num(m.xOffset, 0), my = num(m.yOffset, 0);
    const egg = retag(q.e, THAUM_TO, m.id + '~e' + j);
    let ex = mx + q.x * Math.cos(a) - q.y * Math.sin(a), ey = my + q.x * Math.sin(a) + q.y * Math.cos(a);
    if (turnK !== 1) {
      const r = Math.hypot(ex, ey), mt = Math.atan2(my, mx);
      let dt = Math.atan2(ey, ex) - mt;
      dt = Math.atan2(Math.sin(dt), Math.cos(dt)) * turnK;
      ex = r * Math.cos(mt + dt); ey = r * Math.sin(mt + dt);
    }
    egg.xOffset = ex; egg.yOffset = ey; egg.angle = a + q.turn;
    return egg;
  };
  const fits = (eggs: PackPiece[], owners: string[]): PackPiece[] => {
    const trial: PackData = { ...d, turrets: [...d.turrets, ...eggs] };
    return eggs.filter((e, i) => gunCover(trial, e.id, new Set(trial.turrets.filter((t) => t.id !== e.id && t.id !== owners[i]).map((t) => t.id))) <= bar + 1e-9);
  };
  const eggs: PackPiece[] = [], owners: string[] = [];
  for (const m of mains) rel.forEach((q, j) => { eggs.push(eggAt(m, q, j, 1)); owners.push(m.id); });
  let kept = fits(eggs, owners);
  if (kept.length === 0 && mains.length >= 2) {
    const tGap = Math.PI / Math.max(2, thMains.length);
    let gap = Math.PI;
    for (const p of mains) for (const q of mains) if (p !== q) {
      const dd = Math.abs(Math.atan2(Math.sin(Math.atan2(num(p.yOffset, 0), num(p.xOffset, 0)) - Math.atan2(num(q.yOffset, 0), num(q.xOffset, 0))), Math.cos(Math.atan2(num(p.yOffset, 0), num(p.xOffset, 0)) - Math.atan2(num(q.yOffset, 0), num(q.xOffset, 0)))));
      if (dd > 1e-6) gap = Math.min(gap, dd / 2);
    }
    if (gap < tGap - 1e-6) {
      const eggs2: PackPiece[] = [], owners2: string[] = [];
      for (const m of mains) rel.forEach((q, j) => { eggs2.push(eggAt(m, q, j, gap / tGap)); owners2.push(m.id); });
      kept = fits(eggs2, owners2);
    }
  }
  const at = d.turrets.findIndex((t) => mains.includes(t));
  d.turrets.splice(at < 0 ? d.turrets.length : at, 0, ...kept);
  return true;
}
function mAutoPiece(src: RealmSource, base: string): PackPiece | null {
  const F = src.fileOf(MYST_AUTO_FROM);
  const t = F ? F.data.turrets.find((x) => x.turretType === 'auto' && distOf(x) < 0.1 && !x.autoCircleHidden) : undefined;
  return t ? retag(t, MYST_AUTO_FROM, base + '~auto') : null;
}
function mDesign(src: RealmSource, st: MState, k?: number): PackFile | null {
  const B = src.fileOf(st.base), sm = src.fileOf(THAUM_FROM), th = src.fileOf(THAUM_TO);
  if (!B) return null;
  const shape = mShape(src, st.base);
  let F: PackFile;
  if (st.T && st.base === THAUM_FROM) { if (!th) return null; F = clone(th); }
  else {
    F = clone(B);
    if (st.T && (!sm || !th || !thaumInto(F.data, sm.data, th.data, shape, ownBudget(B.data)))) return null;
  }
  if (st.n > 0) {
    const look = nestLook(shape, st.n);
    const mains = mMains(F.data, shape);
    if (!look || !mains.length) return null;
    for (const t of mains) {
      const p = ptOf(t);
      if (!p) continue;
      const was = objOf(p.foodShape) ? num((p.foodShape as Obj).nested, 0) : 0;
      p.foodShape = { ...look }; p.foodShapeOwnLook = false;
      growRounds(t, nestGrowth(shape, was, st.n));
    }
  }
  if (st.auto) {
    const g = gunOf(src, st.auto), piece = mAutoPiece(src, st.base);
    if (!g || !piece) return null;
    F.data.turrets.push(piece);
    armInto(F.data, [piece.id], g, k ?? shrinkOf(g, mAllow(src, st.base, st.T)));
  }
  return F;
}
function mAllow(src: RealmSource, base: string, T: number): number { return drain(mAllowGen(src, base, T)); }
function* mAllowGen(src: RealmSource, base: string, T: number): Generator<void, number, void> {
  const C = cacheOf(src), ck = 'M|' + base + '|' + T;
  let allow = C.allow.get(ck);
  if (allow === undefined) {
    const all = src.arAll(), F = all.length ? mDesign(src, { f: 'M', base, T, n: 0, auto: all[0] }, 1) : null;
    yield;
    const piece = F ? F.data.turrets[F.data.turrets.length - 1] : null;
    allow = F && piece ? yield* armAllowGen(F.data, [piece.id]) : -1;
    C.allow.set(ck, allow);
  }
  return allow;
}
function mFits(src: RealmSource, base: string, T: number, auto: string): boolean {
  const g = gunOf(src, auto);
  return !!g && g.ok && fitsReach(g, mAllow(src, base, T)) && g.pool <= subBudgetOf(src, 'M', base);
}
function mCheck(src: RealmSource, st: MState): boolean {
  if (!MYSTICALS.includes(st.base) || !src.fileOf(st.base) || st.T > 1 || st.n > NEST_TOP) return false;
  if (st.n > 0 && !nestLook(mShape(src, st.base), st.n)) return false;
  return !st.auto || (src.arTier(st.auto) >= 0 && mFits(src, st.base, st.T, st.auto));
}
function mChildren(src: RealmSource, st: MState): State[] {
  const out: State[] = [];
  const add = (s: MState): void => { if (mCheck(src, s)) out.push(s); };
  if (st.T === 0) add({ ...st, T: 1 });
  if (st.n < NEST_TOP) add({ ...st, n: st.n + 1 });
  const all = src.arAll();
  if (!st.auto) { if (all.length) add({ ...st, auto: all[0] }); }
  else for (const c of upOf(src, st.auto, src.arTier(st.auto) + 1, null)) add({ ...st, auto: c });
  return out;
}
function mName(src: RealmSource, st: MState): string {
  const base = nameOfKey(src, st.base);
  let core = st.auto ? (src.arTier(st.auto) === 0 ? 'Auto-' + base : nameOfKey(src, st.auto) + ' Auto-' + base) : base;
  if (st.T) core = st.base === THAUM_FROM && !st.auto ? nameOfKey(src, THAUM_TO) : core + ' ' + nameOfKey(src, THAUM_TO);
  return (st.n ? NEST_LABEL[st.n] + ' ' : '') + core;
}

function slotsOf(src: RealmSource, tpl: string): Slot[] | null {
  const C = cacheOf(src);
  if (C.slots.has(tpl)) return C.slots.get(tpl) ?? null;
  const F = src.fileOf(tpl);
  let out: Slot[] | null = null;
  if (F) {
    const d = F.data, onL = layerIndexOf(d), groups = new Map<string, Slot>();
    out = [];
    for (const t of d.turrets) {
      if (t.mountedTurretId) continue;
      const layer = onL.has(t.id) ? (onL.get(t.id) as number) : -1, dist = Math.round(distOf(t) * 20) / 20;
      let sig: string, arm: boolean, cls: string, pool: number;
      if (t.turretType === 'auto') {
        const subs = t.autoSubTurrets || [], f = subs.filter(firesPiece);
        if (t.autoCircleHidden || !f.length) continue;
        arm = true; cls = clsOf(f[0]); pool = subs.filter(isPool).length;
        sig = 'A|' + layer + '|' + num(t.autoCircleSize, 25) + '|' + num(t.renderLayer, 0) + '|' + !!t.aboveTankBody + '|' + dist;
      } else {
        if (!firesPiece(t) || !isBarrel(t)) continue;
        arm = false; cls = clsOf(t); pool = isPool(t) ? 1 : 0;
        sig = 'G|' + layer + '|' + cls + '|' + num(t.length, 1) + '|' + num(t.width, 0) + '|' + num(t.aspect, 1) + '|' + num(t.renderLayer, 0) + '|' + dist;
      }
      let s = groups.get(sig);
      if (!s) { s = { arm, ids: [], layer, cls, pool: 0, role: '', at: 0 }; groups.set(sig, s); out.push(s); }
      s.ids.push(t.id);
      s.pool += pool;
      if (arm && dist < 0.1) s.role = 'Top';
      const P = layer >= 0 ? (d.bodyLayers || [])[layer] : undefined, k = P ? num(P.sizeRatio, 1) : 1;
      s.at = Math.max(s.at, Math.hypot((P ? num(P.x, 0) : 0) + num(t.xOffset, 0) * k, (P ? num(P.y, 0) : 0) + num(t.yOffset, 0) * k));
    }
    const rings = out.filter((s) => s.arm && !(s.role === 'Top' && s.ids.length === 1));
    rings.map((s, i) => ({ s, i })).sort((p, q) => (q.s.at - p.s.at) || (p.i - q.i)).forEach(({ s }, n) => { s.role = RING_WORD[Math.min(n, RING_WORD.length - 1)]; });
  }
  C.slots.set(tpl, out);
  return out;
}
function slotAllow(src: RealmSource, tpl: string, i: number): number { return drain(slotAllowGen(src, tpl, i)); }
function* slotAllowGen(src: RealmSource, tpl: string, i: number): Generator<void, number, void> {
  const C = cacheOf(src), ck = 'G|' + tpl + '|' + i;
  let a = C.allow.get(ck);
  if (a === undefined) {
    const F = src.fileOf(tpl), sl = slotsOf(src, tpl);
    a = F && sl && sl[i] && sl[i].arm ? yield* armAllowGen(F.data, sl[i].ids) : -1;
    C.allow.set(ck, a);
  }
  return a;
}
const gFamilyTpls = (f: string): readonly string[] => (f === 'N' ? NESTERS : f === 'R' ? ROGUES : C_TPLS);
const cFormIndex = (tpl: string): number => (TERRESTRIALS.includes(tpl) ? 0 : CELESTIALS.includes(tpl) ? 1 : ETERNALS.includes(tpl) ? 2 : -1);
function srcPiece(src: RealmSource, tpl: string, id: string): PackPiece {
  const F = src.fileOf(tpl);
  return (F && F.data.turrets.find((t) => t.id === id)) || ({ id } as PackPiece);
}
function slotFits(src: RealmSource, tpl: string, i: number, key: string): boolean {
  const sl = slotsOf(src, tpl);
  const g = isBossGun(key) ? (ETERNALS.includes(tpl) && sl && sl[i] && sl[i].arm ? bossGunOf(src, key) : null) : gunOf(src, key);
  if (!sl || !sl[i] || !g || !g.ok || g.tier < 2) return false;
  if (!sl[i].arm) return g.cls === sl[i].cls && firesPiece(g.main);
  if (!g.fwd && !(sl[i].ids.length === 1 && distOf(srcPiece(src, tpl, sl[i].ids[0])) < 0.1)) return false;
  const a = slotAllow(src, tpl, i);
  return a >= 0 && shrinkOf(g, a) >= (ETERNALS.includes(tpl) ? ETERNAL_FLOOR : SHRINK_FLOOR);
}
function gCheck(src: RealmSource, st: GState): boolean {
  const sl = slotsOf(src, st.tpl);
  if (!gFamilyTpls(st.f).includes(st.tpl) || !sl || sl.length !== st.slots.length) return false;
  let D = 0;
  for (let i = 0; i < sl.length; i++) {
    const k = st.slots[i];
    if (k && !slotFits(src, st.tpl, i, k)) return false;
    if (sl[i].arm) D += k ? (slotGunOf(src, k) as Gun).pool * sl[i].ids.length : sl[i].pool;
  }
  return D <= subBudgetOf(src, st.f, st.tpl);
}
function entryOf(src: RealmSource, tpl: string, i: number): string[] { return drain(entryOfGen(src, tpl, i)); }
function* entryOfGen(src: RealmSource, tpl: string, i: number): Generator<void, string[], void> {
  const C = cacheOf(src), ck = 'entry|' + tpl + '|' + i;
  const kept = C.lists.get(ck);
  if (kept) return kept;
  const sl = slotsOf(src, tpl), out: string[] = [], seen = new Set<string>();
  if (sl && sl[i]) {
    if (sl[i].arm) yield* slotAllowGen(src, tpl, i);
    for (const k of src.arAll()) {
      if (src.arTier(k) !== 2) continue;
      const fits = slotFits(src, tpl, i, k);
      yield;
      if (!fits) continue;
      const g = gunOf(src, k) as Gun, s = sl[i].arm ? g.sig : g.mainSig;
      if (seen.has(s)) continue;
      seen.add(s);
      out.push(k);
    }
  }
  C.lists.set(ck, out);
  return out;
}
function cFormStep(src: RealmSource, st: GState): GState | null {
  const idx = TERRESTRIALS.includes(st.tpl) ? 0 : st.tpl === C_FORMS[0] ? 1 : -1;
  if (idx < 0 || idx >= C_FORMS.length || !st.slots.length || st.slots.some((k) => !k || src.arTier(k) < idx + 3)) return null;
  return carryOnto(src, st, C_FORMS[idx]);
}
function carryOnto(src: RealmSource, st: GState, tpl: string): GState | null {
  const slots = carryMap(src, st.tpl, tpl, st.slots);
  if (!slots) return null;
  const next: GState = { f: 'C', tpl, slots };
  return gCheck(src, next) ? next : null;
}
function carryMap(src: RealmSource, fromTpl: string, tpl: string, keys: readonly string[] | null): string[] | null {
  const from = slotsOf(src, fromTpl), to = slotsOf(src, tpl);
  if (!from || !to || (keys !== null && keys.length !== from.length)) return null;
  const role = (s: Slot): string => (s.arm ? 'A|' : 'G|' + s.cls + '|') + s.layer;
  const slots = to.map(() => ''), used = new Set<number>();
  for (let i = 0; i < from.length; i++) {
    const j = to.findIndex((s, n) => !used.has(n) && role(s) === role(from[i]));
    if (j < 0) return null;
    used.add(j);
    slots[j] = keys === null ? '' : keys[i];
  }
  return slots;
}
const isBossGun = (key: string): boolean => { const at = key.indexOf('_'); return at > 0 && /^[0-9]+$/.test(key.slice(at + 1)) && ETERNALS.includes(key.slice(0, at)); };
const slotGunOf = (src: RealmSource, key: string): Gun | null => (isBossGun(key) ? bossGunOf(src, key) : gunOf(src, key));
function bossGunOf(src: RealmSource, key: string): Gun | null {
  const C = cacheOf(src);
  if (C.guns.has(key)) return C.guns.get(key) ?? null;
  let g: Gun | null = null;
  const at = key.indexOf('_'), tpl = key.slice(0, at), F = isBossGun(key) ? src.fileOf(tpl) : null;
  const sl = F ? slotsOf(src, tpl) : null, s = sl ? sl[Number(key.slice(at + 1))] : undefined;
  const t = F && s && s.arm ? F.data.turrets.find((x) => x.id === s.ids[0]) : undefined;
  const bs = t ? t.autoSubTurrets || [] : [], firing = bs.filter(firesPiece);
  if (F && s && t && firing.length) {
    const prim = Math.max(0, bs.findIndex((u) => u.id === t.primarySubTurretId));
    const main = firesPiece(bs[prim]) ? bs[prim] : firing[0];
    let share = 0;
    for (const b of bs) if (isPool(b)) share = Math.max(share, num(ptOf(b)?.maxAlive, 0));
    g = {
      key, name: F.name + ' ' + (s.role || 'Outer'), tier: deepTier(src) + 1, bs, prim, sig: lookSig(bs), reach: reachOf(bs),
      pool: bs.filter(isPool).length, share, main, cls: clsOf(main),
      mainSig: clsOf(main) + '|' + kindOf(main.projectileType) + '|' + kindOf(main.projectileBehaviors),
      ok: !bs.some((b) => b.healer === true),
      fwd: firing.every((b) => { const a = Math.abs((((num(b.angle, 0) * 180 / Math.PI) % 360) + 540) % 360 - 180); return a <= FORWARD_ARC; }),
    };
  }
  C.guns.set(key, g);
  return g;
}
const gunFire = (g: Gun): number => g.bs.reduce((a, u) => a + (u.turretType === 'regular' && num(u.bps, 0) > 0 && !u.healer ? Math.abs(num(u.bulletDamage, 0)) * num(u.bps, 0) * num(u.bulletPenetration, 0) : 0), 0);
function bossLine(src: RealmSource): string[] {
  const C = cacheOf(src);
  const kept = C.lists.get('bossLine');
  if (kept) return kept;
  const all: { key: string; fire: number; n: number }[] = [];
  for (const e of ETERNALS) (slotsOf(src, e) || []).forEach((s, i) => { const g = s.arm ? bossGunOf(src, e + '_' + i) : null; if (g && g.ok) all.push({ key: g.key, fire: gunFire(g), n: all.length }); });
  const out = all.sort((a, b) => (a.fire - b.fire) || (a.n - b.n)).map((x) => x.key);
  C.lists.set('bossLine', out);
  return out;
}
const bossRank = (src: RealmSource, key: string): number => { const i = bossLine(src).indexOf(key); return i < 0 ? -1 : i + 1; };
function deepTier(src: RealmSource): number {
  const C = cacheOf(src);
  let d = C.allow.get('deepTier');
  if (d === undefined) { d = 0; for (const k of src.arAll()) d = Math.max(d, src.arTier(k)); C.allow.set('deepTier', d); }
  return d;
}
function nextBossGun(src: RealmSource, tpl: string, i: number, cur: string): string | null {
  const now = cur ? slotGunOf(src, cur) : bossGunOf(src, tpl + '_' + i);
  if (!now) return null;
  const f0 = gunFire(now);
  for (const b of bossLine(src)) { const g = bossGunOf(src, b) as Gun; if (gunFire(g) > f0 && g.sig !== now.sig && slotFits(src, tpl, i, b)) return b; }
  return null;
}
function inTurn<T>(lists: T[][]): T[] {
  const out: T[] = [];
  for (let k = 0; lists.some((l) => k < l.length); k++) for (const l of lists) if (k < l.length) out.push(l[k]);
  return out;
}
function gChildren(src: RealmSource, st: GState): State[] {
  const sl = slotsOf(src, st.tpl);
  if (!sl) return [];
  const out: State[] = [];
  if (st.f === 'C') { const up = cFormStep(src, st); if (up) out.push(up); }
  const eternal = st.f === 'C' && cFormIndex(st.tpl) === 2;
  const lists: State[][] = sl.map((s, i) => {
    const cur = st.slots[i];
    const cands = cur ? (isBossGun(cur) ? [] : upOf(src, cur, src.arTier(cur) + 1, s.arm ? null : s.cls)) : eternal ? [] : entryOf(src, st.tpl, i);
    const L: State[] = [];
    const take = (k: string): void => {
      const slots = st.slots.slice();
      slots[i] = k;
      const next: GState = { f: st.f, tpl: st.tpl, slots };
      if (gCheck(src, next)) L.push(next);
    };
    for (const k of cands) take(k);
    if (eternal && !L.length && s.arm) { const b = nextBossGun(src, st.tpl, i, cur); if (b) take(b); }
    return L;
  });
  const steps = inTurn(lists);
  const lv = st.f === 'C' ? cFormIndex(st.tpl) : -1;
  if (!steps.length && (lv === 0 || lv === 1)) for (const tpl of lv === 0 ? CELESTIALS : ETERNALS) { const nx = carryOnto(src, st, tpl); if (nx) out.push(nx); }
  return out.concat(steps);
}
function gDesign(src: RealmSource, st: GState, whys?: string[]): PackFile | null {
  const F = src.fileOf(st.tpl), sl = slotsOf(src, st.tpl);
  if (!F || !sl) return null;
  const T = clone(F);
  for (let i = 0; i < sl.length; i++) {
    const k = st.slots[i], g = k ? slotGunOf(src, k) : null;
    if (!k) continue;
    if (!g) return null;
    if (sl[i].arm) armInto(T.data, sl[i].ids, g, shrinkOf(g, slotAllow(src, st.tpl, i)));
    else if (SMALL_FIX.R1187E === 0) swapInto(T.data, sl[i].ids, g);
    else {
      const why = swapLookWhy(src, T.data, sl[i], g, i);
      if (why) { swapInto(T.data, sl[i].ids, g); if (whys) whys.push(i + ' ' + k + ': ' + why); }
    }
  }
  return T;
}
function partsName(src: RealmSource, keys: readonly string[], roles: readonly string[], swaps: readonly boolean[], base: string): string {
  const w: string[] = [];
  const named = new Set<number>();
  const gunWord = (k: string): string => (isBossGun(k) ? bossGunOf(src, k)?.name ?? k : nameOfKey(src, k));
  const partWord = (j: number): string => {
    if (!swaps[j]) return roles[j];
    const g = gunOf(src, keys[j]), v = g ? ptOf(g.main)?.visual : undefined;
    return typeof v === 'string' && ROUND_NOUN[v] ? ROUND_NOUN[v] : 'Rounds';
  };
  keys.forEach((k, i) => {
    if (!k || named.has(i)) return;
    const same: number[] = [];
    for (let j = i; j < keys.length; j++) if (keys[j] === k) { same.push(j); named.add(j); }
    const gw = gunWord(k), once = SMALL_FIX.R1187Z !== 0 && isBossGun(k);
    if (same.length === 1) {
      let pw = partWord(i);
      if (once && !swaps[i]) { if (!pw) pw = 'Outer'; if (gw.endsWith(' ' + pw)) pw = ''; }
      w.push(gw + (pw ? ' ' + pw : '')); return;
    }
    const rs = same.map((j) => partWord(j) || 'Outer');
    if (once && gw.endsWith(' ' + rs[0])) {
      const rest = rs.slice(1);
      w.push(gw + (rest.length > 1 ? ', ' + rest.slice(0, -1).join(', ') : '') + ' and ' + rest[rest.length - 1]);
      return;
    }
    w.push(gw + ' ' + rs.slice(0, -1).join(', ') + ' and ' + rs[rs.length - 1]);
  });
  return [...w, nameOfKey(src, base)].join(' ');
}

function xDonor(src: RealmSource, k: string): boolean {
  const F = src.fileOf(k);
  return !!F && src.arTier(k) >= 2 && lineAt(src, k, 1) === RAM_LINE && (F.data.bodyLayers || []).length > 0;
}
function xCheck(src: RealmSource, st: XState): boolean {
  if (!RAMMERS.includes(st.base) || st.groups.length !== 1 || !src.fileOf(st.base)) return false;
  const k = st.groups[0];
  return !k || (xDonor(src, k) && src.arTier(k) - 1 <= RAM_TOP);
}
function xChildren(src: RealmSource, st: XState): State[] {
  const cur = st.groups[0];
  if (cur && src.arTier(cur) - 1 >= RAM_TOP) return [];
  const cands = cur ? src.arChildren(cur).filter((c) => src.arTier(c) === src.arTier(cur) + 1) : src.arChildren(RAM_LINE).filter((c) => src.arTier(c) === 2);
  const out: State[] = [];
  for (const k of cands) {
    const next: XState = { f: 'X', base: st.base, groups: [k] };
    if (xCheck(src, next)) out.push(next);
  }
  return out;
}
function xDesign(src: RealmSource, st: XState): PackFile | null {
  const B = src.fileOf(st.base), S = src.fileOf(RAM_LINE);
  if (!B || !S) return null;
  const T = clone(B);
  const k = st.groups[0];
  if (!k) return T;
  const D = src.fileOf(k);
  if (!D) return null;
  const lineL = (S.data.bodyLayers || [])[0];
  const lineRatio = num(lineL?.sizeRatio, 0);
  const own = (T.data.bodyLayers || []).find((L) => num(L.sides, -1) === num(lineL?.sides, -2));
  const baseRatio = num(own?.sizeRatio, 0);
  if (!(lineRatio > 0) || !(baseRatio > 0)) return null;
  const layers: PackLayer[] = (D.data.bodyLayers || []).map((L, j) => {
    const n = retag(L, k, st.base + '~g0~' + j);
    n.sizeRatio = baseRatio * num(L.sizeRatio, lineRatio) / lineRatio;
    n.turretIds = [];
    n.renderOrder = j;
    return n;
  });
  if (!layers.length) return null;
  T.data.bodyLayers = layers;
  if (T.data.turrets.length === 0) for (const t of D.data.turrets) T.data.turrets.push(retag(t, k, st.base + '~x0'));
  stepFields(T.data as Obj, S.data as Obj, D.data as Obj, BODY_SKIP);
  return T;
}

function check(src: RealmSource, st: State): boolean {
  switch (st.f) {
    case 'E': return eCheck(src, st);
    case 'M': return mCheck(src, st);
    case 'X': return xCheck(src, st);
    default: return gCheck(src, st);
  }
}
function design(src: RealmSource, st: State): PackFile | null {
  switch (st.f) {
    case 'E': return eDesign(src, st);
    case 'M': return mDesign(src, st);
    case 'X': return xDesign(src, st);
    default: return gDesign(src, st);
  }
}
function nameOf(src: RealmSource, st: State): string {
  switch (st.f) {
    case 'E': {
      if (st.form === 'own') return nameOfKey(src, st.ring);
      const own = eOwnKey(src, st.form, st.ring, st.centre);
      return own ? nameOfKey(src, own) : eName(st.form, nameOfKey(src, st.ring), st.form === 'e' || st.form === 'd' || st.form === 'g' ? nameOfKey(src, st.centre) : null);
    }
    case 'M': return mName(src, st);
    case 'X': return st.groups[0] ? nameOfKey(src, st.groups[0]) + ' ' + nameOfKey(src, st.base) : nameOfKey(src, st.base);
    default: { const sl = slotsOf(src, st.tpl) || []; return partsName(src, st.slots, sl.map((s) => s.role), sl.map((s) => !s.arm), st.tpl); }
  }
}
function childStates(src: RealmSource, st: State): State[] {
  switch (st.f) {
    case 'E': return eChildren(src, st);
    case 'M': return mChildren(src, st);
    case 'X': return xChildren(src, st);
    default: return gChildren(src, st);
  }
}
function stateOf(key: string, src: RealmSource): State | null {
  const st = decode(key);
  return st && encode(src, st) === key && check(src, st) ? st : null;
}

export function* bossWarmGen(key: string, src: RealmSource): Generator<void, void, void> {
  const st = decode(key);
  if (!st) return;
  if (st.f === 'E') { for (const form of Object.keys(E_SLOTS)) { yield* eSlotsOfGen(src, form); yield; } return; }
  if (st.f === 'M') { for (const T of [0, 1]) { yield* mAllowGen(src, st.base, T); yield; } return; }
  if (st.f === 'X') return;
  const tpls: string[] = [st.tpl];
  if (st.f === 'C' && st.slots.length > 0 && st.slots.every((k) => k !== '')) {
    const lv = cFormIndex(st.tpl);
    if (lv === 0) tpls.push(...CELESTIALS); else if (lv === 1) tpls.push(...ETERNALS);
  }
  for (const tpl of tpls) {
    const sl = slotsOf(src, tpl);
    yield;
    if (!sl) continue;
    for (let i = 0; i < sl.length; i++) {
      yield* slotAllowGen(src, tpl, i);
      if (tpl === st.tpl && !st.slots[i]) yield* entryOfGen(src, tpl, i);
      yield;
    }
  }
}

export function bossRealmFamilies(): { family: string; label: string }[] {
  return FAMILIES.map(({ family, label }) => ({ family, label }));
}

export function bossRealmRoots(family: string, src: RealmSource): string[] {
  const states: State[] = [];
  switch (family) {
    case 'elites': for (const k of t1Of(src)) states.push({ f: 'E', form: 's', ring: k, centre: k }); break;
    case 'mysticals': for (const k of MYSTICALS) states.push({ f: 'M', base: k, T: 0, n: 0, auto: '' }); break;
    case 'nesters': case 'rogues': case 'celestials': {
      const f = family === 'nesters' ? 'N' : family === 'rogues' ? 'R' : 'C';
      for (const k of f === 'N' ? NESTERS : f === 'R' ? ROGUES : TERRESTRIALS) {
        const sl = slotsOf(src, k);
        if (sl) states.push({ f, tpl: k, slots: sl.map(() => '') });
      }
      break;
    }
    case 'rammers': for (const k of RAMMERS) states.push({ f: 'X', base: k, groups: [''] }); break;
  }
  const out: string[] = [];
  for (const st of states) { if (!check(src, st)) continue; const k = encode(src, st); if (k && !out.includes(k)) out.push(k); }
  return out;
}

export function bossRealmChildren(key: string, src: RealmSource): string[] {
  const st = stateOf(key, src);
  if (!st) return [];
  const out: string[] = [];
  for (const c of childStates(src, st)) {
    if (out.length >= MAX_UPGRADES) break;
    if (!check(src, c)) continue;
    const k = encode(src, c);
    if (k && k !== key && !out.includes(k)) out.push(k);
  }
  return out;
}

export function buildBossRealm(key: string, src: RealmSource): PackFile | null {
  const st = stateOf(key, src);
  if (!st) return null;
  const F = design(src, st);
  if (!F) return null;
  const capBase = st.f === 'M' ? st.base : baseOf(src, st);
  capAll(F.data, budgetOf(src, st.f, capBase), subBudgetOf(src, st.f, capBase));
  stamp(F, nameOf(src, st));
  return idsUnique(F.data) ? F : null;
}

export function bossOldLooks(key: string, src: RealmSource): string[] {
  const st = stateOf(key, src);
  if (!st || (st.f !== 'N' && st.f !== 'R' && st.f !== 'C')) return [];
  const whys: string[] = [];
  gDesign(src, st, whys);
  return whys;
}
export function bossRealmName(key: string, src: RealmSource): string {
  const st = stateOf(key, src);
  return st ? nameOf(src, st) : '';
}

export function bossRealmTier(key: string): number {
  return decode(key) ? Number(key.split('~')[2]) : -1;
}

export function bossRealmForm(key: string): { code: string; form: string } | null {
  const st = decode(key);
  if (!st) return null;
  switch (st.f) {
    case 'E': return { code: 'E', form: st.form };
    case 'M': case 'X': return { code: st.f, form: st.base };
    default: return { code: st.f, form: st.tpl };
  }
}
export function bossRealmFormTier(form: string): number {
  return Object.prototype.hasOwnProperty.call(E_FORM_TIER, form) ? E_FORM_TIER[form] : -1;
}

export function bossRealmBase(key: string, src: RealmSource): string | null {
  const st = stateOf(key, src);
  return st ? baseOf(src, st) : null;
}
export function bossRealmIsBase(key: string, src: RealmSource): boolean {
  const st = stateOf(key, src);
  if (!st) return false;
  const B = src.fileOf(baseOf(src, st));
  const F = B ? design(src, st) : null;
  return B !== null && F !== null && JSON.stringify(F.data) === JSON.stringify(B.data);
}

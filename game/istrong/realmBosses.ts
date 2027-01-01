import type { PackData, PackFile, PackLayer, PackPiece } from './packBuild';
import type { RealmSource } from './realmTypes';
import { nestGrowth, growRounds, takeLayerGunWhy, layerMountIdsOf, dummyGun } from './realmRounds';
import { inDrawnBody } from './realmBody';
import { realmGunStops } from './realm';
import { reviewTurretNot } from './realmReview';
import { SMALL_FIX } from '../smallFixSwitch';
import { bossBuffed, bossHeld, bossHit, bossPower, bossTotal, sentinelPower } from './bossPower';
import { feelOf, feelSame, lookOf, picSame, roundsAlike } from './realmFeel';
import type { RealmFeel } from './realmFeel';
import { bossSpray } from './realmSpray';
import { realmTurns } from './realmTurns';
import { hasShotgun, shotgunBuff } from './realmShotgun';
import { dronesFit, fitShare, smallerTurrets, turretShare } from './realmDrawn';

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
const C_FAMILIES = ['terrestrials', 'celestials', 'eternals'];
const FAMILIES_SPLIT: readonly { family: string; label: string; code: string }[] = [
  ...FAMILIES.slice(0, -1),
  { family: 'terrestrials', label: 'Terrestrials', code: 'C' },
  { family: 'celestials', label: 'Celestials', code: 'C' },
  { family: 'eternals', label: 'Eternals', code: 'C' },
];
const familiesNow = (): typeof FAMILIES => (SMALL_FIX.R1264A !== 0 ? FAMILIES_SPLIT : FAMILIES);

const E_FORM_FILE: Record<string, string> = { s: 'sentryGun', l: 'sprayerLegion', e: 'eliteSprayer', d: 'deltaSprayer', g: 'legionaryCrasher' };
const E_FORM_TIER: Record<string, number> = { l: 2, e: 3, d: 4, g: 5, own: 5 };
const E_FORM_TIER_EO: Record<string, number> = { e: 1, d: 2, g: 3, l: 2, own: 5 };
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
const SENTINELS: Readonly<Record<string, string>> = { sentinelMinigun: 'minigun', sentinelLauncher: 'launcher', sentinelCrossbow: 'crossbow' };
const CAP_FILE: Record<string, string> = { E: 'eliteSpawner', S: 'eliteSpawner', X: 'eliteSpawner', N: 'nestKeeper', R: 'roguePalisade', C: 'ares' };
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

const _retagParts = new WeakMap<object, { donor: string; parts: string[] }>();
function retagKept<T>(o: T, donor: string, tag: string): T {
  if (SMALL_FIX.G1474 === 0 || !o || typeof o !== 'object') return retag(o, donor, tag);
  let c = _retagParts.get(o as unknown as object);
  if (c === undefined || c.donor !== donor) { c = { donor, parts: JSON.stringify(o).split('"' + donor + '__') }; _retagParts.set(o as unknown as object, c); }
  const p = JSON.parse(c.parts.join('"' + tag + '__')) as T;
  const r = objOf(p);
  if (r && typeof r.id === 'string' && !r.id.startsWith(tag + '__')) r.id = tag + '__' + r.id;
  return p;
}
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
  lone: boolean;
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
  feels: Map<string, RealmFeel | null>;
  sent: Map<string, Map<string, string[]>>;
  made: Map<string, string[]>;
  files: Map<string, PackFile>;
  fit: Map<string, number>;
}
const CACHES = new WeakMap<RealmSource, Cache>();
function cacheOf(src: RealmSource): Cache {
  let c = CACHES.get(src);
  if (!c) { c = { guns: new Map(), slots: new Map(), allow: new Map(), eslots: new Map(), lists: new Map(), t1: null, parents: null, legions: null, feels: new Map(), sent: new Map(), made: new Map(), files: new Map(), fit: new Map() }; CACHES.set(src, c); }
  return c;
}

const blastOf = (real: readonly PackPiece[], show: PackPiece): PackPiece => {
  const at = num(show.angle, 0), mine = real.filter((t) => Math.cos(num(t.angle, 0) - at) > 0.9), all = mine.length > 0 ? mine : real, m = all[0];
  return { ...m, bulletDamage: all.reduce((s, t) => s + num(t.bps, 0) * num(t.bulletDamage, 1), 0) / num(m.bps, 1), blast: true } as PackPiece;
};
function gunOf(src: RealmSource, key: string): Gun | null {
  const C = cacheOf(src);
  if (C.guns.has(key)) return C.guns.get(key) ?? null;
  let g: Gun | null = null;
  const F = KEY_PART.test(key) && src.arTier(key) >= 0 ? src.fileOf(key) : null;
  if (F && F.data && Array.isArray(F.data.turrets)) {
    const onL = layerIndexOf(F.data);
    const bs = F.data.turrets.filter((t) => isBarrel(t) && !onL.has(t.id));
    const firing = bs.filter(firesPiece), real = SMALL_FIX.C167 !== 0 ? firing.filter((t) => !dummyGun(t)) : firing;
    if (bs.length && firing.length) {
      const prim = Math.max(0, bs.findIndex((t) => t.id === F.data.primaryTurretId));
      const main = real.length === 0 ? firing[0] : real.includes(bs[prim]) ? bs[prim] : firesPiece(bs[prim]) ? blastOf(real, bs[prim]) : real[0];
      const pool = bs.filter(isPool).length;
      let share = 0;
      const lone = !(F.data.globalMaxAliveEnabled && num(F.data.globalMaxAlive, 0) > 0);
      if (F.data.globalMaxAliveEnabled && num(F.data.globalMaxAlive, 0) > 0 && pool > 0) share = Math.max(1, Math.floor(num(F.data.globalMaxAlive, 0) / pool));
      else for (const b of bs) if (isPool(b)) share = Math.max(share, num(ptOf(b)?.maxAlive, 0));
      g = {
        key, name: F.name, tier: src.arTier(key), bs, prim, sig: lookSig(bs), reach: reachOf(bs), pool, share, lone, main, cls: clsOf(main),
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
function upOf(src: RealmSource, key: string, tier: number, swap: string | null, all = false): string[] {
  const C = cacheOf(src), ck = 'up|' + key + '|' + tier + '|' + (swap || '') + (all ? '|all' : '');
  const kept = C.lists.get(ck);
  if (kept) return kept;
  const out: string[] = [], seen = new Set<string>();
  const parent = gunOf(src, key);
  if (parent) seen.add(swap ? parent.mainSig : parent.sig);
  for (const c of src.arChildren(key)) {
    if (src.arTier(c) !== tier || (!all && realmGunStops(key, c))) continue;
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
const armFeel = (subs: readonly PackPiece[]): RealmFeel => noNumbers(feelOf({ turrets: [{ turretType: 'auto', autoCircleSize: 25, autoSubTurrets: subs.filter((b) => b.turretType !== 'auto') }] } as unknown as PackData));
const noNumbers = (f: RealmFeel): RealmFeel => ({ ...f, parts: f.parts.map((p) => ({ ...p, k: p.k.replace(/:-?[0-9]+x-?[0-9]+/g, ''), n: [] })) });
function gunLook(src: RealmSource, key: string, arm: boolean): RealmFeel | null {
  const C = cacheOf(src), ck = (arm ? 'a|' : 'g|') + key;
  let f = C.feels.get(ck);
  if (f === undefined) {
    const g = gunOf(src, key);
    f = !g ? null : arm ? armFeel(g.bs) : noNumbers(feelOf({ turrets: [{ ...g.main, xOffset: 0, yOffset: 0, angle: 0, length: 1, width: 1 }] } as unknown as PackData));
    C.feels.set(ck, f);
  }
  return f;
}
const FEELS_MAX = 4000;
function* bossFeelGen(src: RealmSource, st: State): Generator<void, RealmFeel | null, void> {
  const k = check(src, st) ? encode(src, st) : null;
  if (!k) return null;
  const C = cacheOf(src);
  let f = C.feels.get(k);
  if (f === undefined) {
    const F = SMALL_FIX.R1265P !== 0 ? yield* buildBossGen(k, src) : buildBossRealm(k, src);
    f = F ? feelOf(F.data) : null;
    if (C.feels.size > FEELS_MAX) C.feels.clear();
    C.feels.set(k, f);
  }
  return f;
}
function feltSteps(src: RealmSource, up: readonly string[], look: RealmFeel | null, st: State, next: (k: string) => State, swap: string | null = null, kind: string | undefined = undefined): string[] {
  const g = feltStepsGen(src, up, look, st, next, swap, kind);
  for (;;) { const r = g.next(); if (r.done === true) return r.value; }
}
function* feltStepsGen(src: RealmSource, up: readonly string[], look: RealmFeel | null, st: State, next: (k: string) => State, swap: string | null, kind: string | undefined): Generator<void, string[], void> {
  if (SMALL_FIX.R1234 === 0 || look === null) return up as string[];
  const arm = swap === null;
  let mine: RealmFeel | null | undefined;
  const alike = (a: RealmFeel | null, k: string): boolean => { const b = gunLook(src, k, arm); return a !== null && b !== null && feelSame(a, b); };
  const dead = function* (k: string): Generator<void, boolean, void> {
    if (!alike(look, k)) return false;
    if (mine === undefined) { mine = yield* bossFeelGen(src, st); yield; }
    const f: RealmFeel | null = mine ? yield* bossFeelGen(src, next(k)) : null;
    yield;
    return !!mine && !!f && feelSame(mine, f);
  };
  const past: string[] = [];
  for (const k of up) if (yield* dead(k)) past.push(k);
  if (!past.length) return up as string[];
  const out = up.filter((k) => past.indexOf(k) < 0), seen = new Set<string>(up);
  for (let n = 0; n < past.length; n++) for (const k of upOf(src, past[n], src.arTier(past[n]) + 1, swap)) {
    if (seen.has(k) || (kind !== undefined && gunOf(src, k)?.mainSig === kind)) continue;
    seen.add(k);
    if (yield* dead(k)) { past.push(k); continue; }
    const L = gunLook(src, k, arm);
    let there = false;
    for (const c of out) {
      if (!alike(L, c)) continue;
      const a = yield* bossFeelGen(src, next(k)); yield;
      const b = yield* bossFeelGen(src, next(c)); yield;
      if (!!a && !!b && feelSame(a, b)) { there = true; break; }
    }
    if (!there) out.push(k);
  }
  return out;
}
interface SeenPart { key: string; under: boolean; x: number; y: number; ux: number; uy: number; len: number; h0: number; h1: number; r: number; hx: number; hy: number; hr: number; }
interface Seen { body: string; sides: number; parts: SeenPart[]; area: number; }
const s3 = (v: number): number => Math.round(v * 1000) / 1000;
function seenOf(d: PackData): Seen {
  const parts: SeenPart[] = [], onL = layerIndexOf(d), o = d as Obj;
  const put = (t: PackPiece, x: number, y: number, a: number, s: number, under: boolean, hx: number, hy: number, hr: number): void => {
    const len = mapVal(num(t.length, 1), 1, 100, 0.02, 21) * s, h0 = mapVal(num(t.width, 0), 0, 50, 0, 1.92) * s / 2, h1 = h0 * num(t.aspect, 1), ux = Math.cos(a), uy = Math.sin(a);
    parts.push({ key: [s3(x), s3(y), s3(ux), s3(uy), s3(len), s3(h0), s3(h1), t.color, t.look ? JSON.stringify(t.look) : '', under].join('|'), under, x, y, ux, uy, len, h0, h1, r: 0, hx, hy, hr });
  };
  for (const t of d.turrets || []) {
    const li = onL.get(t.id), L = li === undefined ? null : (d.bodyLayers || [])[li], s = L ? num(L.sizeRatio, 1) : 1, x = (L ? num(L.x, 0) : 0) + num(t.xOffset, 0) * s, y = (L ? num(L.y, 0) : 0) + num(t.yOffset, 0) * s;
    const a = num(t.angle, 0), under = !L && !t.aboveTankBody;
    if (t.turretType !== 'auto') { put(t, x, y, a, s, under, 0, 0, 0); continue; }
    const r = mapVal(num(t.autoCircleSize, 25), 0, 50, 0, 1.92) * 0.7 * s, c = Math.cos(a), n = Math.sin(a), shown = !t.autoCircleHidden;
    if (shown) parts.push({ key: ['o', s3(x), s3(y), s3(r), t.color, num(t.autoCircleBaseSides, 0), under].join('|'), under, x, y, ux: 1, uy: 0, len: 0, h0: 0, h1: 0, r, hx: 0, hy: 0, hr: 0 });
    for (const u of t.autoSubTurrets || []) {
      const ux = num(u.xOffset, 0) * r, uy = num(u.yOffset, 0) * r;
      put(u, x + ux * c - uy * n, y + ux * n + uy * c, a + num(u.angle, 0), r, under, x, y, shown && u.aboveBase !== true ? r : 0);
    }
  }
  const body = JSON.stringify([o.tankSides, o.tankSize, o.tankShapeDepth, o.tankColor, (d.bodyLayers || []).map((L) => ({ ...L, id: 0, turretIds: 0 }))]);
  const S: Seen = { body, sides: num(o.tankSides, 0), parts, area: 0 };
  let reach = 1;
  for (const L of d.bodyLayers || []) reach = Math.max(reach, num(L.sizeRatio, 1));
  const own = Math.PI * reach * reach;
  S.area = own + seenArea(S, parts, null, reach);
  return S;
}
const inSeen = (p: SeenPart, px: number, py: number): boolean => {
  const x = px - p.x, y = py - p.y;
  if (p.r > 0) return x * x + y * y <= p.r * p.r;
  if (p.hr > 0 && (px - p.hx) * (px - p.hx) + (py - p.hy) * (py - p.hy) <= p.hr * p.hr) return false;
  const along = x * p.ux + y * p.uy;
  return along >= 0 && along <= p.len && Math.abs(y * p.ux - x * p.uy) <= p.h0 + (p.h1 - p.h0) * (p.len > 0 ? along / p.len : 0);
};
function seenArea(S: Seen, A: readonly SeenPart[], B: readonly SeenPart[] | null, reach: number): number {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const l of B ? [A, B] : [A]) for (const p of l) {
    const m = p.r > 0 ? p.r : Math.max(p.h0, p.h1), ex = p.x + p.ux * p.len, ey = p.y + p.uy * p.len;
    x0 = Math.min(x0, p.x - m, ex - m); y0 = Math.min(y0, p.y - m, ey - m); x1 = Math.max(x1, p.x + m, ex + m); y1 = Math.max(y1, p.y + m, ey + m);
  }
  if (!(x1 > x0) || !(y1 > y0)) return 0;
  const M = 44, dx = (x1 - x0) / M, dy = (y1 - y0) / M;
  let n = 0;
  for (let i = 0; i < M; i++) for (let j = 0; j < M; j++) {
    const px = x0 + (i + 0.5) * dx, py = y0 + (j + 0.5) * dy, hid = inDrawnBody(px, py, S.sides);
    if (B === null && px * px + py * py <= reach * reach) continue;
    let a = false, b = false;
    for (const p of A) if (!(hid && p.under) && inSeen(p, px, py)) { a = true; break; }
    if (B) for (const p of B) if (!(hid && p.under) && inSeen(p, px, py)) { b = true; break; }
    if (a !== b) n++;
  }
  return n * dx * dy;
}
function seenChange(a: Seen, b: Seen): number {
  if (a.body !== b.body) return 1;
  const left = new Map<string, SeenPart[]>(), A: SeenPart[] = [], B: SeenPart[] = [];
  for (const p of a.parts) { const l = left.get(p.key); if (l) l.push(p); else left.set(p.key, [p]); }
  for (const p of b.parts) { const l = left.get(p.key); if (l && l.length) l.pop(); else B.push(p); }
  for (const l of left.values()) for (const p of l) A.push(p);
  return A.length || B.length ? seenArea(a, A, B, 0) / a.area : 0;
}
const STEP_SAME = 0.01, SEEN_SAME = 0.005;
const MENU_LEAST = 5, HARDLY_WEAKER = 0.1;
const MADE_MAX = 16;
interface Shown { d: PackData; s: Seen | null; l: RealmFeel | null }
const looksLike = (a: Shown, b: Shown): boolean => {
  if (!roundsAlike(a.d, b.d, true)) return false;
  const p = (a.s ??= seenOf(a.d)), q = (b.s ??= seenOf(b.d));
  if (seenChange(p, q) < SEEN_SAME) return true;
  if (p.body !== q.body) return false;
  const x = (a.l ??= lookOf(a.d)), y = (b.l ??= lookOf(b.d));
  return feelSame(x, y) || (SMALL_FIX.R1368 !== 0 && picSame(a.d, b.d, x, y));
};
function* likesOff(L: readonly State[], shown: ReadonlyMap<State, Shown>): Generator<void, State[], void> {
  const kept: State[] = [];
  for (const c of L) {
    const v = shown.get(c);
    let same = false;
    if (v) for (let i = 0; i < kept.length && !same; i++) { const o = shown.get(kept[i]); if (o) { same = looksLike(o, v); yield; } }
    if (!same) kept.push(c);
  }
  return kept;
}
const ringed = (x: State): x is GState => x.f === 'N' || x.f === 'R' || x.f === 'C';
function* stepsBehind(src: RealmSource, st: State, c: State, all: State[]): Generator<void, void, void> {
  if (SMALL_FIX.R1368 !== 0 && st.f === 'E' && c.f === 'E' && c.form === st.form && (c.ring === st.ring) !== (c.centre === st.centre)) {
    const on = c.ring !== st.ring, gun = on ? c.ring : c.centre;
    for (const k of src.arChildren(gun)) { gunOf(src, k); yield; }
    for (const k of upOf(src, gun, src.arTier(gun) + 1, null)) {
      const x: EState = { f: 'E', form: st.form, ring: on ? k : st.ring, centre: on ? st.centre : k };
      if (!all.some((y) => y.f === 'E' && y.form === x.form && y.ring === x.ring && y.centre === x.centre) && check(src, x)) all.push(x);
      yield;
    }
    return;
  }
  if (!ringed(st) || !ringed(c) || c.tpl !== st.tpl) return;
  const i = c.slots.findIndex((k, j) => k !== st.slots[j]), s = (slotsOf(src, st.tpl) || [])[i];
  if (!s) return;
  for (const k of upOf(src, c.slots[i], src.arTier(c.slots[i]) + 1, s.arm ? null : s.cls)) {
    if (all.some((x) => ringed(x) && x.slots[i] === k)) continue;
    const slots = c.slots.slice();
    slots[i] = k;
    const x: GState = { f: st.f, tpl: st.tpl, slots };
    if (check(src, x)) all.push(x);
  }
}
function* feltUpsGen(src: RealmSource, st: State, key: string, ups: readonly State[]): Generator<void, State[], void> {
  const F = ups.length > (SMALL_FIX.R1343L !== 0 ? 0 : 1) && st.f !== 'S' ? (SMALL_FIX.R1265P !== 0 ? yield* buildBossGen(key, src) : buildBossRealm(key, src)) : null;
  if (!F) return ups as State[];
  const files = cacheOf(src).files; files.clear();
  const w = bossTotal(key, F.data), w0 = bossTotal(key, F.data, bossHealthK(key)), me = seenOf(F.data), out: State[] = [], same: State[] = [], shown = new Map<State, Shown>();
  const likes = SMALL_FIX.R1343L !== 0, mine: Shown = { d: F.data, s: me, l: null }, left: State[] = [], near: State[] = [], all: State[] = ups.slice();
  yield;
  for (const c of all) {
    if (c.f === 'E' && st.f === 'E' && c.form !== st.form) { out.push(c); continue; }
    if (c.f === 'M' && st.f === 'M' && c.n !== st.n) { if (st.n === 0) out.push(c); else same.push(c); continue; }
    const k = encode(src, c), D = !k ? null : SMALL_FIX.R1265P !== 0 ? yield* buildBossGen(k, src) : buildBossRealm(k, src);
    if (!k || !D) continue;
    if (SMALL_FIX.R1265P !== 0) { files.set(k, D); yield; }
    if (likes) {
      const v: Shown = { d: D.data, s: null, l: null }, gone = looksLike(mine, v);
      shown.set(c, v);
      yield;
      if (gone) { yield* stepsBehind(src, st, c, all); yield; continue; }
    }
    const q = w > 0 ? bossTotal(k, D.data) / w : 1;
    const q0 = w0 > 0 ? bossTotal(k, D.data, bossHealthK(k)) / w0 : 1;
    if (q > 1 + STEP_SAME) { if (q0 > 1 + STEP_SAME || seenChange(me, seenOf(D.data)) >= SEEN_SAME) out.push(c); else same.push(c); }
    else if (q >= 1 - STEP_SAME) { if (seenChange(me, seenOf(D.data)) >= SEEN_SAME) out.push(c); else same.push(c); }
    else { left.push(c); if (q >= 1 - HARDLY_WEAKER) near.push(c); }
    yield;
  }
  if (SMALL_FIX.R1377 !== 0 && near.length && (out.length || same.length)) {
    const best = out.length ? out : same, kept = likes ? yield* likesOff(best, shown) : best;
    if (kept.length >= MENU_LEAST) return kept;
    const more = [...kept, ...near], both = new Set(likes ? yield* likesOff(more, shown) : more);
    return all.filter((c) => both.has(c));
  }
  if (likes) return yield* likesOff(out.length ? out : same.length ? same : left, shown);
  return out.length ? out : same.length ? same : ups as State[];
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
  if (SMALL_FIX.G1464 === 0) return subBudgetRaw(src, code, baseKey);
  const C = cacheOf(src), ck = 'subb|' + code + '|' + baseKey;
  const was = C.allow.get(ck);
  if (was !== undefined) return was;
  const v = subBudgetRaw(src, code, baseKey);
  C.allow.set(ck, v);
  return v;
}
function subBudgetRaw(src: RealmSource, code: string, baseKey: string): number {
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

function gunsAllRound(l: readonly PackPiece[]): boolean {
  const a = l.filter((u) => u.turretType !== 'decorative' && num(u.bps, 0) > 0).map((u) => ((num(u.angle, 0) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)).sort((p, q) => p - q);
  if (a.length < 3) return false;
  let gap = a[0] + 2 * Math.PI - a[a.length - 1];
  for (let i = 1; i < a.length; i++) gap = Math.max(gap, a[i] - a[i - 1]);
  return gap < 2 * Math.PI / 3 + 0.05;
}
function armInto(d: PackData, ids: readonly string[], g: Gun, k: number, free = false): void {
  for (const t of d.turrets) {
    if (!ids.includes(t.id)) continue;
    const bs = SMALL_FIX.R1218 !== 0 ? g.bs.filter((b) => b.turretType !== 'auto') : g.bs;
    const subs = bs.map((b, n) => retagKept(b, g.key, t.id + '~' + n));
    for (const u of subs) {
      const p = ptOf(u);
      if (p && isPool(u) && !(num(p.maxAlive, 0) > 0) && g.share > 0 && !(free && g.lone && num(p.lifetime, 0) > 0)) p.maxAlive = g.share;
      if (k >= 1) continue;
      u.xOffset = num(u.xOffset, 0) * k; u.yOffset = num(u.yOffset, 0) * k; u.width = num(u.width, 0) * k;
      u.length = Math.max(1, mapVal(mapVal(num(u.length, 1), 1, 100, 0.02, 21) * k, 0.02, 21, 1, 100));
    }
    t.autoSubTurrets = subs;
    if (SMALL_FIX.R1380 !== 0 && t.autoCircleSpin === true && !gunsAllRound(subs)) t.autoCircleSpin = false;
    const pi = bs.indexOf(g.bs[g.prim]);
    t.primarySubTurretId = subs[SMALL_FIX.R1218 === 0 ? g.prim : pi >= 0 ? pi : Math.max(0, bs.indexOf(g.main))].id;
  }
}
const FIRE_1463 = ['bps', 'speed', 'knockback', 'spread', 'shudder', 'bulletDamage', 'bulletHealthBase', 'bulletPenetration', 'bulletLifetime', 'shootResist', 'shootDensity', 'fightResist', 'projectileType', 'projectileBehaviors'];
function swapInto(d: PackData, ids: readonly string[], g: Gun): void {
  const FIRE = ['bps', 'speed', 'knockback', 'spread', 'shudder', 'bulletDamage', 'bulletHealthBase', 'bulletPenetration', 'bulletLifetime', 'shootResist', 'shootDensity', 'projectileType', 'projectileBehaviors'];
  for (const t of d.turrets) {
    if (!ids.includes(t.id)) continue;
    const keep = num(ptOf(t)?.maxAlive, 0);
    const m = retagKept(g.main, g.key, t.id + '~w') as Obj;
    if (SMALL_FIX.G1463 !== 0) { for (const f of FIRE_1463) { if (f in m) (t as Obj)[f] = m[f]; else delete (t as Obj)[f]; } }
    else for (const f of FIRE) if (f in m) (t as Obj)[f] = m[f];
    const p = ptOf(t);
    if (p && keep > 0) p.maxAlive = keep;
  }
}
function swapLookWhy(src: RealmSource, d: PackData, s: Slot, g: Gun, i: number): string {
  const DF = src.fileOf(g.key);
  if (!DF || typeof g.main.id !== 'string') return 'no donor file';
  if ((g.main as Obj).blast === true) return 'another gun on its line';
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
interface SState { f: 'S'; base: string; gun: string; }
type State = EState | MState | GState | XState | SState;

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
    case 'S': return p.length === 5 && p[3] in SENTINELS && (p[4] === OWN || KEY_PART.test(p[4])) ? { f: 'S', base: p[3], gun: p[4] === OWN ? '' : p[4] } : null;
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
    case 'E': return eKey(src, st, SMALL_FIX.R1187EO !== 0);
    case 'S': return 'rb~S~' + (st.gun ? tierOf(st.gun) - tierOf(SENTINELS[st.base]) : 0) + '~' + st.base + '~' + (st.gun || OWN);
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
    case 'X': case 'S': return st.base;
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
function eFits(src: RealmSource, form: string, ring: string, centre: string, noCap = false): boolean {
  if (eOwnKey(src, form, ring, centre)) return true;
  const gR = gunOf(src, ring), gC = gunOf(src, centre), sl = eSlotsOf(src, form);
  if (!gR || !gC || !gR.ok || !gC.ok || !sl) return false;
  const onR = form === 's' ? null : gR, onC = form === 's' ? gR : form === 'l' ? null : gC;
  if (sl.R.length && !(onR && fitsReach(onR, sl.allowR) && (sl.topR || onR.fwd))) return false;
  if (sl.C.length && !(onC && fitsReach(onC, sl.allowC) && (sl.topC || onC.fwd))) return false;
  return noCap || (onR ? onR.pool * sl.R.length : 0) + (onC ? onC.pool * sl.C.length : 0) <= sl.budget;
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
  return (C.parents.get(key) || []).filter((p) => src.arTier(p) === t - 1 && upOf(src, p, t, null, true).includes(key));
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
  if (SMALL_FIX.G1454 === 0) return legionCycleRaw(src, st);
  const C = cacheOf(src), ck = 'lc|' + (SMALL_FIX.R1187EO !== 0 ? 1 : 0) + '|' + st.ring + '|' + st.centre;
  const was = C.lists.get(ck);
  if (was !== undefined) return was;
  const v = legionCycleRaw(src, st);
  C.lists.set(ck, v);
  return v;
}
function legionCycleRaw(src: RealmSource, st: EState): string[] {
  if (SMALL_FIX.R1187EO !== 0) return legionCycleEO(src, st);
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
function eCheck(src: RealmSource, st: EState): boolean { return SMALL_FIX.R1187EO !== 0 ? eCheckEO(src, st) : eCheckOld(src, st); }
function eCheckOld(src: RealmSource, st: EState): boolean {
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
  if (SMALL_FIX.R1187EO !== 0) return eChildrenEO(src, st);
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
function eKey(src: RealmSource, st: EState, eo: boolean): string | null {
  const two = st.form === 'e' || st.form === 'd' || st.form === 'g';
  let tier: number;
  if (st.form === 's') tier = src.arTier(st.ring) - 1;
  else if (eo && two) tier = eTierEO(src, st);
  else tier = E_FORM_TIER[st.form];
  if (!(tier >= 0)) return null;
  return 'rb~E~' + tier + '~' + st.form + '~' + st.ring + (two && st.centre !== st.ring ? '.' + st.centre : '');
}
function eTierEO(src: RealmSource, st: EState): number {
  const a = src.arTier(st.ring), b = src.arTier(st.centre);
  return a >= 1 && b >= 1 && st.form in E_WORD ? E_FORM_TIER_EO[st.form] + a - 1 + b - 1 : -1;
}
function eNameTop(form: string, ring: string, centre: string | null): string {
  if (!(form in E_WORD) || !centre || centre === ring) return eName(form, ring, centre);
  const r = ring.split(/[\s-]+/), c0 = centre.split(/[\s-]+/)[0];
  if (r[r.length - 1] !== c0) return eName(form, ring, centre);
  const rest = centre.slice(c0.length).replace(/^[\s-]+/, '');
  return E_WORD[form] + ' ' + ring + ' Top' + (rest ? ' ' + rest : '');
}
function eLineOf(src: RealmSource, k: string): string[] {
  const C = cacheOf(src), ck = 'eoLine|' + k;
  const kept = C.lists.get(ck);
  if (kept) return kept;
  const out: string[] = [], t = src.arTier(k);
  if (t === 1) { if (t1Of(src).includes(k)) out.push(k); }
  else if (t > 1) for (const p of downOf(src, k)) for (const x of eLineOf(src, p)) if (!out.includes(x)) out.push(x);
  C.lists.set(ck, out);
  return out;
}
function eCheckEO(src: RealmSource, st: EState): boolean {
  const t = (k: string): number => src.arTier(k);
  switch (st.form) {
    case 'own': return st.ring === E_OWN_LEGIONARY && !!src.fileOf(st.ring);
    case 's': return (SMALL_FIX.R1264W !== 0 ? t(st.ring) >= 1 && eLineOf(src, st.ring).length > 0 : t(st.ring) === 1) && eFits(src, 's', st.ring, st.ring);
    case 'e': case 'd': case 'g': {
      if (!(t(st.ring) >= 1) || !(t(st.centre) >= 1)) return false;
      const L = eLineOf(src, st.centre);
      if (!eLineOf(src, st.ring).some((x) => L.includes(x)) || !eFits(src, st.form, st.ring, st.centre, true)) return false;
      return st.form !== 'g' || legionCycle(src, st).length > 0;
    }
  }
  return false;
}
function eEntryEO(src: RealmSource, x: string): EState[] {
  const e: EState = { f: 'E', form: 'e', ring: x, centre: x };
  if (eCheckEO(src, e)) return [e];
  if (SMALL_FIX.R1264L === 0) return [];
  for (let row = [x], t = src.arTier(x) + 1; row.length > 0; t++) {
    const up: string[] = [];
    for (const k of row) for (const c of upOf(src, k, t, null)) if (!up.includes(c)) up.push(c);
    const out = up.map((c): EState => ({ f: 'E', form: 'e', ring: c, centre: c })).filter((s) => eCheckEO(src, s));
    if (out.length) return out;
    row = up;
  }
  return [];
}
function backLine(src: RealmSource, key: string): string[] {
  const C = cacheOf(src), ck = 'back|' + key;
  const kept = C.lists.get(ck);
  if (kept) return kept;
  const out = [key];
  for (let i = 0; i < out.length; i++) {
    const t = src.arTier(out[i]);
    if (t <= 1) continue;
    const main = lineAt(src, out[i], t - 1), all = downOf(src, out[i]);
    for (const p of main && (all.includes(main) || !all.length) ? [main, ...all] : all) if (!out.includes(p)) out.push(p);
  }
  C.lists.set(ck, out);
  return out;
}
function nextFormEO(src: RealmSource, st: EState, form: 'e' | 'd' | 'g'): EState | null {
  const at = (ring: string, centre: string): EState => ({ f: 'E', form, ring, centre });
  const same = at(st.ring, st.centre);
  if (SMALL_FIX.R1264L === 0 || eCheckEO(src, same)) return same;
  const C = cacheOf(src), ck = 'next|' + form + '|' + st.ring + '|' + st.centre;
  let pair = C.lists.get(ck);
  if (!pair) {
    const t = (k: string): number => src.arTier(k), A = backLine(src, st.ring), B = backLine(src, st.centre), top = t(st.centre);
    const tries: { a: string; b: string; s: number; n: number }[] = [];
    for (const a of A) for (const b of [...B, ...A.filter((k) => !B.includes(k))]) if (t(b) <= top) tries.push({ a, b, s: t(a) + t(b), n: tries.length });
    tries.sort((p, q) => (q.s - p.s) || (p.n - q.n));
    const got = tries.find((p) => eCheckEO(src, at(p.a, p.b)));
    pair = got ? [got.a, got.b] : [];
    C.lists.set(ck, pair);
  }
  return pair.length ? at(pair[0], pair[1]) : null;
}
function eChildrenEO(src: RealmSource, st: EState): State[] {
  const at = (form: string, ring: string, centre: string): EState => ({ f: 'E', form, ring, centre });
  if (st.form === 's' && src.arTier(st.ring) === 1) return eEntryEO(src, st.ring);
  if (st.form === 's' || st.form === 'l') return [at('e', st.ring, st.ring)];
  const out: State[] = [];
  if (st.form !== 'e' && st.form !== 'd' && st.form !== 'g') return out;
  if (st.form !== 'g') { const up = nextFormEO(src, st, st.form === 'e' ? 'd' : 'g'); if (up) out.push(up); }
  if (st.form === 'd' && eTierEO(src, st) === E_FORM_TIER_EO.own - 1 && src.fileOf(E_OWN_LEGIONARY) && [st.ring, st.centre].some((k) => lineAt(src, k, 2) === E_OWN_LINE)) out.push(at('own', E_OWN_LEGIONARY, E_OWN_LEGIONARY));
  const onRing = (c: string): EState => at(st.form, c, st.centre), onTop = (c: string): EState => at(st.form, st.ring, c);
  const ring = feltSteps(src, upOf(src, st.ring, src.arTier(st.ring) + 1, null), gunLook(src, st.ring, true), st, onRing).map(onRing);
  const top = feltSteps(src, upOf(src, st.centre, src.arTier(st.centre) + 1, null), gunLook(src, st.centre, true), st, onTop).map(onTop);
  return out.concat(inTurn<State>([ring, top]));
}
function legionCycleEO(src: RealmSource, st: EState): string[] {
  const sl = eSlotsOf(src, 'g');
  if (!sl) return [];
  const from = (k: string): string[] => {
    const t = src.arTier(k);
    if (t <= 1) return [k];
    const all = downOf(src, k), main = lineAt(src, k, t - 1);
    return main && all.includes(main) ? [main, ...all.filter((p) => p !== main)] : all;
  };
  const A = from(st.ring), B = from(st.centre), out: string[] = [];
  const put = (a: string, b: string): void => {
    if (out.length >= sl.cycle) return;
    const e: EState = { f: 'E', form: 'e', ring: a, centre: b };
    if (!eCheckEO(src, e)) return;
    const ref = eOwnKey(src, 'e', a, b) || encode(src, e);
    if (ref && !out.includes(ref)) out.push(ref);
  };
  for (const a of A) for (const b of B) put(a, b);
  for (const b of B) put(st.ring, b);
  for (const a of A) put(a, st.centre);
  put(st.ring, st.centre);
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
const _mShapeOf = new WeakMap<PackData, number>();
function mShape(src: RealmSource, base: string): number {
  const F = src.fileOf(base);
  if (F && SMALL_FIX.G1489 !== 0) { const was = _mShapeOf.get(F.data); if (was !== undefined) return was; }
  const g = F ? hullPool(F.data)[0] : undefined;
  const out = g ? num(ptOf(g)?.shape, -1) : -1;
  if (F && SMALL_FIX.G1489 !== 0) _mShapeOf.set(F.data, out);
  return out;
}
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
const _thaumBar = new WeakMap<PackData, number>();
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
  const keptBar = SMALL_FIX.G1459 !== 0 ? _thaumBar.get(th) : undefined;
  if (keptBar !== undefined) bar = keptBar;
  else for (const e of thEggs) {
    const own = thMains.reduce((b, m) => (Math.abs(num(m.angle, 0) - num(e.angle, 0)) < 1e-6 ? m : b), th0);
    const others = new Set(th.turrets.filter((t) => t.id !== e.id && t.id !== own.id).map((t) => t.id));
    bar = Math.max(bar, gunCover(th, e.id, others));
  }
  if (SMALL_FIX.G1459 !== 0 && keptBar === undefined) _thaumBar.set(th, bar);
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
const _thaumPlaced = new WeakMap<PackData, { sm: PackData; th: PackData; F: PackFile | null }>();
function mDesign(src: RealmSource, st: MState, k?: number): PackFile | null {
  const B = src.fileOf(st.base), sm = src.fileOf(THAUM_FROM), th = src.fileOf(THAUM_TO);
  if (!B) return null;
  const shape = mShape(src, st.base);
  let F: PackFile;
  if (st.T && st.base === THAUM_FROM) { if (!th) return null; F = clone(th); }
  else {
    const kept = SMALL_FIX.G1489 !== 0 && st.T && sm && th ? _thaumPlaced.get(B.data) : undefined;
    if (kept !== undefined && kept.sm === sm.data && kept.th === th!.data) { if (kept.F === null) return null; F = clone(kept.F); }
    else {
      F = clone(B);
      const ok = !st.T || (!!sm && !!th && thaumInto(F.data, sm.data, th.data, shape, ownBudget(B.data)));
      if (SMALL_FIX.G1489 !== 0 && st.T && sm && th) _thaumPlaced.set(B.data, { sm: sm.data, th: th.data, F: ok ? clone(F) : null });
      if (!ok) return null;
    }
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
      growRounds(t, nestGrowth(shape, was, st.n), fitShare(shape));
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
  else for (const c of feltSteps(src, upOf(src, st.auto, src.arTier(st.auto) + 1, null), gunLook(src, st.auto, true), st, (k) => ({ ...st, auto: k }))) add({ ...st, auto: c });
  return out;
}
function mName(src: RealmSource, st: MState): string {
  const base = nameOfKey(src, st.base);
  let core = st.auto ? (src.arTier(st.auto) === 0 ? 'Auto-' + base : nameOfKey(src, st.auto) + ' Auto-' + base) : base;
  if (st.T) core = st.base === THAUM_FROM && !st.auto ? nameOfKey(src, THAUM_TO) : core + ' ' + nameOfKey(src, THAUM_TO);
  return (st.n ? NEST_LABEL[st.n] + ' ' : '') + core;
}

export interface TopSpot { body: PackData; size: number; allow: number }
export const topTakes = (src: RealmSource, gun: string): boolean => gunOf(src, gun)?.ok === true;
export function topPiece(src: RealmSource, gun: string, spot: TopSpot): PackPiece | null {
  const g = gunOf(src, gun), t = g && g.ok ? mAutoPiece(src, 'top') : null;
  if (!g || !t) return null;
  t.autoCircleSize = spot.size;
  armInto({ ...spot.body, turrets: [t] }, [t.id], g, shrinkOf(g, spot.allow), SMALL_FIX.G1589 !== 0);
  return t;
}
export function topSteps(src: RealmSource, gun: string | null, spot: TopSpot): readonly string[] { return drain(topStepsGen(src, gun, spot)); }
export function* topStepsGen(src: RealmSource, gun: string | null, spot: TopSpot): Generator<void, readonly string[], void> {
  if (gun === null) { const all = src.arAll(); return all.length ? [all[0]] : []; }
  const C = cacheOf(src), ck = 'top|' + gun, kept = C.lists.get(ck);
  if (kept) return kept;
  const shownOf = (k: string): Shown | null => { const t = topPiece(src, k, spot); return t && { d: { ...spot.body, turrets: [t] }, s: null, l: null }; };
  for (const k of src.arChildren(gun)) { gunOf(src, k); yield; }
  const me = shownOf(gun), out: string[] = [], look: Shown[] = [], all = upOf(src, gun, src.arTier(gun) + 1, null).slice();
  for (const k of all) {
    yield;
    const v = shownOf(k);
    if (!v) continue;
    if (SMALL_FIX.G1591 !== 0 && reviewTurretNot(k)) { for (const x of upOf(src, k, src.arTier(k) + 1, null)) if (all.indexOf(x) < 0) all.push(x); continue; }
    if (me && looksLike(me, v)) { for (const x of upOf(src, k, src.arTier(k) + 1, null)) if (all.indexOf(x) < 0) all.push(x); continue; }
    if (look.some((o) => looksLike(o, v))) continue;
    look.push(v); out.push(k);
  }
  C.lists.set(ck, out);
  return out;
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
const SLOT_HOME: Readonly<Record<string, readonly string[]>> = {
  nestKeeper: ['gunner', 'director', 'boomer'],
  nestWarden: ['cruiser', 'builder', 'barricade'],
  nestGuardian: ['launcher', 'twister', 'basic'],
  nestChampion: ['launcher', 'twister', '24114f583eb1d204'],
  nestDeacon: ['builder', 'barricade', 'carrier'],
  nestCurator: ['214523dba6cf22b1', 'cruiser', 'director', '935e07d4d0c1e251'],
  roguePalisade: ['trapper', 'spawner'],
  rogueAlcazar: ['trapper', 'spawner'],
  genghis: ['trapper', 'spawner', 'gunner'],
  julius: ['trapper', 'director', 'launcher'],
  napoleon: ['trapper', 'carrier', 'launcher'],
  ares: ['trapper', 'director', '24114f583eb1d204'],
  eris: ['trapper', 'spawner', 'machineGun'],
  ezekiel: ['trapper', 'director', 'skimmer'],
  gersemi: ['trapper', 'cruiser', 'basic'],
  selene: ['trapper', 'director', 'twister'],
  paladin: ['trapper', 'director', 'swarmer'],
  aether: ['trapper', 'rifle', 'streamliner'],
  alcis: ['trapper', 'trapper', 'spreadshot'],
  anubis: ['trapper', 'basic', 'annihilator'],
  apollo: ['trapper', 'crossbow', 'basic'],
  atlas: ['trapper', 'fieldGun', 'nailgun'],
  baldr: ['trapper', 'minigun', 'ranger'],
  dellingr: ['trapper', 'sniper', 'pentaShot'],
  eros: ['trapper', 'sprayer', 'basic'],
  freyja: ['trapper', 'cruiser', 'gunner'],
  freyr: ['trapper', 'director', 'carrier'],
  hera: ['trapper', 'barricade', 'engineer'],
  hjordis: ['trapper', 'tripleShot', 'construct'],
  horus: ['trapper', 'basic', 'basic'],
  hyperion: ['trapper', 'destroyer', 'skimmer'],
  iapetus: ['trapper', '6e8e6b78fd9885cf', 'gunner'],
  isis: ['trapper', 'b5b8e431ee094d29', 'predator'],
  khonsu: ['trapper', 'sprayer', 'mortar'],
  nephthys: ['trapper', 'director', 'ranger'],
  nyx: ['trapper', 'spawner', 'machineGun'],
  osiris: ['trapper', 'fieldGun', 'beekeeper'],
  ptah: ['trapper', 'ordnance', 'sprayer'],
  sif: ['trapper', '747c3ab77e7210ff', 'crossbow'],
  styx: ['trapper', 'gunner', 'hunter'],
  tethys: ['trapper', 'barricade', 'boomer'],
  theia: ['trapper', 'director', 'twister'],
  tyr: ['trapper', 'machineGun', 'musket'],
  ullr: ['trapper', '0f63e9ed906c7744', 'dual'],
  vor: ['trapper', 'triplet', 'builder'],
  zaphkiel: ['trapper', 'director', 'skimmer'],
  ragnarok: ['trapper', 'director', 'launcher', 'cruiser'],
  kronos: ['trapper', 'launcher', 'carrier', 'triplet'],
  amun: ['trapper', 'pounder', 'launcher', 'assassin'],
};
const HOME_2: readonly string[] = ['gunner', 'cruiser', 'builder', 'barricade', 'launcher', '935e07d4d0c1e251', 'spawner', 'rifle', 'minigun', 'sprayer', 'tripleShot', 'destroyer', 'b5b8e431ee094d29', '747c3ab77e7210ff', 'hunter', 'musket', 'dual', 'assassin'];
const HOME_3: readonly string[] = ['boomer', 'twister', '24114f583eb1d204', 'carrier', '214523dba6cf22b1', 'skimmer', 'swarmer', 'streamliner', 'spreadshot', 'annihilator', 'crossbow', 'fieldGun', 'nailgun', 'ranger', 'pentaShot', 'engineer', 'construct', '6e8e6b78fd9885cf', 'predator', 'mortar', 'beekeeper', 'ordnance', '0f63e9ed906c7744', 'triplet'];
const homeTier = (f: string | undefined): number => (f === undefined ? 1 : HOME_3.includes(f) ? 3 : HOME_2.includes(f) ? 2 : 1);
function* homeEntryGen(src: RealmSource, tpl: string, i: number): Generator<void, string[], void> {
  const sl = slotsOf(src, tpl), home = SLOT_HOME[tpl]?.[i], eternal = cFormIndex(tpl) === 2;
  if (!sl || !sl[i] || home === undefined) return [];
  if (src.arTier(home) <= 0) { const all = yield* entryOfGen(src, tpl, i); return eternal ? eternalEntry(src, tpl, i) : all; }
  const C = cacheOf(src), ck = 'home|' + tpl + '|' + i, kept = C.lists.get(ck);
  if (kept) return kept;
  const s = sl[i], own = eternal && s.arm ? bossGunOf(src, tpl + '_' + i) : null, f0 = own ? gunFire(own) : -1, seen = new Set<string>([home]), looks = new Set<string>(), out: string[] = [];
  if (s.arm) yield* slotAllowGen(src, tpl, i);
  for (let level = [home]; level.length > 0 && out.length === 0;) {
    const next: string[] = [];
    for (const x of level) for (const k of upOf(src, x, src.arTier(x) + 1, s.arm ? null : s.cls)) {
      if (seen.has(k)) continue;
      seen.add(k); next.push(k);
      const fits = slotFits(src, tpl, i, k);
      yield;
      const g = fits ? (gunOf(src, k) as Gun) : null;
      if (!g || !(gunFire(g) > f0) || looks.has(s.arm ? g.sig : g.mainSig)) continue;
      looks.add(s.arm ? g.sig : g.mainSig);
      out.push(k);
    }
    level = next;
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
      pool: bs.filter(isPool).length, share, lone: true, main, cls: clsOf(main),
      mainSig: clsOf(main) + '|' + kindOf(main.projectileType) + '|' + kindOf(main.projectileBehaviors),
      ok: !bs.some((b) => b.healer === true),
      fwd: firing.every((b) => { const a = Math.abs((((num(b.angle, 0) * 180 / Math.PI) % 360) + 540) % 360 - 180); return a <= FORWARD_ARC; }),
    };
  }
  C.guns.set(key, g);
  return g;
}
const gunFireRaw = (g: Gun): number => g.bs.reduce((a, u) => a + (u.turretType === 'regular' && num(u.bps, 0) > 0 && !u.healer ? Math.abs(num(u.bulletDamage, 0)) * num(u.bps, 0) * num(u.bulletPenetration, 0) : 0), 0);
const _gunFire = new WeakMap<Gun, number>();
const gunFire = (g: Gun): number => {
  if (SMALL_FIX.G1530 === 0) return gunFireRaw(g);
  let f = _gunFire.get(g);
  if (f === undefined) { f = gunFireRaw(g); _gunFire.set(g, f); }
  return f;
};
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
function eternalEntry(src: RealmSource, tpl: string, i: number): string[] {
  const own = bossGunOf(src, tpl + '_' + i), all = entryOf(src, tpl, i);
  if (!own) return all;
  const f0 = gunFire(own);
  return all.filter((k) => gunFire(gunOf(src, k) as Gun) > f0);
}
function gChildren(src: RealmSource, st: GState): State[] {
  const g = gChildrenGen(src, st);
  for (;;) { const r = g.next(); if (r.done === true) return r.value; }
}
function* gChildrenGen(src: RealmSource, st: GState): Generator<void, State[], void> {
  const sl = slotsOf(src, st.tpl);
  if (!sl) return [];
  const out: State[] = [];
  const split = SMALL_FIX.R1264A !== 0;
  if (st.f === 'C' && !split) { const up = cFormStep(src, st); if (up) out.push(up); }
  const eternal = st.f === 'C' && cFormIndex(st.tpl) === 2;
  const lists: State[][] = [];
  for (let i = 0; i < sl.length; i++) {
    const s = sl[i];
    const cur = st.slots[i];
    const cands = cur ? (isBossGun(cur) ? [] : upOf(src, cur, src.arTier(cur) + 1, s.arm ? null : s.cls)) : SMALL_FIX.R1343 !== 0 && (split || !eternal) ? yield* homeEntryGen(src, st.tpl, i) : eternal ? (split ? eternalEntry(src, st.tpl, i) : []) : entryOf(src, st.tpl, i);
    const L: State[] = [];
    const withGun = (k: string): GState => { const slots = st.slots.slice(); slots[i] = k; return { f: st.f, tpl: st.tpl, slots }; };
    const take = (k: string): void => { const next = withGun(k); if (gCheck(src, next)) L.push(next); };
    const own = cur || !s.arm ? undefined : src.fileOf(st.tpl)?.data.turrets.find((x) => x.id === s.ids[0]);
    const look = SMALL_FIX.R1234 === 0 || isBossGun(cur) ? null : cur ? gunLook(src, cur, s.arm) : own ? armFeel(own.autoSubTurrets || []) : null;
    yield;
    for (const k of yield* feltStepsGen(src, cands, look, st, withGun, s.arm ? null : s.cls, !s.arm && cur ? gunOf(src, cur)?.mainSig : undefined)) { take(k); yield; }
    if (SMALL_FIX.R1343 === 0 && eternal && !L.length && s.arm) { const b = nextBossGun(src, st.tpl, i, cur); if (b) take(b); }
    lists.push(L);
  }
  const steps = inTurn(lists);
  const lv = st.f === 'C' ? cFormIndex(st.tpl) : -1;
  if (!split && !steps.length && (lv === 0 || lv === 1)) for (const tpl of lv === 0 ? CELESTIALS : ETERNALS) { const nx = carryOnto(src, st, tpl); if (nx) out.push(nx); }
  return out.concat(steps);
}
function gDesign(src: RealmSource, st: GState, whys?: string[]): PackFile | null { return drain(gDesignGen(src, st, whys)); }
function* gDesignGen(src: RealmSource, st: GState, whys?: string[]): Generator<void, PackFile | null, void> {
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
    yield;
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
const RAM_TOUCH = 4;
function xBody(src: RealmSource, base: string, d: PackData): boolean {
  const E = src.fileOf(E_FORM_FILE.e), H = base === 'nemesis' ? src.fileOf(E_FORM_FILE.d) : E, S = src.fileOf(src.arAll()[0]);
  if (!E || !H || !S) return false;
  const to = d as Obj, e = E.data as Obj;
  to.tankHP = (H.data as Obj).tankHP;
  to.tankShieldCapacity = e.tankShieldCapacity;
  to.tankShieldRegen = e.tankShieldRegen;
  to.tankBodyDamage = RAM_TOUCH;
  to.fovMultiplier = num((S.data as Obj).fovMultiplier, 1);
  return true;
}
function xDesign(src: RealmSource, st: XState): PackFile | null {
  const B = src.fileOf(st.base), S = src.fileOf(RAM_LINE);
  if (!B || !S) return null;
  const T = clone(B);
  if (SMALL_FIX.R1287 !== 0 && !xBody(src, st.base, T.data)) return null;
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
  if (SMALL_FIX.R1355 !== 0 && (D.data as Obj).invisible) (T.data as Obj).invisible = structuredClone((D.data as Obj).invisible);
  return T;
}

function sLine(src: RealmSource, base: string): Map<string, string[]> {
  const C = cacheOf(src);
  const kept = C.sent.get(base);
  if (kept) return kept;
  const out = new Map<string, string[]>(), gun = SENTINELS[base], q = [gun];
  if (src.arTier(gun) >= 0) for (let i = 0; i < q.length; i++) for (const c of sUps(src, q[i])) {
    const up = out.get(c);
    if (up) { if (!up.includes(q[i])) up.push(q[i]); } else { out.set(c, [q[i]]); q.push(c); }
  }
  C.sent.set(base, out);
  return out;
}
const sUps = (src: RealmSource, key: string): string[] => src.arChildren(key).filter((c) => {
  if (src.arTier(c) !== src.arTier(key) + 1) return false;
  const ts = src.fileOf(c)?.data.turrets;
  return !!ts && ts.some((t) => firesPiece(t) || (t.autoSubTurrets || []).some(firesPiece)) && !ts.some((t) => t.healer === true || (t.autoSubTurrets || []).some((u) => u.healer === true));
});
const sCheck = (src: RealmSource, st: SState): boolean => !!src.fileOf(st.base) && (!st.gun || sLine(src, st.base).has(st.gun));
function sChildren(src: RealmSource, st: SState): State[] {
  const gun = st.gun || SENTINELS[st.base], out: State[] = [];
  if (SMALL_FIX.R1187EO !== 0) {
    const line = sLine(src, st.base);
    for (let at = [gun]; at.length > 0 && out.length === 0; at = at.flatMap((k) => line.get(k) || [])) for (const k of at) {
      const e = nextFormEO(src, { f: 'E', form: 's', ring: k, centre: k }, 'e');
      if (e && eCheckEO(src, e)) { out.push(e); break; }
    }
  }
  return out.concat(sUps(src, gun).map((g): SState => ({ f: 'S', base: st.base, gun: g })));
}
function sDesign(src: RealmSource, st: SState): PackFile | null {
  const B = src.fileOf(st.base);
  if (!B) return null;
  const T = clone(B);
  if (!st.gun) return T;
  const D = src.fileOf(st.gun);
  if (!D) return null;
  const from = clone(D).data as PackData & Obj, to = T.data as PackData & Obj;
  for (const k of ['turrets', 'bodyLayers', 'primaryTurretId', 'globalMaxAliveEnabled', 'globalMaxAlive', 'statNamesType', 'cameraZoomEnabled', 'cameraZoomDistance']) if (k in from) to[k] = from[k]; else delete to[k];
  return T;
}

function check(src: RealmSource, st: State): boolean {
  switch (st.f) {
    case 'E': return eCheck(src, st);
    case 'M': return mCheck(src, st);
    case 'X': return xCheck(src, st);
    case 'S': return sCheck(src, st);
    default: return gCheck(src, st);
  }
}
function design(src: RealmSource, st: State): PackFile | null {
  switch (st.f) {
    case 'E': return eDesign(src, st);
    case 'M': return mDesign(src, st);
    case 'X': return xDesign(src, st);
    case 'S': return sDesign(src, st);
    default: return gDesign(src, st);
  }
}
function nameOf(src: RealmSource, st: State): string {
  switch (st.f) {
    case 'E': {
      if (st.form === 'own') return nameOfKey(src, st.ring);
      const own = eOwnKey(src, st.form, st.ring, st.centre);
      return own ? nameOfKey(src, own) : (SMALL_FIX.R1187EO !== 0 ? eNameTop : eName)(st.form, nameOfKey(src, st.ring), st.form === 'e' || st.form === 'd' || st.form === 'g' ? nameOfKey(src, st.centre) : null);
    }
    case 'M': return mName(src, st);
    case 'X': return st.groups[0] ? nameOfKey(src, st.groups[0]) + ' ' + nameOfKey(src, st.base) : nameOfKey(src, st.base);
    case 'S': return st.gun ? nameOfKey(src, st.gun) + ' Sentinel' : nameOfKey(src, st.base);
    default: { const sl = slotsOf(src, st.tpl) || []; return partsName(src, st.slots, sl.map((s) => s.role), sl.map((s) => !s.arm), st.tpl); }
  }
}
function childStates(src: RealmSource, st: State): State[] {
  switch (st.f) {
    case 'E': return eChildren(src, st);
    case 'M': return mChildren(src, st);
    case 'X': return xChildren(src, st);
    case 'S': return sChildren(src, st);
    default: return gChildren(src, st);
  }
}
function stateOf(key: string, src: RealmSource): State | null {
  const st = decode(key);
  if (st && encode(src, st) === key && check(src, st)) return st;
  return st !== null && SMALL_FIX.R1187EO !== 0 && st.f === 'E' && eKey(src, st, false) === key && eCheckOld(src, st) ? st : null;
}

const E_WARM: Record<string, string[]> = { s: ['s', 'e'], l: ['l', 'e'], e: ['e', 'd'], d: ['d', 'g', 'e'], g: ['g', 'e'], own: [] };
export function* bossWarmGen(key: string, src: RealmSource, felt = true): Generator<void, void, void> {
  yield* bossRoomGen(key, src);
  if (!felt || SMALL_FIX.R1294 === 0) return;
  const st = stateOf(key, src);
  if (!st) return;
  if (SMALL_FIX.R1265P !== 0) {
    yield;
    if (st.f === 'E' && SMALL_FIX.R1187EO !== 0 && (st.form === 'e' || st.form === 'd' || st.form === 'g')) {
      yield* feltStepsGen(src, upOf(src, st.ring, src.arTier(st.ring) + 1, null), gunLook(src, st.ring, true), st, (c): EState => ({ f: 'E', form: st.form, ring: c, centre: st.centre }), null, undefined);
      yield* feltStepsGen(src, upOf(src, st.centre, src.arTier(st.centre) + 1, null), gunLook(src, st.centre, true), st, (c): EState => ({ f: 'E', form: st.form, ring: st.ring, centre: c }), null, undefined);
    }
    yield;
  }
  const ups = childStates(src, st).filter((c) => check(src, c));
  yield;
  const l = keysOf(src, key, yield* feltUpsGen(src, st, key, ups)), made = cacheOf(src).made, files = cacheOf(src).files;
  for (const k of files.keys()) if (!l.includes(k)) files.delete(k);
  if (made.size >= MADE_MAX) made.delete(made.keys().next().value as string);
  made.set(key, l);
}
function keysOf(src: RealmSource, key: string, ups: readonly State[]): string[] {
  const out: string[] = [];
  for (const c of ups) {
    if (out.length >= MAX_UPGRADES) break;
    const k = encode(src, c);
    if (k && k !== key && !out.includes(k)) out.push(k);
  }
  return out;
}
export function* bossRowWarmGen(key: string, src: RealmSource): Generator<void, void, void> {
  const st = decode(key);
  if (!st || st.f === 'X' || st.f === 'S') return;
  if (st.f === 'E') { if (st.form !== 'own') yield* eSlotsOfGen(src, st.form); return; }
  if (st.f === 'M') { if (st.auto) yield* mAllowGen(src, st.base, st.T); return; }
  const sl = slotsOf(src, st.tpl);
  yield;
  if (sl) for (let i = 0; i < sl.length; i++) if (st.slots[i]) yield* slotAllowGen(src, st.tpl, i);
}
function* bossRoomGen(key: string, src: RealmSource): Generator<void, void, void> {
  const st = decode(key);
  if (!st) return;
  if (st.f === 'E') { for (const form of SMALL_FIX.G1502 === 0 ? Object.keys(E_SLOTS) : (E_WARM[st.form] ?? Object.keys(E_SLOTS))) { yield* eSlotsOfGen(src, form); yield; } return; }
  if (st.f === 'M') { for (const T of SMALL_FIX.G1459 === 0 ? [0, 1] : st.T === 1 ? [1] : st.auto ? [0, 1] : [0]) { yield* mAllowGen(src, st.base, T); yield; } return; }
  if (st.f === 'X' || st.f === 'S') return;
  const tpls: string[] = [st.tpl];
  if (SMALL_FIX.R1264A === 0 && st.f === 'C' && st.slots.length > 0 && st.slots.every((k) => k !== '')) {
    const lv = cFormIndex(st.tpl);
    if (lv === 0) tpls.push(...CELESTIALS); else if (lv === 1) tpls.push(...ETERNALS);
  }
  for (const tpl of tpls) {
    const sl = slotsOf(src, tpl);
    yield;
    if (!sl) continue;
    for (let i = 0; i < sl.length; i++) {
      yield* slotAllowGen(src, tpl, i);
      if (tpl === st.tpl && !st.slots[i] && (SMALL_FIX.G1502 === 0 || SMALL_FIX.R1264A !== 0 || !(st.f === 'C' && cFormIndex(st.tpl) === 2))) yield* (SMALL_FIX.R1343 !== 0 ? homeEntryGen(src, tpl, i) : entryOfGen(src, tpl, i));
      yield;
    }
  }
  if (SMALL_FIX.R1264S !== 0 && check(src, st)) yield* gChildrenGen(src, st);
}

export function bossRealmFamilies(): { family: string; label: string }[] {
  return familiesNow().map(({ family, label }) => ({ family, label }));
}
export function bossRealmFamily(key: string): string {
  const st = decode(key);
  if (!st) return '';
  if (st.f === 'C' && SMALL_FIX.R1264A !== 0) return C_FAMILIES[cFormIndex(st.tpl)] ?? '';
  if (st.f === 'S') return 'elites';
  return familiesNow().find((f) => f.code === st.f)?.family ?? '';
}
export function bossRealmStep(key: string): number {
  const st = decode(key), t = st ? Number(key.split('~')[2]) : -1, n = st && st.f === 'C' && SMALL_FIX.R1264A !== 0 ? Math.max(0, t - Math.max(0, cFormIndex(st.tpl))) : t;
  if (SMALL_FIX.R1343 === 0 || !st || (st.f !== 'N' && st.f !== 'R' && st.f !== 'C')) return n;
  let filled = 0, less = 0;
  st.slots.forEach((k, i) => { if (k) { filled++; less += homeTier(SLOT_HOME[st.tpl]?.[i]) - 1; } });
  return Math.max(filled, n - less);
}

const HEALTH_STEP = 0.1, HEALTH_STEP_GROWN = 0.03, HEALTH_STEPS = 10;
export function bossHealthK(key: string): number {
  return SMALL_FIX.R1369 !== 0 ? 1 + (/^rb~[ESM]~/.test(key) ? HEALTH_STEP_GROWN : HEALTH_STEP) * Math.max(0, Math.min(HEALTH_STEPS, bossRealmStep(key))) : 1;
}

export function bossRealmParent(key: string, src: RealmSource): string | null {
  const st = stateOf(key, src), out: State[] = [];
  if (!st) return null;
  const T = (k: string): number => src.arTier(k);
  const back = (k: string): string[] => { const main = lineAt(src, k, T(k) - 1), all = downOf(src, k); return main !== null && (all.includes(main) || !all.length) ? [main, ...all.filter((p) => p !== main)] : all; };
  switch (st.f) {
    case 'E': {
      const at = (form: string, ring: string, centre: string): EState => ({ f: 'E', form, ring, centre });
      if (st.form === 'own' && SMALL_FIX.G1578 !== 0) { out.push(at('d', E_OWN_LINE, E_OWN_LINE)); break; }
      if (st.form === 's' || st.form === 'l' || st.form === 'own') { if (st.form === 's' && T(st.ring) > 1) for (const p of back(st.ring)) out.push(at('s', p, p)); break; }
      if (st.form !== 'e') out.push(at(st.form === 'g' ? 'd' : 'e', st.ring, st.centre));
      if (T(st.centre) >= T(st.ring)) for (const p of T(st.centre) > 1 ? back(st.centre) : []) out.push(at(st.form, st.ring, p));
      for (const p of T(st.ring) > 1 ? back(st.ring) : []) out.push(at(st.form, p, st.centre));
      if (T(st.centre) < T(st.ring)) for (const p of T(st.centre) > 1 ? back(st.centre) : []) out.push(at(st.form, st.ring, p));
      if (st.form === 'e') { const x = lineAt(src, st.ring, 1); if (x !== null) out.push(at('s', x, x)); }
      break;
    }
    case 'S': if (st.gun) for (const p of sLine(src, st.base).get(st.gun) || []) out.push({ f: 'S', base: st.base, gun: p === SENTINELS[st.base] ? '' : p }); break;
    case 'M':
      if (st.auto) { if (T(st.auto) <= 0) out.push({ ...st, auto: '' }); else for (const p of back(st.auto)) out.push({ ...st, auto: p }); }
      if (st.n > 0) out.push({ ...st, n: st.n - 1 });
      if (st.T > 0) out.push({ ...st, T: 0 });
      break;
    case 'X': if (st.groups[0]) for (const p of T(st.groups[0]) <= 2 ? [''] : back(st.groups[0])) out.push({ f: 'X', base: st.base, groups: [p] }); break;
    default: {
      const s = slotsOf(src, st.tpl) || [];
      for (let i = st.slots.length - 1; i >= 0; i--) {
        const k = st.slots[i];
        if (!k || (isBossGun(k) && SMALL_FIX.G1576 === 0)) continue;
        const from = isBossGun(k) ? (nextBossGun(src, st.tpl, i, '') === k ? [''] : [...bossLine(src).filter((b) => b !== st.tpl + '_' + i && nextBossGun(src, st.tpl, i, b) === k), ''])
          : drain(homeEntryGen(src, st.tpl, i)).includes(k) || !s[i] ? [''] : [...back(k), ''];
        for (const p of from) { const slots = st.slots.slice(); slots[i] = p; out.push({ f: st.f, tpl: st.tpl, slots }); }
      }
    }
  }
  for (const c of out) { if (!check(src, c)) continue; const k = encode(src, c); if (k && k !== key) return k; }
  return null;
}

export function* bossRootsWarmGen(family: string, src: RealmSource): Generator<void, void, void> {
  if (family === 'elites') yield* eSlotsOfGen(src, 's');
}
export function bossRealmRoots(family: string, src: RealmSource): string[] {
  const states: State[] = [];
  switch (family) {
    case 'elites':
      for (const k of t1Of(src)) states.push({ f: 'E', form: 's', ring: k, centre: k });
      if (SMALL_FIX.R1264M !== 0) for (const k of Object.keys(SENTINELS)) states.push({ f: 'S', base: k, gun: '' });
      break;
    case 'mysticals': for (const k of MYSTICALS) states.push({ f: 'M', base: k, T: 0, n: 0, auto: '' }); break;
    case 'nesters': case 'rogues': case 'celestials': case 'terrestrials': case 'eternals': {
      const f = family === 'nesters' ? 'N' : family === 'rogues' ? 'R' : 'C', split = SMALL_FIX.R1264A !== 0;
      if (!split && (family === 'terrestrials' || family === 'eternals')) break;
      for (const k of f === 'N' ? NESTERS : f === 'R' ? ROGUES : !split || family === 'terrestrials' ? TERRESTRIALS : family === 'celestials' ? CELESTIALS : ETERNALS) {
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

export function bossRealmSentryUps(key: string, src: RealmSource): string[] {
  const st = stateOf(key, src);
  if (!st || st.f !== 'E' || st.form !== 's' || SMALL_FIX.R1264W === 0) return [];
  const out: string[] = [];
  for (const g of upOf(src, st.ring, src.arTier(st.ring) + 1, null)) {
    const c: EState = { f: 'E', form: 's', ring: g, centre: g };
    if (!check(src, c)) continue;
    const k = encode(src, c);
    if (k && !out.includes(k)) out.push(k);
  }
  return out;
}
export function bossRealmChildren(key: string, src: RealmSource, felt = true): string[] {
  const st = stateOf(key, src);
  if (!st) return [];
  if (felt && SMALL_FIX.R1294 !== 0) {
    const made = cacheOf(src).made, had = made.get(key);
    if (had !== undefined) { made.delete(key); return had; }
    const g = feltUpsGen(src, st, key, childStates(src, st).filter((c) => check(src, c)));
    for (;;) { const r = g.next(); if (r.done === true) { cacheOf(src).files.clear(); return keysOf(src, key, r.value); } }
  }
  const out: string[] = [];
  for (const c of childStates(src, st)) {
    if (out.length >= MAX_UPGRADES) break;
    if (!check(src, c)) continue;
    const k = encode(src, c);
    if (k && k !== key && !out.includes(k)) out.push(k);
  }
  return out;
}

function ringWidths(src: RealmSource, st: GState, d: PackData): boolean {
  const own = src.fileOf(st.tpl), sl = slotsOf(src, st.tpl);
  if (!own || !sl) return false;
  let any = false;
  for (let i = 0; i < sl.length; i++) {
    if (sl[i].arm || sl[i].layer < 0 || !(sl[i].pool > 0) || !st.slots[i]) continue;
    const mark = '~sw' + i + '-', mine = (t: PackPiece): boolean => t.turretType !== 'auto' && t.id.includes(mark);
    const o = own.data.turrets.find((t) => t.id === sl[i].ids[0]), w = o ? num(o.width, 0) : 0;
    let most = 0;
    for (const t of d.turrets) if (mine(t)) most = Math.max(most, num(t.width, 0));
    if (!(w > 0) || most <= w) continue;
    const k = w / most;
    any = true;
    d.turrets = d.turrets.map((t) => {
      if (!mine(t)) return t;
      const p = ptOf(t);
      return { ...t, width: num(t.width, 0) * k, ...(p ? { projectileType: { ...p, size: num(p.size, 1) / k } } : null) } as PackPiece;
    });
  }
  return any;
}
let _madeKey = '', _madeSrc: RealmSource | null = null, _made: PackFile | null = null, _madeB: PackFile | null = null;
export function buildBossRealm(key: string, src: RealmSource): PackFile | null { return drain(buildBossGen(key, src)); }
export function bossFileTake(key: string, src: RealmSource): PackFile | undefined {
  const files = cacheOf(src).files, f = files.get(key);
  if (f !== undefined) files.delete(key);
  return f;
}
export function* buildBossGen(key: string, src: RealmSource): Generator<void, PackFile | null, void> {
  const st = stateOf(key, src);
  if (!st) return null;
  const kept = SMALL_FIX.G1505 !== 0 && _madeKey === key && _madeSrc === src && src.fileOf(baseOf(src, st)) === _madeB ? _made : null;
  if (SMALL_FIX.G1505 !== 0) { _madeKey = ''; _madeSrc = null; _made = null; _madeB = null; }
  const F = kept ?? (st.f === 'N' || st.f === 'R' || st.f === 'C' ? yield* gDesignGen(src, st) : design(src, st));
  if (!F) return null;
  yield;
  const capBase = st.f === 'M' ? st.base : baseOf(src, st);
  capAll(F.data, budgetOf(src, st.f, capBase), subBudgetOf(src, st.f, capBase));
  stamp(F, nameOf(src, st));
  yield;
  if (SMALL_FIX.R1237 !== 0) bossSpray(F.data);
  yield;
  if (SMALL_FIX.G1549 !== 0) bossSpray(F.data, true);
  if (st.f === 'S') { if (st.gun) sentinelPower(F.data, Object.keys(SENTINELS).map((k) => src.fileOf(k)?.data)); }
  else if (SMALL_FIX.R1249 !== 0) bossPower(key, F.data, src.fileOf(baseOf(src, st))?.data ?? null);
  yield;
  if (SMALL_FIX.R1296 !== 0 && st.f === 'C') { const hit = bossHit(key, F.data); if (ringWidths(src, st, F.data)) bossHeld(key, hit); }
  if (SMALL_FIX.C151 !== 0) { const hit = bossHit(key, F.data); if (dronesFit(F.data)) bossHeld(key, hit); }
  if (SMALL_FIX.R1340P !== 0) realmTurns(F.data, true);
  if (hasShotgun(F.data)) bossBuffed(key, F.data, shotgunBuff);
  const hk = bossHealthK(key), hp = num((F.data as Obj).tankHP, 0);
  if (hk !== 1 && hp > 0) (F.data as Obj).tankHP = Math.round(hp * hk * 100) / 100;
  return idsUnique(F.data) ? F : null;
}

export function bossFitLook(key: string, src: RealmSource, d: PackData): void {
  if (SMALL_FIX.R1313E === 0) return;
  const st = stateOf(key, src);
  if (!st || st.f !== 'E' || (st.form !== 'e' && st.form !== 'd') || eOwnKey(src, st.form, st.ring, st.centre)) return;
  const sl = eSlotsOf(src, st.form), C = cacheOf(src), ck = st.form + '|' + st.ring;
  if (!sl) return;
  let k = C.fit.get(ck);
  if (k === undefined) { k = turretShare(d, sl.R); C.fit.set(ck, k); }
  if (k >= 1) return;
  const hit = bossHit(key, d);
  smallerTurrets(d, sl.R, k);
  dronesFit(d);
  bossHeld(key, hit);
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
    case 'M': case 'X': case 'S': return { code: st.f, form: st.base };
    default: return { code: st.f, form: st.tpl };
  }
}
export function bossRealmFormTier(form: string, eo: boolean = SMALL_FIX.R1187EO !== 0): number {
  const T = eo ? E_FORM_TIER_EO : E_FORM_TIER;
  return Object.prototype.hasOwnProperty.call(T, form) ? T[form] : -1;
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
  if (SMALL_FIX.G1505 !== 0) { _madeKey = F ? key : ''; _madeSrc = src; _made = F; _madeB = B; }
  return B !== null && F !== null && JSON.stringify(F.data) === JSON.stringify(B.data);
}

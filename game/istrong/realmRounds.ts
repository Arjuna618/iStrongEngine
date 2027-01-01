import type { PackData, PackPiece, RoundGun } from './realmTypes';
import { SHAPE_BOOK } from '../shapeBook.generated';
import { cmHex, CM, CM_USE } from '../../utils/colorMap';
import { bodyOutline, bodyReach, inDrawnBody, rootOut as rootOutAt, tuckIn, ROOT_TOL, TUCK_LEAST } from './realmBody';
import { SMALL_FIX } from '../smallFixSwitch';
import { packCopy as clone } from './realmCopy';
import { apartGun, partMostOf } from '../gunPools';
import { isProp, propOn, propsOn } from './realmProps';

type Obj = Record<string, unknown>;

export type CarryFamily = 'pillbox' | 'thrown' | 'drone' | 'sunchip' | 'minion' | 'swarm' | 'missile';
export interface CarryStats { bps: number; speed: number; dmg: number; hp: number; pen: number; life: number; kb: number; spread: number; shudder: number; sr: number; sd: number; fr: number; }
export interface CarryTemplate {
  file: string; gun: string; base: string;
  design: string;
  angle: number; fovSize: number; circle: number; typeName: string;
  waits: boolean;
  barrel: CarryStats;
}
export interface RoundResult { data: PackData | null; why: string; }

export const CARRY_BASIC: Readonly<CarryStats> = { bps: 1.888574, speed: 4.38456, dmg: 1.88929, hp: 1.65631, pen: 1, life: 2.433333333333333, kb: 40, spread: 15, shudder: 0.108, sr: 1, sd: 1, fr: 1 };

export const CARRY_TEMPLATES: Readonly<Record<CarryFamily, CarryTemplate>> = {
  pillbox: { file: 'engineer', gun: 'engineer__g2', base: 'engineer__g2_t0', design: 'Pillbox', angle: 0, fovSize: 29, circle: 18.132203, typeName: 'pillboxTurret', waits: true, barrel: { bps: 0.839913, speed: 5.545841, dmg: 0.34486, hp: 1.10638, pen: 1.2, life: 2.433333333333333, kb: 0, spread: 15, shudder: 0.142, sr: 2.12665, sd: 0.026000000000000002, fr: 1.875 } },
  thrown: { file: '973e6ab1ac8e5ada', gun: '973e6ab1ac8e5ada__g2', base: '973e6ab1ac8e5ada__g2_t0', design: 'Thrown Auto-Trap', angle: 3.141592653589793, fovSize: 29, circle: 16.483821, typeName: 'pillboxTurret', waits: true, barrel: { bps: 0.839349, speed: 5.11339, dmg: 0.35486, hp: 1.024, pen: 1.26, life: 2.433333333333333, kb: 0, spread: 15, shudder: 0.137, sr: 1.40625, sd: 0.026000000000000002, fr: 1.875 } },
  drone: { file: 'overdrive', gun: 'overdrive__g0', base: 'overdrive__g0_t0', design: 'Auto-Drone', angle: 3.141592653589793, fovSize: 7, circle: 14.835439, typeName: 'droneAutoTurret', waits: false, barrel: { bps: 0.629882, speed: 2.558432, dmg: 0.4761, hp: 2.58097, pen: 0.945, life: 2.2, kb: 11.5, spread: 13.5, shudder: 0.001, sr: 0.44042, sd: 0.30000000000000004, fr: 1.7999999999999998 } },
  sunchip: { file: '948e04f6d28780a7', gun: '948e04f6d28780a7__g0', base: '948e04f6d28780a7__g0_t0', design: 'Auto-Sunchip', angle: 3.141592653589793, fovSize: 7, circle: 16.483821, typeName: 'droneAutoTurret', waits: false, barrel: { bps: 0.208468, speed: 3.187863, dmg: 0.87799, hp: 1.14321, pen: 0.945, life: 2.2, kb: 11.5, spread: 13.5, shudder: 0.003, sr: 0.78309, sd: 0.30000000000000004, fr: 1.7999999999999998 } },
  minion: { file: 'spawnerdrive', gun: 'spawnerdrive__g1', base: 'spawnerdrive__g1_t0', design: 'Auto-Minion', angle: 3.141592653589793, fovSize: 8, circle: 20.46, typeName: 'autoTurret', waits: false, barrel: { bps: 0.629763, speed: 2.553477, dmg: 0.46305, hp: 2.898, pen: 1.18125, life: 2.2, kb: 11.5, spread: 11.25, shudder: 0.001, sr: 0.05, sd: 0.30000000000000004, fr: 1.7999999999999998 } },
  swarm: { file: 'eaad3854a2578518', gun: 'eaad3854a2578518__g0', base: 'eaad3854a2578518__g0_t0', design: 'Auto-Swarm', angle: 3.141592653589793, fovSize: 7, circle: 21.428967, typeName: 'droneAutoTurret', waits: false, barrel: { bps: 0.339916, speed: 4.580043, dmg: 0.34286, hp: 0.736, pen: 0.96429, life: 1.2, kb: 11.5, spread: 13.5, shudder: 0.003, sr: 3.22122, sd: 0.30000000000000004, fr: 1.7999999999999998 } },
  missile: { file: '6a7f16c923a4f941', gun: '6a7f16c923a4f941__g1', base: '6a7f16c923a4f941__g1_t0', design: 'Auto-Missile', angle: 3.141592653589793, fovSize: 8, circle: 20.46, typeName: 'autoTurret', waits: false, barrel: { bps: 2.518892, speed: 2.926079, dmg: 3.0429, hp: 0.35736, pen: 1.18125, life: 2.433333333333333, kb: 11.5, spread: 11.25, shudder: 0.002, sr: 1.5891, sd: 0.30000000000000004, fr: 1.7999999999999998 } },
};

export const CARRY_BASE: Readonly<Obj> = {
  length: 1, width: 0, aspect: 1, xOffset: 0, yOffset: 0, bps: 0, speed: 0, delay: 0, knockback: 0, spread: 0, bulletDamage: 0,
  bulletHealthBase: 0, bulletPenetration: 0, bulletLifetime: 0, isCustom: false, animProgress: 0, turretType: 'auto', alwaysAbove: false,
  alwaysShoot: false, independent: true, fov: 360, autoTargetPriority: 'nearest', maxTurnSpeed: 40, autoFireDelay: 0, manualControl: false,
  autoCircleBaseSides: 0, autoCircleHidden: false, autoCircleFixed: false, autoCircleColorMatch: false, autoCircleHealer: false,
  autoCircleSpin: false, autoCircleSpinMode: 'fixed', autoCircleSpinSpeed: 50, autoCircleSpinDirection: 1, autoTurretLength: 1,
  autoTurretWidth: 0,
  projectileType: {
    visual: 'bullet', shape: 0, size: 1, useMuzzleSize: true, color: 'inherit', useTankColor: true, maxAlive: 0, lifetime: 0, dieAtRange: false,
    motionType: 'glide', facingType: 'smoothWithMotion', growRate: 1, subTurrets: [], persistsAfterDeath: false, trapDepth: 0, trapCurved: false,
    friction: 0, hitsOwnType: 'none', density: 1, bounciness: 0.9, bouncy: true, statCalculatorType: 'bullet',
  },
  projectileBehaviors: [], visualLayers: [], autoCurrentAngle: 0, autoTargetId: null, autoShapeLockId: null, aboveTankBody: true,
  renderLayer: 1, autoFire: false, wifiRange: false, wifiRangeValue: 50, recoilPosition: 0, recoilVelocity: 0, physRecoilPos: 0,
  physRecoilVel: 0, physRecoilDirX: 0, physRecoilDirY: 0, altFire: false, syncsSkills: false, necro: false, healer: false, gunStatScale: 1,
  _isNested: false, color: cmHex(CM.BARRELS, false, CM_USE.TANK), colorMap: CM.BARRELS,
};

export const CARRY_WAIT: Readonly<Obj> = {
  type: 'waitToCycle', enabled: true, acceptsFromTop: true, responseLag: 0.1, maxTurnRate: 360, predictionStrength: 50, targetRange: 0,
  orbitRadius: 100, orbitSpeed: 1.5, returnSpeed: 1.5, maxDistance: 400, cohesion: 0.5, separation: 0.3, alignment: 0.4, spinSpeed: 3,
  targetPriority: 'nearest', snakeAmplitude: 150, snakePeriod: 5, snakeInvert: false, snakeYOffset: 0, snakeAngle: 0, formulaDivisor: 4,
};

export const NEST_MAX = 3;
const NEST_BASE: Readonly<Record<number, string>> = { 0: 'Egg', 3: 'Triangle', 4: 'Square', 5: 'Pentagon', 6: 'Hexagon' };
const NEST_LABEL: readonly string[] = ['', 'Beta', 'Alpha', 'Omega', 'Gamma', 'Delta'];

const tankStat = (slider: number): number => (slider + 5) / 2;
const ROUND_SLIDER_PER_STAT = 2 / 2.25;

const ratio = (a: number, b: number): number => (b !== 0 ? a / b : 1);
const FACTORS: Readonly<Record<CarryFamily, CarryStats>> = (() => {
  const B = CARRY_BASIC;
  const out = {} as Record<CarryFamily, CarryStats>;
  for (const f of Object.keys(CARRY_TEMPLATES) as CarryFamily[]) {
    const T = CARRY_TEMPLATES[f].barrel;
    out[f] = {
      bps: ratio(T.bps, B.bps), speed: ratio(T.speed / ROUND_SLIDER_PER_STAT, tankStat(B.speed)), dmg: ratio(T.dmg, B.dmg), hp: ratio(T.hp, B.hp),
      pen: ratio(T.pen, B.pen), life: ratio(T.life, B.life), kb: ratio(T.kb, B.kb), spread: ratio(T.spread, B.spread),
      shudder: ratio(T.shudder, B.shudder), sr: ratio(T.sr, B.sr), sd: ratio(T.sd, B.sd), fr: ratio(T.fr, B.fr),
    };
  }
  return out;
})();
export const carryFactorsOf = (f: CarryFamily): Readonly<CarryStats> => FACTORS[f];

const isObj = (x: unknown): x is Obj => !!x && typeof x === 'object' && !Array.isArray(x);
const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const piecesOf = (x: unknown): PackPiece[] => (Array.isArray(x) ? (x.filter(isObj) as PackPiece[]) : []);
const ptOf = (t: PackPiece): Obj | null => (isObj(t.projectileType) ? t.projectileType : null);
const designOf = (t: PackPiece): Obj | null => { const p = ptOf(t); return p && isObj(p.customProjectileDesign) ? p.customProjectileDesign : null; };
const behaviorsOf = (t: PackPiece): Obj[] => (Array.isArray(t.projectileBehaviors) ? t.projectileBehaviors.filter(isObj) : []);
const behOn = (t: PackPiece, type: string): boolean => behaviorsOf(t).some((b) => b.type === type && !!b.enabled);
const mapVal = (v: number, a: number, b: number, c: number, d: number): number => c + ((v - a) / (b - a)) * (d - c);
const lenOf = (t: PackPiece): number => mapVal(num(t.length) || 1, 1, 100, 0.02, 21);
const firesAny = (t: PackPiece): boolean => t.turretType === 'regular' && num(t.bps) > 0 && num(t.width) > 0;
export const dummyGun = (t: PackPiece): boolean => SMALL_FIX.R1334 !== 0 && num((t.projectileType as { size?: number } | null | undefined)?.size ?? 1) < 0.001 && num(t.bulletDamage ?? 1) < 0.001;
const fires = (t: PackPiece): boolean => firesAny(t) && !dummyGun(t);

function kindOf(t: PackPiece): RoundGun['kind'] {
  const v = ptOf(t)?.visual;
  return v === 'bullet' || v === 'drone' || v === 'swarm' || v === 'minion' || v === 'trap' ? v : 'other';
}
const isNecro = (t: PackPiece): boolean => { const p = ptOf(t); return t.necro === true || (!!p && (p.necroInfect === true || p.statCalculatorType === 'necro')); };
const isBlock = (t: PackPiece): boolean => kindOf(t) === 'trap' && num(ptOf(t)?.shape) === 4 && behOn(t, 'goToTarget');
const livesOn = (t: PackPiece): boolean => { const k = kindOf(t); return (k === 'drone' || k === 'minion') && !(num(ptOf(t)?.lifetime) > 0); };

function carriedOf(t: PackPiece): string | null {
  const c = designOf(t);
  if (!c) return null;
  for (const u of piecesOf(c.turrets)) if (u.turretType === 'auto' && piecesOf(u.autoSubTurrets).some(fires)) return u.id;
  return null;
}

export function carriesOnePlainGun(t: PackPiece): boolean {
  const c = designOf(t);
  if (!c) return false;
  for (const u of piecesOf(c.turrets)) {
    if (u.turretType !== 'auto') continue;
    const subs = piecesOf(u.autoSubTurrets).filter(fires);
    if (subs.length === 0) continue;
    return subs.length === 1 && kindOf(subs[0]) === 'bullet' && carriedOf(subs[0]) === null;
  }
  return false;
}

function shapeSidesOf(d: PackData, t: PackPiece): number | null {
  const p = ptOf(t);
  if (!p) return null;
  const look = p.foodShape;
  if (isObj(look)) {
    if (typeof look.solid === 'string' && look.solid !== '') return null;
    const s = num(look.sides);
    return NEST_BASE[s] !== undefined ? s : null;
  }
  if (kindOf(t) !== 'drone') return null;
  const s = num(p.shape);
  if (NEST_BASE[s] === undefined) return null;
  if (isNecro(t) || s !== 3) return s;
  return Math.floor(num(d.tankSides)) === 3 ? 3 : null;
}

function roundGunOf(d: PackData, t: PackPiece): RoundGun {
  return { id: t.id, kind: kindOf(t), block: isBlock(t), carried: carriedOf(t), shapeSides: shapeSidesOf(d, t) };
}

function gunsIn(d: PackData): PackPiece[] {
  const out: PackPiece[] = [];
  for (const t of piecesOf(d.turrets)) {
    if (t.turretType === 'auto') { for (const u of piecesOf(t.autoSubTurrets)) if (firesAny(u)) out.push(u); }
    else if (firesAny(t)) out.push(t);
  }
  return out;
}

const ID_KEYS = new Set(['id', 'primarySubTurretId', 'primaryTurretId', 'mountedTurretId']);
function stripIds(x: unknown): unknown {
  if (Array.isArray(x)) return x.map(stripIds);
  if (!isObj(x)) return x;
  const o: Obj = {};
  for (const k of Object.keys(x)) if (!ID_KEYS.has(k)) o[k] = stripIds(x[k]);
  return o;
}
const roundSig = (t: PackPiece): string =>
  JSON.stringify(stripIds(t.projectileType ?? null)) + '|' + behSigOf(t);
const behSigOf = (t: PackPiece): string => behaviorsOf(t).filter((b) => !!b.enabled).map((b) => String(b.type)).sort().join(',');
const jsonGone = (v: unknown): boolean => v === undefined || typeof v === 'function' || typeof v === 'symbol';
function jsonSame(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  const an = a === null || (typeof a === 'number' && !isFinite(a)), bn = b === null || (typeof b === 'number' && !isFinite(b));
  if (an || bn) return an && bn;
  if (typeof a !== 'object' || typeof b !== 'object') return false;
  const aa = Array.isArray(a), ba = Array.isArray(b);
  if (aa !== ba) return false;
  if (aa) {
    const A = a as unknown[], B = b as unknown[];
    if (A.length !== B.length) return false;
    for (let i = 0; i < A.length; i++) { const x = A[i], y = B[i]; if (!jsonSame(jsonGone(x) ? null : x, jsonGone(y) ? null : y)) return false; }
    return true;
  }
  const A = a as Obj, B = b as Obj, ka = Object.keys(A), kb = Object.keys(B);
  let i = 0, j = 0;
  for (;;) {
    while (i < ka.length && (ID_KEYS.has(ka[i]) || jsonGone(A[ka[i]]))) i++;
    while (j < kb.length && (ID_KEYS.has(kb[j]) || jsonGone(B[kb[j]]))) j++;
    if (i >= ka.length || j >= kb.length) return i >= ka.length && j >= kb.length;
    if (ka[i] !== kb[j] || !jsonSame(A[ka[i]], B[kb[j]])) return false;
    i++; j++;
  }
}
const LAYER_TOL = 0.02;
const nearSame = (a: number, b: number): boolean => Math.abs(a - b) <= LAYER_TOL * Math.max(Math.abs(a), Math.abs(b)) + 1e-12;
const tipOf = (t: PackPiece): number => { const a = num(t.angle); return num(t.xOffset) * Math.cos(a) + num(t.yOffset) * Math.sin(a) + lenOf(t); };
const sameShots = (a: PackPiece, b: PackPiece): boolean => nearSame(num(a.bulletDamage), num(b.bulletDamage)) && nearSame(num(a.bulletPenetration), num(b.bulletPenetration)) && nearSame(num(a.bps), num(b.bps));
function layerKind(d: PackData, t: PackPiece): string {
  const c = designOf(t);
  const carried = carriedOf(t) && c ? piecesOf(c.turrets).filter((u) => u.turretType === 'auto').map((u) => piecesOf(u.autoSubTurrets).filter(fires).map(kindOf).join('+')).join('/') : '-';
  return [kindOf(t), isBlock(t) ? 1 : 0, num(ptOf(t)?.shape), t.healer === true ? 1 : 0, carried, holderOf(d, t).kind].join('|');
}
function twinsIn(d: PackData, g: PackPiece, tips = true): PackPiece[] {
  const walk = SMALL_FIX.G1465 !== 0, sig = walk ? '' : roundSig(g), lk = layerKind(d, g);
  const gp = g.projectileType ?? null, gb = walk ? behSigOf(g) : '';
  const sameRounds = (t: PackPiece): boolean => (walk ? behSigOf(t) === gb && jsonSame(t.projectileType ?? null, gp) : roundSig(t) === sig);
  const w = num(g.width), l = num(g.length), a = num(g.aspect) || 1;
  const tip = tips && SMALL_FIX.R1187LY !== 0 ? tipOf(g) : null;
  const fake = dummyGun(g);
  return gunsIn(d).filter((t) => t === g || (dummyGun(t) === fake && ((nearSame(num(t.width), w) && nearSame(num(t.length), l) && nearSame(num(t.aspect) || 1, a) && layerKind(d, t) === lk)
    || sameRounds(t)
    || (tip !== null && nearSame(num(t.width), w) && nearSame(num(t.aspect) || 1, a) && nearSame(tipOf(t), tip) && sameShots(t, g) && layerKind(d, t) === lk))));
}

const REF_KEYS = ['primarySubTurretId', 'primaryTurretId', 'mountedTurretId'];
function pieceIdsInto(x: unknown, out: Set<string>): void {
  if (Array.isArray(x)) { for (const v of x) pieceIdsInto(v, out); return; }
  if (!isObj(x)) return;
  if (typeof x.turretType === 'string' && typeof x.id === 'string') out.add(x.id);
  for (const k of Object.keys(x)) { const v = x[k]; if (v && typeof v === 'object') pieceIdsInto(v, out); }
}
const _nextId = new WeakMap<Set<string>, Map<string, number>>();
function freshId(model: string, tag: string, used: Set<string>): string {
  let M = _nextId.get(used);
  if (!M) { M = new Map(); _nextId.set(used, M); }
  const head = model + tag;
  for (let n = M.get(head) ?? 0; ; n++) {
    const id = head + n;
    if (!used.has(id)) { used.add(id); M.set(head, n + 1); return id; }
  }
}
function reId(root: unknown, tag: string, used: Set<string>): void {
  const map = new Map<string, string>();
  const name = (x: unknown): void => {
    if (Array.isArray(x)) { for (const v of x) name(v); return; }
    if (!isObj(x)) return;
    if (typeof x.turretType === 'string' && typeof x.id === 'string') { const nid = freshId(x.id, tag, used); map.set(x.id, nid); x.id = nid; }
    for (const k of Object.keys(x)) { const v = x[k]; if (v && typeof v === 'object') name(v); }
  };
  const point = (x: unknown): void => {
    if (Array.isArray(x)) { for (const v of x) point(v); return; }
    if (!isObj(x)) return;
    for (const k of REF_KEYS) { const v = x[k]; if (typeof v === 'string' && map.has(v)) x[k] = map.get(v); }
    if (Array.isArray(x.turretIds)) x.turretIds = x.turretIds.map((v: unknown) => (typeof v === 'string' && map.has(v) ? map.get(v) : v));
    for (const k of Object.keys(x)) { const v = x[k]; if (v && typeof v === 'object') point(v); }
  };
  name(root);
  point(root);
}
const no = (why: string): RoundResult => ({ data: null, why });

const ROUND_LAYERS_MAX = 10;
function depthOf(t: unknown, layer: number, hops: number): number {
  if (!isObj(t)) return 0;
  let deepest = layer;
  if (layer > ROUND_LAYERS_MAX) return deepest;
  const pt = t.projectileType;
  if (isObj(pt)) {
    const c = pt.customProjectileDesign;
    if (isObj(c) && Array.isArray(c.turrets)) for (const u of c.turrets) deepest = Math.max(deepest, depthOf(u, layer + 1, 0));
    if (Array.isArray(pt.subTurrets) && pt.subTurrets.length > 0) deepest = Math.max(deepest, layer + 1);
  }
  if (hops < 1 && Array.isArray(t.autoSubTurrets)) for (const u of t.autoSubTurrets) deepest = Math.max(deepest, depthOf(u, layer, hops + 1));
  const ex = t.explode;
  if (isObj(ex) && Array.isArray(ex.rings)) for (const r of ex.rings) if (isObj(r) && r.fragment) deepest = Math.max(deepest, depthOf(r.fragment, layer + 1, 0));
  return deepest;
}
const madeIfFits = (out: PackData): RoundResult =>
  piecesOf(out.turrets).some((t) => depthOf(t, 1, 0) > ROUND_LAYERS_MAX)
    ? no('its rounds would be made more than ' + ROUND_LAYERS_MAX + ' rounds deep')
    : { data: out, why: '' };

export function roundGunsOf(d: PackData): RoundGun[] {
  return gunsIn(d).map((t) => roundGunOf(d, t));
}

function gunPlacesOf(d: PackData): string[] {
  const out: string[] = [], seen = new Set<string>();
  for (const t of gunsIn(d)) { if (seen.has(t.id)) continue; for (const u of twinsIn(d, t)) seen.add(u.id); seen.add(t.id); out.push(t.id); }
  for (const at of gunHolesOf(d)) out.splice(at, 0, '');
  return out;
}
export const gunHolesOf = (d: PackData): readonly number[] => (Array.isArray(d.gunHoles) ? (d.gunHoles as number[]) : []);

export function roundTwinsOf(d: PackData, gunId: string): string[] {
  const g = gunsIn(d).find((t) => t.id === gunId);
  return g ? twinsIn(d, g).map((t) => t.id) : [];
}

const CARRY_TAKES: Readonly<Record<RoundGun['kind'], readonly RoundGun['kind'][]>> = {
  trap: ['bullet', 'trap', 'drone', 'minion', 'swarm'],
  drone: ['bullet', 'drone', 'minion', 'swarm'],
  minion: ['bullet', 'drone', 'minion', 'swarm'],
  swarm: ['bullet'],
  bullet: ['bullet'],
  other: [],
};
const autoFiring = (u: PackPiece): boolean => u.turretType === 'auto' && piecesOf(u.autoSubTurrets).some(fires);
export function carryTopOf(donor: PackData): PackPiece | null {
  const l = piecesOf(donor.turrets).filter(autoFiring);
  return l.length === 1 && l[0].aboveTankBody === true && Math.hypot(num(l[0].xOffset), num(l[0].yOffset)) < 0.05 ? l[0] : null;
}
export function carryRoomOf(t: PackPiece): 'free' | 'top' | 'own' {
  const c = designOf(t);
  const l = (c ? piecesOf(c.turrets) : []).filter((u) => u.turretType === 'auto');
  const under = l.some((u) => autoFiring(u) && u.aboveTankBody !== true), above = l.some((u) => u.aboveTankBody === true);
  return !under ? 'own' : above ? 'top' : 'free';
}

export function carryWhyNot(gun: RoundGun, donorGun: PackPiece): string | null {
  if (gun.kind === 'other') return 'its rounds are of no kind that carries a turret';
  if ((gun.kind === 'bullet' || gun.kind === 'swarm') && gun.carried === null) return 'only traps, drones and minions take a new turret';
  if (donorGun.turretType === 'auto') return 'an auto turret rides no turret';
  if (!fires(donorGun)) return 'it fires nothing';
  if (isNecro(donorGun)) return 'a necromancer gun needs its own tank';
  if (donorGun.healer === true) return 'a healing gun stays on its tank';
  if (donorGun.altFire === true) return 'it fires only on the second button';
  if (behOn(donorGun, 'returnToOwner')) return 'a boomerang comes back to its tank';
  const dk = kindOf(donorGun);
  if (dk === 'other') return 'its rounds are of no kind a turret fires';
  if (dk !== 'drone' && dk !== 'minion' && !(num(donorGun.bulletDamage) > 0)) return 'its rounds do no damage';
  if (CARRY_TAKES[gun.kind].indexOf(dk) < 0 && !(SMALL_FIX.R1266 !== 0 && gun.kind === 'bullet' && dk === 'swarm')) return 'a turret on ' + gun.kind + 's fires no ' + dk + 's';
  return null;
}
export function carryFits(gun: RoundGun, donorGun: PackPiece): boolean {
  return carryWhyNot(gun, donorGun) === null;
}

function familyOf(rg: RoundGun, g: PackPiece): CarryFamily | null {
  switch (rg.kind) {
    case 'trap': return rg.block ? 'pillbox' : 'thrown';
    case 'drone': return isNecro(g) ? 'sunchip' : 'drone';
    case 'minion': return 'minion';
    case 'swarm': return rg.carried !== null ? 'swarm' : null;
    case 'bullet': return rg.carried !== null ? 'missile' : null;
    default: return null;
  }
}

const BODY_GAP = 0.15;
function onLine(dec: PackPiece, g: PackPiece): boolean {
  let da = Math.abs(num(dec.angle) - num(g.angle)) % (2 * Math.PI);
  if (da > Math.PI) da = 2 * Math.PI - da;
  if (da > 0.02) return false;
  const ux = Math.cos(num(g.angle)), uy = Math.sin(num(g.angle));
  const px = num(dec.xOffset) - num(g.xOffset), py = num(dec.yOffset) - num(g.yOffset);
  const along = px * ux + py * uy, across = Math.abs(-px * uy + py * ux);
  return across < 0.1 && along <= lenOf(g) + 0.05 && along + lenOf(dec) >= -(SMALL_FIX.R1187I !== 0 && fires(g) ? BODY_GAP : 0.05);
}

function donorPieces(donor: PackData, ids: readonly string[]): { pieces: PackPiece[]; primary: unknown } | string {
  const want = new Set(ids);
  const holders: { list: PackPiece[]; primary: unknown }[] = [{ list: piecesOf(donor.turrets), primary: donor.primaryTurretId }];
  for (const t of piecesOf(donor.turrets)) if (t.turretType === 'auto') holders.push({ list: piecesOf(t.autoSubTurrets), primary: t.primarySubTurretId });
  let out: { pieces: PackPiece[]; primary: unknown } | null = null;
  for (const { list, primary } of holders) {
    const named = list.filter((t) => want.has(t.id) && t.turretType !== 'auto');
    if (!named.length) continue;
    if (out) return 'the guns named sit on different parts of the donor';
    const guns = named.filter(fires);
    out = { pieces: list.filter((t) => t.turretType !== 'auto' && (named.indexOf(t) >= 0 || (t.turretType === 'decorative' && guns.some((g) => onLine(t, g))))), primary };
  }
  if (!out) return 'the donor has none of the guns named';
  const onLayer = new Set<string>();
  for (const L of donor.bodyLayers || []) for (const id of L.turretIds || []) onLayer.add(id);
  if (out.pieces.some((t) => onLayer.has(t.id))) return 'a gun on a body layer keeps its layer';
  const body = piecesOf(donor.turrets);
  if (SMALL_FIX.R1218 !== 0 && out.pieces.length && body.indexOf(out.pieces[0]) >= 0 && propsOn(body.filter((t) => !onLayer.has(t.id)), out.pieces).length) return 'a part of its turret no auto turret carries';
  return out;
}

const poolGun = (t: PackPiece): boolean => {
  const p = ptOf(t);
  return !!p && (p.statCalculatorType === 'drone' || p.statCalculatorType === 'necro' || p.motionType === 'chase' || p.motionType === 'minion');
};
function onBodyList(d: PackData, t: PackPiece): boolean {
  if (piecesOf(d.turrets).indexOf(t) < 0) return false;
  for (const L of d.bodyLayers || []) if ((L.turretIds || []).indexOf(t.id) >= 0) return false;
  return true;
}
const tankHolds = (d: PackData, t: PackPiece): boolean => onBodyList(d, t) && !apartGun(t);
const tankCapOf = (d: PackData): number => {
  const all = num(d.globalMaxAlive);
  const on = typeof d.globalMaxAliveEnabled === 'boolean' ? d.globalMaxAliveEnabled : all > 0;
  return on && all > 0 ? all : 0;
};
const poolSizeOf = (d: PackData): number => piecesOf(d.turrets).filter((t) => fires(t) && poolGun(t) && tankHolds(d, t)).length;

function partShareOf(d: PackData, g: PackPiece): number {
  const most = partMostOf(g);
  if (!(most > 0)) return 0;
  return most / Math.max(1, piecesOf(d.turrets).filter((t) => fires(t) && partMostOf(t) > 0 && (t as Obj).partPool === (g as Obj).partPool).length);
}
export function layPart(d: PackData, donor: PackData, laid: readonly PackPiece[], slot: string): void {
  const held = (t: PackPiece): boolean => fires(t) && poolGun(t) && tankHolds(d, t);
  const mine = laid.filter(held), others = piecesOf(d.turrets).some((t) => laid.indexOf(t) < 0 && held(t)), cap = tankCapOf(donor);
  if (others) {
    for (const t of mine) { (t as Obj).partPool = 'part-' + slot; if (cap > 0) (t as Obj).partPoolMax = cap; }
    return;
  }
  if (cap > 0 && (!d.globalMaxAliveEnabled || mine.length > 0)) { d.globalMaxAliveEnabled = true; d.globalMaxAlive = cap; }
  else if (mine.length > 0 && tankCapOf(d) > 0) { d.globalMaxAliveEnabled = false; d.globalMaxAlive = 0; }
}

function spawnCapOf(design: PackData, g: PackPiece): number {
  const own = num(ptOf(g)?.maxAlive);
  if (own > 0) return own;
  if (partShareOf(design, g) > 0) return Math.max(1, Math.round(partShareOf(design, g)));
  const all = tankCapOf(design);
  if (!(all > 0) || !poolGun(g) || !tankHolds(design, g)) return 0;
  return Math.max(1, Math.round(all / Math.max(1, poolSizeOf(design))));
}

const limitOf = (design: PackData, g: PackPiece): number => { const c = spawnCapOf(design, g); return c > 0 ? c : livesOn(g) ? -1 : 0; };
const OWN_POOL = 'own';
function leavesPool(d: PackData, now: readonly PackPiece[]): void {
  for (const c of now) if (fires(c) && poolGun(c)) { (c as Obj).partPool = OWN_POOL; delete (c as Obj).partPoolMax; }
  if (tankCapOf(d) > 0 && now.some(poolGun) && poolSizeOf(d) === 0) { d.globalMaxAliveEnabled = false; d.globalMaxAlive = 0; }
}

export const standsWith = (design: PackData, g: PackPiece): number => (livesOn(g) ? Math.max(1, spawnCapOf(design, g)) : 0);

function aliveOf(d: PackData, guns: readonly PackPiece[]): number {
  let n = 0, pooled = 0;
  for (const t of guns) {
    const own = num(ptOf(t)?.maxAlive);
    if (livesOn(t)) {
      if (own > 0) n += own;
      else if (partShareOf(d, t) > 0) n += partShareOf(d, t);
      else if (poolGun(t) && tankHolds(d, t) && tankCapOf(d) > 0) pooled++;
      else n += 1;
    } else {
      const k = num(t.bps) * lifeOf(t);
      n += !Number.isFinite(k) ? 1 : own > 0 ? Math.min(own, k) : k;
    }
  }
  if (pooled > 0) n += (tankCapOf(d) * pooled) / Math.max(pooled, poolSizeOf(d));
  return Math.max(1, n);
}

function waitTo(c: PackPiece, on: boolean): void {
  if (!Array.isArray(c.projectileBehaviors)) c.projectileBehaviors = [];
  const list = c.projectileBehaviors as unknown[];
  const had = list.find((b) => isObj(b) && b.type === 'waitToCycle');
  if (isObj(had)) had.enabled = on;
  else if (on) list.push(clone(CARRY_WAIT));
}

function lifeOf(g: PackPiece): number {
  if (livesOn(g)) return Infinity;
  const l = num(ptOf(g)?.lifetime);
  return l > 0 ? l : num(g.bulletLifetime) > 0 ? num(g.bulletLifetime) : Infinity;
}
const waitsOn = (u: PackPiece, f: CarryFamily, carrierDies: boolean): boolean =>
  !(carrierDies && livesOn(u)) && (CARRY_TEMPLATES[f].waits || behOn(u, 'waitToCycle'));
const firstShotOf = (u: PackPiece, f: CarryFamily, carrierDies: boolean): number =>
  ((waitsOn(u, f, carrierDies) ? 1 : 0) + num(u.delay)) / (num(u.bps) * FACTORS[f].bps);

function carriedCopy(u: PackPiece, f: CarryFamily, cap: number, carrierDies: boolean, pool: { key: string; max: number } | null = null, own: { F: Readonly<CarryStats>; waits: boolean } | null = null): PackPiece {
  const c = clone(u);
  if (!fires(c)) return c;
  const F = own !== null ? own.F : FACTORS[f];
  const pt = ptOf(c);
  const dmg = num(c.bulletDamage);
  c.bulletHealthBase = (typeof c.bulletHealthBase === 'number' ? c.bulletHealthBase : dmg) * F.hp;
  c.bulletDamage = dmg * F.dmg;
  c.bulletPenetration = num(c.bulletPenetration) * F.pen;
  c.bps = num(c.bps) * F.bps;
  c.bulletLifetime = num(c.bulletLifetime) * F.life;
  if (pt && num(pt.lifetime) > 0) pt.lifetime = num(pt.lifetime) * F.life;
  c.knockback = num(c.knockback) * F.kb;
  c.spread = num(c.spread) * F.spread;
  c.shudder = (typeof c.shudder === 'number' ? c.shudder : 0.1) * F.shudder;
  const sr = typeof c.shootResist === 'number' ? c.shootResist : 1;
  c.fightResist = (typeof c.fightResist === 'number' ? c.fightResist : sr) * F.fr;
  c.shootResist = sr * F.sr;
  c.shootDensity = (typeof c.shootDensity === 'number' ? c.shootDensity : 1) * F.sd;
  c.speed = tankStat(num(c.speed)) * F.speed * ROUND_SLIDER_PER_STAT;
  const waits = own !== null ? !(carrierDies && livesOn(u)) && (own.waits || behOn(u, 'waitToCycle')) : waitsOn(u, f, carrierDies);
  if (waits || behOn(u, 'waitToCycle')) waitTo(c, waits);
  if (pt && livesOn(c)) { pt.maxAlive = cap; pt.persistsAfterDeath = false; if (pool !== null) { pt.ridePool = pool.key; pt.ridePoolMax = pool.max; } }
  return c;
}

const DESIGN_KEYS = ['visual', 'shape', 'size', 'useMuzzleSize', 'color', 'useTankColor', 'motionType', 'facingType', 'growRate', 'trapDepth', 'trapCurved', 'friction', 'hitsOwnType', 'density', 'bounciness', 'bouncy'];
function newDesign(pt: Obj, name: string): Obj {
  const c: Obj = { name };
  for (const k of DESIGN_KEYS) if (k in pt) c[k] = clone(pt[k]);
  c.turrets = [];
  c.mountedTurret = null;
  return c;
}

export function carryTurretWhy(d: PackData, gunId: string, donor: PackData, donorGunIds: readonly string[], tag: string): RoundResult {
  const out = clone(d);
  const g = gunsIn(out).find((t) => t.id === gunId);
  if (!g) return no('no gun ' + gunId + ' fires in the design');
  const rg = roundGunOf(out, g);
  const fam = familyOf(rg, g);
  if (!fam) return no('its rounds are of no kind that carries a turret');
  const part = donorPieces(donor, donorGunIds);
  if (typeof part === 'string') return no(part);
  const picked = part.pieces;
  const guns = picked.filter(fires);
  if (!guns.length) return no('the donor gives no gun that fires');
  for (const u of guns) { const w = carryWhyNot(rg, u); if (w) return no(w); }
  const caps = guns.map((u) => (livesOn(u) ? spawnCapOf(donor, u) : 0));
  if (caps.some((c, i) => livesOn(guns[i]) && !(c > 0))) return no('a spawner its donor caps nowhere');
  const life = lifeOf(g), dies = life < Infinity;
  for (const u of guns) {
    const first = firstShotOf(u, fam, dies);
    if (!(first < life)) return no('it would fire first after ' + first.toFixed(1) + ' s, its round lives ' + life.toFixed(1) + ' s');
  }
  const twins = twinsIn(out, g);
  const alive = aliveOf(out, twins);
  const rideCaps = caps.map((c) => (c > 0 ? Math.max(1, Math.round(c / alive)) : 0));
  const prim = Math.max(0, picked.indexOf(guns.find((u) => u.id === part.primary) ?? guns[0]));
  const used = new Set<string>();
  pieceIdsInto(out, used);
  const top = SMALL_FIX.R1266 !== 0 ? carryTopOf(donor) : null;
  const tops = top ? piecesOf(top.autoSubTurrets) : [];
  const lays = top !== null && tops.filter(fires).every((u) => !livesOn(u) && carryWhyNot(rg, u) === null && firstShotOf(u, fam, dies) < life);
  for (const t of twins) {
    const room = SMALL_FIX.R1266 !== 0 ? carryRoomOf(t) : 'own';
    const pt = ptOf(t) as Obj;
    let cpd = isObj(pt.customProjectileDesign) ? pt.customProjectileDesign : null;
    let bases = cpd ? piecesOf(cpd.turrets).filter((u) => u.turretType === 'auto' && piecesOf(u.autoSubTurrets).some(fires)) : [];
    if (!bases.length) {
      if (cpd && piecesOf(cpd.turrets).some((u) => u.turretType === 'auto')) return no('its round already wears a base of its own: no room');
      if (!cpd) { cpd = newDesign(pt, CARRY_TEMPLATES[fam].design); pt.customProjectileDesign = cpd; }
      if (!Array.isArray(cpd.turrets)) cpd.turrets = [];
      const T = CARRY_TEMPLATES[fam];
      const base = clone(CARRY_BASE) as PackPiece;
      base.id = freshId(T.base, tag, used);
      base.angle = T.angle; base.fovSize = T.fovSize; base.autoCircleSize = T.circle; base._sourceTypeName = T.typeName;
      (cpd.turrets as PackPiece[]).push(base);
      bases = [base];
    }
    if (room === 'top') bases = bases.filter((u) => u.aboveTankBody !== true);
    for (const b of bases) {
      const barrels = picked.map((u) => {
        const i = guns.indexOf(u);
        const pool = i >= 0 && caps[i] > 0 && SMALL_FIX.R1187H !== 0 ? { key: tag + '|' + String(u.id), max: caps[i] } : null;
        return carriedCopy(u, fam, i >= 0 ? rideCaps[i] : 0, dies, pool);
      });
      reId(barrels, tag, used);
      b.autoSubTurrets = barrels;
      b.primarySubTurretId = barrels[prim].id;
    }
    if (lays && top !== null && room === 'free') {
      const a = clone(bases[0]) as PackPiece;
      a.id = freshId('top', tag, used);
      a.autoCircleSize = top.autoCircleSize; a.xOffset = 0; a.yOffset = 0; a.angle = num(top.angle); a.aboveTankBody = true; a.renderLayer = top.renderLayer;
      const barrels = tops.map((u) => carriedCopy(u, fam, 0, dies));
      const main = Math.max(0, tops.findIndex((u) => u.id === top.primarySubTurretId));
      reId(barrels, tag, used);
      a.autoSubTurrets = barrels;
      a.primarySubTurretId = barrels[main].id;
      (cpd as Obj).turrets = [...piecesOf((cpd as Obj).turrets), a];
    }
  }
  return madeIfFits(out);
}
export function carryTurret(d: PackData, gunId: string, donor: PackData, donorGunIds: string[], tag: string): PackData | null {
  return carryTurretWhy(d, gunId, donor, donorGunIds, tag).data;
}

function kindKey(t: PackPiece, numbers = true): string {
  const p: Obj = ptOf(t) || {};
  const c = designOf(t);
  const q = (v: number): number => Math.round(Math.log(Math.max(1e-6, v)) * 20);
  return [p.visual, p.shape, p.motionType, p.facingType, p.statCalculatorType, c ? String(c.name) + '#' + piecesOf(c.turrets).length : '-',
    behaviorsOf(t).filter((b) => !!b.enabled).map((b) => String(b.type)).sort().join(','),
    ...(numbers ? [q(num(p.size)), q(num(p.lifetime)), q(tankStat(num(t.speed))), q(p.topSpeedRatio === undefined ? 1 : num(p.topSpeedRatio)), num(p.maxAlive)] : [])].join('|');
}
const OWN_COLOR = ['color', 'colorMap', 'useTankColor'];
export const GUN_OWN_BEHAVIORS: ReadonlySet<string> = new Set(['followMouse', 'independentProjectile', 'minionControl', 'canRepel', 'waitToCycle']);
export function behaviorsWithGunControl(own: unknown, taken: unknown): Obj[] {
  const keep = (Array.isArray(own) ? own.filter(isObj) : []).filter((b) => GUN_OWN_BEHAVIORS.has(String(b.type)));
  const out: Obj[] = [];
  let put = false;
  for (const b of Array.isArray(taken) ? taken.filter(isObj) : []) {
    if (!GUN_OWN_BEHAVIORS.has(String(b.type))) { out.push(b); continue; }
    if (!put) { out.push(...keep); put = true; }
  }
  if (!put) out.push(...keep);
  return clone(out);
}
export const KIND_FELT = 1.25;
export function kindFelt(t: PackPiece, D: PackPiece, seen = false): boolean {
  const p: Obj = ptOf(t) || {}, q: Obj = ptOf(D) || {};
  for (const k of ['visual', 'shape', 'motionType', 'facingType', 'statCalculatorType']) if (String(p[k]) !== String(q[k])) return true;
  const dn = (x: PackPiece): string => { const c = designOf(x); return c ? String(c.name) + '#' + piecesOf(c.turrets).length : '-'; };
  if (dn(t) !== dn(D)) return true;
  const own = (x: PackPiece): string => behaviorsOf(x).filter((b) => !!b.enabled && !GUN_OWN_BEHAVIORS.has(String(b.type))).map((b) => String(b.type)).sort().join(',');
  if (own(t) !== own(D)) return true;
  if (seen) return carriedSeen(t, D);
  const far = (x: number, y: number): boolean => Math.abs(Math.log(Math.max(1e-6, x) / Math.max(1e-6, y))) >= Math.log(KIND_FELT);
  const size = (o: Obj): number => (o.size === undefined ? 1 : num(o.size));
  const top = (x: PackPiece, o: Obj): number => tankStat(num(x.speed)) * (o.topSpeedRatio === undefined ? 1 : num(o.topSpeedRatio));
  const life = (x: PackPiece, o: Obj): number => (o.lifetime !== undefined ? num(o.lifetime) : num(x.bulletLifetime));
  if (far(size(p), size(q)) || far(top(t, p), top(D, q)) || far(top(t, p) * life(t, p), top(D, q) * life(D, q))) return true;
  const ca = num(p.maxAlive), cb = num(q.maxAlive);
  return ca !== cb && (ca <= 0 || cb <= 0 || far(ca, cb));
}
const CARRIED_TURN = 5, CARRIED_LOOK = 1.1;
function carriedSeen(t: PackPiece, D: PackPiece): boolean {
  const parts = (x: PackPiece): [string, number, number, number][] => {
    const c = designOf(x);
    const out: [string, number, number, number][] = [];
    if (!c) return out;
    const put = (u: PackPiece, on: string): void => { out.push([on + String(u.turretType), ((((num(u.angle) * 180) / Math.PI) % 360) + 360) % 360, num(u.length), num(u.width)]); };
    for (const u of piecesOf(c.turrets)) { put(u, ''); if (u.turretType === 'auto') for (const s of piecesOf(u.autoSubTurrets)) put(s, 'on:'); }
    return out.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]));
  };
  const A = parts(t), B = parts(D);
  if (A.length !== B.length) return true;
  const far = (x: number, y: number): boolean => Math.abs(Math.log(Math.max(1e-6, x) / Math.max(1e-6, y))) >= Math.log(CARRIED_LOOK);
  for (let i = 0; i < A.length; i++) {
    const turn = Math.abs(A[i][1] - B[i][1]);
    if (A[i][0] !== B[i][0] || Math.min(turn, 360 - turn) > CARRIED_TURN || far(A[i][2], B[i][2]) || far(A[i][3], B[i][3])) return true;
  }
  return false;
}

export function takeRoundKindWhy(d: PackData, gunId: string, donor: PackData, donorGunId: string, tag: string): RoundResult {
  const out = clone(d);
  const g = gunsIn(out).find((t) => t.id === gunId);
  if (!g) return no('no gun ' + gunId + ' fires in the design');
  const D = gunsIn(donor).find((t) => t.id === donorGunId);
  if (!D) return no('no gun ' + donorGunId + ' fires in the donor');
  const rg = roundGunOf(out, g), rd = roundGunOf(donor, D);
  if (rg.kind === 'other' || rd.kind === 'other') return no('only bullets, drones, swarms, minions and traps change kind');
  if (rd.kind !== rg.kind) return no('a ' + rg.kind + ' gun takes no ' + rd.kind + ' kind');
  if (rg.block && !rd.block) return no('a block takes only set square traps');
  if (isNecro(g) !== isNecro(D)) return no('necromancer rounds swap only with necromancer rounds');
  if (g.healer === true || D.healer === true) return no('a healing round keeps its kind');
  if (kindKey(g) === kindKey(D)) return no('its rounds are that kind already');
  const twins = twinsIn(out, g);
  const caps = twins.map((t) => {
    if (SMALL_FIX.R1374 !== 0 && limitOf(donor, D) >= 0) return limitOf(donor, D);
    const kindCap = num(ptOf(D)?.maxAlive);
    if (kindCap > 0 || !livesOn(D)) return kindCap;
    const own = num(ptOf(t)?.maxAlive);
    if (own > 0) return own;
    if (poolGun(D) && (partMostOf(t) > 0 || (tankHolds(out, t) && tankCapOf(out) > 0))) return 0;
    return spawnCapOf(donor, D) > 0 ? spawnCapOf(donor, D) : -1;
  });
  if (caps.some((c) => c < 0)) return no('a spawner nothing caps');
  const used = new Set<string>();
  pieceIdsInto(out, used);
  for (let i = 0; i < twins.length; i++) {
    const t = twins[i];
    const own: Obj = ptOf(t) || {};
    const np = clone(ptOf(D)) as Obj;
    for (const k of OWN_COLOR) { if (k in own) np[k] = clone(own[k]); else delete np[k]; }
    np.maxAlive = caps[i];
    reId(np, tag, used);
    t.projectileType = np;
    t.projectileBehaviors = behaviorsWithGunControl(t.projectileBehaviors, D.projectileBehaviors);
    t.speed = num(D.speed);
    t.bulletLifetime = num(D.bulletLifetime);
  }
  if (SMALL_FIX.R1374 !== 0 && limitOf(donor, D) >= 0) leavesPool(out, twins.filter((t) => onBodyList(out, t)));
  return madeIfFits(out);
}
export function takeRoundKind(d: PackData, gunId: string, donor: PackData, donorGunId: string, tag: string): PackData | null {
  return takeRoundKindWhy(d, gunId, donor, donorGunId, tag).data;
}

export function missileGunOf(d: PackData): PackPiece | null { return piecesOf(d.turrets).find((t) => t.turretType === 'regular' && missileOf(t)) ?? null; }
export const missileOf = (t: PackPiece): boolean => fires(t) && num(t.bulletDamage) > 0 && ptOf(t)?.visual === 'bullet' && !!designOf(t) && piecesOf((designOf(t) as Obj).turrets).some((u) => u.turretType === 'auto' || fires(u));
export function missileSig(t: PackPiece): string {
  const c = designOf(t), p: Obj = ptOf(t) || {}, r = (v: unknown): number => Math.round(num(v) * 10) / 10;
  return !c ? '' : [c.name, p.motionType, p.facingType, ...piecesOf(c.turrets).map((u) => String(u.turretType)[0] + r(Math.atan2(Math.sin(num(u.angle)), Math.cos(num(u.angle)))).toString().replace('-3.1', '3.1') + (u.turretType === 'regular' ? 'x' + r(u.bps) : '')).sort()].join('|');
}
export function takeMissileWhy(d: PackData, gunId: string, donor: PackData, home: PackData, tag: string, keep = 1): RoundResult {
  const out = clone(d), g = gunsIn(out).find((t) => t.id === gunId), D = missileGunOf(donor), H = missileGunOf(home);
  if (!g || !missileOf(g)) return no('its rounds are no missiles');
  if (!D || !H) return no('the donor fires no missile');
  if (g.healer === true || D.healer === true) return no('a healing round keeps its kind');
  const share = (a: unknown, b: unknown): number => (num(a) > 0 && num(b) > 0 ? num(a) / num(b) : 1);
  if (missileSig(g) === missileSig(D)) return no('its missile looks like that already');
  const wide = (t: PackPiece): number => num(t.width) * num(ptOf(t)?.size ?? 1), used = new Set<string>();
  pieceIdsInto(out, used);
  const twins = twinsIn(out, g), late = share(D.bps, H.bps), sub = (t: PackPiece): PackPiece | undefined => piecesOf((designOf(t) as Obj).turrets).find((u) => fires(u));
  for (const t of twins) {
    const own: Obj = ptOf(t) || {}, np = clone(ptOf(D)) as Obj, c = np.customProjectileDesign as Obj, us = sub(t), hs = sub(H);
    for (const k of OWN_COLOR) { if (k in own) np[k] = clone(own[k]); else delete np[k]; }
    np.size = num(own.size ?? 1) * share(wide(D), wide(H)); np.useMuzzleSize = own.useMuzzleSize; c.size = np.size; c.useMuzzleSize = own.useMuzzleSize;
    np.lifetime = num(own.lifetime) * share(ptOf(D)?.lifetime, ptOf(H)?.lifetime); np.maxAlive = num(own.maxAlive);
    const kd = us && hs ? share(us.bulletDamage, hs.bulletDamage) : 1, kp = us && hs ? share(us.bulletPenetration, hs.bulletPenetration) : 1, kh = us && hs ? share(us.bulletHealthBase, hs.bulletHealthBase) : 1;
    const weak = (l: readonly PackPiece[]): void => { for (const u of l) { u.bulletDamage = num(u.bulletDamage) * kd * keep; u.bulletPenetration = num(u.bulletPenetration) * kp; if (typeof u.bulletHealthBase === 'number') u.bulletHealthBase = u.bulletHealthBase * kh; weak(piecesOf(u.autoSubTurrets)); } };
    weak(piecesOf(c.turrets));
    reId(np, tag, used);
    t.projectileType = np;
    t.projectileBehaviors = behaviorsWithGunControl(t.projectileBehaviors, D.projectileBehaviors);
    t.speed = 2 * tankStat(num(t.speed)) * share(tankStat(num(D.speed)), tankStat(num(H.speed))) - 5;
    t.bulletLifetime = num(t.bulletLifetime) * share(D.bulletLifetime, H.bulletLifetime);
    t.bulletDamage = num(t.bulletDamage) * share(D.bulletDamage, H.bulletDamage) * late * keep;
    t.bulletPenetration = num(t.bulletPenetration) * share(D.bulletPenetration, H.bulletPenetration);
    if (typeof t.bulletHealthBase === 'number') t.bulletHealthBase = t.bulletHealthBase * share(D.bulletHealthBase, H.bulletHealthBase);
  }
  return madeIfFits(out);
}

function nestLook(sides: number, nested: number): Obj {
  const cap = NEST_BASE[sides], label = NEST_LABEL[nested];
  const id = cap === 'Pentagon' && (nested === 1 || nested === 2) ? 'laby' + label + cap : label.toLowerCase() + cap;
  return { id, name: label + ' ' + cap, sides, nested, color: '', opacity: 1, anim: '' };
}

export function nestGrowth(sides: number, from: number, to: number): number {
  if (!NEST_BASE[sides]) return 1;
  const sz = (n: number): number => { const row = SHAPE_BOOK[n <= 0 ? NEST_BASE[sides].toLowerCase() : String(nestLook(sides, n).id)]; return row ? row.size : 0; };
  const a = sz(from), b = sz(to);
  return a > 0 && b > 0 ? b / a : 1;
}
const SIZE_AT_1 = 24, SIZE_AT_10 = 48;
const sliderPx = (sl: number): number => (sl <= 10 ? SIZE_AT_1 + ((sl - 1) / 9) * (SIZE_AT_10 - SIZE_AT_1) : (SIZE_AT_10 * sl) / 10);
const pxSlider = (px: number): number => (px <= SIZE_AT_10 ? 1 + (9 * (px - SIZE_AT_1)) / (SIZE_AT_10 - SIZE_AT_1) : (10 * px) / SIZE_AT_10);
function holderOf(d: PackData, g: PackPiece): { kind: 'auto'; piece: PackPiece } | { kind: 'layer' } | { kind: 'body' } {
  for (const t of piecesOf(d.turrets)) if (t.turretType === 'auto' && piecesOf(t.autoSubTurrets).indexOf(g) >= 0) return { kind: 'auto', piece: t };
  const layers = Array.isArray(d.bodyLayers) ? d.bodyLayers : [];
  for (const L of layers) if (isObj(L) && Array.isArray((L as Obj).turretIds) && ((L as Obj).turretIds as unknown[]).indexOf(g.id) >= 0) return { kind: 'layer' };
  return { kind: 'body' };
}
export const NEST_WIDEN_MAX = 1.15;
export const NEST_BODY_TOTAL: readonly number[] = [1, 1.15, 1.3, 1.45];
interface GeoPart { id: string; auto: boolean; under: boolean; x: number; y: number; r: number; ux: number; uy: number; len: number; hb: number; ht: number; }
const geoReach = (vx: number, vy: number, sides: number): number => bodyReach(Math.atan2(vy, vx), sides);
function geoParts(d: PackData): GeoPart[] {
  const layers = (Array.isArray(d.bodyLayers) ? d.bodyLayers : []).filter(isObj) as Obj[];
  const plateOf = (id: string): Obj | null => { for (const L of layers) if (Array.isArray(L.turretIds) && (L.turretIds as unknown[]).indexOf(id) >= 0) return L; return null; };
  const out: GeoPart[] = [];
  for (const t of piecesOf(d.turrets)) {
    if (t.mountedTurretId) continue;
    const L = plateOf(t.id), sc = L ? num(L.sizeRatio) || 1 : 1, ox = L ? num(L.x) : 0, oy = L ? num(L.y) : 0;
    const x = ox + num(t.xOffset) * sc, y = oy + num(t.yOffset) * sc, under = t.aboveTankBody !== true;
    if (t.turretType === 'auto') {
      if (t.autoCircleHidden === true) continue;
      const r = mapVal(typeof t.autoCircleSize === 'number' ? t.autoCircleSize : 25, 0, 50, 0, 1.92) * 0.7 * sc;
      out.push({ id: t.id, auto: true, under, x, y, r, ux: 0, uy: 0, len: 0, hb: 0, ht: 0 });
    } else if (num(t.width) > 0) {
      const a = num(t.angle), w = mapVal(num(t.width), 0, 50, 0, 1.92) * sc;
      out.push({ id: t.id, auto: false, under, x, y, r: 0, ux: Math.cos(a), uy: Math.sin(a), len: lenOf(t) * sc, hb: w / 2, ht: (w * (num(t.aspect) > 0 ? num(t.aspect) : 1)) / 2 });
    }
  }
  return out;
}
function geoPoly(p: GeoPart, k: number): number[][] {
  const o: number[][] = [];
  if (p.auto) { const R = p.r / Math.cos(Math.PI / 48); for (let j = 0; j < 48; j++) o.push([p.x + R * Math.cos((j * Math.PI) / 24), p.y + R * Math.sin((j * Math.PI) / 24)]); return o; }
  const nx = -p.uy, ny = p.ux, ex = p.x + p.ux * p.len, ey = p.y + p.uy * p.len, hb = p.hb * k, ht = p.ht * k;
  o.push([p.x - nx * hb, p.y - ny * hb], [ex - nx * ht, ey - ny * ht], [ex + nx * ht, ey + ny * ht], [p.x + nx * hb, p.y + ny * hb]);
  return o;
}
const geoArea = (P: number[][]): number => { let a = 0; for (let j = 0, i = P.length - 1; j < P.length; i = j++) a += P[i][0] * P[j][1] - P[j][0] * P[i][1]; return a / 2; };
function geoClip(P: number[][], Q: number[][]): number[][] {
  let out = P;
  for (let e = 0; e < Q.length && out.length; e++) {
    const a = Q[e], b = Q[(e + 1) % Q.length], inp = out;
    if (SMALL_FIX.G1456 !== 0) {
      const ex = b[0] - a[0], ey = b[1] - a[1];
      let cut = false;
      for (let j = 0; j < inp.length; j++) { const q = inp[j]; if (ex * (q[1] - a[1]) - ey * (q[0] - a[0]) < 0) { cut = true; break; } }
      if (!cut) continue;
      out = [];
      for (let j = 0; j < inp.length; j++) {
        const c = inp[j], d = inp[(j + 1) % inp.length];
        const sc = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), sd = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
        if (sc >= 0) out.push(c);
        if ((sc >= 0) !== (sd >= 0)) { const t = sc / (sc - sd); out.push([c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t]); }
      }
      continue;
    }
    out = [];
    const side = (q: number[]): number => (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]);
    for (let j = 0; j < inp.length; j++) {
      const c = inp[j], d = inp[(j + 1) % inp.length], sc = side(c), sd = side(d);
      if (sc >= 0) out.push(c);
      if ((sc >= 0) !== (sd >= 0)) { const t = sc / (sc - sd); out.push([c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t]); }
    }
  }
  return out;
}
const _bodyPolys = new Map<number, number[][]>();
const geoBodyPoly = (sides: number): number[][] => {
  if (SMALL_FIX.G1456 === 0) return bodyOutline(sides, 96);
  let p = _bodyPolys.get(sides);
  if (p === undefined) { p = bodyOutline(sides, 96); if (_bodyPolys.size > 64) _bodyPolys.clear(); _bodyPolys.set(sides, p); }
  return p;
};
function geoTouch(A: GeoPart, ka: number, B: GeoPart, kb: number, sides: number): boolean {
  const both = geoClip(geoPoly(A, ka), geoPoly(B, kb));
  if (both.length < 3) return false;
  const a = geoArea(both);
  if (!(a > 1e-9)) return false;
  if (!(A.under || B.under)) return true;
  const hid = geoClip(both, geoBodyPoly(sides));
  return a - (hid.length >= 3 ? geoArea(hid) : 0) > 1e-9;
}
function geoOut(p: GeoPart, k: number, sides: number): number {
  if (p.auto || p.x * p.x + p.y * p.y > 1) return 0;
  const vx = -p.uy, vy = p.ux, lat = p.x * vx + p.y * vy, hw = Math.max(p.hb, p.ht) * k;
  return Math.max(0, lat + hw - geoReach(vx, vy, sides), -lat + hw - geoReach(-vx, -vy, sides));
}
const geoRoot = (p: GeoPart, k: number, sides: number): number => (p.auto ? -Infinity : rootOutAt(p.x, p.y, Math.atan2(p.uy, p.ux), p.hb * k, sides));
function widenRoom(d: PackData, ids: ReadonlySet<string>, kMax: number): number {
  if (!(kMax > 1) || ids.size === 0) return 1;
  const parts = geoParts(d), sides = num(d.tankSides);
  const mine = parts.filter((p) => ids.has(p.id) && !p.auto);
  if (mine.length !== ids.size) return 1;
  const out0 = mine.map((p) => geoOut(p, 1, sides)), root0 = mine.map((p) => geoRoot(p, 1, sides));
  const pairs: [GeoPart, GeoPart, boolean][] = [];
  for (const A of mine) for (const B of parts) {
    if (A === B || (ids.has(B.id) && B.id < A.id)) continue;
    if (!geoTouch(A, 1, B, 1, sides)) pairs.push([A, B, ids.has(B.id)]);
  }
  const ok = (k: number): boolean => {
    for (let i = 0; i < mine.length; i++) if (geoOut(mine[i], k, sides) > out0[i] + 1e-9 || (root0[i] <= ROOT_TOL && geoRoot(mine[i], k, sides) > ROOT_TOL)) return false;
    for (const [A, B, both] of pairs) if (geoTouch(A, k, B, both ? k : 1, sides)) return false;
    return true;
  };
  if (ok(kMax)) return kMax;
  let lo = 1, hi = kMax;
  for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (ok(m)) lo = m; else hi = m; }
  return lo;
}
const muzzleOf = (t: PackPiece): number => { const k = kindOf(t), asp = num(t.aspect) > 0 ? num(t.aspect) : 1; return k === 'drone' || k === 'swarm' || k === 'minion' ? asp : Math.min(1, asp); };
const roundSize = (t: PackPiece): number => { const p = ptOf(t); return p && p.size !== undefined ? num(p.size) : 1; };
export function growRounds(t: PackPiece, k: number, room = 1): void {
  const p = ptOf(t);
  if (!p || !(k > 0) || k === 1) return;
  const muzzle = muzzleOf(t) * room;
  const ps = (p.size === undefined ? 1 : num(p.size)) * k;
  if (ps <= muzzle) { p.size = ps; return; }
  t.width = num(t.width) * ps / muzzle;
  p.size = muzzle;
}
export function nestRoundsWhy(d: PackData, gunId: string, nested: number): RoundResult {
  const out = clone(d);
  const g = gunsIn(out).find((t) => t.id === gunId);
  if (!g) return no('no gun ' + gunId + ' fires in the design');
  const sides = shapeSidesOf(out, g);
  if (sides === null) return no('its rounds are no food shape');
  if (!Number.isInteger(nested) || nested < 1 || nested > NEST_MAX) return no('a nest is 1 to ' + NEST_MAX);
  const pt = ptOf(g) as Obj;
  const had = isObj(pt.foodShape) ? pt.foodShape : null;
  if (had && num(had.nested) >= nested) return no('its rounds are that deep already');
  const twins = twinsIn(out, g);
  const was = had ? num(had.nested) : 0;
  const real = nestGrowth(sides, was, nested);
  const roomOf = (t: PackPiece): number => Math.max(1, muzzleOf(t) / Math.max(1e-9, roundSize(t)));
  const onBody = new Set<string>(twins.filter((t) => holderOf(out, t).kind === 'body').map((t) => t.id));
  let W = 1;
  const fill = Math.min(...twins.map(roomOf));
  if (real > fill + 1e-9 && was === 0) W = Math.min(real / fill, widenRoom(out, onBody, NEST_WIDEN_MAX));
  const wOf = (t: PackPiece): number => (onBody.has(t.id) ? W : 1);
  const held = Math.min(...twins.map((t) => roomOf(t) * wOf(t)));
  const bodyMax = NEST_BODY_TOTAL[Math.min(nested, NEST_BODY_TOTAL.length - 1)] / NEST_BODY_TOTAL[Math.min(was, NEST_BODY_TOTAL.length - 1)];
  const B = real > held + 1e-9 ? Math.min(real / held, bodyMax) : 1;
  const grow = Math.min(real, held * B);
  for (const t of twins) {
    const p = ptOf(t) as Obj;
    const look = nestLook(sides, nested);
    if (isObj(p.foodShape)) { const o = p.foodShape; o.id = look.id; o.name = look.name; o.sides = sides; o.nested = nested; }
    else { p.foodShape = look; p.foodShapeOwnLook = false; }
    p.size = Math.min(Math.max(muzzleOf(t), roundSize(t)), roundSize(t) * grow / (wOf(t) * B));
    t.width = num(t.width) * wOf(t);
  }
  if (B > 1 + 1e-9) {
    const D = out as Obj;
    const sl = num(D.tankSize) > 0 ? num(D.tankSize) : 10;
    D.tankSize = pxSlider(sliderPx(sl) * B);
  }
  return { data: out, why: '' };
}
export function nestRounds(d: PackData, gunId: string, nested: number): PackData | null {
  return nestRoundsWhy(d, gunId, nested).data;
}

const LINE_ANGLE = 0.02, LINE_ACROSS = 0.1;
const EVEN_ACROSS = 0.03;
const UNIT_SPREAD = Math.PI / 3;
const ORDER_MAX = 12;
const TOUCH_EPS = 0.003;
const TOUCH_GROW = 1.5;
const DEC_CHAIN_WIDE = 1.5;
const LAYER_FIT_STEPS = 6;
const BARREL_NARROW = 0.8;
const BARREL_SLIP = 0.1;
const _slipped = new WeakSet<object>();
export function barrelSlipped(d: PackData | null): boolean { return d !== null && _slipped.has(d); }
const angleGap = (a: number, b: number): number => { const x = Math.abs(a - b) % (2 * Math.PI); return x > Math.PI ? 2 * Math.PI - x : x; };
const wrapAngle = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const alongOf = (t: PackPiece, a: number): number => num(t.xOffset) * Math.cos(a) + num(t.yOffset) * Math.sin(a);
const acrossOf = (t: PackPiece, a: number): number => -num(t.xOffset) * Math.sin(a) + num(t.yOffset) * Math.cos(a);
function sameLine(a: PackPiece, b: PackPiece): boolean {
  const ang = num(a.angle);
  if (angleGap(ang, num(b.angle)) >= LINE_ANGLE || Math.abs(acrossOf(a, ang) - acrossOf(b, ang)) >= LINE_ACROSS) return false;
  const a0 = alongOf(a, ang), b0 = alongOf(b, ang);
  return a0 <= b0 + lenOf(b) + 0.05 && b0 <= a0 + lenOf(a) + 0.05;
}
const comesBack = (t: PackPiece): boolean => behaviorsOf(t).some((b) => b.type === 'returnToOwner' && b.enabled !== false);
interface Mount { guns: PackPiece[]; decs: PackPiece[]; ang: number; across: number; }
const mountOn = (gs: PackPiece[], ang: number): Mount => ({ guns: gs, decs: [], ang, across: gs.reduce((s, g) => s + acrossOf(g, ang), 0) / Math.max(1, gs.length) });
function meanAngle(as: readonly number[], n: number): number | null {
  let c = 0, s = 0;
  for (const a of as) { c += Math.cos(n * a); s += Math.sin(n * a); }
  return Math.hypot(c, s) < 1e-6 * Math.max(1, as.length) ? null : Math.atan2(s, c) / n;
}
function orderOf(gs: readonly PackPiece[]): number {
  for (let n = Math.min(ORDER_MAX, gs.length); n >= 2; n--) {
    if (gs.length % n !== 0) continue;
    const a = (2 * Math.PI) / n, c = Math.cos(a), s = Math.sin(a);
    const ok = gs.every((g) => {
      const x = num(g.xOffset) * c - num(g.yOffset) * s, y = num(g.xOffset) * s + num(g.yOffset) * c, ang = num(g.angle) + a;
      return gs.some((u) => Math.hypot(num(u.xOffset) - x, num(u.yOffset) - y) < 0.05 && angleGap(num(u.angle), ang) < LINE_ANGLE
        && nearSame(num(u.width), num(g.width)) && nearSame(num(u.length), num(g.length)) && nearSame(num(u.aspect) || 1, num(g.aspect) || 1));
    });
    if (ok) return n;
  }
  return 1;
}
function slicesOf(gs: PackPiece[]): Mount[] | null {
  const n = orderOf(gs);
  if (n < 2) return null;
  const ax = meanAngle(gs.map((g) => num(g.angle)), n);
  if (ax === null) return null;
  const step = (2 * Math.PI) / n;
  const by: PackPiece[][] = Array.from({ length: n }, () => []);
  for (const g of gs) { let j = Math.round(wrapAngle(num(g.angle) - ax) / step) % n; if (j < 0) j += n; by[j].push(g); }
  if (by.some((x) => x.length * n !== gs.length)) return null;
  return by.map((x, j) => mountOn(x, wrapAngle(ax + j * step)));
}
function linesOf(gs: readonly PackPiece[]): Mount[] {
  const ms: Mount[] = [];
  for (const g of gs) {
    const a = num(g.angle), c = acrossOf(g, a);
    const m = ms.find((x) => angleGap(x.ang, a) < LINE_ANGLE && Math.abs(x.across - c) < LINE_ACROSS);
    if (m) m.guns.push(g); else ms.push({ guns: [g], decs: [], ang: a, across: c });
  }
  return ms;
}
function drawnOn(dec: PackPiece, g: PackPiece): boolean {
  if (angleGap(num(dec.angle), num(g.angle)) > 0.02) return false;
  const ux = Math.cos(num(g.angle)), uy = Math.sin(num(g.angle));
  const px = num(dec.xOffset) - num(g.xOffset), py = num(dec.yOffset) - num(g.yOffset);
  const along = px * ux + py * uy, across = Math.abs(-px * uy + py * ux);
  const half = (t: PackPiece): number => (mapVal(num(t.width), 0, 50, 0, 1.92) * Math.max(1, num(t.aspect) > 0 ? num(t.aspect) : 1)) / 2;
  return across + half(dec) <= half(g) + 0.05 && along <= lenOf(g) + 0.05 && along + lenOf(dec) >= -0.05;
}
function liesAcross(dec: PackPiece, g: PackPiece): boolean {
  if (SMALL_FIX.R1396 === 0 || angleGap(num(dec.angle), num(g.angle)) <= 0.02) return false;
  const half = (t: PackPiece, wide: number): number => mapVal(num(t.width), 0, 50, 0, 1.92) * wide / 2, aspect = (t: PackPiece): number => (num(t.aspect) > 0 ? num(t.aspect) : 1);
  const a = num(g.angle), ux = Math.cos(a), uy = Math.sin(a), long = lenOf(g) + 0.05, wide = half(g, Math.max(1, aspect(g))) + 0.05;
  const b = num(dec.angle), vx = Math.cos(b), vy = Math.sin(b);
  let far = 0;
  for (let i = 0; i < 4; i++) {
    const l = i < 2 ? 0 : lenOf(dec), w = half(dec, i < 2 ? 1 : aspect(dec)) * (i % 2 ? 1 : -1);
    const x = num(dec.xOffset) + vx * l - vy * w - num(g.xOffset), y = num(dec.yOffset) + vy * l + vx * w - num(g.yOffset);
    const along = x * ux + y * uy;
    if (along < -0.05 || along > long || Math.abs(-x * uy + y * ux) > wide) return false;
    far = Math.max(far, Math.hypot(x + num(g.xOffset), y + num(g.yOffset)));
  }
  return far > 1.1;
}
export const standsIn = (u: PackPiece, t: PackPiece): boolean => within(u, t);
function within(u: PackPiece, t: PackPiece): boolean {
  const a = num(t.angle), t0 = alongOf(t, a), u0 = alongOf(u, a);
  return angleGap(num(u.angle), a) <= 0.02 && Math.abs(acrossOf(u, a) - acrossOf(t, a)) < mapVal(num(t.width), 0, 50, 0, 1.92) / 2 && t0 <= u0 + lenOf(u) && u0 <= t0 + lenOf(t);
}
function withDecs(list: readonly PackPiece[], ms: Mount[], mine: ReadonlySet<PackPiece>, plates: ReadonlySet<string> | null = null): Mount[] | string {
  const others = list.filter((t) => !mine.has(t) && t.turretType !== 'auto' && !t.mountedTurretId);
  for (const t of others) if (fires(t) && ms.some((m) => m.guns.some((g) => sameLine(t, g)))) return 'another gun on its line';
  const left = others.filter((t) => !fires(t));
  const widest = (m: Mount): number => m.guns.concat(m.decs).reduce((w, t) => Math.max(w, num(t.width)), 0);
  for (let pass = 0, more = true; more && pass < 8; pass++) {
    more = false;
    for (let i = 0; i < left.length; i++) {
      const t = left[i];
      const on = ms.filter((m) => m.guns.some((g) => onLine(t, g) || (SMALL_FIX.R1187OS !== 0 && drawnOn(t, g)) || liesAcross(t, g)) || (m.decs.some((x) => onLine(t, x)) && num(t.width) <= DEC_CHAIN_WIDE * widest(m)));
      if (!on.length) continue;
      if (on.length > 1) return 'a barrel body two of its turrets share';
      if (list.some((u) => fires(u) && !mine.has(u) && !u.mountedTurretId && (onLine(t, u) || (SMALL_FIX.R1187OS !== 0 && drawnOn(t, u)) || liesAcross(t, u) || (dummyGun(t) && within(u, t))))) return 'a barrel body another gun sits on';
      on[0].decs.push(t);
      left.splice(i--, 1);
      more = true;
    }
  }
  if (SMALL_FIX.R1218 !== 0) {
    for (const t of list) {
      if (!isProp(t) || (plates !== null && plates.has(t.id))) continue;
      const on = ms.filter((m) => m.guns.some((g) => propOn(t, g)) || m.decs.some((x) => propOn(t, x)));
      if (!on.length) continue;
      if (on.length > 1) return 'a part two of its turrets share';
      if (list.some((u) => fires(u) && !mine.has(u) && !u.mountedTurretId && propOn(t, u))) return 'a part another gun sits under';
      on[0].decs.push(t);
    }
  }
  return ms;
}
function plateIdsOf(d: PackData): Set<string> {
  const s = new Set<string>();
  for (const L of d.bodyLayers || []) for (const id of L.turretIds || []) s.add(id);
  return s;
}
export interface LayerLook { count: number; wide: number; reach: number; props: number; }
function lookOf(m: Mount): LayerLook {
  let lo = Infinity, hi = -Infinity, reach = 0, props = 0;
  for (const t of m.guns.concat(m.decs)) {
    if (t.turretType === 'auto') { props++; continue; }
    if (SMALL_FIX.R1396 !== 0 && t.turretType === 'decorative' && m.guns.some((g) => liesAcross(t, g))) continue;
    const asp = num(t.aspect) > 0 ? num(t.aspect) : 1, hw = (mapVal(num(t.width), 0, 50, 0, 1.92) * Math.max(1, asp)) / 2;
    const da = num(t.angle) - m.ang, L = lenOf(t);
    const c0 = acrossOf(t, m.ang) - m.across, c1 = c0 + L * Math.sin(da);
    lo = Math.min(lo, c0 - hw, c1 - hw);
    hi = Math.max(hi, c0 + hw, c1 + hw);
    reach = Math.max(reach, alongOf(t, m.ang) + L * Math.cos(da));
  }
  return { count: m.guns.length, wide: hi - lo, reach, props };
}
const LAID = /^.+?__g\d+(L\d.*\d)$/;
function laidOf(gs: readonly PackPiece[]): Mount[] | null {
  const by = new Map<string, PackPiece[]>();
  for (const g of gs) {
    const m = LAID.exec(g.id);
    if (!m) return null;
    const has = by.get(m[1]);
    if (has) has.push(g); else by.set(m[1], [g]);
  }
  const out: Mount[] = [];
  let n = 0;
  for (const x of by.values()) {
    if (n && x.length !== n) return null;
    n = x.length;
    const a = meanAngle(x.map((g) => num(g.angle)), 1);
    if (a === null) return null;
    out.push(mountOn(x, a));
  }
  return out;
}
function laidOrLines(gs: readonly PackPiece[]): Mount[] {
  const lines = linesOf(gs), laid = lines.length > 1 ? laidOf(gs) : null;
  return laid && laid.length < lines.length ? laid : lines;
}
function layerMounts(d: PackData, g: PackPiece): { layer: PackPiece[]; ms: Mount[] } | string {
  const layer = twinsIn(d, g);
  if (layer.some((t) => !onBodyList(d, t) || !!t.mountedTurretId)) return 'a layer off the body keeps its guns (a body layer\'s, an auto turret\'s)';
  const ms = withDecs(piecesOf(d.turrets), slicesOf(layer) ?? (SMALL_FIX.R1257 !== 0 ? laidOrLines(layer) : linesOf(layer)), new Set(layer), plateIdsOf(d));
  return typeof ms === 'string' ? ms : { layer, ms };
}
function unitOf(donor: PackData, D: PackPiece): Mount | string {
  if (!fires(D) || D.mountedTurretId || !onBodyList(donor, D)) return 'the donor\'s gun is no gun of its body alone';
  const layer = twinsIn(donor, D, false).filter((t) => onBodyList(donor, t) && !t.mountedTurretId);
  const sl = slicesOf(layer);
  let unit: Mount;
  if (sl) unit = sl.find((m) => m.guns.indexOf(D) >= 0) as Mount;
  else {
    const ax = meanAngle(layer.map((t) => num(t.angle)), 1);
    if (ax !== null && layer.every((t) => angleGap(num(t.angle), ax) < UNIT_SPREAD)) unit = mountOn(layer, ax);
    else unit = linesOf(layer).find((m) => m.guns.indexOf(D) >= 0) as Mount;
  }
  const ms = withDecs(piecesOf(donor.turrets), [unit], new Set(layer), plateIdsOf(donor));
  return typeof ms === 'string' ? ms : ms[0];
}
const FAN_SPREAD = Math.PI / 12;
const FAN_SAME = 0.15;
const isFan = (m: Mount): boolean => m.guns.some((a) => m.guns.some((b) => angleGap(num(a.angle), num(b.angle)) > FAN_SPREAD));
function lineUnitOf(donor: PackData, D: PackPiece): Mount | string {
  const layer = twinsIn(donor, D, false).filter((t) => onBodyList(donor, t) && !t.mountedTurretId);
  const unit = linesOf(layer).find((m) => m.guns.indexOf(D) >= 0);
  if (!unit) return 'the donor\'s gun is on no line of its layer';
  const ms = withDecs(piecesOf(donor.turrets), [unit], new Set(layer), plateIdsOf(donor));
  return typeof ms === 'string' ? ms : ms[0];
}
export function layerLookOf(d: PackData, id: string): LayerLook | null {
  const g = piecesOf(d.turrets).find((t) => t.id === id);
  if (!g || !fires(g)) return null;
  const lm = layerMounts(d, g);
  if (typeof lm === 'string') return null;
  const m = lm.ms.find((x) => x.guns.indexOf(g) >= 0);
  return m ? lookOf(m) : null;
}
export function layerUnitLookOf(donor: PackData, id: string): LayerLook | null {
  const D = piecesOf(donor.turrets).find((t) => t.id === id);
  const u = D ? unitOf(donor, D) : 'none';
  return typeof u === 'string' ? null : lookOf(u);
}
export function layerStackOf(donor: PackData, id: string): string[] {
  const list = piecesOf(donor.turrets);
  const D = list.find((t) => t.id === id);
  if (!D) return [];
  return list.filter((t) => t !== D && fires(t) && t.turretType !== 'auto' && !t.mountedTurretId && sameLine(t, D)).map((t) => t.id);
}
export function layerUnitGunIdsOf(donor: PackData, id: string): string[] | null {
  const D = piecesOf(donor.turrets).find((t) => t.id === id);
  const u = D ? unitOf(donor, D) : 'none';
  return typeof u === 'string' ? null : u.guns.map((t) => t.id);
}
export function layerMountIdsOf(d: PackData, id: string): string[][] | null {
  const g = piecesOf(d.turrets).find((t) => t.id === id);
  if (!g || !fires(g)) return null;
  const lm = layerMounts(d, g);
  return typeof lm === 'string' ? null : lm.ms.map((m) => m.guns.concat(m.decs).map((t) => t.id));
}
export function layerRoundKey(d: PackData, id: string): string {
  const g = piecesOf(d.turrets).find((t) => t.id === id);
  return g ? kindKey(g, false) : '';
}
export const DRONER_KINDS: ReadonlySet<RoundGun['kind']> = new Set<RoundGun['kind']>(['drone', 'minion', 'swarm']);
function layerFamilyWhy(d: PackData, g: PackPiece, donor: PackData, D: PackPiece, cross = false): string | null {
  const rg = roundGunOf(d, g), rd = roundGunOf(donor, D);
  const kindsOk = rd.kind === rg.kind || (cross && DRONER_KINDS.has(rg.kind) && DRONER_KINDS.has(rd.kind));
  if (rg.kind === 'other' || !kindsOk) return 'a ' + rg.kind + ' layer takes no ' + rd.kind + ' gun';
  if (rg.block && !rd.block) return 'a block takes only set square traps';
  if (isNecro(g) !== isNecro(D) || (rg.shapeSides !== null) !== (rd.shapeSides !== null)) return 'shape rounds only from shape rounds';
  if (comesBack(g) !== comesBack(D)) return 'a boomerang only from a boomerang';
  if (rg.carried !== null && rd.carried === null) return 'rounds with a turret never take rounds without';
  if (g.healer === true || D.healer === true) return 'a healing gun keeps its kind';
  return null;
}
export function layerFamilyOf(d: PackData, id: string): string | null {
  const g = piecesOf(d.turrets).find((t) => t.id === id);
  if (!g || !fires(g) || typeof layerMounts(d, g) === 'string') return null;
  const rg = roundGunOf(d, g);
  const fam = [rg.kind, rg.block ? 1 : 0, isNecro(g) ? 1 : 0, rg.shapeSides !== null ? 1 : 0, comesBack(g) ? 1 : 0, rg.carried !== null ? 1 : 0, g.healer === true ? 1 : 0].join('|');
  return SMALL_FIX.R1187OS !== 0 ? fam + '|' + num(g.angle) : fam;
}
export function layerGunOf(d: PackData, id: string, donor: PackData, cross = false): string | null {
  if (cross) { const own = layerGunOf(d, id, donor); if (own !== null) return own; }
  const g = piecesOf(d.turrets).find((t) => t.id === id);
  if (!g) return null;
  const list = piecesOf(donor.turrets);
  const main = list.find((t) => t.id === donor.primaryTurretId);
  const mu = SMALL_FIX.R1187S !== 0 && main && fires(main) && layerFamilyWhy(d, g, donor, main, cross) === null ? unitOf(donor, main) : null;
  if (main && mu !== null && typeof mu !== 'string') return main.id;
  if (main && typeof mu === 'string') {
    const again = (t: PackPiece): boolean => t !== main && fires(t) && layerKind(donor, t) === layerKind(donor, main) && nearSame(num(t.width), num(main.width))
      && nearSame(num(t.length), num(main.length)) && nearSame(num(t.aspect) || 1, num(main.aspect) || 1);
    for (const D of list) if (again(D) && layerFamilyWhy(d, g, donor, D, cross) === null && typeof unitOf(donor, D) !== 'string') return D.id;
    return null;
  }
  for (const D of main ? [main].concat(list.filter((t) => t !== main)) : list) {
    if (SMALL_FIX.R1187OS !== 0 && D !== main && angleGap(num(D.angle), num(g.angle)) > Math.PI / 2) continue;
    if (fires(D) && layerFamilyWhy(d, g, donor, D, cross) === null && typeof unitOf(donor, D) !== 'string') return D.id;
  }
  return null;
}
function geoNear(A: GeoPart, B: GeoPart): boolean {
  if (SMALL_FIX.G1456 !== 0) {
    const ax = A.auto ? A.x : A.x + (A.ux * A.len) / 2, ay = A.auto ? A.y : A.y + (A.uy * A.len) / 2, ar = A.auto ? A.r : Math.hypot(A.len / 2, Math.max(A.hb, A.ht));
    const bx = B.auto ? B.x : B.x + (B.ux * B.len) / 2, by = B.auto ? B.y : B.y + (B.uy * B.len) / 2, br = B.auto ? B.r : Math.hypot(B.len / 2, Math.max(B.hb, B.ht));
    return Math.hypot(ax - bx, ay - by) <= ar + br + 1e-9;
  }
  const ca = A.auto ? [A.x, A.y, A.r] : [A.x + (A.ux * A.len) / 2, A.y + (A.uy * A.len) / 2, Math.hypot(A.len / 2, Math.max(A.hb, A.ht))];
  const cb = B.auto ? [B.x, B.y, B.r] : [B.x + (B.ux * B.len) / 2, B.y + (B.uy * B.len) / 2, Math.hypot(B.len / 2, Math.max(B.hb, B.ht))];
  return Math.hypot(ca[0] - cb[0], ca[1] - cb[1]) <= ca[2] + cb[2] + 1e-9;
}
function geoShown(PA: number[][], PB: number[][], under: boolean, body: number[][], inR: number): number {
  const both = geoClip(PA, PB);
  if (both.length < 3) return 0;
  const a = Math.abs(geoArea(both));
  if (!(a > 1e-9)) return 0;
  if (!under) return a;
  if (both.every((v) => v[0] * v[0] + v[1] * v[1] <= inR * inR)) return 0;
  const hid = geoClip(both, body);
  return Math.max(0, a - (hid.length >= 3 ? Math.abs(geoArea(hid)) : 0));
}
const geoBox = (P: number[][]): number[] => { const b = [Infinity, Infinity, -Infinity, -Infinity]; for (const v of P) { b[0] = Math.min(b[0], v[0]); b[1] = Math.min(b[1], v[1]); b[2] = Math.max(b[2], v[0]); b[3] = Math.max(b[3], v[1]); } return b; };
const MOUNT_MARK = '\u0001';
const CUT_LEAVES = 0.05;
export interface MainYard { bps: number; dmg: number; }
export function takeLayerGunWhy(d: PackData, gunId: string, donor: PackData, donorGunId: string, tag: string, asSwap = false, noFewer = false, cross = false, main: MainYard | null = null): RoundResult {
  const out = clone(d);
  const list = piecesOf(out.turrets);
  const g = list.find((t) => t.id === gunId);
  if (!g || !fires(g)) return no('no gun ' + gunId + ' on the body');
  const lm = layerMounts(out, g);
  if (typeof lm === 'string') return no(lm);
  const { layer, ms } = lm;
  const D = piecesOf(donor.turrets).find((t) => t.id === donorGunId);
  if (!D) return no('no gun ' + donorGunId + ' on the donor');
  const fam = asSwap ? null : layerFamilyWhy(out, g, donor, D, cross);
  if (fam) return no(fam);
  const dm0 = unitOf(donor, D);
  if (typeof dm0 === 'string') return no(dm0);
  let dm: Mount = dm0;
  if (layer.some((t) => t.healer === true) || dm.guns.some((t) => t.healer === true)) return no('a healing gun keeps its kind');
  const mountOf = new Map<string, number>();
  ms.forEach((m, i) => { for (const t of m.guns.concat(m.decs)) mountOf.set(t.id, i); });
  for (const t of list) if (!mountOf.has(t.id) && typeof t.mountedTurretId === 'string' && mountOf.has(t.mountedTurretId)) return no('a part is drawn on its gun');
  let unitSet = new Set<PackPiece>(dm.guns.concat(dm.decs));
  let dParts = piecesOf(donor.turrets).filter((t) => unitSet.has(t));
  const aboveOf = (m: Mount, p: PackPiece): boolean => ((p.aboveTankBody === true) === (D.aboveTankBody === true) ? m.guns[0].aboveTankBody === true : p.aboveTankBody === true);
  const sameLen = SMALL_FIX.R1187LY !== 0 ? new Set(twinsIn(out, g, false)) : null;
  const rootsDiffer = sameLen !== null && layer.some((t) => !sameLen.has(t));
  const startOf = (xs: readonly PackPiece[], a: number): number => xs.reduce((s, t) => Math.min(s, alongOf(t, a)), Infinity);
  const nearest = rootsDiffer ? Math.min(...ms.map((m) => startOf(m.guns, m.ang))) : 0;
  const rootStretch = (m: Mount): [number, number, number] | null => {
    if (!rootsDiffer) return null;
    const own = startOf(m.guns, m.ang);
    if (!(own > nearest + 0.02)) return null;
    const d0 = startOf(dm.guns, dm.ang), tip = lookOf(dm).reach, r = Math.max(d0, own);
    if (!(tip - d0 > 1e-6) || !(r > d0 + 1e-9)) return null;
    const f = (tip - r) / (tip - d0);
    return f > 0.25 ? [r, d0, f] : null;
  };
  const cutAt = (p: PackPiece, r: number): [number, number] => {
    const s = alongOf(p, dm.ang);
    if (p.id === '') return [Math.max(s, r), 0];
    const co = Math.cos(num(p.angle) - dm.ang);
    return s < r - 1e-9 && p.turretType !== 'auto' && co > 0.5 && s + lenOf(p) * co > r + CUT_LEAVES ? [r, (r - s) / co] : [s, 0];
  };
  const tuckGrow = (c: PackPiece, p: PackPiece, m: Mount, mv: readonly number[], k: number): void => {
    const st = rootStretch(m);
    if (!st) return;
    if (SMALL_FIX.R1338B !== 0) {
      const a = {} as PackPiece;
      placeInto(a, even ? axisAt(D) : D, m, k);
      const vx = Math.cos(m.ang), vy = Math.sin(m.ang), aS = num(a.xOffset) * vx + num(a.yOffset) * vy;
      const gain = aS > 1e-9 ? -(mv[0] * vx + mv[1] * vy) * (1 - alongOf(D, dm.ang) / aS) : 0;
      if (!(gain > 1e-9)) return;
      placeInto(c, p, m, k, gain);
      c.xOffset = num(c.xOffset) + mv[0];
      c.yOffset = num(c.yOffset) + mv[1];
      return;
    }
    const ux = Math.cos(m.ang), uy = Math.sin(m.ang), aD = alongOf(D, dm.ang), aS = st[0] + (aD - st[1]) * st[2];
    if (!(aS > 1e-9)) return;
    const took = -(mv[0] * ux + mv[1] * uy) / aS;
    if (!(took > 1e-9)) return;
    const tip = lookOf(dm).reach, s1 = st[0] - took * aS, tB = tip - took * aS, tF = tip - took * aD;
    if (!(tB - s1 > 1e-9) || !(tF > tB)) return;
    const gr = (tF - s1) / (tB - s1), push = ((num(c.xOffset) * ux + num(c.yOffset) * uy) - s1) * (gr - 1);
    c.xOffset = num(c.xOffset) + push * ux;
    c.yOffset = num(c.yOffset) + push * uy;
    if (c.turretType !== 'auto') c.length = mapVal(lenOf(c) * gr, 0.02, 21, 1, 100);
  };
  const barrelRoot = (p: PackPiece): PackPiece | null => {
    const a = num(p.angle);
    if (p.turretType === 'auto' || Math.abs(Math.sin(a - dm.ang)) < 1e-3) return null;
    let root: PackPiece = p;
    for (const q of dParts) {
      if (q === p || q.turretType === 'auto' || angleGap(num(q.angle), a) > 1e-3 || Math.abs(acrossOf(q, a) - acrossOf(p, a)) > 1e-3) continue;
      if (alongOf(q, a) < alongOf(root, a) - 1e-9) root = q;
    }
    return root === p ? null : root;
  };
  let straight = false;
  const placeInto = (c: PackPiece, p: PackPiece, m: Mount, k: number, gain = 0): void => {
    const st = rootStretch(m), cut = st && SMALL_FIX.R1338B !== 0 ? cutAt(p, st[0] - gain) : null;
    let along = cut ? cut[0] + gain : st ? st[0] + (alongOf(p, dm.ang) - st[1]) * st[2] : alongOf(p, dm.ang), across = m.across + (acrossOf(p, dm.ang) - dm.across) * k;
    const br = straight && k !== 1 ? barrelRoot(p) : null;
    if (br) {
      const a = num(p.angle), far = (alongOf(p, a) - alongOf(br, a)) * (st && !cut ? st[2] : 1);
      if (!cut) along = (st ? st[0] + (alongOf(br, dm.ang) - st[1]) * st[2] : alongOf(br, dm.ang)) + far * Math.cos(a - dm.ang);
      across = m.across + (acrossOf(br, dm.ang) - dm.across) * k + far * Math.sin(a - dm.ang);
    }
    if (cut) across += cut[1] * Math.sin(num(p.angle) - dm.ang);
    if (st && p.turretType !== 'auto') c.length = mapVal(cut ? lenOf(p) - cut[1] : lenOf(p) * st[2], 0.02, 21, 1, 100);
    c.xOffset = along * Math.cos(m.ang) - across * Math.sin(m.ang);
    c.yOffset = along * Math.sin(m.ang) + across * Math.cos(m.ang);
    c.angle = m.ang + (num(p.angle) - dm.ang);
    c.width = num(p.width) * k;
    if (p.turretType === 'auto') c.autoCircleSize = (typeof p.autoCircleSize === 'number' ? p.autoCircleSize : 25) * k;
    c.aboveTankBody = aboveOf(m, p);
    const tw = even && !unitIsOwnMirror() ? mirrorMountOf(m) : null;
    if (tw !== null) { placeInto(c, p, tw, k, gain); c.yOffset = -num(c.yOffset); c.angle = -num(c.angle); c.aboveTankBody = aboveOf(m, p); }
  };
  let even = SMALL_FIX.R1187EV !== 0 && !asSwap;
  let ownFor: Mount | null = null, own = false;
  const unitIsOwnMirror = (): boolean => {
    if (ownFor === dm) return own;
    ownFor = dm;
    const r = (p: PackPiece): number[] => [alongOf(p, dm.ang), acrossOf(p, dm.ang) - dm.across, num(p.angle) - dm.ang, num(p.width), lenOf(p), num(p.aspect) || 1];
    own = dParts.every((p) => { const a = r(p); return dParts.some((q) => { const b = r(q); return q.turretType === p.turretType && Math.abs(b[0] - a[0]) < 1e-4 && Math.abs(b[1] + a[1]) < 1e-4 && angleGap(b[2], -a[2]) < 1e-4 && Math.abs(b[3] - a[3]) < 1e-4 && Math.abs(b[4] - a[4]) < 1e-4 && Math.abs(b[5] - a[5]) < 1e-4; }); });
    return own;
  };
  const mirrorMountOf = (m: Mount): Mount | null => {
    if (angleGap(m.ang, -m.ang) < LINE_ANGLE && Math.abs(m.across) < EVEN_ACROSS) return null;
    const i = ms.indexOf(m);
    for (let j = 0; j < i; j++) if (angleGap(ms[j].ang, -m.ang) < LINE_ANGLE && Math.abs(ms[j].across + m.across) < EVEN_ACROSS) return ms[j];
    return null;
  };
  const axisAt = (p: PackPiece): PackPiece => {
    const al = alongOf(p, dm.ang);
    return { id: '', xOffset: al * Math.cos(dm.ang) - dm.across * Math.sin(dm.ang), yOffset: al * Math.sin(dm.ang) + dm.across * Math.cos(dm.ang), angle: dm.ang } as PackPiece;
  };
  const tSides = num(out.tankSides), dSides = num(donor.tankSides);
  const rootOf = (t: PackPiece, sides: number, dx: number, dy: number): number =>
    rootOutAt(num(t.xOffset) + dx, num(t.yOffset) + dy, num(t.angle), mapVal(num(t.width), 0, 50, 0, 1.92) / 2, sides);
  let tight = dParts.filter((p) => p.turretType !== 'auto' && num(p.width) > 0 && rootOf(p, dSides, 0, 0) <= ROOT_TOL);
  const shiftsAt = (k: number): number[][] | null | false => {
    if (!tight.length) return null;
    const anchors = ms.map((m) => { const a = {} as PackPiece; placeInto(a, even ? axisAt(D) : D, m, k); return [num(a.xOffset), num(a.yOffset)]; });
    const at: [PackPiece, number, number][] = [];
    ms.forEach((m, i) => { for (const p of tight) { const c = {} as PackPiece; placeInto(c, p, m, k); at.push([c, anchors[i][0], anchors[i][1]]); } });
    if (at.some(([c]) => rootOf(c, tSides, 0, 0) > ROOT_TOL && !inDrawnBody(num(c.xOffset), num(c.yOffset), tSides, 1.02))) return false;
    const f = tuckIn((sh) => Math.max(...at.map(([c, ax, ay]) => rootOf(c, tSides, (sh - 1) * ax, (sh - 1) * ay))), TUCK_LEAST);
    if (!(f > 0)) return false;
    return f < 1 ? anchors.map(([ax, ay]) => [(f - 1) * ax, (f - 1) * ay]) : null;
  };
  const body = geoBodyPoly(tSides);
  let inR = Infinity;
  for (let e = 0; e < body.length; e++) { const p = body[e], q = body[(e + 1) % body.length], ex = q[0] - p[0], ey = q[1] - p[1]; inR = Math.min(inR, Math.abs(p[0] * ey - p[1] * ex) / Math.max(1e-12, Math.hypot(ex, ey))); }
  const outline = new Map<GeoPart, [number[][], number[]]>();
  const polyOf = (A: GeoPart): [number[][], number[]] => { let p = outline.get(A); if (!p) { const P = geoPoly(A, 1); p = [P, geoBox(P)]; outline.set(A, p); } return p; };
  const shown = (A: GeoPart, B: GeoPart): number => {
    const [PA, ba] = polyOf(A), [PB, bb] = polyOf(B);
    if (ba[0] > bb[2] || bb[0] > ba[2] || ba[1] > bb[3] || bb[1] > ba[3]) return 0;
    return geoShown(PA, PB, A.under || B.under, body, inR * 0.999);
  };
  const before = geoParts(out);
  const was = new Map<string, number>();
  const addTo = (M: Map<string, number>, key: string, v: number): number => { const t = (M.get(key) ?? 0) + v; M.set(key, t); return t; };
  for (const A of before) {
    const i = mountOf.get(A.id);
    if (i === undefined) continue;
    for (const B of before) {
      const j = mountOf.get(B.id);
      if (A === B || j === i || (j !== undefined && j < i) || !geoNear(A, B)) continue;
      const v = shown(A, B);
      if (v > 1e-9) addTo(was, j === undefined ? 'k' + i + '|' + B.id : 'c' + i + '|' + j, v);
    }
  }
  const room = (key: string): number => { const w = was.get(key) ?? 0; return Math.max(w * TOUCH_GROW, w + TOUCH_EPS); };
  const keepParts = before.filter((p) => !mountOf.has(p.id));
  const fitsAt = (k: number): boolean => {
    const sh = shiftsAt(k);
    if (sh === false) return false;
    const shapes: PackPiece[] = [];
    ms.forEach((m, i) => { for (const p of dParts) { const c = { id: MOUNT_MARK + i + MOUNT_MARK + p.id, turretType: p.turretType, length: p.length, aspect: p.aspect } as PackPiece; placeInto(c, p, m, k); if (sh) { c.xOffset = num(c.xOffset) + sh[i][0]; c.yOffset = num(c.yOffset) + sh[i][1]; tuckGrow(c, p, m, sh[i], k); } shapes.push(c); } });
    const np = geoParts({ ...out, turrets: shapes } as PackData);
    const mountIx = (A: GeoPart): number => Number(A.id.split(MOUNT_MARK)[1]);
    const now = new Map<string, number>();
    for (let a = 0; a < np.length; a++) {
      const A = np[a], i = mountIx(A);
      for (const B of keepParts) {
        if (!geoNear(A, B)) continue;
        const v = shown(A, B), key = 'k' + i + '|' + B.id;
        if (v > 1e-9 && addTo(now, key, v) > room(key)) return false;
      }
      for (let b = a + 1; b < np.length; b++) {
        const B = np[b], j = mountIx(B);
        if (j === i || !geoNear(A, B)) continue;
        const v = shown(A, B), key = 'c' + Math.min(i, j) + '|' + Math.max(i, j);
        if (v > 1e-9 && addTo(now, key, v) > room(key)) return false;
      }
    }
    return true;
  };
  const fitK = (less = 1): number | null => {
    const kMin = Math.min(1, lookOf(ms[0]).wide / Math.max(1e-9, lookOf(dm).wide)) * less;
    if (fitsAt(1)) return 1;
    if (!(kMin < 1) || !fitsAt(kMin)) return null;
    let lo = kMin, hi = 1;
    for (let n = 0; n < LAYER_FIT_STEPS; n++) { const mid = (lo + hi) / 2; if (fitsAt(mid)) lo = mid; else hi = mid; }
    return lo;
  };
  const fitStraight = (): number | null => {
    if (SMALL_FIX.G1490 === 0 || !dParts.some((p) => barrelRoot(p) !== null)) return null;
    const was = even;
    const fitAt = (so: boolean, less: number): number | null => {
      straight = so; even = was;
      let r = fitK(less);
      if (r === null && even) { even = false; r = fitK(less); }
      return r;
    };
    let r = fitAt(true, 1);
    if (r === null && fitAt(false, 1) !== null) r = fitAt(true, BARREL_NARROW);
    if (r === null) { straight = false; even = was; }
    return r;
  };
  let kFit = fitStraight() ?? fitK();
  if (kFit === null && even) { even = false; kFit = fitK(); }
  if (SMALL_FIX.R1187J !== 0 && !asSwap && kFit !== null && kFit < 1 && isFan(dm)) {
    const one = lineUnitOf(donor, D);
    if (typeof one === 'string') return no(one);
    const a = lookOf(one), b = lookOf(ms[0]);
    const near = (x: number, y: number): boolean => x > 0 && y > 0 && Math.abs(Math.log(x / y)) <= Math.log(1 + FAN_SAME);
    if (a.count === b.count && near(a.wide, b.wide) && near(a.reach, b.reach) && kindKey(D, false) === kindKey(g, false)) return no('the one turret of its fan is the turret it has');
    dm = one;
    unitSet = new Set<PackPiece>(dm.guns.concat(dm.decs));
    dParts = piecesOf(donor.turrets).filter((t) => unitSet.has(t));
    tight = dParts.filter((p) => p.turretType !== 'auto' && num(p.width) > 0 && rootOf(p, dSides, 0, 0) <= ROOT_TOL);
    straight = false;
    kFit = fitStraight() ?? fitK();
  }
  if (kFit === null && even) { even = false; kFit = fitK(); }
  if (kFit === null) return no('no room for its turret on the tank');
  const k = kFit;
  const shift = shiftsAt(k) || null;
  const slips = SMALL_FIX.G1490 !== 0 && !straight && k !== 1 && dParts.some((p) => {
    const br = barrelRoot(p), a = num(p.angle);
    return br !== null && Math.abs((alongOf(p, a) - alongOf(br, a)) * Math.sin(a - dm.ang)) * (1 - k) > BARREL_SLIP * k * mapVal(num(p.width), 0, 50, 0, 1.92) / 2;
  });
  const used = new Set<string>();
  pieceIdsInto(out, used);
  const capOf = (O: PackPiece, p: PackPiece): number => {
    if (SMALL_FIX.R1374 !== 0 && !asSwap && limitOf(donor, p) >= 0) return limitOf(donor, p);
    const kindCap = num(ptOf(p)?.maxAlive);
    if (kindCap > 0 || !livesOn(p)) return kindCap;
    const own = num(ptOf(O)?.maxAlive);
    if (own > 0) return own;
    if (poolGun(p) && (partMostOf(O) > 0 || (!apartGun(O) && tankCapOf(out) > 0))) return 0;
    const dc = spawnCapOf(donor, p);
    return dc > 0 ? dc : -1;
  };
  const per = (a: number, b: number): number => (a > 0 && b > 0 ? a / b : 1);
  const shotsOf = (xs: readonly PackPiece[]): number => xs.reduce((s, t) => s + Math.max(0, num(t.bps)), 0);
  const unitShots = shotsOf(dm.guns);
  const fireOf = (xs: readonly PackPiece[]): number => xs.reduce((s, t) => s + (fires(t) ? Math.abs(num(t.bulletDamage)) * Math.max(0, num(t.bps)) : 0), 0);
  const keepMain = SMALL_FIX.R1271 !== 0 && main !== null && !asSwap && main.bps > 0 && main.dmg > 0 && !dParts.some((p) => fires(p) && livesOn(p)) && !layer.some(livesOn);
  const keepLive = SMALL_FIX.R1271 !== 0 && main !== null && !asSwap && !keepMain;
  const sprayMain = keepMain && main !== null && unitShots / main.bps >= Math.abs(num(D.bulletDamage)) / main.dmg
    && !(SMALL_FIX.R1339D !== 0 && num(D.bps) / main.bps < Math.abs(num(D.bulletDamage)) / main.dmg);
  const unitFire = fireOf(dm.guns);
  const made: PackPiece[][] = [];
  for (const [mi, m] of ms.entries()) {
    const O = m.guns[0];
    const strength: [string, number][] = [['bulletDamage', per(num(O.bulletDamage), num(D.bulletDamage))], ['bulletPenetration', per(num(O.bulletPenetration), num(D.bulletPenetration))],
      ['bulletHealthBase', per(num(O.bulletHealthBase), num(D.bulletHealthBase))]];
    const mountShots = shotsOf(m.guns);
    const often = mountShots > 0 && unitShots > 0 ? mountShots / unitShots : per(num(O.bps), num(D.bps));
    let mk: [number, number, number, number] | null = null;
    if (keepMain && unitFire > 0) {
      const kp = Math.max(1, per(num(O.bulletPenetration), num(D.bulletPenetration))), kh = Math.max(1, per(num(O.bulletHealthBase), num(D.bulletHealthBase)));
      const q = Math.max(1, fireOf(m.guns) / unitFire);
      mk = sprayMain ? [q, 1, kp, kh] : [1, q, kp, kh];
    } else if (keepLive) {
      mk = [Math.max(1, often), Math.max(1, per(num(O.bulletDamage), num(D.bulletDamage))), Math.max(1, per(num(O.bulletPenetration), num(D.bulletPenetration))), Math.max(1, per(num(O.bulletHealthBase), num(D.bulletHealthBase)))];
    }
    const own: Obj = ptOf(O) || {};
    const row: PackPiece[] = [];
    for (const p of dParts) {
      const c = clone(p);
      placeInto(c, p, m, k);
      if (shift) { c.xOffset = num(c.xOffset) + shift[mi][0]; c.yOffset = num(c.yOffset) + shift[mi][1]; tuckGrow(c, p, m, shift[mi], k); }
      c.renderLayer = num(O.renderLayer) + (num(p.renderLayer) - num(D.renderLayer));
      if (SMALL_FIX.G1496 !== 0 && (c as Obj).independent === true && m.guns.some((u) => (u as Obj).manualControl === true)) (c as Obj).manualControl = true;
      if (dummyGun(p)) { c.turretType = 'decorative'; c.bps = 0; }
      if (fires(p) && asSwap) {
        if (typeof c.bps === 'number' && Number.isFinite(c.bps) && unitShots > 0) c.bps = c.bps * num(D.bps) / unitShots;
        c.delay = num(O.delay) + (num(p.delay) - num(D.delay));
        const keep = num(ptOf(O)?.maxAlive);
        if (keep > 0 && livesOn(p)) {
          const np: Obj = isObj(c.projectileType) ? (c.projectileType as Obj) : {};
          np.maxAlive = Math.max(1, Math.round(keep / Math.max(1, dm.guns.filter((u) => fires(u) && livesOn(u)).length)));
          c.projectileType = np;
        }
      } else if (fires(p)) {
        if (mk !== null) {
          const k4 = mk, at = (f: string, r: number): void => { const v = (c as Obj)[f]; if (typeof v === 'number' && Number.isFinite(v)) (c as Obj)[f] = v * r; };
          at('bps', k4[0]); at('bulletDamage', k4[1]); at('bulletPenetration', k4[2]); at('bulletHealthBase', k4[3]);
        } else {
          for (const [f, r] of strength) { const v = (c as Obj)[f]; if (typeof v === 'number' && Number.isFinite(v)) (c as Obj)[f] = v * r; }
          if (typeof c.bps === 'number' && Number.isFinite(c.bps)) c.bps = c.bps * often;
        }
        if (SMALL_FIX.G1509 !== 0) c.delay = num(O.delay) + (num(p.delay) - num(D.delay));
        const cap = capOf(O, p);
        if (cap < 0) return no('a spawner nothing caps');
        const np: Obj = isObj(c.projectileType) ? (c.projectileType as Obj) : {};
        for (const key of OWN_COLOR) { if (key in own) np[key] = clone(own[key]); else delete np[key]; }
        np.maxAlive = cap;
        c.projectileType = np;
        if (apartGun(O) && poolGun(c)) { (c as Obj).partPool = (O as Obj).partPool; if (partMostOf(O) > 0) (c as Obj).partPoolMax = (O as Obj).partPoolMax; }
        c.projectileBehaviors = behaviorsWithGunControl(O.projectileBehaviors, p.projectileBehaviors);
      }
      row.push(c);
    }
    reId(row, tag, used);
    made.push(row);
  }
  const nl: PackPiece[] = [];
  for (const t of list) {
    const i = mountOf.get(t.id);
    if (i === undefined) nl.push(t);
    else if (t === ms[i].guns[0]) nl.push(...made[i]);
  }
  out.turrets = nl;
  if (typeof out.primaryTurretId === 'string' && mountOf.has(out.primaryTurretId)) out.primaryTurretId = made[mountOf.get(out.primaryTurretId) as number][dParts.indexOf(D)].id;
  const holes = gunPlacesOf(d).map((id) => (id === '' || (mountOf.has(id) && list.some((t) => t.id === id && dummyGun(t))) ? 1 : 0)), last = holes.lastIndexOf(0);
  if (holes.indexOf(1) >= 0) { const at = holes.flatMap((h, i) => (h === 1 && i < last ? [i] : [])); if (at.length) out.gunHoles = at; else delete out.gunHoles; }
  const fresh = ([] as PackPiece[]).concat(...made).filter(fires);
  if (!fresh.length) return no('the donor\'s turret fires nothing');
  if (SMALL_FIX.R1197 !== 0 && noFewer && !asSwap && fresh.length < layer.filter(fires).length) return no('its turret leaves the layer fewer guns');
  if (!asSwap && !fresh.some(livesOn) && !layer.some(livesOn)) {
    const fire = (xs: readonly PackPiece[]): number => xs.reduce((s, t) => s + Math.abs(num(t.bulletDamage)) * num(t.bps) * (num(t.bulletPenetration) || 1), 0);
    const s0 = shotsOf(layer), s1 = shotsOf(fresh);
    if (s1 > 0 && s1 < s0 && !(keepMain && !sprayMain)) for (const t of fresh) t.bps = num(t.bps) * s0 / s1;
    const f0 = fire(layer), f1 = fire(fresh);
    if (f1 > 0 && f1 < f0) for (const t of fresh) if (typeof t.bulletDamage === 'number') t.bulletDamage = t.bulletDamage * f0 / f1;
  }
  if (SMALL_FIX.R1251 !== 0 && !asSwap) {
    const push = (xs: readonly PackPiece[]): number => xs.reduce((s, t) => s + Math.abs(num(t.knockback)) * Math.max(0, num(t.bps)), 0);
    const most = Math.max(push(dm.guns), push(layer.filter(fires))), now = push(fresh);
    if (now > most && most > 0) for (const t of fresh) if (typeof t.knockback === 'number') t.knockback = t.knockback * most / now;
  }
  if (SMALL_FIX.R1374 !== 0 && !asSwap) leavesPool(out, fresh.filter((t) => onBodyList(out, t)));
  const tw = twinsIn(out, fresh[0]);
  if (tw.length !== fresh.length || fresh.some((t) => tw.indexOf(t) < 0)) return no('its turret would make more than one layer, or join another');
  const made1 = madeIfFits(out);
  if (slips && made1.data) _slipped.add(made1.data);
  return made1;
}
export function takeLayerGun(d: PackData, gunId: string, donor: PackData, donorGunId: string, tag: string): PackData | null {
  return takeLayerGunWhy(d, gunId, donor, donorGunId, tag).data;
}

const MIMIC_MARK = 'mimicOf';
function mimicDesignOf(t: PackPiece): Obj | null {
  const c = kindOf(t) === 'minion' ? designOf(t) : null;
  if (!c || MIMIC_MARK in c) return null;
  const ts = piecesOf(c.turrets);
  return ts.some((u) => u.turretType === 'auto') || !ts.some(fires) ? null : c;
}
export function mimicPlain(d: PackData, gunId: string): boolean {
  const g = gunsIn(d).find((t) => t.id === gunId);
  return !!g && twinsIn(d, g).every((t) => mimicDesignOf(t) !== null);
}
function mimicFactorOf(m: PackPiece): CarryStats {
  const B = CARRY_BASIC;
  const dmg = num(m.bulletDamage), sr = typeof m.shootResist === 'number' ? m.shootResist : 1;
  return {
    bps: ratio(num(m.bps), B.bps), speed: ratio(num(m.speed) / ROUND_SLIDER_PER_STAT, tankStat(B.speed)), dmg: ratio(dmg, B.dmg),
    hp: ratio(typeof m.bulletHealthBase === 'number' ? m.bulletHealthBase : dmg, B.hp), pen: ratio(num(m.bulletPenetration), B.pen),
    life: ratio(num(m.bulletLifetime), B.life), kb: ratio(num(m.knockback), B.kb), spread: ratio(num(m.spread), B.spread),
    shudder: ratio(typeof m.shudder === 'number' ? m.shudder : 0.1, B.shudder), sr: ratio(sr, B.sr),
    sd: ratio(typeof m.shootDensity === 'number' ? m.shootDensity : 1, B.sd), fr: ratio(typeof m.fightResist === 'number' ? m.fightResist : sr, B.fr),
  };
}
const carriesTurrets = (d: PackData): boolean => piecesOf(d.turrets).some((t) => t.turretType === 'auto') || gunsIn(d).some((t) => carriedOf(t) !== null);
export function mimicWhyNot(donor: PackData, carrierAutos: boolean): string | null {
  const guns = gunsIn(donor);
  if (!guns.some((u) => u.altFire !== true)) return 'nothing of it fires on the first button';
  if (piecesOf(donor.turrets).some((t) => typeof t.mountedTurretId === 'string' && t.mountedTurretId !== '')) return 'a piece mounted on another';
  for (const L of donor.bodyLayers || []) if ((L.turretIds || []).length > 0) return 'a piece on a body layer keeps its layer';
  for (const u of guns) {
    if (u.healer === true) return 'a healing gun stays on its tank';
    if (behOn(u, 'returnToOwner')) return 'a boomerang comes back to its tank';
    if (kindOf(u) === 'other') return 'its rounds are of no kind a minion fires';
    if (u.altFire !== true && livesOn(u) && !(spawnCapOf(donor, u) > 0)) return 'a spawner its tank caps nowhere';
  }
  if (carrierAutos && carriesTurrets(donor)) return 'turrets on the tank and on its rounds';
  return null;
}
export function mimicMinionsWhy(d: PackData, gunId: string, donor: PackData, tag: string, carrierAutos: boolean): RoundResult {
  const out = clone(d);
  const g = gunsIn(out).find((t) => t.id === gunId);
  if (!g) return no('no gun ' + gunId + ' fires in the design');
  if (!mimicPlain(out, gunId)) return no('its minions carry a turret, fire no gun of their own, or copy a tank already');
  const why = mimicWhyNot(donor, carrierAutos);
  if (why) return no(why);
  const twins = twinsIn(out, g);
  const alive = aliveOf(out, twins);
  const capOf = (u: PackPiece): number => (livesOn(u) || poolGun(u) || num(ptOf(u)?.maxAlive) > 0 ? spawnCapOf(donor, u) : 0);
  const used = new Set<string>();
  pieceIdsInto(out, used);
  for (const t of twins) {
    const c = mimicDesignOf(t) as Obj;
    const m = piecesOf(c.turrets).find(fires) as PackPiece;
    const own = { F: mimicFactorOf(m), waits: behOn(m, 'waitToCycle') };
    const life = lifeOf(t), dies = life < Infinity;
    let late = '';
    const copy = (u: PackPiece): PackPiece => {
      if (!fires(u)) return clone(u);
      if (u.altFire === true) { const q = clone(u); q.turretType = 'decorative'; q.altFire = false; return q; }
      const cap = capOf(u), ride = cap > 0 ? Math.max(1, Math.round(cap / alive)) : 0;
      const pool = cap > 0 && SMALL_FIX.R1187H !== 0 ? { key: tag + '|' + String(u.id), max: cap } : null;
      const q = carriedCopy(u, 'minion', ride, dies, pool, own);
      const pt = ptOf(q);
      if (pt && cap > 0 && !livesOn(q)) { pt.maxAlive = ride; if (pool !== null) { pt.ridePool = pool.key; pt.ridePoolMax = pool.max; } }
      q.autoFire = true;
      const waits = !(dies && livesOn(u)) && (own.waits || behOn(u, 'waitToCycle'));
      const first = ((waits ? 1 : 0) + num(u.delay)) / (num(u.bps) * own.F.bps);
      if (!(first < life) && late === '') late = 'it would fire first after ' + first.toFixed(1) + ' s, its minion lives ' + life.toFixed(1) + ' s';
      return q;
    };
    const list = piecesOf(donor.turrets).map((u) => {
      if (u.turretType !== 'auto') return copy(u);
      const q = clone(u);
      q.autoSubTurrets = piecesOf(u.autoSubTurrets).map(copy);
      return q;
    });
    if (late !== '') return no(late);
    reId(list, tag, used);
    c.turrets = list;
    c[MIMIC_MARK] = tag;
  }
  return madeIfFits(out);
}

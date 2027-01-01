import type { PackData, PackFile, PackLayer } from './packBuild';
import { SMALL_FIX } from '../smallFixSwitch';

const ORDER = SMALL_FIX.R1371 !== 0 ? 'MSLBGDA' : 'MSLBGD';
const WORD: Readonly<Record<string, string>> = { M: 'Mega', S: 'Spike', L: 'Landmine', B: 'Bonker', G: 'Banger', D: 'Drifter', A: 'Accelerator' };
export const RAMS: Readonly<Record<string, string>> = {
  MM: '7457f83027636e34', MS: '9b0318af9096f47a', ML: 'b9f05415012378d6', MB: 'cddee9d30530b802', MG: 'ebfbbe0ec7b2b0d4', MD: '83e004ad7985a176', SS: 'f30833d0d0a0f634',
  SL: '342e32be77ccfd8d', SB: '46ce13176960ab13', SG: 'ec79c87007c6fdc3', SD: '9f6791e5d798a8b0', LL: 'bd05c49b73d6dbf2', LB: '8c78b288067db9f4', LG: 'af0eef229e57365d',
  LD: '1ecce99e7e1fc5d2', BB: '2296f28ed808a35e', BG: 'a5b2cccd0c3e45a1', BD: '4aae305a2614a720', GG: '09d1b2de2d596ce8', GD: 'c9098073390a3291', DD: '71674d5dfc3d01ba',
  MA: '560371477d5d022b', SA: 'd38b8fd68536844a', LA: '4d3c2c7b3acf5214', BA: '6b52782a363200e1', GA: '7fc06e375d2f8c25', DA: '239c0236712fa226', AA: 'f4db3d4606765ebc',
};
const _two: Readonly<Record<string, string>> = Object.fromEntries(Object.entries(RAMS).map(([t, f]) => [f, t]));
export const traitsOf = (file: string): string => (Object.prototype.hasOwnProperty.call(_two, file) ? _two[file] : '');
const inOrder = (s: string): string => s.split('').sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b)).join('');
const FRONT = 'MDBGALS';
function homeOf(t: string): [string, string] | null {
  if (t === 'BBB' || t === 'GGG') return null;
  const x = t.startsWith('MM') ? 'M' : t[0] === t[1] ? t[2] : t[1] === t[2] ? t[0] : FRONT.split('').find((c) => t.indexOf(c) >= 0) as string;
  const i = t.indexOf(x);
  return [RAMS[t.slice(0, i) + t.slice(i + 1)], x];
}
export function traitHome(file: string, x: string): [string, string] | null {
  const two = traitsOf(file);
  return two === '' || x.length !== 1 || ORDER.indexOf(x) < 0 ? null : homeOf(inOrder(two + x));
}
export function traitFits(file: string, x: string): boolean {
  const h = traitHome(file, x);
  return h !== null && h[0] === file && h[1] === x;
}

export const TRIPLES: readonly string[] = [
  'SLB',
  'SLG',
  'SBD',
  'SGD',
  'LBD',
  'SLL',
  'LLG',
  'LLD',
  ...(SMALL_FIX.R1371 !== 0 ? [
    'SLA',
    'SBA',
    'SGA',
    'SDA',
    'LDA',
    'DAA',
  ] : []),
];
export function traitCards(file: string): [string, string][] {
  const two = traitsOf(file), out: [string, string][] = [];
  if (two !== '') for (const x of ORDER) { const t = inOrder(two + x); if (TRIPLES.indexOf(t) >= 0) out.push(homeOf(t) as [string, string]); }
  return out;
}
export const traitName = (x: string, name: string): string => (x === 'M' && name.startsWith('Mega-') ? 'Ultra-' + name.slice(5) : WORD[x] + ' ' + name);

export const HELD: Record<string, number> = SMALL_FIX.R1371 !== 0 ? { SGD: 0.98, SGA: 0.99 } : { SGD: 0.98 };

const PUSH_BASE = 1.6 / 6.85;
const SIZE_OF: Readonly<Record<string, string>> = { '-2': 'GG', '-1': 'LG', 0: 'LL', 1: 'LB', 2: 'BB' };
const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const middle = (v: number[]): number => v.sort((a, b) => a - b)[v.length >> 1];

export function traitBody(d: PackData, file: string, x: string, get: (id: string) => PackFile | null): boolean {
  const t = inOrder(traitsOf(file) + x), n = (c: string): number => t.split(c).length - 1;
  const ram = (two: string): PackData | null => get(RAMS[two])?.data ?? null;
  const pairs = [t[0] + t[1], t[0] + t[2], t[1] + t[2]].map(ram), thorn = ram('SS'), quick = ram('DD'), body = ram(SIZE_OF[n('B') - n('G')]), hides = n('L') > 0 ? ram(n('L') > 1 ? 'LL' : 'LB') : null;
  if (pairs.some((p) => p === null) || !thorn || !quick || !body || (n('L') > 0 && !hides)) return false;
  const mid = (k: string, none: number): number => middle(pairs.map((p) => (typeof (p as PackData)[k] === 'number' ? (p as PackData)[k] as number : none)));
  d.tankSize = body.tankSize;
  d.tankMovementSpeed = mid('tankMovementSpeed', 3);
  d.fovMultiplier = mid('fovMultiplier', 1);
  d.tankBodyDamage = num(n('S') > 0 ? thorn.tankBodyDamage : mid('tankBodyDamage', 3)) * (HELD[t] ?? 1);
  d.tankPushShare = n('D') > 0 ? quick.tankPushShare : mid('tankPushShare', PUSH_BASE);
  if (hides) d.invisible = structuredClone(hides.invisible); else delete d.invisible;
  d.bodyLayers = traitLook(t, (two) => ram(two)?.bodyLayers || []).map((L, i) => ({ ...structuredClone(L), id: 'x' + t + '__t' + i, label: 'Layer ' + 'ABCDEFGHIJKLMNOP'[i], renderOrder: i, turretIds: [], _currentAngle: 0 }));
  return true;
}
const plates = (Ls: readonly PackLayer[], by = 0, grow = 1, spin: number | null = null): PackLayer[] => Ls.map((L) => ({ ...L, initialAngle: num(L.initialAngle) + by, sizeRatio: (num(L.sizeRatio) || 1) * grow, ...(spin !== null ? { spinSpeed: spin } : {}) }));
const WEARS: Readonly<Record<string, string>> = { SBD: 'SD', LLB: 'LL', SBB: 'SB', SGG: 'SG', LBB: 'LB', LGG: 'LG', BBD: 'BD', GGD: 'GD', SBA: 'SA', LBA: 'LA', BDA: 'DA', BBA: 'BA', GGA: 'GA', BAA: 'AA', GAA: 'AA', LAA: 'AA', GDA: 'GD' };

export function traitLook(t: string, of: (two: string) => readonly PackLayer[]): PackLayer[] {
  const spin = num((of('LL')[1] || {}).spinSpeed), slow = num((of('LL')[0] || {}).spinSpeed), DEG = Math.PI / 180, as = (a: string, b: string): number => num(of(a)[0].sizeRatio) / num(of(b)[0].sizeRatio);
  const ring = [...of('SS').slice(4, 8), ...plates(of('SS').slice(4, 8), 15 * DEG)], squares = [of('SD')[0], of('SD')[4]];
  switch (t) {
    case 'SLD': return [...ring, ...plates([of('MD')[0]], 0, 1, spin)];
    case 'SLL': return [...plates(of('LL'), 0, as('MB', 'BB'), slow), ...plates(of('LL'), 18 * DEG, as('MB', 'BB'), spin)];
    case 'LLD': return [...of('BD'), ...plates(of('BD'), 30 * DEG, 1, spin), ...plates(of('BD'), 60 * DEG, 1, spin)];
    case 'LBD': return [...of('LB'), ...plates([of('MD')[0]], 0, 1, spin)];
    case 'SLB': return [...of('SB'), ...plates(of('SB'), 15 * DEG, 1, spin)];
    case 'SLG': return [...of('SG'), ...plates(of('SG'), 15 * DEG, 1, spin)];
    case 'SGD': return plates(squares, 0, as('MD', 'LD'));
    case 'LGD': return [...of('GD'), ...plates(of('GG'), 22.5 * DEG, 1, spin)];
    case 'LLG': { const five = plates(of('GG'), 0, 0.92).map((L) => ({ ...L, sides: 5 })); return [...five, ...plates(five, 36 * DEG, 1, spin)]; }
    case 'SBD': return squares;
    case 'SLA': return [...of('SA'), ...plates(of('SA'), 30 * DEG, 1, spin)];
    case 'SGA': return [...of('SA').slice(0, 2), ...of('GA')];
    case 'SDA': return [...plates(squares, 22.5 * DEG, as('MD', 'LD')), ...of('DA')];
    case 'LGA': return [...of('GA'), ...plates([of('GA')[0]], 30 * DEG, 1, spin)];
    case 'LDA': return [...of('DA'), ...plates([of('MD')[0]], 22.5 * DEG, 1, spin)];
    case 'SAA': return [...of('SA').slice(0, 2), ...of('AA')];
    case 'DAA': return [...of('AA'), ...plates([of('MD')[0]], 0, 1.1)];
    default:
  }
  const home = homeOf(t) as [string, string], own = of(WEARS[t] ?? traitsOf(home[0]));
  return home[1] === 'M' ? plates(own, 0, t.indexOf('G') >= 0 ? as('MG', 'LG') : t.indexOf('S') >= 0 ? as('MS', 'SB') : as('MB', 'BB')) : own.slice();
}

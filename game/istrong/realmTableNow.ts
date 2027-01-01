import { REALM_TABLE as WHOLE } from './realmTable.generated';
import type { RealmTableData } from './realmTable.generated';
import { SMALL_FIX } from '../smallFixSwitch';

const was = WHOLE.was;
export const OLD_TANKS = was ? was.tanks : WHOLE.tanks.length;
export const OLD_IDENTS = was ? was.idents : WHOLE.idents.length;
export const OLD_PARTS = was ? was.atoms : WHOLE.atoms.length;
export const oldPlays = (a: number): number => (was && a < OLD_PARTS ? was.plays[a] : Infinity);
export const OLD_PARKED: ReadonlySet<string> = new Set(was ? was.parked : []);

function before(t: RealmTableData): RealmTableData {
  const old = (shape: string): boolean => shape.split('|').every((x, k) => Number(x) < (k === 0 ? OLD_IDENTS : OLD_PARTS));
  return {
    kinds: t.kinds,
    idents: t.idents.slice(0, OLD_IDENTS).map((i) => [i[0], i[1], i[2], i[3].filter((n) => n < OLD_TANKS)] as const),
    tanks: t.tanks.slice(0, OLD_TANKS),
    atoms: t.atoms.slice(0, OLD_PARTS).map((a, n) => [a[0], a[1], a[2].filter((b) => b < OLD_PARTS), a[3], a[4], a[5], a[6].slice(0, was ? was.plays[n] : undefined), a[7], a[8], a[9], a[10], a[11]] as const),
    shapes: Object.fromEntries(Object.entries(t.shapes).filter(([, n]) => n < OLD_TANKS)),
    parked: t.parked.filter(old).concat(was ? was.parked : []).sort(),
  };
}
export const REALM_TABLE: RealmTableData = SMALL_FIX.R1371 === 0 && was ? before(WHOLE) : WHOLE;

interface Look { walls: number; ground: number; air: number; sky: number; wind: number; moon: number; cast: number }
export const LOOK3D: Look = {
  walls: 1,
  ground: 1,
  air: 1,
  sky: 1,
  wind: 1,
  moon: 1,
  cast: 1,
};
{
  const m = typeof location !== 'undefined' ? /[?&]look3d=([a-z0-9,]*)(?:&|$)/.exec(location.search) : null;
  if (m !== null) { const on = m[1].split(','); for (const k of Object.keys(LOOK3D) as (keyof Look)[]) if (k !== 'wind') LOOK3D[k] = on.includes(k) || m[1] === '1' ? 1 : 0; }
}
export const look = (piece: keyof Look, now: string, before = ''): string => (LOOK3D[piece] !== 0 ? now : before);

import type { PackData, PackPiece } from './packBuild';

export type TradeWay = 'fast' | 'hard' | 'far' | 'even';
export const TRADE = { up: 1.25, down: 0.9, other: 1.12, even: 1.06, far: 1.15, clear: 1.3 };
interface Gun { bps: number; dmg: number; speed: number }
const n0 = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
type Round = { maxAlive?: number; motionType?: string; statCalculatorType?: string; visual?: string };
const carriedBy = (t: PackPiece): PackPiece[] => { const p = (t as { projectileType?: { subTurrets?: PackPiece[]; customProjectileDesign?: { turrets?: PackPiece[] } | null } }).projectileType; return [...(p?.subTurrets || []), ...(p?.customProjectileDesign?.turrets || [])].flatMap((u) => (u ? [u, ...((u.turretType === 'auto' ? u.autoSubTurrets : null) || []) as PackPiece[]] : [])); };
const hunts = (p: Round): boolean => { const m = String(p.motionType || ''), k = String(p.statCalculatorType || p.visual || 'bullet'); return n0(p.maxAlive) > 0 || m === 'chase' || m === 'swarm' || k === 'swarm' || k === 'necro' || k === 'drone'; };
const roundOf = (t: PackPiece): Round => ((t as { projectileType?: unknown }).projectileType || {}) as Round;
const fires = (t: PackPiece | null | undefined): t is PackPiece => !!t && t.turretType === 'regular' && n0(t.bps) > 0 && n0(t.width) > 0 && t.healer !== true && n0(t.bulletDamage) > 0;

function frontOf(d: PackData | null): Gun | null {
  const g = (d?.turrets || []).filter((t) => { if (!fires(t)) return false; const a = Math.abs(((((n0((t as unknown as Record<string, unknown>).angle) * 180) / Math.PI) % 360) + 540) % 360 - 180); return a <= 20; });
  return g.length ? { bps: g.reduce((s, t) => s + n0(t.bps), 0), dmg: Math.max(...g.map((t) => n0(t.bulletDamage))), speed: Math.max(...g.map((t) => n0(t.speed))) } : null;
}
export function wayOf(donor: PackData | null, basic: PackData | null): TradeWay {
  const g = frontOf(donor), y = frontOf(basic);
  if (!g || !y) return 'even';
  const shots = g.bps / y.bps, hit = g.dmg / y.dmg;
  if (hit >= TRADE.clear && hit >= shots) return 'hard';
  if (shots >= TRADE.clear && shots > hit) return 'fast';
  return g.speed >= y.speed * TRADE.far ? 'far' : 'even';
}
export function realmTrade(key: string, d: PackData, fileOf: (id: string) => PackData | null, slowest: ReadonlyMap<string, number>): boolean {
  if (!key.startsWith('ir~')) return false;
  const steps = key.split('~').slice(2).map((s) => /^C(\d+)-(.+)$/.exec(s)).filter((m): m is RegExpExecArray => m !== null);
  if (!steps.length) return false;
  const basic = fileOf('basic'), y = frontOf(basic);
  if (!y) return false;
  let any = false;
  for (const t of d.turrets || []) {
    const p = roundOf(t);
    if (!fires(t) || hunts(p)) continue;
    const ids = carriedBy(t).map((u) => String(u.id));
    let m: RegExpExecArray | null = null;
    for (const s of steps) if (ids.some((id) => id.includes(`C${s[1]}${s[2]}`))) m = s;
    if (!m) continue;
    const way = wayOf(fileOf(m[2]), basic), T = TRADE, hard = n0(t.bulletDamage) / y.dmg > n0(t.bps) / y.bps;
    const b = way === 'fast' ? (hard ? T.other : T.up) : way === 'hard' ? (hard ? T.down : 1) : way === 'even' ? T.even : 1;
    const h = way === 'fast' ? (hard ? 1 : T.down) : way === 'hard' ? (hard ? T.up : T.other) : way === 'even' ? T.even : 1;
    t.bps = b < 1 ? Math.min(n0(t.bps), Math.max(slowest.get(String(p.statCalculatorType || p.visual || 'bullet')) ?? 0, n0(t.bps) * b)) : n0(t.bps) * b;
    t.bulletDamage = n0(t.bulletDamage) * h;
    if (way === 'far') t.speed = n0(t.speed) * T.far;
    any = true;
  }
  return any;
}

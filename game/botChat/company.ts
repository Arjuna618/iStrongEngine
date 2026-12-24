import type { EnemyTank } from '../../types';
import { hfHash } from '../humanFeel';
import type { BcFacts, BotChat } from './botChat';
import { sceneAt } from './mind/mind';
import { BC, BCS, DO } from './rules';

export interface Stay { id: string; guard: boolean; from: number; until: number; his: number; word: number; next: number; asked: number[]; quiet: boolean; fights: boolean }
export interface Company {
  stays: Stay[];
  afk: number; stood: boolean; moves: number; fightAt: number;
  guards: string[]; fought: string[];
}
export const newCompany = (): Company => ({ stays: [], afk: 0, stood: false, moves: 0, fightAt: -1e9, guards: [], fought: [] });

export interface Speaker {
  tells(e: EnemyTank, ti: number, have: number, facts: BcFacts | null, now: number, after: number): boolean;
  deed(e: EnemyTank, what: number, until: number): void;
  asks(e: EnemyTank, ti: number, now: number, own?: boolean): void;
  still(now: number): number;
  bot(id: string): EnemyTank | null;
  leader(e: EnemyTank): string;
}

export const QUESTIONS = ['hang.tank', 'hang.today', 'hang.goal', 'hang.mode', 'hang.leader', 'hang.weather', 'hang.pet', 'hang.music', 'hang.day', 'hang.boss', 'hang.shape'] as const;
const TELL = 'hang.tell';
const between = (lo: number, hi: number, e: EnemyTank, k: number, now: number): number => lo + (hi - lo) * hfHash(e.hf.seed, k, now | 0);

export const stayOf = (c: Company, id: string): Stay | undefined => c.stays.find((s) => s.id === id);

export function beginChat(c: Company, t: Speaker, e: EnemyTank, now: number, deed: boolean): void {
  const s = stayOf(c, e.id), until = now + between(BCS.CHAT_LO, BCS.CHAT_HI, e, 0x5a11, now);
  if (s !== undefined && s.guard) return;
  if (deed) t.deed(e, DO.HANG, until);
  if (s !== undefined) { s.until = Math.max(s.until, until); s.his = s.word = now; return; }
  c.stays.push({ id: e.id, guard: false, from: now, until, his: now, word: now, next: now + between(BCS.START_LO, BCS.START_HI, e, 0x5a12, now), asked: [], quiet: false, fights: false });
}
export function wordTo(c: Company, t: Speaker, e: EnemyTank, now: number): void {
  const s = stayOf(c, e.id);
  if (s === undefined || s.guard) return;
  s.his = s.word = now; s.quiet = false;
  s.next = now + between(BCS.NEXT_LO, BCS.NEXT_HI, e, 0x5a13, now);
  s.until = Math.min(s.from + BCS.CHAT_MOST, Math.max(s.until, now + BCS.CHAT_MORE));
  if (e.hf.bcHang !== 0) t.deed(e, DO.HANG, s.until);
}
export function hears(c: Company, now: number): void { for (const s of c.stays) if (!s.guard) { s.his = now; s.next = Math.max(s.next, now + BCS.NEXT_LO); } }
export function beginGuard(c: Company, t: Speaker, M: readonly EnemyTank[], now: number): void {
  c.afk = now; c.stood = false; c.moves = 0; c.guards = M.map((e) => e.id); c.fought = [];
  for (const e of M) {
    leave(c, e.id);
    t.deed(e, DO.GUARD, now + BCS.GUARD_FOR);
    c.stays.push({ id: e.id, guard: true, from: now, until: now + BCS.GUARD_FOR, his: now, word: now, next: 1e15, asked: [], quiet: false, fights: false });
  }
}
export function leave(c: Company, id: string): void { const i = c.stays.findIndex((s) => s.id === id); if (i >= 0) c.stays.splice(i, 1); }
export function free(c: Company, t: Speaker, e: EnemyTank): void { if (stayOf(c, e.id) !== undefined) { leave(c, e.id); t.deed(e, DO.FREE, 0); } }
export function endGuard(c: Company, t: Speaker): EnemyTank[] {
  const out: EnemyTank[] = [];
  c.afk = 0;
  for (const s of c.stays.slice()) if (s.guard) { const e = t.bot(s.id); if (e !== null) { out.push(e); free(c, t, e); } else leave(c, s.id); }
  return out;
}

export function companyStep(c: Company, t: Speaker, dir: BotChat, now: number): void {
  if (c.afk !== 0) guardStep(c, t, dir, now);
  for (let i = c.stays.length - 1; i >= 0; i--) {
    const s = c.stays[i], e = t.bot(s.id);
    if (e === null) { c.stays.splice(i, 1); continue; }
    if (!s.guard) chatStep(c, s, e, t, dir, now);
  }
}
function chatStep(c: Company, s: Stay, e: EnemyTank, t: Speaker, dir: BotChat, now: number): void {
  const pal = e.hf.bcPal === 1, st = e.aiState;
  if (!pal && e.hf.bcHang === 0) { leave(c, s.id); return; }
  if (st === 'fleeing') { if (!pal) t.tells(e, sceneAt('hang.danger'), 0, null, now, 0); free(c, t, e); if (pal) leave(c, s.id); return; }
  if (now >= s.until) { if (!pal) t.tells(e, sceneAt('hang.end'), 0, null, now, 0); free(c, t, e); if (pal) leave(c, s.id); return; }
  if (st === 'attacking' || dir.types(e.id)) { if (s.next < now + 1500) s.next = now + 1500; return; }
  if (now < s.next) return;
  s.next = now + between(BCS.NEXT_LO, BCS.NEXT_HI, e, 0x5a14, now);
  if (now - s.his > BCS.SILENT) {
    if (s.quiet) { s.until = now; return; }
    s.quiet = true;
    t.tells(e, sceneAt('hang.quiet'), 0, null, now, 0); s.word = now;
    return;
  }
  if (s.asked.length >= BCS.ASKS) return;
  const story = s.asked.length > 0 && s.asked.length % 3 === 2, top = t.leader(e);
  const L = story ? [TELL] : QUESTIONS.filter((q) => s.asked.indexOf(sceneAt(q)) < 0 && (q !== 'hang.leader' || top !== ''));
  if (L.length === 0) return;
  const id = L[Math.floor(hfHash(e.hf.seed, 0x5a15 + s.asked.length, now | 0) * L.length)], ti = sceneAt(id);
  s.asked.push(ti);
  if (!t.tells(e, ti, 0, top === '' ? null : { top }, now, 0)) return;
  s.word = now;
  if (!story) t.asks(e, ti, now, true);
}
export function unasked(c: Company, id: string, ti: number): void { const s = stayOf(c, id), i = s === undefined ? -1 : s.asked.lastIndexOf(ti); if (i >= 0) s!.asked.splice(i, 1); }
function guardStep(c: Company, t: Speaker, dir: BotChat, now: number): void {
  const G: { s: Stay; e: EnemyTank }[] = [];
  for (const s of c.stays) if (s.guard) { const e = t.bot(s.id); if (e !== null) G.push({ s, e }); }
  if (G.length === 0) { c.afk = 0; return; }
  const still = t.still(now);
  if (!c.stood) c.stood = still >= BCS.STILL || now - c.afk > BCS.AWAY;
  if (c.stood && still === 0) { if (c.moves === 0) c.moves = now; } else c.moves = 0;
  if (c.moves !== 0 && now - c.moves >= BCS.MOVES) {
    const e = G.find((g) => g.e.aiState !== 'fleeing')?.e;
    for (const x of endGuard(c, t)) dir.mute(x, now);
    if (e !== undefined) t.tells(e, sceneAt('afk.back'), 0, null, now, 0);
    return;
  }
  if (now - c.afk > BCS.GUARD_FOR) { endGuard(c, t); return; }
  for (const { s, e } of G) {
    if (e.hf.bcHang === 0) { leave(c, s.id); continue; }
    const on = e.aiState === 'attacking' && e.currentTargetType === 'enemy';
    if (on === s.fights) continue;
    s.fights = on;
    if (on && c.fought.indexOf(s.id) < 0) c.fought.push(s.id);
    if (now - c.fightAt < (on ? BCS.FIGHT_GAP : BC.REPLY) || dir.types(e.id)) continue;
    if (!on && s.word === s.from) continue;
    if (t.tells(e, sceneAt(on ? 'afk.guard' : 'afk.shot'), 0, null, now, 0)) { c.fightAt = now; s.word = on ? now : s.from; }
  }
}

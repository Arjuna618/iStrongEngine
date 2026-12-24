import type { EnemyTank } from '../../types';
import { hfHash } from '../humanFeel';
import { ASK, BC_PLAYER, WHY, type BcHost, type BotChat } from './botChat';
import { BC, BCP } from './rules';
import { sayName, SAY_NAME_MAX } from './sayName';
import { BC_TOPICS, caseBits, topicAt } from './topics';
import { SMALL_FIX } from '../smallFixSwitch';

export const BYE = { PEACE: 1, LEAVE: 2, FIGHT: 3, SIDE: 4, GONE: 5 } as const;
export const HIT = { HAND: 0, SELF: 1, BODY: 2, RING: 3 } as const;

export interface BpLook {
  hp: number;
  sees: boolean; hid: boolean;
  back: boolean; away: boolean;
  calm: boolean;
  spin: boolean;
  waits: boolean;
  keep: boolean;
  apart: boolean; side: string;
  hurtHim: number;
  big: number; rel: number;
  gap: number;
}

export interface BpNear {
  his: number; lead: boolean;
  boss: string; shape: string; dir: string;
  quiet: boolean;
}

export interface BpHost extends BcHost {
  _bpLook(e: EnemyTank, out: BpLook): void;
  _bpNear(e: EnemyTank, out: BpNear): void;
  _bpGone(): boolean;
  _bpMeant(e: EnemyTank, body: boolean): boolean;
  _bpBeside(e: EnemyTank): boolean;
  _bpRoom(e: EnemyTank, until: number): void;
  _bpDanger(e: EnemyTank): string;
  _bcKind(e: EnemyTank, id: string): number;
  _bpDir(id: string): string;
  _bpAvenge(e: EnemyTank): string;
  _bpEnd(e: EnemyTank, how: number): void;
}

export interface BpRider {
  name: string;
  g: number[]; lives: number;
  tank: string; xp: number; tier?: number; way?: readonly string[]; dread: boolean;
  mad: number; age: number;
  walk: number; after: number;
}

export interface BpFallen {
  id: string;
  name: string; full: string; seat: string;
  at: number;
  how: number; by: string; killer: string;
  paid: boolean; mad: boolean; own: boolean;
}

interface BpPal {
  since: number;
  spot: number;
  at: number; saw: boolean;
  mad: number; hitAt: number; told: number; toldAt: number; sorryAt: number;
  end: number; endAt: number;
  owes: number;
  apartAt: number;
  farAt: number; farNext: number; lostAt: number; askAt: number;
  gap: number; gapAt: number;
  stir: number;
  died: boolean;
  byeAt: number;
  help: string; helpUntil: number;
  hi: number; hiAt: number;
  tank: string; tankAt: number; long: number;
  hopAt: number;
}

const clamp = (x: number, a: number, b: number): number => (x < a ? a : x > b ? b : x);
const bitsOf = (ti: number, ...have: string[]): number => caseBits(BC_TOPICS[ti], have);
const LONG = [5, 10, 20, 30, 45, 60, 90, 120];
const T = {
  soft: topicAt('hit.soft'), annoyed: topicAt('hit.annoyed'), leave: topicAt('hit.leave'), fight: topicAt('hit.fight'), sorry: topicAt('sorry'), wait: topicAt('wait'), where: topicAt('where'),
  there: topicAt('there'), bye: topicAt('bye.leave'), spin: topicAt('no.spin'), died: topicAt('he.died'), back: topicAt('he.back'), kill: topicAt('kill.friend'), walk: topicAt('walk'),
  careful: topicAt('careful'), portal: topicAt('portal'), full: topicAt('seats.full'), me: topicAt('me.back'), side: topicAt('other.team'),
} as const;
const B = {
  soft: [0, bitsOf(T.soft, 'turret'), bitsOf(T.soft, 'ram'), bitsOf(T.soft, 'turret')], annoyed: [0, bitsOf(T.annoyed, 'turret'), bitsOf(T.annoyed, 'ram'), bitsOf(T.annoyed, 'turret')],
  spin: bitsOf(T.spin, 'leave'), died: bitsOf(T.died, 'fight'), careful: [bitsOf(T.careful, 'tank'), bitsOf(T.careful, 'boss'), bitsOf(T.careful, 'dread')],
  up: bitsOf(T.walk, 'up'), hisup: bitsOf(T.walk, 'hisup'), food: bitsOf(T.walk, 'food'), boss: bitsOf(T.walk, 'boss'), quiet: bitsOf(T.walk, 'quiet'), hurt: bitsOf(T.walk, 'hurt'), lead: bitsOf(T.walk, 'lead'), long: bitsOf(T.walk, 'long'),
} as const;

export class BotPals {
  private _p = new Map<string, BpPal>();
  private _gone = false; private _goneAt = 0;
  private _byeAt = -1e9; private _meanUntil = 0;
  private _smallAt = -1e9; private _nearNext = 0; private _his = ''; private _hisAt = 0; private _leadAt = -1; private _leadTold = -1e9;
  private _bossId = ''; private _bossAt = -1e9; private _low = false; private _hurtAt = -1e9; private _foodNext = 0; private _quietAt = 0; private _quietNext = 0;
  private _n: BpNear = { his: 1, lead: false, boss: '', shape: '', dir: '', quiet: false };
  private _careId: string[] = ['', '', '', '']; private _careAt: number[] = [0, 0, 0, 0]; private _careNext = 0; private _careTurn = 0;
  private _dead: BpFallen[] = []; private _tookAt = -1e9;
  private _f: BpLook = { hp: 1, sees: false, hid: false, back: false, away: false, calm: true, spin: false, waits: false, keep: false, apart: false, side: '', hurtHim: -1e9, big: 1, rel: 1, gap: 0 };

  constructor(private h: BpHost, private dir: BotChat) {}

  reset(): void {
    this._p.clear();
    this._gone = false; this._goneAt = 0; this._byeAt = -1e9; this._meanUntil = 0;
    this._way(0);
    this._careId.fill(''); this._careAt.fill(0); this._careNext = 0; this._careTurn = 0;
    this._dead.length = 0; this._tookAt = -1e9;
  }
  private _way(now: number): void {
    this._smallAt = now; this._nearNext = 0; this._his = ''; this._hisAt = 0; this._leadAt = -1; this._leadTold = -1e9;
    this._bossId = ''; this._bossAt = -1e9; this._low = false; this._hurtAt = -1e9; this._foodNext = now + BCP.WALK_FOOD_LO * 0.5; this._quietAt = 0; this._quietNext = now + BCP.WALK_QUIET_LO * 0.5;
  }
  drop(id: string): void { if (this._p.size !== 0) this._p.delete(id); }
  count(): number { return this._p.size; }
  has(id: string): boolean { return this._p.has(id); }
  fallen(id: string, name: string, full: string, seat: string, own: boolean, now: number): void {
    this._dead.unshift({ id, name, full, seat, at: now, how: 0, by: '', killer: '', paid: false, mad: false, own });
    if (this._dead.length > 8) this._dead.pop();
  }
  fallenBy(id: string, how: number, by: string, killer: string, mad: boolean): void {
    for (const d of this._dead) if (d.id === id && d.how === 0) { d.how = how; d.by = by; d.killer = killer; d.mad = mad; return; }
  }
  took(id: string, now: number): void { this._tookAt = now; for (const d of this._dead) if (d.by === id) d.paid = true; }
  lost(): readonly BpFallen[] { return this._dead; }
  tookAt(): number { return this._tookAt; }
  mean(now: number): boolean { return now < this._meanUntil; }

  add(e: EnemyTank, now: number): number {
    let spot = 0;
    for (let k = 0; k < 4; k++) { let used = false; for (const q of this._p.values()) if (q.spot === k) used = true; if (!used) { spot = k; break; } }
    if (this._p.size === 0) this._way(now);
    this._p.set(e.id, {
      since: now, spot, at: now, saw: true, mad: 0, hitAt: -1e9, told: 0, toldAt: -1e9, sorryAt: -1e9, end: 0, endAt: 0,
      owes: now + 3000,
      apartAt: 0, farAt: 0, farNext: 0, lostAt: 0, askAt: 0, gap: 0, gapAt: 0, stir: now, died: false, byeAt: now + 60000, help: '', helpUntil: 0, hi: -1, hiAt: 0, hopAt: 0,
      tank: '', tankAt: 0, long: 0,
    });
    return spot;
  }
  carry(id: string): { mad: number; since: number } | null { const p = this._p.get(id); return p === undefined || p.end !== 0 ? null : { mad: p.mad, since: p.since }; }
  back(id: string, mad: number, since: number, life: boolean, full = false): void {
    const p = this._p.get(id);
    if (p !== undefined) { p.mad = mad; p.since = since; p.hi = life ? T.me : full ? T.full : T.portal; p.hiAt = 0; }
  }
  fresh(id: string): boolean { const p = this._p.get(id); return p !== undefined && p.hi === T.me && p.hiAt === 0; }
  hopOf(id: string): number { const p = this._p.get(id); return p === undefined ? 0 : p.hopAt; }
  hop(id: string, at: number): void { const p = this._p.get(id); if (p !== undefined) p.hopAt = at; }
  came(id: string): void { const p = this._p.get(id); if (p !== undefined) { p.hopAt = 0; p.hi = T.portal; p.hiAt = 0; p.farAt = 0; p.lostAt = 0; } }
  helpOf(id: string, now: number): string { const p = this._p.get(id); return p !== undefined && now < p.helpUntil ? p.help : ''; }
  help(e: EnemyTank, target: string, until: number): void { const p = this._p.get(e.id); if (p !== undefined) { p.help = target; p.helpUntil = target === '' ? 0 : until; } }

  step(now: number): void {
    if (this._p.size === 0) { this._gone = false; return; }
    const h = this.h, d = this.dir, f = this._f, gone = h._bpGone();
    if (gone !== this._gone) { this._gone = gone; if (gone) this._fell(now); }
    const look = now >= this._careNext;
    if (look) { this._careNext = now + 400; this._careTurn++; }
    const his = gone ? '' : h._bcTankOf(BC_PLAYER);
    if (his !== this._his) { this._hisAt = this._his !== '' && his !== '' ? now : 0; this._his = his; }
    let n = 0, i = 0, quiet: EnemyTank | null = null, grown: EnemyTank | null = null;
    for (const [id, p] of this._p) {
      const e = h._bcBot(id), mine = look && i++ === this._careTurn % this._p.size;
      if (e === null || !e.active || e.isDying) continue;
      if (p.end !== 0) { if (now >= p.endAt) h._bpEnd(e, p.end); continue; }
      h._bpLook(e, f);
      const dt = clamp((now - p.at) / 1000, 0, 1);
      p.at = now; p.saw = f.sees;
      if (!f.calm) p.stir = now;
      const kind = h._bcTankOf(id);
      if (kind !== p.tank) { p.tankAt = p.tank !== '' ? now : 0; p.tank = kind; }
      if (now - p.hitAt > BCP.PAT_QUIET) {
        p.mad = f.hp >= 0.995 ? 0 : Math.max(0, p.mad - BCP.PAT_BACK * dt);
        if (p.mad === 0 && p.told !== 0) p.told = SMALL_FIX.R1277QH === 0 || now - p.toldAt >= BCP.SOFT_AGAIN ? 0 : 1;
      }
      if (gone) { if (!f.keep && now - this._goneAt > BCP.DEAD_WAIT) h._bpEnd(e, BYE.PEACE); continue; }
      if (!f.apart || f.keep || p.hopAt !== 0) p.apartAt = 0;
      else if (p.apartAt === 0) p.apartAt = now;
      else if (now - p.apartAt >= BCP.SIDE_FOR) {
        this._last(p, T.side, e, 0, { name: sayName(h._bcNameOf(BC_PLAYER)), side: f.side }, BYE.SIDE, now, 500);
        continue;
      }
      if (f.spin && !f.keep) {
        this._last(p, T.spin, e, B.spin, { tank: sayName(h._bcTankOf(id)) }, BYE.PEACE, now, 700);
        continue;
      }
      if (f.hurtHim > p.owes) { p.owes = f.hurtHim; p.stir = now; d.offer(T.sorry, e, BC_PLAYER, 0, null, ASK.SURE); }
      if (f.sees) {
        if (p.hi >= 0) {
          if (p.hiAt === 0) p.hiAt = now;
          if (d.offer(p.hi, e, BC_PLAYER, 0, null, ASK.SURE) || d.why === WHY.HEARD || now - p.hiAt > BCP.HELLO_FOR) p.hi = -1;
        } else if (p.died) { if (d.offer(T.back, e, BC_PLAYER, 0, null, ASK.SURE) || d.why !== WHY.UNSEEN) p.died = false; }
        else if (p.lostAt !== 0 && now - p.lostAt >= BCP.LOST_FOUND) d.offer(T.there, e, BC_PLAYER, 0, null, ASK.SURE);
        p.lostAt = 0;
      } else if (f.waits || p.hopAt !== 0) p.lostAt = 0;
      else {
        if (p.lostAt === 0) { p.lostAt = now; p.askAt = now + BCP.LOST_WHERE; p.gap = f.gap; p.gapAt = now; }
        if (f.gap < p.gap - BCP.LOST_STEP) { p.gap = f.gap; p.gapAt = now; }
        if (f.hid && now >= p.askAt) p.askAt = now + (d.offer(T.where, e, BC_PLAYER, 0, null, ASK.SURE) ? 25000 : 2000);
        if (!f.hid && !f.keep && now - p.gapAt >= BCP.LOST) { h._bpEnd(e, BYE.GONE); continue; }
      }
      if (f.back && f.away && !f.waits && p.hopAt === 0) {
        if (p.farAt === 0) p.farAt = now;
        else if (now - p.farAt >= BCP.FAR_HOLD && now >= p.farNext) p.farNext = now + (d.offer(T.wait, e, BC_PLAYER, 0, null, ASK.SURE) ? 5000 : 1000);
      } else if (!f.back) p.farAt = 0;
      if (now >= p.byeAt) {
        p.byeAt = now + 60000;
        if (!f.keep && f.sees && now - p.since >= BCP.BYE_FROM && now - p.stir >= BCP.BYE_CALM && now - this._byeAt >= BCP.BYE_APART &&
            hfHash(e.hf.seed, 0x62e1, (now / 1000) | 0) < BCP.BYE_ODDS * (f.big > BCP.BYE_OUTGREW ? 3 : 1) && d.offer(T.bye, e, BC_PLAYER, 0, null, ASK.SURE)) {
          this._byeAt = now;
          p.end = BYE.PEACE; p.endAt = d.due + 900;
          continue;
        }
      }
      if (mine && f.sees) this._care(e, now);
      if (p.tankAt !== 0 && now - p.tankAt > BCP.WALK_FOR) p.tankAt = 0;
      if (f.sees && !f.waits && now - p.stir >= BCP.WALK_CALM) {
        n++; if (hfHash(e.hf.seed, 0x5a7c, (now / 1000) | 0) * n < 1) quiet = e;
        if (p.tankAt !== 0 && now - p.tankAt >= BCP.WALK_HOLD) grown = e;
      }
    }
    if (quiet !== null && !gone) this._small(grown, quiet, now); else this._quietAt = 0;
  }
  private _small(grown: EnemyTank | null, e: EnemyTank, now: number): void {
    const h = this.h, o = this._n, free = now - this._smallAt;
    const say = (who: EnemyTank, have: number, facts: { tank?: string; his?: string; shape?: string; dir?: string; n?: string } | null): boolean => {
      if (!this.dir.offer(T.walk, who, BC_PLAYER, have, facts, ASK.SURE)) return false;
      this._smallAt = now;
      return true;
    };
    const word = (s: string): string => { const w = sayName(s); return w.length <= SAY_NAME_MAX ? w : ''; };
    if (this._hisAt !== 0 && now - this._hisAt > BCP.WALK_FOR) this._hisAt = 0;
    if (free >= BCP.WALK_NEWS) {
      if (grown !== null && say(grown, B.up, { tank: word(this._p.get(grown.id)!.tank) })) { this._p.get(grown.id)!.tankAt = 0; return; }
      if (this._hisAt !== 0 && now - this._hisAt >= BCP.WALK_HOLD && say(e, B.hisup, { his: word(this._his) })) { this._hisAt = 0; return; }
    }
    if (now < this._nearNext) return;
    this._nearNext = now + 1000;
    h._bpNear(e, o);
    if (!o.lead) this._leadAt = 0; else if (this._leadAt === 0) this._leadAt = now;
    if (o.his > BCP.WALK_WELL) this._low = false;
    if (!o.quiet) this._quietAt = 0; else if (this._quietAt === 0) this._quietAt = now;
    if (free >= BCP.WALK_NEWS && this._leadAt > 0 && now - this._leadAt >= BCP.WALK_LEAD_HOLD && now - this._leadTold >= BCP.WALK_LEAD_GAP) {
      if (now - this._leadAt > BCP.WALK_LEAD_HOLD + BCP.WALK_FOR) this._leadAt = -1;
      else if (say(e, B.lead, null)) { this._leadTold = now; this._leadAt = -1; return; }
    }
    if (free >= BCP.WALK_NEWS && o.his < BCP.WALK_LOW && !this._low && now - this._hurtAt >= BCP.WALK_HURT_GAP && say(e, B.hurt, null)) { this._low = true; this._hurtAt = now; return; }
    const p = this._p.get(e.id)!, m = Math.floor((now - p.since) / 60000);
    while (p.long < LONG.length && m > LONG[p.long]) p.long++;
    if (free < BCP.WALK_GAP) return;
    if (p.long < LONG.length && m === LONG[p.long] && say(e, B.long, { n: String(m) })) { p.long++; return; }
    if (o.boss !== '' && o.boss !== this._bossId && now - this._bossAt >= BCP.WALK_BOSS_GAP && say(e, B.boss, { dir: h._bpDir(o.boss) })) { this._bossId = o.boss; this._bossAt = now; return; }
    const u = hfHash(e.hf.seed, 0x4a11, now | 0);
    if (o.shape !== '' && now >= this._foodNext && say(e, B.food, { shape: o.shape, dir: o.dir })) { this._foodNext = now + BCP.WALK_FOOD_LO + (BCP.WALK_FOOD_HI - BCP.WALK_FOOD_LO) * u; return; }
    if (this._quietAt !== 0 && now - this._quietAt >= BCP.WALK_QUIET_FOR && now >= this._quietNext && say(e, B.quiet, null)) this._quietNext = now + BCP.WALK_QUIET_LO + (BCP.WALK_QUIET_HI - BCP.WALK_QUIET_LO) * u;
  }
  private _last(p: BpPal, ti: number, e: EnemyTank, have: number, facts: { tank?: string; name?: string; side?: string } | null, how: number, now: number, then: number): void {
    this.dir.hush(e.id);
    p.end = how;
    p.endAt = this.dir.offer(ti, e, BC_PLAYER, have, facts, ASK.ANSWER) ? Math.min(this.dir.due, now + 2500) + then : now + 300;
  }

  private _care(e: EnemyTank, now: number): void {
    const h = this.h, id = h._bpDanger(e);
    if (id === '') return;
    let k = this._careId.indexOf(id);
    if (k >= 0 && now - this._careAt[k] < BCP.CAREFUL_GAP) return;
    if (!this.dir.offer(T.careful, e, id, B.careful[h._bcKind(e, id)], { name: sayName(h._bcNameOf(BC_PLAYER)), dir: h._bpDir(id) }, ASK.SURE)) return;
    if (k < 0) { k = 0; for (let i = 1; i < 4; i++) if (this._careAt[i] < this._careAt[k]) k = i; }
    this._careId[k] = id; this._careAt[k] = now;
  }

  private _fell(now: number): void {
    this._goneAt = now;
    let after = 0;
    for (const [id, p] of this._p) {
      const e = this.h._bcBot(id), saw = p.saw;
      p.died = true; p.farAt = 0; p.lostAt = 0; p.stir = now;
      if (e === null || !e.active || e.isDying || !saw || p.end !== 0) continue;
      const foe = this.h._bpAvenge(e);
      if (foe !== '') { p.help = foe; p.helpUntil = now + BC.HELP_FOR; }
      this.dir.offer(T.died, e, BC_PLAYER, foe !== '' ? B.died : 0, null, after === 0 ? ASK.SURE : ASK.OWN, after);
      after += 900;
    }
  }
  kill(now: number): void {
    let best: EnemyTank | null = null, low = 2;
    for (const [id, p] of this._p) {
      p.stir = now;
      const e = this.h._bcBot(id);
      if (e === null || !p.saw || p.end !== 0) continue;
      const u = hfHash(e.hf.seed, 0x6b1f, now | 0);
      if (u < low) { low = u; best = e; }
    }
    if (best !== null) this.dir.offer(T.kill, best, BC_PLAYER, 0, null, ASK.OWN, 250);
  }
  slain(now: number): void {
    this._meanUntil = now + BCP.MEAN_FOR;
    for (const p of this._p.values()) if (p.saw) { p.mad += BCP.PAT_ANNOYED; p.hitAt = now; }
  }

  hit(e: EnemyTank, share: number, kind: number, now: number): void {
    const p = this._p.get(e.id);
    if (p === undefined) return;
    const h = this.h, d = this.dir, self = kind === HIT.SELF || kind === HIT.RING, body = kind === HIT.BODY, meant = !self && h._bpMeant(e, body);
    p.hitAt = now; p.stir = now;
    if (self) p.mad = Math.max(p.mad, Math.min(p.mad + share * BCP.PAT_SELF, 0.9 * BCP.PAT_LO));
    else p.mad += share * (body ? (meant ? BCP.PAT_RAM : BCP.PAT_TOUCH) : meant ? BCP.PAT_AIMED : h._bpBeside(e) ? 0.4 * BCP.PAT_HAND : BCP.PAT_HAND);
    if (p.end !== 0) return;
    h._bpRoom(e, now + 900);
    if (p.told === 0) {
      if (d.offer(T.soft, e, BC_PLAYER, B.soft[kind], null, ASK.SURE) || (d.why !== WHY.SPOKE && d.why !== WHY.FULL)) { p.told = 1; p.toldAt = now; }
      return;
    }
    const bar = this.bar(e);
    if (self || p.mad < BCP.PAT_FAR * bar || now - p.toldAt < 0.5 * BCP.PAT_WARNED) {
      if (now - p.toldAt < BCP.PAT_WARNED) return;
      if (p.told === 1) {
        if (p.mad >= BCP.PAT_ANNOYED && (d.offer(T.annoyed, e, BC_PLAYER, B.annoyed[kind], null, ASK.SURE) || (d.why !== WHY.SPOKE && d.why !== WHY.FULL))) { p.told = 2; p.toldAt = now; }
        return;
      }
      if (self || p.mad < bar) return;
    }
    h._bpLook(e, this._f);
    if (this._f.keep) return;
    const fight = hfHash(e.hf.seed, 0x3f19, now | 0) < clamp(0.1 + 0.5 * e.dnaAggression + 0.35 * e.dnaCourage - 0.5 * clamp(this._f.rel - 1, -0.4, 0.8), 0.05, 0.9);
    this._last(p, fight ? T.fight : T.leave, e, 0, null, fight ? BYE.FIGHT : BYE.LEAVE, now, fight ? 400 : 100);
  }
  bar(e: EnemyTank): number {
    return BCP.PAT_LO + (BCP.PAT_HI - BCP.PAT_LO) * clamp(0.5 * e.hf.dnaTrust + 0.3 * (1 - e.dnaAggression) + 0.2 * hfHash(e.hf.seed, 0x7e0b, 0), 0, 1);
  }
  sorry(e: EnemyTank, now: number): void {
    const p = this._p.get(e.id);
    if (p === undefined || now - p.sorryAt < BCP.SORRY_GAP) return;
    p.sorryAt = now; p.mad *= 1 - BCP.PAT_SORRY;
    if (p.told === 2 && p.mad < BCP.PAT_ANNOYED) p.told = 1;
  }
}

import type { EnemyTank } from '../../types';
import { hfHash } from '../humanFeel';
import { ASK, BC_PLAYER, type BcHost, type BotChat } from './botChat';
import { askMind } from './mind/mind';
import { askMini } from './mind/mini';
import { BC, BCP } from './rules';
import { sayName } from './sayName';
import { warmReader } from './talk';
import { BC_TOPICS, caseBits, topicAt } from './topics';

const OWN_CORE = (globalThis as { __istrongMatchWorker?: boolean }).__istrongMatchWorker === true;
let _looks = 0;

export const PLACE = { NONE: 0, DARK: 1, FORGE: 2 } as const;

export interface BmHost extends BcHost {
  _bcWatch(e: EnemyTank): boolean;
  _bmTeamGame(): boolean;
  _bmMate(e: EnemyTank): boolean;
  _bmFar(e: EnemyTank): number;
  _bmOn(e: EnemyTank, side: string): boolean;
  _bmHunted(): string;
  _bmDread(e: EnemyTank): string;
  _bmDreads(): boolean;
  _bmWalls(): boolean;
  _bmWall(e: EnemyTank): boolean;
  _bmPlace(e: EnemyTank): number;
  _bmIdle(e: EnemyTank): boolean;
  _bmDown(): boolean;
  _bmGroup(): number;
  _bcNameOf(about: string): string;
}

const T_LUCK = topicAt('luck'), T_BACK = topicAt('luck.back'), T_WON = topicAt('won'), T_LOST = topicAt('defeat'), T_FELL = topicAt('mate.fell'), T_DIED = topicAt('he.died');
const T_HUNT = topicAt('hunted'), T_DREAD = topicAt('dreads'), T_WALLS = topicAt('walls'), T_DARK = topicAt('dark'), T_FORGE = topicAt('forge');
const HUNT_ME = caseBits(BC_TOPICS[T_HUNT], ['me']), HUNT_OTHER = caseBits(BC_TOPICS[T_HUNT], ['other']);

export class BotMatch {
  private _start = 0;
  private _blind = 0;
  private _from = -1;
  private _rolled: string[] = [];
  private _spoke: string[] = [];
  private _wishes = 0; private _backs = 0;
  private _next = 0;
  private _hunt = ''; private _huntAt = 0; private _huntTold = true; private _huntNext = 0;
  private _dreadNext = 0; private _wallNext = 0; private _talkNext = 0; private _fellNext = 0;
  private _side = ''; private _won = false; private _over = 0; private _cheerAt = 0;
  private _down = false;

  constructor(private h: BmHost, private dir: BotChat) {}

  reset(): void {
    this._start = 0; this._blind = 0; this._from = -1; this._rolled.length = 0; this._spoke.length = 0; this._wishes = 0; this._backs = 0; this._next = 0;
    this._hunt = ''; this._huntAt = 0; this._huntTold = true; this._huntNext = 0;
    this._dreadNext = 0; this._wallNext = 0; this._talkNext = 0; this._fellNext = 0; this._down = false;
    this._side = ''; this._won = false; this._over = 0; this._cheerAt = 0;
  }
  begin(trip: boolean, blind: number): void { this.reset(); this._start = trip ? 2 : 1; this._blind = blind; }
  seen(now: number): void { if (this._start !== 0) this._blind = 0; else if (this._from > now) this._from = now; }

  step(now: number): void {
    if (now < this._next) return;
    this._next = now + BCP.CROWD_LOOK;
    warmReader();
    if (OWN_CORE || _looks >= BCP.PAGE_LOOKS) { askMind(); askMini(); } else _looks++;
    if (this._start !== 0) {
      const at = now + this._blind;
      this._from = this._start === 1 ? at : -1;
      this._huntNext = at + 12000; this._dreadNext = at + 4000; this._wallNext = at + 9000; this._talkNext = at + 7000;
      this._start = 0;
    }
    if (this._from >= 0) this._luck(now);
    if (now < this._over && now >= this._cheerAt) this._cheer(now, BCP.END_SHARE, 2);
    const down = this.h._bmDown();
    if (down && !this._down && this.h._bmGroup() !== 0) this.fell(this.h._bmGroup(), BC_PLAYER, this.h._bcNameOf(BC_PLAYER), now);
    this._down = down;
    this._hunted(now);
    if (now >= this._dreadNext && this.h._bmDreads()) this._dreads(now);
    if (now >= this._wallNext && this.h._bmWalls()) this._walls(now);
    if (now >= this._talkNext) this._place(now);
  }

  private _luck(now: number): void {
    const h = this.h, t = now - this._from;
    if (t < BCP.LUCK_LO) return;
    if (t > BCP.LUCK_HI || !h._bmTeamGame()) { this._from = -1; return; }
    let near: EnemyTank | null = null, nd = Infinity;
    const es = h.state.enemyTanks;
    for (let i = 0; i < es.length; i++) {
      const e = es[i];
      if (!h._bmMate(e) || !h._bcMay(e, ASK.SURE)) continue;
      const d = h._bmFar(e);
      if (d < nd) { nd = d; near = e; }
      if (this._rolled.indexOf(e.id) >= 0) continue;
      this._rolled.push(e.id);
      if (hfHash(e.hf.seed, 0x10c4, now | 0) < BCP.LUCK_SHARE) this._wish(e, BCP.LUCK_SPREAD * hfHash(e.hf.seed, 0x10c5, now | 0));
    }
    if (this._wishes === 0 && near !== null && t >= BCP.LUCK_LATE) this._wish(near, 0);
  }
  private _wish(e: EnemyTank, after: number): void {
    if (this._wishes >= BCP.LUCK_MOST || !this.dir.offer(T_LUCK, e, '', 0, null, ASK.SURE, after)) return;
    this._wishes++; this._spoke.push(e.id);
  }
  said(e: EnemyTank, ti: number, now: number): void {
    if (ti === T_WON || ti === T_LOST) { this._over = 0; return; }
    if (ti !== T_LUCK || this._from < 0 || this._backs >= BCP.LUCK_BACK) return;
    const h = this.h, es = h.state.enemyTanks;
    for (let i = 0; i < es.length; i++) {
      const o = es[i];
      if (o === e || !h._bmMate(o) || !h._bcMay(o, ASK.SURE) || this._spoke.indexOf(o.id) >= 0 || hfHash(o.hf.seed, 0x10c6, now | 0) >= BCP.LUCK_SHARE) continue;
      if (!this.dir.offer(T_BACK, o, '', 0, null, ASK.SURE, BC.REPLY)) continue;
      this._backs++; this._spoke.push(o.id);
      return;
    }
  }

  ended(side: string, won: boolean, now: number): void {
    this._from = -1; this._start = 0;
    this._side = side; this._won = won; this._over = now + BCP.END_FOR;
    this._cheer(now, BCP.END_SHARE, BCP.END_MOST);
  }
  private _cheer(now: number, share: number, most: number): void {
    const h = this.h, L = h.state.enemyTanks.filter((e) => h._bcMay(e, ASK.SURE)).sort((a, b) => h._bmFar(a) - h._bmFar(b));
    let n = 0, at = now;
    for (let round = 0; round < 2 && n === 0; round++) {
      for (const e of L) {
        if (n >= (round === 0 ? most : 1)) break;
        if (round === 0 && hfHash(e.hf.seed, 0x10c7, now | 0) >= share) continue;
        this.dir.hush(e.id);
        if (this.dir.offer(h._bmOn(e, this._side) === this._won ? T_WON : T_LOST, e, '', 0, null, ASK.SURE, BCP.END_SPREAD * hfHash(e.hf.seed, 0x10c8, now | 0))) { n++; if (this.dir.due > at) at = this.dir.due; }
      }
    }
    this._cheerAt = at + BCP.END_AGAIN;
  }

  fell(group: number, id: string, name: string, now: number): void {
    const he = id === BC_PLAYER, h = this.h, ti = he ? T_DIED : T_FELL;
    if (now < this._fellNext && !he) return;
    const L = h.state.enemyTanks.filter((e) => e.groupId === group && e.id !== id && h._bcWatch(e) && (!he || e.hf.bcPal === 0)).sort((a, b) => h._bmFar(a) - h._bmFar(b));
    let n = 0;
    for (const e of L) if (n < BCP.FELL_MOST && this.dir.offer(ti, e, he ? BC_PLAYER : '', 0, { name: sayName(name) }, ASK.OWN, BC.REPLY * n)) n++;
    if (n === 0 && he) for (const e of L) {
      this.dir.hush(e.id);
      if (this.dir.offer(ti, e, BC_PLAYER, 0, { name: sayName(name) }, ASK.SURE)) { n++; break; }
    }
    if (n > 0) this._fellNext = now + BCP.FELL_GAP;
  }

  private _hunted(now: number): void {
    const h = this.h, id = h._bmHunted();
    if (id !== this._hunt) { this._hunt = id; this._huntAt = now; this._huntTold = id === ''; return; }
    if (this._huntTold || now - this._huntAt < BCP.HUNT_HOLD) return;
    this._huntTold = true;
    if (now < this._huntNext) return;
    const es = h.state.enemyTanks, lead = id === BC_PLAYER ? null : h._bcBot(id);
    let n = 0;
    if (lead !== null && h._bcWatch(lead) && this.dir.offer(T_HUNT, lead, '', HUNT_ME, null, ASK.OWN)) n++;
    for (let i = 0; i < es.length && n < 2; i++) {
      const e = es[i];
      if (e.id === id || !h._bcWatch(e) || (id === BC_PLAYER && e.hf.bcPal !== 0)) continue;
      if (this.dir.offer(T_HUNT, e, id, HUNT_OTHER, null, ASK.OWN, BC.REPLY * (n + 1))) n++;
    }
    if (n > 0) this._huntNext = now + BCP.HUNT_GAP;
  }

  private _dreads(now: number): void {
    const h = this.h, es = h.state.enemyTanks;
    for (let i = 0; i < es.length; i++) {
      const e = es[i];
      if (!h._bcWatch(e)) continue;
      const id = h._bmDread(e);
      if (id === '') continue;
      this._dreadNext = now + BCP.CROWD_AGAIN;
      if (this.dir.offer(T_DREAD, e, id, 0, null, ASK.OWN)) { this._dreadNext = now + BCP.DREAD_GAP; return; }
    }
  }
  private _walls(now: number): void {
    const h = this.h, es = h.state.enemyTanks;
    for (let i = 0; i < es.length; i++) {
      const e = es[i];
      if (!h._bcWatch(e) || !h._bmIdle(e) || !h._bmWall(e)) continue;
      this._wallNext = now + BCP.CROWD_AGAIN;
      if (this.dir.offer(T_WALLS, e, '', 0, null, ASK.OWN)) { this._wallNext = now + BCP.TALK_LO + (BCP.TALK_HI - BCP.TALK_LO) * hfHash(e.hf.seed, 0x10c9, now | 0); return; }
    }
  }
  private _place(now: number): void {
    const h = this.h, es = h.state.enemyTanks;
    this._talkNext = now + BCP.CROWD_AGAIN;
    const from = Math.floor(es.length * hfHash(es.length, 0x10ca, now | 0));
    for (let j = 0; j < es.length; j++) {
      const e = es[(from + j) % es.length], k = h._bmPlace(e);
      if (k === PLACE.NONE || !h._bmIdle(e) || !h._bcWatch(e)) continue;
      if (this.dir.offer(k === PLACE.DARK ? T_DARK : T_FORGE, e, '', 0, null, ASK.OWN)) this._talkNext = now + BCP.TALK_LO + (BCP.TALK_HI - BCP.TALK_LO) * hfHash(e.hf.seed, 0x10cb, now | 0);
      return;
    }
  }
}

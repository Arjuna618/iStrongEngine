import type { EnemyTank } from '../../types';
import { hfHash } from '../humanFeel';
import { ASK, BC_PLAYER, type BcHost, type BotChat } from './botChat';
import { BC, rareTalk } from './rules';
import { sayName } from './sayName';
import { BC_TOPICS, caseBits, topicAt } from './topics';

export interface BwFacts {
  hp: number;
  run: boolean; runId: string; runKind: number;
  foe: string;
  chase: boolean;
  trap: boolean; trapId: string;
  shape: string;
}
export interface BwRare { topic: number; shape: string; rare: string; p: number }

export interface BwHost extends BcHost {
  _bcWatch(e: EnemyTank): boolean;
  _bcLook(e: EnemyTank, out: BwFacts): void;
  _bcGone(e: EnemyTank, foe: string): number;
  _bcShape(e: EnemyTank, id: string, out: BwRare): void;
  _bcKind(e: EnemyTank, id: string): number;
}

export interface Latch { since: number; off: number; told: number; next: number }
const newLatch = (): Latch => ({ since: 0, off: 0, told: 0, next: 0 });

export function latch(L: Latch, on: boolean, now: number, hold: number, seed: number): number {
  if (!on) {
    if (L.since === 0) return 0;
    if (L.off === 0) L.off = now;
    else if (now - L.off >= (L.told > 0 ? BC.REST : BC.BLINK)) { L.since = 0; L.off = 0; L.told = 0; }
    return 0;
  }
  L.off = 0;
  if (L.since === 0) { L.since = now; L.told = 0; }
  if (L.told === 0) {
    if (now - L.since < hold) return 0;
    L.told = 1; L.next = L.since + BC.LONG_AFTER;
    return 1;
  }
  if (now < L.next || L.told > BC.LONG_MAX) return 0;
  L.told++; L.next = now + BC.LONG_LO + (BC.LONG_HI - BC.LONG_LO) * hfHash(seed, 0x71c3, now | 0);
  return 2;
}

interface BwSeen {
  at: number;
  run: Latch; chase: Latch; trap: Latch;
  chaseId: string;
  foe: string; foeSince: number; foeAt: number; goneAt: number;
  shape: string; shapeAt: number; shapeTold: boolean;
  turnId: string; turnUntil: number;
  palId: string[]; palAt: number[];
  prey: string;
}
const newSeen = (): BwSeen => ({
  at: -1e9, run: newLatch(), chase: newLatch(), trap: newLatch(), chaseId: '', foe: '', foeSince: 0, foeAt: 0, goneAt: 0,
  shape: '', shapeAt: 0, shapeTold: true, turnId: '', turnUntil: 0, palId: ['', '', '', ''], palAt: [0, 0, 0, 0], prey: '',
});

const T_RUN = [topicAt('run.tank'), topicAt('run.boss'), topicAt('run.dread')] as const;
const T_LOST = topicAt('lost'), T_FAR = topicAt('far'), T_CHASE = topicAt('chase'), T_TRAP = topicAt('trap'), T_TRAPLONG = topicAt('trap.long');
const T_BETRAY = topicAt('betray'), T_BETRAYED = topicAt('betrayed'), T_NOFIGHT = topicAt('nofight'), T_WAGNO = topicAt('wag.no'), T_WAGYES = topicAt('wag.yes');
const T_KILL = topicAt('kill');
const bitsOf = (ti: number, ...have: string[]): number => caseBits(BC_TOPICS[ti], have);
const LOW = T_RUN.map((ti) => bitsOf(ti, 'low')), GONE = bitsOf(T_LOST, 'gone');
export const RARE_TOPIC: Readonly<Record<string, number>> = {
  shiny: topicAt('rare.shiny'), legendary: topicAt('rare.legendary'), shadow: topicAt('rare.shadow'), rainbow: topicAt('rare.rainbow'), trans: topicAt('rare.rainbow'), solid: topicAt('rare.solid'),
};
export function shapeWord(displayName: string, sides: number, crasher: boolean): string {
  if (crasher) return 'crasher';
  const w = displayName.toLowerCase().replace(/\b(shiny|legendary|shadow|rainbow|trans|od)\b|\(scaled\)/g, ' ').replace(/\s+/g, ' ').trim();
  if (/^[a-z]+( [a-z]+)?$/.test(w) && w.length <= 14) return w;
  return ['egg', '', '', 'triangle', 'square', 'pentagon', 'hexagon', 'heptagon', 'octagon', 'nonagon'][sides] || 'shape';
}
export const WAG = { OFFER: 1, YES: 2, NO: 3, FEAR: 4, QUIET: 5 } as const;

export class BotWatch {
  private _seen = new Map<string, BwSeen>();
  private _turn = 0;
  private _rareAt = -1e9;
  private _pairA = ''; private _pairB = ''; private _pairN = 0; private _pairAt = -1e9;
  private _f: BwFacts = { hp: 1, run: false, runId: '', runKind: 0, foe: '', chase: false, trap: false, trapId: '', shape: '' };
  private _r: BwRare = { topic: -1, shape: '', rare: '', p: 0 };

  constructor(private h: BwHost, private dir: BotChat) {}

  reset(): void { this._seen.clear(); this._rareAt = -1e9; this._pairA = ''; this._pairB = ''; this._pairN = 0; this._pairAt = -1e9; }
  drop(id: string): void { this._seen.delete(id); }

  lately(id: string, what: 'run' | 'chase' | 'trap'): boolean {
    const s = this._seen.get(id);
    return s !== undefined && s[what].told > 0;
  }

  step(now: number): void {
    const es = this.h.state.enemyTanks;
    this._turn = (this._turn + 1) % BC.LOOK_OF;
    for (let i = this._turn; i < es.length; i += BC.LOOK_OF) { const e = es[i]; if (this.h._bcWatch(e)) this._look(e, now); }
  }
  private _of(id: string): BwSeen {
    let s = this._seen.get(id);
    if (s === undefined) { s = newSeen(); this._seen.set(id, s); }
    return s;
  }

  private _look(e: EnemyTank, now: number): void {
    const h = this.h, d = this.dir, f = this._f, s = this._of(e.id), seed = e.hf.seed;
    const back = now - s.at > BC.LOOK_GAP;
    s.at = now;
    h._bcLook(e, f);
    if (back) { s.foe = f.foe; s.foeSince = now; s.foeAt = now; s.goneAt = 0; s.shape = ''; s.shapeTold = true; }

    if (latch(s.run, f.run, now, BC.HOLD, seed) !== 0) {
      d.offer(T_RUN[f.runKind], e, f.runId, f.hp < BC.LOW_HP ? LOW[f.runKind] : 0, null, ASK.OWN);
    }
    const tr = latch(s.trap, f.trap, now, BC.TRAP_HOLD, seed);
    if (tr !== 0) d.offer(tr === 1 ? T_TRAP : T_TRAPLONG, e, f.trapId, 0, null, ASK.OWN);
    if (f.chase && f.foe !== s.chaseId) { s.chaseId = f.foe; s.chase.since = 0; s.chase.told = 0; s.chase.off = 0; }
    if (latch(s.chase, f.chase && !f.run, now, BC.CHASE_HOLD, seed) !== 0) d.offer(T_CHASE, e, f.foe, 0, null, ASK.OWN);

    if (s.turnId !== '') {
      if (now > s.turnUntil) s.turnId = '';
      else if (f.foe === s.turnId && now - s.foeSince >= BC.BLINK) { const id = s.turnId; s.turnId = ''; d.offer(T_BETRAY, e, id, 0, null, ASK.OWN); }
    }
    if (f.foe !== '') {
      if (f.foe !== s.foe) { s.foe = f.foe; s.foeSince = now; }
      s.foeAt = now; s.goneAt = 0;
    } else if (s.foe !== '') {
      if (s.goneAt === 0) s.goneAt = now;
      else if (now - s.goneAt >= BC.HOLD) {
        const id = s.foe, held = s.foeAt - s.foeSince;
        s.foe = ''; s.goneAt = 0;
        if (held >= BC.FOE_HELD && !f.run) {
          const k = h._bcGone(e, id);
          if (k === 3) d.offer(T_FAR, e, id, 0, null, ASK.OWN);
          else if (k !== 0) d.offer(T_LOST, e, id, k === 2 ? GONE : 0, null, ASK.OWN);
        }
      }
    }
    if (f.shape !== s.shape) { s.shape = f.shape; s.shapeAt = now; s.shapeTold = f.shape === ''; }
    else if (!s.shapeTold && now - s.shapeAt >= BC.BLINK) {
      s.shapeTold = true;
      h._bcShape(e, f.shape, this._r);
      this._rare(e, this._r, 'sees', now);
    }
  }

  private _rare(e: EnemyTank, r: BwRare, word: 'sees' | 'got', now: number): void {
    if (r.topic < 0) return;
    const top = r.topic === RARE_TOPIC.rainbow || r.topic === RARE_TOPIC.solid;
    if (!top && (now - this._rareAt < BC.RARE_GAP || hfHash(e.hf.seed, 0x5a1e, now | 0) >= rareTalk(r.p))) return;
    if (this.dir.offer(r.topic, e, '', bitsOf(r.topic, word), { shape: r.shape, rare: r.rare }, ASK.OWN) && !top) this._rareAt = now;
  }

  got(e: EnemyTank, r: BwRare): void {
    if (this.h._bcWatch(e)) this._rare(e, r, 'got', this.h._bcNow());
  }
  preyOf(id: string): string { return this._seen.get(id)?.prey ?? ''; }
  killed(e: EnemyTank, name: string, tank: string): void {
    if (e.hf.plays) this._of(e.id).prey = name;
    if (this.h._bcWatch(e)) this.dir.offer(T_KILL, e, '', 0, { name: sayName(name), tank: sayName(tank) }, ASK.OWN);
  }
  gesture(e: EnemyTank, about: string, wag: number, kind: number): void {
    if (!this.h._bcWatch(e)) return;
    if (wag === WAG.FEAR) { this.dir.offer(T_RUN[kind], e, about, 0, null, ASK.OWN); return; }
    if (wag === WAG.NO) { this.dir.offer(T_WAGNO, e, about, 0, null, ASK.OWN); return; }
    const s = this._of(e.id), now = this.h._bcNow();
    let k = s.palId.indexOf(about);
    const known = k >= 0 && now - s.palAt[k] < BC.SHOWN;
    if (k < 0) { k = 0; for (let i = 1; i < 4; i++) if (s.palAt[i] < s.palAt[k]) k = i; }
    s.palId[k] = about; s.palAt[k] = now;
    if (wag === WAG.QUIET) return;
    if (wag === WAG.YES) this.dir.offer(T_WAGYES, e, about, 0, null, ASK.OWN);
    else if (!known) this.dir.offer(T_NOFIGHT, e, about, 0, null, ASK.OWN);
  }
  warns(e: EnemyTank): void { if (this.h._bcWatch(e)) this.dir.offer(T_NOFIGHT, e, BC_PLAYER, 0, null, ASK.SURE); }
  shown(e: EnemyTank, about: string): boolean {
    const s = this._seen.get(e.id), k = s === undefined ? -1 : s.palId.indexOf(about);
    return k >= 0 && this.h._bcNow() - s!.palAt[k] < BC.SHOWN;
  }
  turned(e: EnemyTank, about: string, own: boolean, spoken: boolean): void {
    if (!spoken && !this.shown(e, about)) return;
    const s = this._of(e.id), k = s.palId.indexOf(about);
    if (k >= 0) s.palId[k] = '';
    if (own) { s.turnId = about; s.turnUntil = this.h._bcNow() + BC.TURN_WAIT; }
    else if (this.h._bcWatch(e)) this.dir.offer(T_BETRAYED, e, about, 0, null, about === BC_PLAYER ? ASK.SURE : ASK.OWN);
  }

  said(e: EnemyTank, ti: number, about: string): void {
    if (about === '' || about === BC_PLAYER) return;
    const h = this.h, o = h._bcBot(about), now = h._bcNow();
    if (o === null || !h._bcWatch(o)) return;
    const same = ((this._pairA === e.id && this._pairB === about) || (this._pairA === about && this._pairB === e.id)) && now - this._pairAt < BC.CHAIN_GAP;
    if (!same) { this._pairA = e.id; this._pairB = about; this._pairN = 0; }
    this._pairN++; this._pairAt = now;
    if (this._pairN >= BC.CHAIN) return;
    if (ti === T_BETRAY) this.dir.offer(T_BETRAYED, o, e.id, 0, null, ASK.SURE, BC.REPLY);
    else if (ti === T_CHASE) {
      h._bcLook(o, this._f);
      if (this._f.run && (this._f.runId === e.id || this._f.runId === '')) { const k = h._bcKind(o, e.id); this.dir.offer(T_RUN[k], o, e.id, this._f.hp < BC.LOW_HP ? LOW[k] : 0, null, ASK.OWN, BC.REPLY); }
    } else if (ti === T_RUN[0] || ti === T_RUN[1] || ti === T_RUN[2]) {
      h._bcLook(o, this._f);
      if (this._f.foe === e.id) this.dir.offer(T_CHASE, o, e.id, 0, null, ASK.OWN, BC.REPLY);
    }
  }
}

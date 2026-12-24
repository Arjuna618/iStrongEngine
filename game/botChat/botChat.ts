import type { EnemyTank, GameState } from '../../types';
import type { ChatRecord } from '../chat';
import { CHAT_LIFE_MS, CHAT_MAX_LIVE } from '../chatRules';
import { hfHash } from '../humanFeel';
import { Sfc32, seedStream } from '../mapEvents/num';
import { readBank, newBag, takeLine, takeCaseLine, giveBack, type Bag, type Bank } from './bags';
import { BC, BCR, PRI, typeMs } from './rules';
import { BC_TOPICS, caseBits, topicAt, type BcStill, type BcTopic } from './topics';
import { isScene, isWord, sceneText, topicOf } from './mind/mind';
import { isReal } from './read/clean';
import { isRude } from './read/reader';
import { firstLines } from './mind/ways';
import { styleOf, styleSeed, writeLine, plainLine, bareLine, BC_MAX_LEN, type BcStyle } from './style';
import { sayName, SAY_NAME_MAX } from './sayName';
import { BANK_TEXT } from './banks/index';

export const BC_PLAYER = 'P';

export const ASK = { OWN: 0, SURE: 1, ANSWER: 2, MODE: 3 } as const;

export type BcFacts = Record<string, string>;
export interface BcHow { same: number; not: boolean; told?: readonly string[] }
const OF_HIM = /\b(?:he|hes|him|his|they|them|who|whos|anyone|everyone|everybody|somebody|someone|guys)\b/;
const YES_NO = /^(?:yes|yeah|yea|yep|yup|ye|ya|sure|no|nah|nope|of course|ofc|definitely|absolutely)\b/;
export const WHY = { PLANNED: 0, OFF: 1, NO_BANK: 2, UNSEEN: 3, SCENE: 4, SPOKE: 5, SAID: 6, HEARD: 7, DICE: 8, FULL: 9, NO_LINE: 10, TOLD: 11 } as const;

export const noSlip = (w: string): boolean => isWord(w) || isReal(w) || isRude(w);
const LATER = new Set(['luck', 'luck.back']);
export interface BcHost {
  state: GameState;
  chat: ChatRecord;
  _bcNow(): number;
  _bcLevel(): number;
  _bcBot(id: string): EnemyTank | null;
  _bcScene(): boolean;
  _bcMay(e: EnemyTank, ask: number): boolean;
  _bcTrue(still: BcStill, e: EnemyTank, about: string): boolean;
  _bcNameOf(about: string): string;
  _bcTankOf(about: string): string;
  _bcSideOf(e: EnemyTank): string;
  _bcSaid(e: EnemyTank, topic: number, about: string, ask: number): void;
  _bcRole?(e: EnemyTank): string;
}

export interface BcMind {
  style: BcStyle;
  typing: number;
  last: number;
  topic: number[];
  until: number[];
  mute: number;
  text: string;
}

interface BcPlan {
  id: string;
  ti: number;
  line: number;
  own: string;
  text: string;
  bare: string;
  at: number;
  pri: number;
  ask: number;
  about: string;
  late: number;
}

const WAITS = 8;
const PLAIN: BcStyle = { caps: 0, signs: 0, slips: 0, short: 0, long: 0 }, POST_TYPES = 0.85;

const _banks: (Bank | null | undefined)[] = [];
export function bankOf(ti: number): Bank | null {
  let b = _banks[ti];
  if (b === undefined) {
    const tp = topicOf(ti), text = tp === undefined ? undefined : isScene(ti) ? sceneText(ti) : BANK_TEXT[tp.id];
    if (text === null) return null;
    b = tp === undefined || text === undefined ? null : readBank(text, tp.cases, tp.facts, tp.id);
    if (b !== null && b.lines.length === 0) b = null;
    if (b !== null && isScene(ti)) b.first = firstLines(b, tp!.facts, tp!.id);
    _banks[ti] = b;
  }
  return b;
}

function factBits(tp: BcTopic, fx: BcFacts): number {
  let can = 0;
  if (tp.facts !== undefined) for (let k = 0; k < tp.facts.length; k++) { const v = fx[tp.facts[k]]; if (v !== undefined && v !== '') can |= 1 << k; }
  return can;
}

export class BotChat {
  private _rnd = new Sfc32();
  private _seeded = false;
  private _bags: (Bag | null)[] = [];
  private _minds = new Map<string, BcMind>();
  private _plan: BcPlan[] = [];
  private _topicAt: number[] = [];
  private _recent: string[] = [];
  private _recentAt: number[] = [];
  private _recentI = 0;
  private _up: number[] = [];
  private _minute: number[] = [];
  private _own = new Map<string, { bag: Bag; bank: Bank }>();
  private _speech: { id: string; text: string; at: number; first: boolean }[] = [];
  rests = false;

  why = 0; due = 0;
  last = '';
  said = '';

  constructor(private h: BcHost) {}

  heard(now: number): void {
    this._his = now;
    for (let i = this._plan.length - 1; i >= 0; i--) { const p = this._plan[i]; if (p.ask !== ASK.ANSWER && p.ask !== ASK.MODE && p.ti >= 0 && this._waits(p.ti, p.pri)) this._cut(i); }
  }
  private _his = -1e9;
  private _waits(ti: number, pri: number): boolean { return pri < BC.PRI_OVER || LATER.has(topicOf(ti)!.id); }

  reset(): void {
    for (const p of this._plan) this._back(p);
    this._plan.length = 0;
    this._speech.length = 0; this.rests = false;
    this._minds.clear();
    this._topicAt.length = 0;
    this._up.length = 0; this._minute.length = 0;
    this._own.clear();
    this._his = -1e9;
  }
  drop(id: string): void {
    this._stopSpeech(id);
    if (this._minds.size === 0 && this._plan.length === 0) return;
    this._minds.delete(id);
    for (let i = this._plan.length - 1; i >= 0; i--) if (this._plan[i].id === id) { this._back(this._plan[i]); this._plan.splice(i, 1); }
  }
  hush(id: string): void {
    for (let i = this._plan.length - 1; i >= 0; i--) if (this._plan[i].id === id) { this._back(this._plan[i]); this._plan.splice(i, 1); }
  }
  get busy(): boolean { return this._plan.length !== 0 || this._speech.length !== 0; }
  answers(away: string[]): number {
    let n = 0;
    away.length = 0;
    for (const p of this._plan) {
      if (p.ask !== ASK.ANSWER) continue;
      n++;
      const e = this.h._bcBot(p.id);
      if (e === null || !this.h._bcMay(e, p.ask)) away.push(p.id);
    }
    return n;
  }
  types(id: string): boolean { for (const p of this._plan) if (p.id === id && p.ask === ASK.ANSWER) return true; return false; }
  private _late(p: BcPlan, e: EnemyTank | null): number { return p.ask === ASK.ANSWER && e !== null && e.hf.bcPal === 1 ? BC.PAL_LATE : p.late > BC.LATE ? p.late : BC.LATE; }

  mind(e: EnemyTank): BcMind {
    let m = this._minds.get(e.id);
    if (m === undefined) {
      const post = this._plays(e), style = post ? PLAIN : styleOf(styleSeed(e.displayName || e.id));
      m = { style, typing: post ? POST_TYPES : hfHash(e.hf.seed, 0x3b1d, 0), last: -1e9, topic: [], until: [], mute: 0, text: '' };
      this._minds.set(e.id, m);
    }
    return m;
  }
  mute(e: EnemyTank, until: number): void { this.mind(e).mute = until; this.hush(e.id); this._stopSpeech(e.id); }
  waitOf(e: EnemyTank, ti: number): number {
    const m = this._minds.get(e.id);
    if (m === undefined) return 0;
    const k = m.topic.indexOf(ti + 1);
    return k < 0 ? 0 : m.until[k];
  }
  private _setWait(m: BcMind, ti: number, until: number): void {
    let k = m.topic.indexOf(ti + 1);
    if (k < 0) {
      if (m.topic.length < WAITS) { k = m.topic.length; m.topic.push(0); m.until.push(0); }
      else { k = 0; for (let i = 1; i < WAITS; i++) if (m.until[i] < m.until[k]) k = i; }
    }
    m.topic[k] = ti + 1; m.until[k] = until;
  }

  offer(ti: number, e: EnemyTank, about: string, have: number, facts: BcFacts | null, ask: number, after = 0, late = 0, how: BcHow | null = null): boolean {
    const h = this.h, lv = h._bcLevel();
    if (!(lv > 0) || ti < 0) return this._no(WHY.OFF);
    const bank = bankOf(ti);
    if (bank === null) return this._no(WHY.NO_BANK);
    if (!h._bcMay(e, ask)) return this._no(WHY.UNSEEN);
    if (ask !== ASK.MODE && h._bcScene()) return this._no(WHY.SCENE);
    const now = h._bcNow(), tp = topicOf(ti)!, m = this.mind(e), ans = ask === ASK.ANSWER;
    if (!ans) {
      if (now < m.mute && ask !== ASK.MODE) return this._no(WHY.OFF);
      if (now - m.last < (tp.pri >= BC.PRI_OVER ? BC.STRONG_GAP : BC.BOT_GAP)) return this._no(WHY.SPOKE);
      if (ask !== ASK.MODE && now - this._his < BC.HIS_FIRST && this._waits(ti, tp.pri)) return this._no(WHY.HEARD);
      if (this.waitOf(e, ti) > now) return this._no(WHY.SAID);
      if (tp.talk !== true && now - (this._topicAt[ti] ?? -1e9) < BC.TOPIC_GAP) return this._no(WHY.HEARD);
      if (ask === ASK.OWN && this._next(e) >= lv * (BC.SPEAK_LO + (BC.SPEAK_HI - BC.SPEAK_LO) * hfHash(e.hf.seed, 0x6c31, 0))) return this._no(WHY.DICE);
    }
    if (!this._room(e, tp.pri, ask, now)) return this._no(WHY.FULL);
    const fx = this._facts(tp, e, about, facts, isScene(ti)), can = factBits(tp, fx);
    const bag = this._bag(ti, bank, e);
    const to = tp.names === true && about !== '' && about !== BC_PLAYER && !!fx.name;
    const src = (l: number): string => { const s = bank.lines[l]; return to && !s.includes('{name}') && !OF_HIM.test(s) ? s + ' {name}' : s; };
    const fits = (l: number): boolean => (bank.uses[l] & ~can) === 0 && (how === null || !how.not || !YES_NO.test(bank.lines[l])) && plainLine(src(l), fx).length <= BC_MAX_LEN;
    const ok = (l: number): boolean => fits(l) && !this._heard(bareLine(plainLine(src(l), fx)), now);
    let L = -1;
    if (isScene(ti)) L = how !== null && how.same >= 0 ? this._always(bank, have, how.same, fits) : this._best(bag, bank, have, ok, fits);
    else L = have !== 0 && tp.only === true ? takeLine(bag, bank, have, this._rnd, (l) => bank.need[l] !== 0 && ok(l)) : have !== 0 && this._rnd.next() < BC.CASE_FIRST ? takeCaseLine(bag, bank, have, ok) : -1;
    if (L < 0 && !isScene(ti)) L = takeLine(bag, bank, have, this._rnd, ok);
    if (L < 0) return this._no(WHY.NO_LINE);
    this.said = plainLine(src(L), fx);
    if (how !== null && how.same >= 0 && how.told !== undefined && how.told.includes(this.said)) return this._no(WHY.TOLD);
    const text = this._plays(e) ? this.said : writeLine(src(L), m.style, tp.mood, tp.heat, fx, this._rnd, noSlip);
    if (text === '') { giveBack(bag, L); return this._no(WHY.NO_LINE); }
    let from = now + after;
    for (const p of this._plan) if (p.id === e.id && p.at > from) from = p.at;
    const at = Math.max(from + typeMs(text.length, m.typing, this._rnd.next(), ans), m.last + BC.TALK_GAP, now);
    this._plan.push({ id: e.id, ti, line: L, own: '', text, bare: bareLine(plainLine(src(L), fx)), at, pri: tp.pri, ask, about, late });
    if (!ans) { this._setWait(m, ti, at + this._wait()); this._topicAt[ti] = at; }
    this.why = WHY.PLANNED; this.due = at; this.last = bank.lines[L];
    return true;
  }
  private _no(why: number): boolean { this.why = why; return false; }
  private _best(bag: Bag, bank: Bank, have: number, ok: (l: number) => boolean, fits: (l: number) => boolean): number {
    for (let k = 0; k < 8; k++) {
      const own = (k & 2) === 0, first = (k & 1) === 0, go = k < 4 ? ok : fits;
      if (own && have === 0) continue;
      const L = takeLine(bag, bank, have, this._rnd, (l) => (bank.need[l] !== 0) === own && (!first || bank.first![l] !== 0) && go(l));
      if (L >= 0) return L;
    }
    return -1;
  }
  private _always(bank: Bank, have: number, same: number, fits: (l: number) => boolean): number {
    const L: number[] = [];
    for (let k = have === 0 ? 2 : 0; k < 4 && L.length === 0; k++) for (let l = 0; l < bank.lines.length; l++) if (((bank.need[l] & have) >>> 0) === bank.need[l] && (bank.need[l] !== 0) === k < 2 && ((k & 1) === 1 || bank.first![l] !== 0) && fits(l)) L.push(l);
    return L.length === 0 ? -1 : L[Math.min(L.length - 1, Math.floor(same * L.length))];
  }
  can(ti: number, have: number, facts: BcFacts | null): boolean {
    const bank = bankOf(ti);
    if (bank === null) return false;
    const can = factBits(topicOf(ti)!, facts ?? {});
    for (let l = 0; l < bank.lines.length; l++) if (bank.need[l] !== 0 && ((bank.need[l] & have) >>> 0) === bank.need[l] && (bank.uses[l] & ~can) === 0) return true;
    return false;
  }
  sayText(e: EnemyTank, text: string, pri: number, after: number, own = '', line = -1): boolean {
    const h = this.h;
    if (!(h._bcLevel() > 0)) return this._no(WHY.OFF);
    if (!h._bcMay(e, ASK.MODE)) return this._no(WHY.UNSEEN);
    const now = h._bcNow(), m = this.mind(e);
    if (!this._room(e, pri, ASK.MODE, now)) return this._no(WHY.FULL);
    const at = now + after + typeMs(text.length, m.typing, this._next(e), false);
    this._plan.push({ id: e.id, ti: -1, line, own, text, bare: bareLine(text), at, pri, ask: ASK.MODE, about: '', late: 0 });
    this.why = WHY.PLANNED;
    return true;
  }

  private _plays(e: EnemyTank): boolean { return (this.h._bcRole?.(e) ?? '') !== ''; }
  answer(e: EnemyTank, text: string, after: number): boolean {
    const h = this.h;
    if (!(h._bcLevel() > 0)) return this._no(WHY.OFF);
    if (!h._bcMay(e, ASK.ANSWER)) return this._no(WHY.UNSEEN);
    if (h._bcScene()) return this._no(WHY.SCENE);
    const now = h._bcNow(), m = this.mind(e);
    this._room(e, PRI.ANSWER, ASK.ANSWER, now);
    let from = now + after;
    for (const p of this._plan) if (p.id === e.id && p.at > from) from = p.at;
    const at = Math.max(from + typeMs(text.length, m.typing, this._next(e), true), m.last + BC.TALK_GAP, now);
    this._plan.push({ id: e.id, ti: -1, line: -1, own: '', text, bare: bareLine(text), at, pri: PRI.ANSWER, ask: ASK.ANSWER, about: '', late: 0 });
    this.why = WHY.PLANNED; this.due = at; this.last = this.said = text;
    return true;
  }

  mode(e: EnemyTank, what: string, key: string, lines: readonly string[] | null, after: number, about: string): boolean {
    if (what !== '') {
      const k = what.indexOf('#'), ti = topicAt(k < 0 ? what : what.slice(0, k));
      if (ti < 0) return this._no(WHY.NO_BANK);
      const c = k < 0 ? '' : what.slice(k + 1), tp = BC_TOPICS[ti];
      return this.offer(ti, e, about, c !== '' && tp.cases !== undefined && tp.cases.indexOf(c) >= 0 ? caseBits(tp, [c]) : 0, null, ASK.MODE, after);
    }
    if (lines === null || lines.length === 0 || !(this.h._bcLevel() > 0)) return this._no(WHY.NO_BANK);
    if (this.h._bcNow() - this.mind(e).last < BC.STRONG_GAP) return this._no(WHY.SPOKE);
    let o = this._own.get(key);
    if (o === undefined || o.bank.lines.length !== lines.length) {
      this._next(e);
      o = { bag: newBag(lines.length, this._rnd), bank: { lines: lines.slice(), need: new Uint32Array(lines.length), uses: new Uint32Array(lines.length) } };
      this._own.set(key, o);
    }
    const L = takeLine(o.bag, o.bank, 0, this._rnd, (l) => lines[l].trim() !== '');
    if (L < 0) return this._no(WHY.NO_LINE);
    if (this.sayText(e, lines[L], PRI.MODE, after, key, L)) return true;
    giveBack(o.bag, L);
    return false;
  }

  speech(e: EnemyTank, text: string, after: number): boolean {
    if (!(this.h._bcLevel() > 0) || text.trim() === '') return this._no(WHY.OFF);
    this._speech.push({ id: e.id, text, at: this.h._bcNow() + after, first: !this.tells(e.id) });
    this.why = WHY.PLANNED;
    return true;
  }
  tells(id: string): boolean { for (const s of this._speech) if (s.id === id) return true; return false; }
  private _stopSpeech(id: string): void { for (let i = this._speech.length - 1; i >= 0; i--) if (this._speech[i].id === id) this._speech.splice(i, 1); }
  private _tell(now: number): void {
    const h = this.h, S = this._speech;
    for (let i = 0; i < S.length; i++) {
      const s = S[i];
      let k = 0;
      while (S[k].id !== s.id) k++;
      if (k !== i) continue;
      const e = h._bcBot(s.id);
      if (e === null || !e.active || e.isDying || !(h._bcLevel() > 0)) { this._stopSpeech(s.id); i = -1; continue; }
      if (now < s.at) continue;
      if (this.types(s.id) || this.rests) { s.at = now; continue; }
      const m = this.mind(e);
      if (now - m.last < BCR.GAP) continue;
      if (now - this._his < BCR.HIS || h._bcScene() || !h._bcMay(e, ASK.MODE) || !h.chat.say(s.id, s.text, now)) { if (now - s.at > BCR.LATE && !s.first) { this._stopSpeech(s.id); i = -1; } continue; }
      m.last = now; m.text = s.text;
      S.splice(i, 1);
      for (let n = i; n < S.length; n++) if (S[n].id === s.id) { S[n].at = Math.max(S[n].at, now); break; }
      return;
    }
  }

  private _room(e: EnemyTank, pri: number, ask: number, now: number): boolean {
    if (ask === ASK.ANSWER) {
      let n = 0, least = -1;
      for (let i = 0; i < this._plan.length; i++) {
        const p = this._plan[i];
        if (p.id !== e.id) continue;
        if (p.ask !== ASK.ANSWER) { this._cut(i); i--; continue; }
        n++;
        if (least < 0 || p.pri < this._plan[least].pri) least = i;
      }
      if (n >= BC.ANS_MOST) this._cut(least);
      return true;
    }
    let mine = -1, planned = 0, low = -1;
    for (let i = 0; i < this._plan.length; i++) {
      const p = this._plan[i];
      if (p.id === e.id && (mine < 0 || p.pri > this._plan[mine].pri)) mine = i;
      if (p.ask !== ASK.ANSWER) { planned++; if (p.pri < pri && (low < 0 || p.pri < this._plan[low].pri)) low = i; }
    }
    if (mine >= 0) {
      if (this._plan[mine].pri >= pri) return false;
      this._cut(mine);
      return true;
    }
    if (this.h.chat.liveCount(e.id, now) >= CHAT_MAX_LIVE) return false;
    const over = pri >= BC.PRI_OVER;
    if (!over && ask !== ASK.MODE && this._alive(this._minute, now) + planned >= BC.PER_MIN) return false;
    if (this._alive(this._up, now) + planned < BC.UP_OWN + (over ? BC.UP_OVER : 0)) return true;
    if (low < 0) return false;
    this._cut(low);
    return true;
  }
  private _cut(i: number): void { this._back(this._plan[i]); this._plan.splice(i, 1); }
  private _back(p: BcPlan): void {
    if (p.ti < 0) { const o = p.line < 0 ? undefined : this._own.get(p.own); if (o !== undefined) giveBack(o.bag, p.line); return; }
    const bag = this._bags[p.ti];
    if (bag) giveBack(bag, p.line);
    const m = this._minds.get(p.id);
    if (m !== undefined && p.ask !== ASK.ANSWER) this._setWait(m, p.ti, 0);
    if (p.ask !== ASK.ANSWER && this._topicAt[p.ti] === p.at) this._topicAt[p.ti] = -1e9;
  }

  step(now: number): void {
    if (this._speech.length !== 0) this._tell(now);
    for (let i = 0; i < this._plan.length; i++) {
      const p = this._plan[i];
      if (now < p.at) continue;
      const e = this.h._bcBot(p.id);
      if (now - p.at <= this._late(p, e) && e !== null && e.active && !e.isDying && !this.h._bcMay(e, p.ask)) continue;
      this._plan.splice(i, 1); i--;
      this._say(p, now);
    }
  }
  private _say(p: BcPlan, now: number): void {
    const h = this.h, e = h._bcBot(p.id), tp: BcTopic | null = p.ti < 0 ? null : topicOf(p.ti)!, ans = p.ask === ASK.ANSWER;
    if (now - p.at > this._late(p, e) || e === null || !(h._bcLevel() > 0) || !h._bcMay(e, p.ask) || (p.ask !== ASK.MODE && h._bcScene()) ||
        (tp !== null && tp.still !== undefined && !h._bcTrue(tp.still, e, p.about)) || (tp !== null && tp.calm !== undefined && this._ofCase(p, tp) && !h._bcTrue('calm', e, p.about)) ||
        !(ans ? h.chat.sayOver(p.id, p.text, now) : h.chat.say(p.id, p.text, now))) { this._back(p); return; }
    const m = this.mind(e);
    if (!ans) { this._up.push(now + CHAT_LIFE_MS); this._minute.push(now + 60000); }
    if (p.ti >= 0) { this._setWait(m, p.ti, now + this._wait()); this._topicAt[p.ti] = now; }
    m.last = now; m.text = p.text;
    if (this._recent.length < BC.RECENT) { this._recent.push(p.bare); this._recentAt.push(now); }
    else { this._recent[this._recentI] = p.bare; this._recentAt[this._recentI] = now; this._recentI = (this._recentI + 1) % BC.RECENT; }
    if (p.ti >= 0) h._bcSaid(e, p.ti, p.about, p.ask);
  }

  private _ofCase(p: BcPlan, tp: BcTopic): boolean { const b = bankOf(p.ti); return b !== null && p.line >= 0 && (b.need[p.line] & caseBits(tp, tp.calm!)) !== 0; }
  private _next(e: EnemyTank): number {
    if (!this._seeded) { this._seeded = true; seedStream(this._rnd, e.hf.seed, 0x1277, 1, 2); }
    return this._rnd.next();
  }
  private _bag(ti: number, bank: Bank, e: EnemyTank): Bag {
    let b = this._bags[ti];
    if (!b) { this._next(e); b = newBag(bank.lines.length, this._rnd); while (this._bags.length <= ti) this._bags.push(null); this._bags[ti] = b; }
    return b;
  }
  private _wait(): number { return BC.TOPIC_WAIT_LO + (BC.TOPIC_WAIT_HI - BC.TOPIC_WAIT_LO) * this._rnd.next(); }
  private _heard(bare: string, now: number): boolean {
    for (let i = 0; i < this._recent.length; i++) if (this._recent[i] === bare && now - this._recentAt[i] < BC.SAME_TEXT) return true;
    for (const p of this._plan) if (p.bare === bare) return true;
    return false;
  }
  private _alive(a: number[], now: number): number {
    for (let i = a.length - 1; i >= 0; i--) if (a[i] <= now) a.splice(i, 1);
    return a.length;
  }
  private _facts(tp: BcTopic, e: EnemyTank, about: string, more: BcFacts | null, scene: boolean): BcFacts {
    const out: BcFacts = {};
    if (tp.facts === undefined) return out;
    for (const f of tp.facts) {
      if (more !== null && more[f] !== undefined) out[f] = more[f];
      else if (about !== '' && f === 'name') out[f] = sayName(this.h._bcNameOf(about));
      else if (about !== '' && f === 'tank' && !scene) { const w = sayName(this.h._bcTankOf(about)); out[f] = w.length <= SAY_NAME_MAX ? w : ''; }
      else if (f === 'side' && !scene) out[f] = this.h._bcSideOf(e);
    }
    return out;
  }
}

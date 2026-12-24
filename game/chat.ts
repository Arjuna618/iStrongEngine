import { CHAT, CHAT_FADE_MS, CHAT_LIFE_MS, CHAT_MAX_LEN, CHAT_MAX_LIVE, chatCut, chatIsBlank } from './chatRules';

export interface ChatLine {
  text: string;
  born: number;
}

export interface ChatSpeaker {
  id: string;
  lines: ChatLine[];
}

export const CHAT_PLAYER_ID = '#player';

const PART_MS = 3400, PARTS_MOST = 8;
function partsOf(text: string): string[] {
  const out: string[] = [];
  let now = '';
  for (const w of text.trim().split(/\s+/)) {
    if (now !== '' && now.length + 1 + w.length > CHAT_MAX_LEN) { out.push(now); now = ''; }
    now = now === '' ? w : now + ' ' + w;
    while (now.length > CHAT_MAX_LEN) { const c = chatCut(now); out.push(c); now = now.slice(c.length); }
  }
  if (now !== '') out.push(now);
  return out.slice(0, PARTS_MOST);
}

function sweepOne(this: number, sp: ChatSpeaker, id: string, all: Map<string, ChatSpeaker>): void {
  let n = 0;
  while (n < sp.lines.length && this - sp.lines[n].born >= CHAT_LIFE_MS) n++;
  if (n === 0) return;
  sp.lines.splice(0, n);
  if (sp.lines.length === 0) all.delete(id);
}

export class ChatRecord {
  readonly speakers = new Map<string, ChatSpeaker>();

  boxOpen = false;
  boxSince = -1e9;
  unknownInARow = 0;
  commandsRefused = false;

  say(id: string, text: string, now: number): boolean {
    if (CHAT.ON === 0) return false;
    const t = chatCut(text);
    if (chatIsBlank(t)) return false;
    let sp = this.speakers.get(id);
    if (sp === undefined) { sp = { id, lines: [] }; this.speakers.set(id, sp); }
    this.prune(sp, now);
    if (sp.lines.length >= CHAT_MAX_LIVE) return false;
    sp.lines.push({ text: t, born: now });
    return true;
  }

  sayOver(id: string, text: string, now: number): boolean {
    if (CHAT.ON === 0) return false;
    const t = chatCut(text);
    if (chatIsBlank(t)) return false;
    let sp = this.speakers.get(id);
    if (sp === undefined) { sp = { id, lines: [] }; this.speakers.set(id, sp); }
    this.prune(sp, now);
    const leaves = now - (CHAT_LIFE_MS - CHAT_FADE_MS);
    let stay = 0;
    for (let i = 0; i < sp.lines.length; i++) if (sp.lines[i].born > leaves) stay++;
    for (let i = 0; i < sp.lines.length && stay >= CHAT_MAX_LIVE; i++) if (sp.lines[i].born > leaves) { sp.lines[i].born = leaves; stay--; }
    sp.lines.push({ text: t, born: now });
    return true;
  }

  private _rest: { id: string; text: string; at: number }[] = [];
  get waiting(): boolean { return this._rest.length !== 0; }
  sayLong(id: string, text: string, now: number): void {
    if (text.length <= CHAT_MAX_LEN) { this.say(id, text, now); return; }
    const p = partsOf(text);
    if (p.length === 0) return;
    this.say(id, p[0], now);
    for (let i = 1; i < p.length; i++) this._rest.push({ id, text: p[i], at: now + i * PART_MS });
  }
  tick(now: number): void {
    for (let i = 0; i < this._rest.length; i++) {
      const r = this._rest[i];
      if (now < r.at || (!this.say(r.id, r.text, now) && now - r.at < CHAT_LIFE_MS)) continue;
      this._rest.splice(i, 1); i--;
    }
  }

  liveCount(id: string, now: number): number {
    const sp = this.speakers.get(id);
    if (sp === undefined) return 0;
    this.prune(sp, now);
    return sp.lines.length;
  }

  sweep(now: number): void { this.speakers.forEach(sweepOne, now); }

  prune(sp: ChatSpeaker, now: number): void {
    let n = 0;
    while (n < sp.lines.length && now - sp.lines[n].born >= CHAT_LIFE_MS) n++;
    if (n > 0) sp.lines.splice(0, n);
  }

  drop(id: string): void {
    this.speakers.delete(id);
    for (let i = this._rest.length - 1; i >= 0; i--) if (this._rest[i].id === id) this._rest.splice(i, 1);
  }

  openBox(nowReal: number): void { if (!this.boxOpen) { this.boxOpen = true; this.boxSince = nowReal; this._notify(); } }
  closeBox(nowReal: number): void { if (this.boxOpen) { this.boxOpen = false; this.boxSince = nowReal; this._notify(); } }

  private _subs: (() => void)[] = [];
  readonly subscribe = (fn: () => void): (() => void) => this._subscribe(fn);
  private _subscribe(fn: () => void): () => void {
    this._subs.push(fn);
    return () => { const i = this._subs.indexOf(fn); if (i >= 0) this._subs.splice(i, 1); };
  }
  readonly isOpen = (): boolean => this.boxOpen;
  mcRevive(): void {
    this._subs = [];
    const self = this as unknown as { subscribe: (fn: () => void) => () => void; isOpen: () => boolean };
    self.subscribe = (fn) => this._subscribe(fn);
    self.isOpen = () => this.boxOpen;
  }
  private _notify(): void { const s = this._subs.slice(); for (let i = 0; i < s.length; i++) s[i](); }

  reset(): void {
    this.speakers.clear();
    this._rest.length = 0;
    const was = this.boxOpen;
    this.boxOpen = false;
    this.boxSince = -1e9;
    this.unknownInARow = 0;
    this.commandsRefused = false;
    if (was) this._notify();
  }
}

import { GameLogic, RoundShell, BotShell, ShapeShell } from '../GameLogic';
import { HfShell } from '../humanFeel';
import { mapLineOf } from '../MapSystem';
import { Vector } from '../../utils/MathUtils';
import type { StepAccumulator } from '../fixedStep';
import { packWorld, unpackWorld, LibIndex, warmSample, REBUILD_STATS } from './handover';
import { MirrorView, type MirrorMsg } from './mirror';
import { WORLD_CLASSES, HOT_CLASSES } from './worldClasses';
import { WORLD_MODULES } from './worldModules';
import { VOID_CALLS } from './viewNames';
import { makeViewSpec, PAUSE_QUESTIONS, CALLS_VIEW, CALLS_BOTH, CALLS_SPLIT, CALLS_WORKER, PAGE_OWN, PAGE_ONLY, INTERP_MARKS } from './viewSpec';
import { guardHeapShare, GUARD_HEAP_EVERY_MS } from '../crashGuard';
import { SMALL_FIX } from '../smallFixSwitch';
import { isGameDark } from '../../utils/gameColors';
import { packWireRows, packRowUnbuilt } from '../istrong/packStore';
let _wanted: boolean | null = null;
export function mcWanted(): boolean {
  if (_wanted === null) {
    if (typeof location === 'undefined') _wanted = false;
    else { const m = /[?&]mc=([01])(?:&|$)/.exec(location.search); _wanted = m === null || m[1] === '1'; }
  }
  return _wanted;
}
function mcForced(): boolean {
  return typeof location !== 'undefined' && /[?&]mc=1(?:&|$)/.test(location.search);
}
let _supported: boolean | null = null;
export function mcSupported(): boolean {
  if (_supported === null) {
    if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined' || typeof structuredClone !== 'function' || typeof MessageChannel === 'undefined') _supported = false;
    else if (mcForced()) _supported = true;
    else {
      const nav = typeof navigator !== 'undefined' ? (navigator as any) : null;
      const threads = nav !== null && typeof nav.hardwareConcurrency === 'number' ? nav.hardwareConcurrency : 0;
      const memGB = nav !== null && typeof nav.deviceMemory === 'number' ? nav.deviceMemory : 8;
      _supported = threads >= 4 && memGB >= 4;
      if (SMALL_FIX.MC1133B !== 0 && nav !== null && nav.brave !== undefined && nav.brave !== null) _supported = true;
    }
  }
  return _supported;
}

type Phase = 'off' | 'early' | 'starting' | 'on' | 'ending';
const PLAIN_PLAY_MS = 250;
const EARLY_AFTER_MS = 250;
const EARLY_FRAME_CALLS: ReadonlySet<string> = new Set(['update', 'fixedStepBegin', 'fixedStepEnd', 'fixedStepUpdate', 'fixedStepFramePump', 'tripFrame']);
const EARLY_BOTH_CALLS: ReadonlySet<string> = new Set(['handleMouseDown', 'handleMouseUp', 'handleMouseRightDown', 'handleMouseRightUp']);
const QUIET_AFTER_BACK_MS = 500;
const READY_WAIT_MS = 5000, BACK_WAIT_MS = 2000, STEP_WAIT_MS = 1500;
const SLOW_BACK_WAIT_MS = 15000;
const SETTLE_CAP_MS = 3000;
const LAG_WINDOW_S = 1, LAG_MARGIN_S = 0.001, LAG_RISE = 0.25, LAG_FALL = 0.02;

export class McSession {
  phase: Phase = 'off';
  private worker: Worker | null = null;
  private workerUp = false;
  private workerDead = false;
  private warmSent = false;
  private fed: unknown[] = [];
  private fedArr: unknown = null;
  private fedRev = -1;
  private feedPer = 8;
  private startAt = -1; private backAskAt = -1;
  private sentAt = -1; private pageSeedMs = -1;
  private shownAt = -1; private refusedAt = -1;
  private view: GameLogic | null = null;
  private pageAcc: StepAccumulator | null = null;
  private mirror: MirrorView | null = null;
  private inbox: any[] = [];
  private calls: unknown[] = [];
  private themeSent: boolean | null = null;
  private sendTheme(): void {
    if (SMALL_FIX.CH068 === 0 || this.worker === null) return;
    const dk = isGameDark();
    if (dk === this.themeSent) return;
    try { this.worker.postMessage({ t: 'theme', dk }); this.themeSent = dk; } catch { }
  }
  private seq = 0;
  private fsOn = true;
  private aAcc = 0; private aDt = 0; private aSteps = 0; private aAt = 0;
  private pt = 0;
  private pq: any[] = [];
  private pqNew = 0;
  private due = 0;
  private at = 0;
  private lag = 0;
  private late1 = 0; private late2 = 0; private latePrev = 0; private lateAt = 0;
  private earlyV: GameLogic | null = null;
  private earlyReady = false;
  private earlyBlocked = false;
  private pauseSince = -1;
  private earlyPt = -1;
  private stepSec = 1 / 60;
  private plainSince = -1;
  private backAt = -1e9;
  private wrapped: string[] = [];
  private depth = 0;
  private afterBack: (() => void)[] = [];
  private voids = new Set<string>(VOID_CALLS);
  private callBacksAt: number[] = [];
  private callFlap = false;
  private refusedHere = false;
  private slowBacks = 0;
  private handState: Record<string, unknown> | null = null;
  private guardPf = 0; private guardPh = -1; private guardHeapAt = -1e9;
  private phaseAt = 0; private heardAt = 0; private tickAt = 0;
  stats = { handovers: 0, backs: 0, takeovers: 0, early: 0, earlyUsed: 0, earlyLost: 0, deltas: 0, lastWhy: '', lastSize: 0, applyMs: 0, errors: 0, lastError: '', unknownCalls: new Map<string, number>(), refusals: [] as string[], ready: null as unknown, info: null as unknown, warmMs: -1, libMs: 0, libSends: 0, libMaxMs: 0, libCuts: 0, libDoneAt: -1, packMs: -1, freezeMs: -1, backMs: -1, hand: null as unknown, back: null as unknown, guardTrips: 0 };

  private coresWhy = '?'; private coresText = '';
  coresLine(v: GameLogic): string {
    let why: string;
    if (this.phase === 'early' && this.earlyV === v) why = this.earlyReady ? 'paused, two cores ready for the resume' : 'paused, two cores getting ready';
    else if (this.view === v && this.phase === 'on') why = '';
    else if (this.view === v && this.phase === 'starting') why = 'moving to the second core';
    else if (this.view === v && this.phase === 'ending') why = 'coming back to one core';
    else if (!mcWanted()) why = 'turned off by mc=0 in the address';
    else if (!mcSupported()) why = 'this browser cannot run it';
    else if (this.workerDead) why = 'the second core stopped for this visit';
    else if (this.refusedHere || this.callFlap) why = 'this match stays on one core';
    else { why = this.plainWhy(v); if (why === '') why = 'moving to the second core in a moment'; }
    if (why !== this.coresWhy) { this.coresWhy = why; this.coresText = why === '' ? 'Cores: 2' : 'Cores: 1 (' + why + ')'; }
    return this.coresText;
  }

  holds(v: GameLogic): boolean { return this.view === v; }

  private ensureWorker(): boolean {
    if (this.worker !== null) return true;
    if (this.workerDead) return false;
    try {
      const seed = {
        search: typeof location !== 'undefined' ? location.search : '',
        oldFix: typeof (globalThis as any).__ISTRONG_OLD_FIX === 'string' ? (globalThis as any).__ISTRONG_OLD_FIX : '',
        dpr: typeof devicePixelRatio === 'number' ? devicePixelRatio : 1,
        w: typeof innerWidth === 'number' ? innerWidth : 2560, h: typeof innerHeight === 'number' ? innerHeight : 1440,
        origin: performance.timeOrigin,
      };
      const w = new Worker(new URL('./simWorker.ts', import.meta.url), { type: 'module', name: JSON.stringify(seed) });
      w.onmessage = (ev: MessageEvent) => {
        const m = ev.data;
        if (m && m.t === 'up') { this.workerUp = true; return; }
        if (m && m.t === 'warmed') { this.stats.warmMs = m.ms; return; }
        this.inbox.push(m);
      };
      w.onerror = (ev: ErrorEvent) => { this.stats.errors++; this.stats.lastError = 'worker: ' + String(ev.message || 'error').slice(0, 200); this.workerDead = true; this.fail(); };
      this.worker = w;
      this.themeSent = null;
      return true;
    } catch (e) {
      this.workerDead = true;
      this.stats.lastError = 'no worker: ' + String((e as any)?.message ?? e).slice(0, 200);
      return false;
    }
  }

  private plainWhy(v: GameLogic, pauseAside = false, menuAside = false): string {
    const s = v.state as any;
    if (s.isTestMode !== true) return 'not in a match';
    if ((v as any).playSessionActive !== true) return 'no Play session';
    if (s.paused === true && !pauseAside) return 'paused';
    if ((v as any)._fsActive !== true) return 'no fixed step';
    if ((v as any)._trip != null) return 'a trip';
    if (s.isDebugMenuOpen === true && !menuAside) return 'the debug menu is open';
    if ((v as any).crashGuardOn === true) return 'the crash guard holds';
    if (s.debugShowAILogic === true) return 'the AI overlay is on';
    if (s.dbgAiLight === true && (v as any).dark !== undefined && (v as any).dark.live === true) return 'the light outlines are on';
    if (s.dbgHudRoleRepair === true && (v as any).roleSenseActive === true) return 'the role line of the debug HUD is on';
    if (SMALL_FIX.MC1117 !== 0 && s.debugMode === true && s.dbgHudWaves === true) return 'the Map Events line of the debug HUD is on';
    if (SMALL_FIX.MC1117 !== 0 && (v as any).mevMonitorUp === true) return 'the Map Events Monitor is open';
    if (SMALL_FIX.MC1117 !== 0 && s.debugMode === true && s.dbgShowAreaMarks === true) return 'the Custom Area names are on';
    return '';
  }
  private plain(v: GameLogic): boolean { return this.plainWhy(v) === ''; }
  private encodeArg(x: unknown, depth: number): { ok: boolean; v: unknown } {
    if (x === null || typeof x !== 'object') return typeof x === 'function' ? { ok: false, v: null } : { ok: true, v: x };
    if (depth > 8) return { ok: false, v: null };
    const id = this.mirror !== null ? this.mirror.ids.get(x) : undefined;
    if (id !== undefined) return { ok: true, v: { __mcRef: id } };
    if (Array.isArray(x)) { const out: unknown[] = []; for (const e of x) { const r = this.encodeArg(e, depth + 1); if (!r.ok) return r; out.push(r.v); } return { ok: true, v: out }; }
    const pr = Object.getPrototypeOf(x);
    const copy = (): { ok: boolean; v: unknown } => { const out: Record<string, unknown> = {}; for (const k of Object.keys(x as object)) { const r = this.encodeArg((x as any)[k], depth + 1); if (!r.ok) return r; out[k] = r.v; } return { ok: true, v: out }; };
    if (pr === Object.prototype || pr === null) return copy();
    for (const k of Object.keys(WORLD_CLASSES)) if ((WORLD_CLASSES as any)[k].prototype === pr) { const r = copy(); return r.ok ? { ok: true, v: { __mcCls: k, v: r.v } } : r; }
    return { ok: false, v: null };
  }

  settled(v?: GameLogic): Promise<void> {
    const eng = v ?? this.view;
    if (!mcWanted() || !mcSupported() || this.workerDead || eng === null) return Promise.resolve();
    const t0 = performance.now();
    return new Promise<void>((resolve) => {
      const look = (): void => {
        if (this.phase === 'on' && this.shownAt >= t0) { resolve(); return; }
        if (this.workerDead || this.refusedAt >= t0 || this.refusedHere || this.callFlap || performance.now() - t0 > SETTLE_CAP_MS) { resolve(); return; }
        if (this.phase === 'off') {
          const why = this.plainWhy(eng);
          if (why !== '' && why !== 'a trip' && why !== 'not in a match' && why !== 'no Play session' && why !== 'no fixed step') { resolve(); return; }
        }
        setTimeout(look, 16);
      };
      look();
    });
  }

  whole(v: GameLogic, keepEarly = false): Promise<void> {
    if (this.phase === 'early') { if (this.earlyV === v && !(keepEarly && SMALL_FIX.R1184 !== 0)) this.earlyLetGo('the page leaves the match'); return Promise.resolve(); }
    if (this.view !== v || this.phase === 'off') return Promise.resolve();
    this.handBack('the page needs the whole match');
    const t0 = performance.now();
    return new Promise<void>((resolve) => {
      const on = SMALL_FIX.R1195H !== 0 && SMALL_FIX.MC1187 !== 0;
      const look = (): void => {
        if (on && this.phase === 'ending' && this.view === v) this.drain();
        if (this.phase === 'off' || this.view !== v) { resolve(); return; }
        const cap = on && !this.workerDead ? SLOW_BACK_WAIT_MS + 500 : SETTLE_CAP_MS;
        if (performance.now() - t0 > cap) {
          if (on && this.phase === 'ending') { this.takeover('the page leaves the match: no hand-back in ' + cap + ' ms'); this.retire(); }
          resolve(); return;
        }
        setTimeout(look, 16);
      };
      look();
    });
  }

  maybeStart(v: GameLogic, acc: StepAccumulator, nowMs: number, dtMs = 16.7): void {
    if (this.phase === 'early') { this.earlyFrame(v, (dtMs > 50 ? 50 : dtMs) / 1000); return; }
    if (this.phase !== 'off' || !mcWanted() || !mcSupported()) return;
    if (SMALL_FIX.MCRETIRE !== 0 && this.workerDead) return;
    if (this.callFlap || this.refusedHere) {
      const why = this.plainWhy(v);
      if (why === 'not in a match' || why === 'no Play session') { this.callFlap = false; this.refusedHere = false; }
      else if (why === 'a trip') this.refusedHere = false;
      if (this.callFlap || this.refusedHere) return;
    }
    const fed = this.feedLib(v, Math.min(3, Math.max(0.5, dtMs * 0.2)));
    if (!this.plain(v)) {
      this.plainSince = -1;
      if (SMALL_FIX.MC1134 !== 0 && (v.state as any).paused === true && this.plainWhy(v, true, SMALL_FIX.R1184 !== 0) === '') {
        if (this.pauseSince < 0) this.pauseSince = nowMs;
        else if (!this.earlyBlocked && nowMs - this.pauseSince >= EARLY_AFTER_MS && fed && this.ensureWorker() && this.workerUp) this.startEarly(v, acc);
      } else { this.pauseSince = -1; this.earlyBlocked = false; }
      return;
    }
    this.pauseSince = -1; this.earlyBlocked = false;
    if (this.plainSince < 0) { this.plainSince = nowMs; this.prepare(v); return; }
    if (!this.warmSent) this.prepare(v);
    if (nowMs - this.plainSince < PLAIN_PLAY_MS || nowMs - this.backAt < QUIET_AFTER_BACK_MS) return;
    if (!fed || !this.ensureWorker() || !this.workerUp) return;
    this.start(v, acc);
  }

  private startEarly(v: GameLogic, acc: StepAccumulator): void {
    this.start(v, acc);
    if (this.phase !== 'starting') { this.earlyBlocked = true; return; }
    this.phase = 'early';
    this.earlyV = v; this.view = null;
    this.earlyReady = false;
    this.startAt = -1;
    this.stats.early++;
  }
  private earlyFrame(v: GameLogic, dtSec: number): void {
    this.drain();
    if (this.phase !== 'early') return;
    if (this.workerDead) { this.earlyLetGo('the worker stopped'); return; }
    if ((v.state as any).paused !== true) { this.earlyLetGo('the pause ended another way'); return; }
    const why = this.plainWhy(v, true, SMALL_FIX.R1184 !== 0);
    if (why !== '') { this.earlyLetGo('the pause is no longer plain: ' + why); return; }
    if (!this.earlyReady && performance.now() - this.phaseAt > READY_WAIT_MS) { this.earlyLetGo('the copy was not ready in ' + READY_WAIT_MS + ' ms'); return; }
    this.pt += dtSec;
    this.sendTheme();
    this.worker!.postMessage({ t: 'tick', dt: dtSec, pt: this.pt, calls: this.calls, pf: 0, ph: -1 });
    this.calls = [];
  }
  private earlyLetGo(why: string): void {
    if (this.phase !== 'early') return;
    const v = this.earlyV;
    if (v !== null) this.unwrap(v);
    this.stats.earlyLost++;
    this.stats.lastWhy = 'the early copy let go: ' + why;
    this.earlyBlocked = true;
    if (SMALL_FIX.G1259 !== 0 && !this.workerDead && this.worker) { try { this.worker.postMessage({ t: 'stop' }); } catch { } }
    this.end();
  }
  private earlyResume(v: GameLogic): void {
    if (this.phase !== 'early' || v.state.paused === true) return;
    if (!this.earlyReady) { this.earlyLetGo('the resume came before the copy was ready'); return; }
    this.phase = 'on';
    this.view = v; this.earlyV = null;
    const now = performance.now();
    this.phaseAt = now; this.heardAt = now; this.tickAt = now; this.shownAt = now;
    this.earlyPt = this.pt; this.due = this.pt - this.aAcc; this.lag = 0;
    this.late1 = 0; this.late2 = 0; this.latePrev = 0; this.lateAt = 0;
    this.pq.length = 0; this.pqNew = 0;
    this.stats.earlyUsed++;
  }

  private earlyTakes(v: GameLogic, orig: (...a: unknown[]) => unknown, id: unknown): boolean {
    if (!this.earlyReady || typeof id !== 'string') return false;
    this.depth++;
    try {
      if (orig.apply(v, [id, true]) !== true) return false;
      v.updateState({ isDebugMenuOpen: false });
      v.setPaused(false);
    } finally { this.depth--; }
    this.calls.push('takeOverTank', 1, id, 'updateState', 1, { isDebugMenuOpen: false }, 'setPaused', 1, false);
    this.earlyResume(v);
    return true;
  }

  private feedLib(v: GameLogic, budgetMs: number): boolean {
    const cur = v.state.tankLibrary as unknown[];
    const rev = (v as any).libraryRev;
    const f = this.fed;
    if (cur === this.fedArr && rev === this.fedRev && cur.length === f.length) return true;
    if (!Array.isArray(cur) || !this.ensureWorker()) return false;
    const w = this.worker!;
    const n = Math.min(f.length, cur.length);
    let i = 0;
    while (i < n && f[i] === cur[i]) i++;
    if (i < f.length) {
      try { w.postMessage({ t: 'libcut', n: i }); } catch { this.workerDead = true; return false; }
      f.length = i;
      this.stats.libCuts++;
    }
    const t0 = performance.now();
    while (f.length < cur.length && performance.now() - t0 < budgetMs) {
      const at = f.length, rows = cur.slice(at, Math.min(cur.length, at + this.feedPer));
      const s = performance.now();
      try { w.postMessage({ t: 'libpart', at, rows: packWireRows(rows as never) }); }
      catch (e) { this.stats.lastWhy = 'the library cannot be sent: ' + String((e as any)?.message ?? e).slice(0, 200); this.workerDead = true; return false; }
      const d = performance.now() - s;
      for (let k = 0; k < rows.length; k++) f.push(rows[k]);
      this.feedPer = d > 1.5 ? Math.max(1, this.feedPer >> 1) : d < 0.5 ? Math.min(256, this.feedPer * 2) : this.feedPer;
      this.stats.libMs += d; this.stats.libSends++;
      if (d > this.stats.libMaxMs) this.stats.libMaxMs = d;
    }
    if (f.length !== cur.length) return false;
    this.fedArr = cur; this.fedRev = rev;
    if (this.stats.libDoneAt < 0) this.stats.libDoneAt = performance.now();
    return true;
  }

  private prepare(v: GameLogic): void {
    if (!this.ensureWorker()) return;
    const w = this.worker!;
    if (this.warmSent) return;
    const samples: Record<string, Record<string, unknown>> = {};
    const bot = v.state.enemyTanks.find((e: any) => e && e.active);
    if (bot) { samples.BotShell = warmSample(bot); if ((bot as any).hf) samples.HfShell = warmSample((bot as any).hf); }
    const round = (v as any).bullets.find((b: any) => b && b.active);
    if (round) samples.RoundShell = warmSample(round);
    const shape = (v as any).floatingPolygons.find((p: any) => p && p.active);
    if (shape) samples.ShapeShell = warmSample(shape);
    samples.Vector = warmSample((v as any).tankPos);
    if (!bot) return;
    this.warmSent = true;
    try { w.postMessage({ t: 'warm', samples }); } catch (e) { this.stats.lastError = 'warm: ' + String((e as any)?.message ?? e).slice(0, 200); }
  }

  private start(v: GameLogic, acc: StepAccumulator): void {
    const w = this.worker!;
    const libArr = v.state.tankLibrary;
    const lib = new LibIndex().of(libArr);
    if (v.mapState) mapLineOf(v.mapState);
    let out;
    const tp0 = performance.now();
    try { out = packWorld(v, WORLD_CLASSES, { lib, mods: WORLD_MODULES, keepOwn: new Set(PAGE_ONLY), hot: HOT_CLASSES, libSkip: packRowUnbuilt }); }
    catch (e) { this.stats.lastWhy = 'refused: ' + String((e as any)?.message ?? e).slice(0, 300); this.stats.refusals = ((e as any)?.problems ?? []).slice(0, 40); this.backAt = performance.now(); this.refusedAt = this.backAt; this.refusedHere = true; return; }
    const seq = ++this.seq;
    this.startAt = tp0;
    this.sendTheme();
    try { w.postMessage({ t: 'handover', seq, pack: out.pack, acc: [acc.acc, acc.lastDt, acc.steps], libN: libArr.length, libSig: lib.sig }); }
    catch (e) { out.restore(); this.stats.lastWhy = 'not sent: ' + String((e as any)?.message ?? e).slice(0, 200); this.backAt = performance.now(); this.refusedAt = this.backAt; this.refusedHere = true; return; }
    this.sentAt = performance.now();
    out.restore();
    this.stats.packMs = performance.now() - tp0;
    const tq0 = performance.now();
    const makers: Record<string, () => any> = {
      RoundShell: () => new (RoundShell as any)(v), BotShell: () => new (BotShell as any)(v), ShapeShell: () => new (ShapeShell as any)(),
      HfShell: () => new (HfShell as any)(), Vector: () => new Vector(0, 0),
    };
    this.mirror = new MirrorView(v, makeViewSpec(v, [(RoundShell as any).prototype], [(RoundShell as any).prototype, (BotShell as any).prototype, (ShapeShell as any).prototype, (HfShell as any).prototype, Vector.prototype]), WORLD_CLASSES, lib, makers);
    this.mirror.seed();
    this.pageSeedMs = performance.now() - tq0;
    this.view = v; this.pageAcc = acc;
    this.handState = SMALL_FIX.MC1187 !== 0 ? ((v as any).state as Record<string, unknown>) : null;
    this.aAcc = acc.acc; this.aDt = acc.lastDt; this.aSteps = acc.steps; this.aAt = performance.now(); this.stepSec = acc.stepSec;
    this.pt = 0; this.pq.length = 0; this.pqNew = 0; this.due = -acc.acc; this.at = 0;
    this.lag = 0;
    this.earlyPt = -1;
    this.late1 = 0; this.late2 = 0; this.latePrev = 0; this.lateAt = 0;
    this.fsOn = true;
    this.calls.length = 0;
    this.wrap(v);
    this.phase = 'starting';
    this.phaseAt = performance.now(); this.heardAt = this.phaseAt;
    this.stats.handovers++;
  }

  frame(dt: number): boolean {
    this.drain();
    const v = this.view;
    if (v === null || this.phase === 'off') return this.fsOn;
    const nowMs = performance.now();
    if (this.phase === 'starting' && nowMs - this.phaseAt > READY_WAIT_MS) { this.refusedHere = true; this.takeover('the worker was not ready in ' + READY_WAIT_MS + ' ms'); this.retire(); return this.fsOn; }
    const backWait = SMALL_FIX.MC1187 !== 0 && !this.workerDead ? SLOW_BACK_WAIT_MS : BACK_WAIT_MS;
    if (this.phase === 'ending' && nowMs - this.phaseAt > backWait) { this.takeover('the worker did not hand the match back in ' + backWait + ' ms'); this.retire(); return this.fsOn; }
    if (nowMs - this.tickAt > STEP_WAIT_MS) this.heardAt = nowMs;
    if (this.phase === 'on' && nowMs - this.heardAt > STEP_WAIT_MS) {
      if (SMALL_FIX.MC1187 !== 0 && !this.workerDead) { this.slowBacks++; this.handBack('the worker sent no step for ' + STEP_WAIT_MS + ' ms'); return this.fsOn; }
      this.takeover('the worker sent no step for ' + STEP_WAIT_MS + ' ms'); this.retire(); return this.fsOn;
    }
    if (this.phase === 'on' || this.phase === 'starting') {
      this.pt += dt;
      this.sendTheme();
      this.worker!.postMessage({ t: 'tick', dt, pt: this.pt, calls: this.calls, pf: this.guardPf, ph: this.guardPh });
      this.calls = []; this.guardPf = 0;
      this.tickAt = nowMs;
      if (this.phase === 'on') { const why = this.plainWhy(v, SMALL_FIX.MC1140 !== 0); if (why !== '') { if (why === 'a trip' && SMALL_FIX.C150 !== 0) GameLogic.tripLoad?.cover?.(() => v.tripRuns()); this.handBack('play is no longer plain: ' + why); } }
    }
    if (SMALL_FIX.MC1133 !== 0) { this.playout(v, dt); return this.fsOn; }
    const e = Math.max(0, (performance.now() - this.aAt) / 1000);
    (v as any)._fsAheadMs = (this.aAcc + e) * 1000;
    return this.fsOn;
  }

  private playout(v: GameLogic, dt: number): void {
    const q = this.pq;
    for (let i = q.length - this.pqNew; i < q.length; i++) {
      const m = q[i];
      if (m.stepped !== true) continue;
      const late = this.pt - this.keyOf(m);
      if (late > this.late1) { this.late2 = this.late1; this.late1 = late; } else if (late > this.late2) this.late2 = late;
    }
    this.pqNew = 0;
    this.lateAt += dt;
    if (this.lateAt >= LAG_WINDOW_S) { this.lateAt = 0; this.latePrev = this.late2; this.late1 = 0; this.late2 = 0; }
    const need = (this.late2 > this.latePrev ? this.late2 : this.latePrev) + LAG_MARGIN_S;
    if (need > this.lag) { const up = this.lag + dt * LAG_RISE; this.lag = up < need ? up : need; }
    else if (need < this.lag) { const dn = this.lag - dt * LAG_FALL; this.lag = dn > need ? dn : need; }
    const at = this.pt - this.lag;
    while (q.length > 0 && (this.phase === 'ending' || this.keyOf(q[0]) <= at)) {
      this.applyOne(q.shift());
      if ((this.phase as Phase) === 'off') { q.length = 0; return; }
    }
    this.at = at;
    const ahead = at - this.due;
    (v as any)._fsAheadMs = (ahead < 0 ? 0 : ahead > this.stepSec ? this.stepSec : ahead) * 1000;
  }
  private keyOf(m: any): number { return m.stepped === true ? m.pt - m.acc[0] - m.acc[1] + this.stepSec : m.pt; }
  private applyOne(m: any): void {
    try { this.applyDelta(m); }
    catch (e) {
      this.stats.errors++; this.stats.lastError = 'apply: ' + String((e as any)?.message ?? e).slice(0, 200);
      this.refusedHere = true;
      this.handBack('the view could not follow the second core');
    }
  }
  private flushWaiting(): void {
    const q = this.pq;
    while (q.length > 0) {
      this.applyOne(q.shift());
      if ((this.phase as Phase) === 'off') { q.length = 0; return; }
    }
    this.pqNew = 0;
  }

  guardFrame(frameMs: number): void {
    if (this.phase === 'off') return;
    if (frameMs > this.guardPf) this.guardPf = frameMs;
    const now = performance.now();
    if (now - this.guardHeapAt >= GUARD_HEAP_EVERY_MS) { this.guardHeapAt = now; this.guardPh = guardHeapShare(); }
  }
  private guardTripped(): void {
    const v = this.view!;
    this.stats.guardTrips++;
    this.afterBack.push(() => { if (!v.crashGuardOn) v.crashGuardTrip(); });
    if (this.phase === 'on' || this.phase === 'starting') this.handBack('the crash guard tripped on the second core');
  }

  frac(): number {
    const d = this.aDt;
    if (SMALL_FIX.MC1133 !== 0) {
      if (d <= 0) return 1;
      const g = (d - this.stepSec + this.at - this.due) / d;
      return g < 0 ? 0 : g > 1 ? 1 : g;
    }
    if (d <= 0) return 1;
    const e = Math.max(0, (performance.now() - this.aAt) / 1000);
    const f = (d - this.stepSec + this.aAcc + e) / d;
    return f < 0 ? 0 : f > 1 ? 1 : f;
  }

  private drain(): void {
    if (this.inbox.length === 0) return;
    this.heardAt = performance.now();
    const box = this.inbox; this.inbox = [];
    for (let i = 0; i < box.length; i++) {
      const m = box[i];
      if (m.t === 'ready') {
        if (this.phase === 'early' && m.seq === this.seq) {
          if (this.mirror === null || m.size !== this.mirror.objs.length) this.earlyLetGo('the two numberings differ (' + m.size + ' and ' + (this.mirror ? this.mirror.objs.length : 0) + ')');
          else this.earlyReady = true;
          continue;
        }
        if (this.phase !== 'starting' || m.seq !== this.seq) continue;
        if (this.mirror === null || m.size !== this.mirror.objs.length) { this.refusedHere = true; this.takeover('the two numberings differ (' + m.size + ' and ' + (this.mirror ? this.mirror.objs.length : 0) + ')'); continue; }
        this.phase = 'on';
        this.stats.lastSize = m.size;
        this.stats.ready = { search: m.search, unfilled: m.unfilled };
        if (m.tm) this.stats.hand = { pack: Math.round(this.stats.packMs), pageSeed: Math.round(this.pageSeedMs), there: Math.round(m.tm[0] - this.sentAt), unpack: Math.round(m.tm[1]), seed: Math.round(m.tm[2]), back: Math.round(performance.now() - m.tm[3]), rb: m.rb };
      } else if (m.t === 'delta') {
        if (this.phase === 'early') { const ms = m.msg; if (ms && ((ms.born && ms.born.length > 0) || (ms.lay && ms.lay.length > 0) || (ms.free && ms.free.length > 0))) this.earlyLetGo('the paused copy changed its objects'); continue; }
        if (this.earlyPt >= 0 && typeof m.pt === 'number' && m.pt <= this.earlyPt) continue;
        if (this.phase !== 'on' && this.phase !== 'ending') continue;
        if (SMALL_FIX.MC1133 !== 0 && this.phase === 'on' && typeof m.pt === 'number' && m.pt >= 0) { this.pq.push(m); this.pqNew++; continue; }
        if (this.pq.length > 0) { this.flushWaiting(); if ((this.phase as Phase) === 'off') break; }
        this.applyOne(m);
        if ((this.phase as Phase) === 'off') break;
      } else if (m.t === 'world') {
        if (this.pq.length > 0) { this.flushWaiting(); if ((this.phase as Phase) === 'off') break; }
        if (m.seq === this.seq) this.finishBack(m);
      } else if (m.t === 'error') {
        this.stats.errors++; this.stats.lastError = String(m.message);
        if (m.fatal) this.fail();
      } else if (m.t === 'libbad') {
        this.fed.length = 0; this.fedArr = null; this.fedRev = -1;
        try { this.worker!.postMessage({ t: 'libcut', n: 0 }); } catch { this.workerDead = true; }
        if (this.phase === 'early' && m.seq === this.seq) this.earlyLetGo('the library on the worker differs');
        if (this.phase === 'starting' && m.seq === this.seq) this.takeover('the library on the worker differs (' + m.have + ' rows there, ' + m.want + ' here)');
      }
    }
  }

  private applyDelta(m: any): void {
    const v = this.view!;
    if (this.mirror === null) return;
    const t0 = performance.now();
    if (this.startAt >= 0) { this.stats.freezeMs = t0 - this.startAt; this.startAt = -1; this.shownAt = t0; }
    this.depth++;
    try {
      if (m.stepped) (v as any)._fsInterp.capture(v);
      const tp = m.tp as number[] | null, objs = this.mirror.objs, olds: any[] = [];
      if (tp) for (let i = 0; i < tp.length; i += 2) olds.push(objs[tp[i]]);
      this.mirror.apply(m.msg as MirrorMsg);
      if (tp) for (let i = 0; i < tp.length; i += 2) { const from = olds[i >> 1] ?? objs[tp[i]], to = objs[tp[i + 1]]; if (from && to) (v as any)._fsInterp.takePlace(from, to); }
      v.spawnerHoldShown();
    } finally { this.depth--; }
    const ip = (v as any)._fsInterp, im = m.im as unknown[] | undefined;
    if (ip && im) for (let i = 0; i < INTERP_MARKS.length; i++) ip[INTERP_MARKS[i]] = im[i];
    this.aAcc = m.acc[0]; this.aDt = m.acc[1]; this.aSteps = m.acc[2]; this.aAt = m.at;
    if (m.stepped === true && typeof m.pt === 'number' && m.pt >= 0) this.due = m.pt - m.acc[0];
    this.fsOn = m.fsOn;
    const ev = m.ev as unknown[];
    for (let i = 0; i < ev.length;) {
      const name = ev[i] as string, n = ev[i + 1] as number;
      const args = ev.slice(i + 2, i + 2 + n);
      i += 2 + n;
      if (name === 'crashGuardTrip') { this.guardTripped(); continue; }
      const f = (v as any)[name];
      if (typeof f !== 'function') continue;
      try { if (name === 'onStateChange') f.call(v, v.state); else f.apply(v, args); } catch (e) { this.stats.lastError = 'callback ' + name + ': ' + String((e as any)?.message ?? e); }
    }
    this.stats.deltas++;
    this.stats.applyMs += performance.now() - t0;
    if (m.info) this.stats.info = m.info;
  }

  handBack(why: string): void {
    if (this.phase !== 'on' && this.phase !== 'starting') return;
    this.stats.lastWhy = why;
    this.sendTheme();
    this.worker!.postMessage({ t: 'tick', dt: 0, pt: this.pt, calls: this.calls, pf: this.guardPf, ph: this.guardPh });
    this.calls = []; this.guardPf = 0;
    this.worker!.postMessage({ t: 'handback', seq: this.seq });
    this.phase = 'ending';
    this.phaseAt = performance.now();
    this.backAskAt = this.phaseAt;
  }
  private finishBack(m: any): void {
    const v = this.view!;
    this.unwrap(v);
    if (m.pack === null) { this.refusedHere = true; this.takeover('the worker held no match'); return; }
    const keep: Record<string, unknown> = {};
    for (const k of PAGE_OWN) keep[k] = (v as any)[k];
    const chat = (v as any).chat;
    const makers = { RoundShell: () => new (RoundShell as any)(v), BotShell: () => new (BotShell as any)(v), ShapeShell: () => new (ShapeShell as any)(), HfShell: () => new (HfShell as any)(), Vector: () => new Vector(0, 0) };
    const tb0 = performance.now();
    try { unpackWorld(v, m.pack, WORLD_CLASSES, { lib: new LibIndex().of(v.state.tankLibrary), mods: WORLD_MODULES, makers, now: () => performance.now() }); }
    catch (e) {
      this.stats.errors++; this.stats.lastError = 'hand-back: ' + String((e as any)?.message ?? e).slice(0, 200);
      if (SMALL_FIX.MC1187 !== 0) console.error('[second core] the match could not be taken back whole', e);
      this.refusedHere = true;
      this.takeover('the match could not be taken back whole');
      return;
    }
    if (m.tm) this.stats.back = { there: Math.round(m.tm[0] - this.backAskAt), steps: Math.round(m.tm[1]), pack: Math.round(m.tm[2]), back: Math.round(tb0 - m.tm[3]), unpack: Math.round(performance.now() - tb0), rb: { make: Math.round(REBUILD_STATS.tMake), copy: Math.round(REBUILD_STATS.tCopy), made: REBUILD_STATS.made, layouts: REBUILD_STATS.layouts, first: Object.keys(REBUILD_STATS.byClass).map((k) => k + ' ' + Math.round(REBUILD_STATS.byClass[k][3]) + '/' + Math.round(REBUILD_STATS.byClass[k][2])).join(', ') } };
    for (const k of PAGE_OWN) (v as any)[k] = keep[k];
    if (chat && (v as any).chat && chat !== (v as any).chat) {
      const got = (v as any).chat;
      chat.speakers.clear(); got.speakers.forEach((x: unknown, k: string) => chat.speakers.set(k, x));
      chat._rest = got._rest;
      chat.boxOpen = got.boxOpen; chat.boxSince = got.boxSince; chat.unknownInARow = got.unknownInARow; chat.commandsRefused = got.commandsRefused;
      (v as any).chat = chat;
    }
    v.mcAdopt(true);
    v.spawnerHoldShown();
    const a = this.pageAcc!;
    a.acc = m.acc[0]; a.lastDt = m.acc[1]; a.steps = m.acc[2];
    if (this.backAskAt >= 0) this.stats.backMs = performance.now() - this.backAskAt;
    this.end();
    this.stats.backs++;
    if (SMALL_FIX.MC1187 !== 0 && this.slowBacks >= 2) this.retire();
    if (v.onStateChange) v.onStateChange(v.state);
  }

  takeover(why: string): void {
    if (this.phase === 'off') return;
    if (this.phase === 'early') { this.earlyLetGo('taken: ' + why); return; }
    this.drain();
    if ((this.phase as Phase) === 'off') return;
    if (this.pq.length > 0) { this.flushWaiting(); if ((this.phase as Phase) === 'off') return; }
    const v = this.view!;
    this.unwrap(v);
    try { this.worker!.postMessage({ t: 'stop' }); } catch { }
    const a = this.pageAcc!;
    a.acc = this.aAcc; a.lastDt = this.aDt; a.steps = this.aSteps;
    this.stats.takeovers++;
    this.stats.lastWhy = why;
    if (SMALL_FIX.MC1187 !== 0) {
      const h = this.handState, s = (v as any).state as Record<string, unknown> | undefined;
      if (h !== null && s && s !== h) for (const k of Object.keys(h)) if (!(k in s)) s[k] = h[k];
      try { v.mcAdopt(true); } catch (e) { console.error('[second core] the match taken back', e); }
    }
    this.handState = null;
    this.end();
  }
  private retire(): void {
    if (SMALL_FIX.MCRETIRE === 0) return;
    this.workerDead = true;
    try { this.worker?.terminate(); } catch { }
  }
  private fail(): void {
    if (SMALL_FIX.MC1187 !== 0 && (this.phase === 'on' || this.phase === 'starting')) this.refusedHere = true;
    if (this.phase === 'on' || this.phase === 'starting') this.handBack('the worker failed');
    else if (this.phase === 'ending') { if (SMALL_FIX.MC1187 === 0) this.takeover('the worker failed while handing back'); }
    else if (this.phase === 'early') this.earlyLetGo('the worker failed');
  }
  private end(): void {
    this.phase = 'off';
    this.handState = null;
    this.pq.length = 0; this.pqNew = 0;
    this.earlyV = null; this.earlyReady = false;
    this.calls = [];
    this.guardPf = 0; this.guardPh = -1; this.guardHeapAt = -1e9;
    this.mirror = null;
    this.startAt = -1; this.backAskAt = -1;
    this.backAt = performance.now();
    this.plainSince = -1;
    const run = this.afterBack; this.afterBack = [];
    for (const f of run) { try { f(); } catch (e) { this.stats.lastError = 'after back: ' + String((e as any)?.message ?? e); } }
  }

  private wrap(v: GameLogic): void {
    const seen = new Set<string>();
    for (let pr = Object.getPrototypeOf(v); pr && pr !== Object.prototype; pr = Object.getPrototypeOf(pr)) {
      for (const name of Object.getOwnPropertyNames(pr)) {
        if (name === 'constructor' || seen.has(name)) continue;
        seen.add(name);
        const d = Object.getOwnPropertyDescriptor(pr, name);
        if (!d || typeof d.value !== 'function') continue;
        if (Object.prototype.hasOwnProperty.call(v, name)) continue;
        const orig = d.value as (...a: unknown[]) => unknown;
        const self = this;
        const split = CALLS_SPLIT.get(name);
        const kind = CALLS_VIEW.has(name) ? 0 : CALLS_BOTH.has(name) ? 1 : split !== undefined ? 3 : CALLS_WORKER.has(name) ? 4 : 2;
        (v as any)[name] = function (this: unknown, ...args: unknown[]): unknown {
          if (self.phase === 'early') {
            if (self.depth > 0) return orig.apply(this, args);
            if (name === 'takeOverTank' && SMALL_FIX.R1184T !== 0 && self.earlyTakes(this as GameLogic, orig, args[0])) return true;
            if (kind === 0 || EARLY_FRAME_CALLS.has(name) || PAUSE_QUESTIONS.has(name)) { self.depth++; try { return orig.apply(this, args); } finally { self.depth--; } }
            let enc: unknown[] | null = null;
            if (kind === 1 || kind === 3 || EARLY_BOTH_CALLS.has(name)) {
              enc = [];
              for (const x of args) { const r = self.encodeArg(x, 0); if (!r.ok) { enc = null; break; } enc.push(r.v); }
            }
            self.depth++;
            let res: unknown;
            try { res = orig.apply(this, args); } finally { self.depth--; }
            if ((self.phase as Phase) !== 'early') return res;
            if (enc === null) { self.earlyLetGo('a call the copy cannot follow: ' + name); return res; }
            const c = self.calls;
            if (name === 'handleMouseMove' && c.length >= 4 && c[c.length - 4] === 'handleMouseMove') { c[c.length - 2] = enc[0]; c[c.length - 1] = enc[1]; }
            else { c.push(name, enc.length); for (const x of enc) c.push(x); }
            self.earlyResume(this as GameLogic);
            return res;
          }
          if (self.depth > 0 || self.phase === 'off') return orig.apply(this, args);
          self.depth++;
          try {
            if (kind === 0) return orig.apply(this, args);
            if (kind === 4) {
              const enc: unknown[] = [];
              for (const x of args) {
                const r = self.encodeArg(x, 0);
                if (!r.ok) {
                  if (SMALL_FIX.MC1187 !== 0) { const eng = this; self.afterBack.push(() => { orig.apply(eng, args); }); self.handBack('a call whose arguments cannot travel: ' + name); return undefined; }
                  self.takeover('a call whose arguments cannot travel: ' + name); return orig.apply(this, args);
                }
                enc.push(r.v);
              }
              if (self.phase === 'ending') { self.afterBack.push(() => { orig.apply(self.view, args); }); return undefined; }
              const c = self.calls; c.push(name, enc.length); for (const x of enc) c.push(x);
              return undefined;
            }
            if (kind === 1 || kind === 3) {
              const enc: unknown[] = [];
              for (const x of args) { const r = self.encodeArg(x, 0); if (!r.ok) { enc.length = 0; enc.push(self); break; } enc.push(r.v); }
              const r = kind === 1 ? orig.apply(this, args) : split!(this, args, SMALL_FIX.G1329C !== 0 && self.phase === 'ending');
              if (enc.length === 1 && enc[0] === self) {
                if (SMALL_FIX.MC1187 !== 0) { const eng = this; self.afterBack.push(() => { orig.apply(eng, args); }); self.handBack('a call whose arguments cannot travel: ' + name); return r; }
                self.takeover('a call whose arguments cannot travel: ' + name); return r;
              }
              if (self.phase === 'ending') { self.afterBack.push(() => { orig.apply(self.view, args); }); return r; }
              const c = self.calls;
              if (name === 'handleMouseMove' && c.length >= 4 && c[c.length - 4] === 'handleMouseMove') { c[c.length - 2] = enc[0]; c[c.length - 1] = enc[1]; }
              else { c.push(name, enc.length); for (const x of enc) c.push(x); }
              return r;
            }
            const n = self.stats.unknownCalls.get(name) || 0;
            self.stats.unknownCalls.set(name, n + 1);
          } finally { self.depth--; }
          self.noteCallBack();
          if (self.voids.has(name)) {
            const eng = this;
            self.afterBack.push(() => { orig.apply(eng, args); });
            if (self.phase === 'on' || self.phase === 'starting') self.handBack('a call the page runs itself: ' + name);
            return undefined;
          }
          if (SMALL_FIX.MC1187 !== 0 && !self.workerDead && (self.phase === 'on' || self.phase === 'starting' || self.phase === 'ending')) {
            const eng = this;
            let r: unknown;
            self.depth++;
            try { r = orig.apply(this, args); }
            catch (e) { r = undefined; self.stats.lastError = 'the view answered ' + name + ': ' + String((e as any)?.message ?? e).slice(0, 200); }
            finally { self.depth--; }
            self.afterBack.push(() => { orig.apply(eng, args); });
            self.handBack('a call the view cannot answer: ' + name);
            return r;
          }
          self.takeover('a call the view cannot answer: ' + name);
          return orig.apply(this, args);
        };
        this.wrapped.push(name);
      }
    }
  }
  private noteCallBack(): void {
    const now = performance.now(), a = this.callBacksAt;
    a.push(now);
    while (a.length > 0 && now - a[0] > 60000) a.shift();
    if (a.length >= 4) { this.callFlap = true; a.length = 0; }
  }
  private unwrap(v: GameLogic): void {
    for (const name of this.wrapped) delete (v as any)[name];
    this.wrapped.length = 0;
  }
}

export const MC = new McSession();
(globalThis as any).__istrongMc = MC;

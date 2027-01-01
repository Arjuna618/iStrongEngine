import { pageNow } from './simWorkerEnv';
import { GameLogic, RoundShell, BotShell, ShapeShell } from '../GameLogic';
import { HfShell } from '../humanFeel';
import { Vector } from '../../utils/MathUtils';
import { INITIAL_GAME_STATE, type LibraryItem } from '../../types';
import { StepAccumulator, runFixedStepFrame } from '../fixedStep';
import { packWorld, unpackWorld, LibIndex, warmHot, REBUILD_STATS } from './handover';
import { installTravel } from '../travelTrip';
import { MirrorEncoder } from './mirror';
import { WORLD_CLASSES, HOT_CLASSES } from './worldClasses';
import { WORLD_MODULES } from './worldModules';
import { makeViewSpec, CALLBACKS, PAGE_ONLY, INTERP_MARKS } from './viewSpec';
import { guardNoteFrame } from '../crashGuard';
import { growNavScratchForWorld } from '../Navigation';
import { SMALL_FIX } from '../smallFixSwitch';
import { setGameDarkMode } from '../../utils/gameColors';
import { packRowFromWire, packRowUnbuilt, type PackEnv } from '../istrong/packStore';
import { DataRegistry } from '../DataRegistry';

const post = (m: unknown, transfer: Transferable[] = []): void => (self as unknown as Worker).postMessage(m, transfer);
installTravel(GameLogic as unknown as { travelHooks: unknown });
let library: LibraryItem[] | null = null;
const parts: LibraryItem[] = [];
const PACK_ENV: PackEnv = { lib: () => library ?? parts, validate: (j) => DataRegistry.validateFileType(j) };
let g: GameLogic | null = null;
let lib: LibIndex | null = null;
let enc: MirrorEncoder | null = null;
const acc = new StepAccumulator();
const pend: { dt: number; pt?: number; calls: unknown[]; pf?: number; ph?: number }[] = [];
let runQueued = false;
let encodes = 0;
let errorsInARow = 0;
const outbox: unknown[] = [];
let guardOn = false;
const guardHost = {
  get state(): { isTestMode: boolean; paused: boolean } { return (g as GameLogic).state; },
  get crashGuardOn(): boolean { return guardOn; },
  spawnerDebugCount: (): number => (g as GameLogic).spawnerDebugCount(),
  crashGuardTrip: (): void => { guardOn = true; outbox.push('crashGuardTrip', 0); },
};
const ch = new MessageChannel();
ch.port1.onmessage = (): void => { runQueued = false; run(); };

const errText = (e: unknown): string => String((e as { message?: unknown })?.message ?? e).slice(0, 300);
const _told = new Set<string>();
function firstTime(what: string, e: unknown): boolean {
  if (SMALL_FIX.MC1187 === 0) return false;
  const k = what + ': ' + errText(e);
  if (_told.has(k) || _told.size >= 40) return false;
  _told.add(k);
  return true;
}

function decodeArg(x: unknown): unknown {
  if (x === null || typeof x !== 'object') return x;
  const o = x as any;
  if (typeof o.__mcRef === 'number') return enc !== null ? enc.objOf(o.__mcRef) : undefined;
  if (typeof o.__mcCls === 'string') { const c = (WORLD_CLASSES as any)[o.__mcCls]; const v = decodeArg(o.v) as any; if (c && v && typeof v === 'object') Object.setPrototypeOf(v, c.prototype); return v; }
  if (Array.isArray(o)) { for (let i = 0; i < o.length; i++) o[i] = decodeArg(o[i]); return o; }
  if (Object.getPrototypeOf(o) === Object.prototype) { for (const k of Object.keys(o)) o[k] = decodeArg(o[k]); return o; }
  return o;
}
let callsDone = 0, lastCall = '';
function applyCalls(calls: unknown[]): void {
  for (let i = 0; i < calls.length;) {
    const name = calls[i] as string, n = calls[i + 1] as number;
    callsDone++; lastCall = name;
    const args = calls.slice(i + 2, i + 2 + n).map(decodeArg);
    i += 2 + n;
    const f = (g as any)[name];
    if (typeof f === 'function') {
      try { f.apply(g, args); } catch (e) { if (firstTime('call ' + name, e)) console.error('[second core] call ' + name, e); post({ t: 'error', message: 'call ' + name + ': ' + errText(e), fatal: false }); }
    }
  }
}

const T = { calls: 0, frame: 0, enc: 0, post: 0, ticks: 0, runs: 0 };
const ema = (a: number, b: number): number => a + (b - a) * 0.05;
function run(): void {
  if (g === null || enc === null || pend.length === 0) return;
  const t0 = pageNow();
  let dt = 0, pf = 0, ph = -1, pt = -1;
  let dtLive = 0;
  T.ticks = ema(T.ticks, pend.length);
  for (let i = 0; i < pend.length; i++) {
    const p = pend[i];
    applyCalls(p.calls); dt += p.dt;
    if (!(g as GameLogic).state.paused) dtLive += p.dt;
    if (typeof p.pt === 'number') pt = p.pt;
    if (p.pf !== undefined && p.pf > pf) pf = p.pf;
    if (p.ph !== undefined && p.ph > ph) ph = p.ph;
  }
  pend.length = 0;
  const t1 = pageNow();
  if (SMALL_FIX.G1260 !== 0 && !(g as GameLogic).state.paused) dt = dtLive;
  if (dt > 0.05) dt = 0.05;
  const steps0 = acc.steps;
  let fsOn = true;
  try {
    fsOn = g.tripBuilding() ? g.tripFrame(dt) : runFixedStepFrame(g as any, acc, dt);
    if (SMALL_FIX.MC1187 === 0 || acc.steps !== steps0) errorsInARow = 0;
  } catch (e) {
    errorsInARow++;
    if (firstTime('frame', e)) console.error('[second core] frame', e);
    post({ t: 'error', message: 'frame: ' + errText(e), fatal: errorsInARow >= 3 });
  }
  const t2 = pageNow();
  const msg = enc.encode();
  const tk = (g as any)._fsInterp.took as any[];
  let tp: number[] | null = null;
  if (tk.length > 0) { tp = tk.map(o => enc!.idOf(o)); tk.length = 0; }
  if (++encodes % 120 === 0) enc.sweep();
  const t3 = pageNow();
  T.calls = ema(T.calls, t1 - t0); T.frame = ema(T.frame, t2 - t1); T.enc = ema(T.enc, t3 - t2); T.runs++;
  guardNoteFrame(guardHost, Math.max(t3 - t0, pf), t3, ph);
  let info: unknown = null;
  if (encodes % 60 === 1) { let nr = 0; const bl = (g as any).bullets as { active: boolean }[]; for (let i = 0; i < bl.length; i++) if (bl[i].active) nr++; info = [g.state.enemyTanks.length, nr, acc.steps, (g as any).frameCounter, g.state.paused, g.state.isTestMode, (g as any)._fsActive, dt, msg.n, msg.born.length / 4, Math.round(T.calls * 100) / 100, Math.round(T.frame * 100) / 100, Math.round(T.enc * 100) / 100, Math.round(T.post * 100) / 100, Math.round(T.ticks * 10) / 10, (g as any)._fsSteps, Math.round((g as any).tankPos.x), Math.round((g as any).tankPos.y), [...((g as any).keys as Set<string>)].join(' '), callsDone, lastCall]; }
  const ip = (g as any)._fsInterp;
  const im: unknown[] = []; for (let i = 0; i < INTERP_MARKS.length; i++) im.push(ip ? ip[INTERP_MARKS[i]] : null);
  const t4 = pageNow();
  post({ t: 'delta', msg, stepped: acc.steps !== steps0, fsOn, acc: [acc.acc, acc.lastDt, acc.steps], at: t4, pt, ev: outbox.splice(0, outbox.length), info, im, tp }, [msg.ch.buffer, msg.num.buffer]);
  T.post = ema(T.post, pageNow() - t4);
}

self.onmessage = (ev: MessageEvent): void => {
  const m = ev.data as any;
  try {
    if (m.t === 'theme') { if (SMALL_FIX.CH068 !== 0) setGameDarkMode(m.dk === true); return; }
    if (m.t === 'libcut') { parts.length = Math.min(parts.length, m.n); return; }
    if (m.t === 'libpart') {
      if (m.at !== parts.length) throw new Error('a slice of the library out of its place (' + m.at + ', ' + parts.length + ' rows here)');
      const rows = m.rows as LibraryItem[];
      for (let i = 0; i < rows.length; i++) parts.push(packRowFromWire(rows[i], PACK_ENV) as LibraryItem);
      return;
    }
    if (m.t === 'warm') {
      const t0 = pageNow();
      const w = new GameLogic(JSON.parse(JSON.stringify(INITIAL_GAME_STATE)));
      const makers = { RoundShell: () => new (RoundShell as any)(w), BotShell: () => new (BotShell as any)(w), ShapeShell: () => new (ShapeShell as any)(), HfShell: () => new (HfShell as any)(), Vector: () => new Vector(0, 0) };
      const n = warmHot(m.samples, makers);
      post({ t: 'warmed', n, ms: pageNow() - t0 });
      return;
    }
    if (m.t === 'handover') {
      const tg = pageNow();
      const mine = parts.slice();
      const idx = new LibIndex().of(mine);
      if (mine.length !== m.libN || idx.sig !== m.libSig) { post({ t: 'libbad', seq: m.seq, have: mine.length, want: m.libN }); return; }
      library = mine;
      const h = new GameLogic(JSON.parse(JSON.stringify(INITIAL_GAME_STATE)));
      h.state.tankLibrary = library;
      lib = idx;
      const makers = { RoundShell: () => new (RoundShell as any)(h), BotShell: () => new (BotShell as any)(h), ShapeShell: () => new (ShapeShell as any)(), HfShell: () => new (HfShell as any)(), Vector: () => new Vector(0, 0) };
      const r = unpackWorld(h, m.pack, WORLD_CLASSES, { lib, mods: WORLD_MODULES, makers, now: pageNow });
      growNavScratchForWorld(h.mapState, h.areaStates);
      const rb = { make: Math.round(REBUILD_STATS.tMake), copy: Math.round(REBUILD_STATS.tCopy), made: REBUILD_STATS.made, layouts: REBUILD_STATS.layouts, first: Object.keys(REBUILD_STATS.byClass).map((k) => k + ' ' + Math.round(REBUILD_STATS.byClass[k][3]) + '/' + Math.round(REBUILD_STATS.byClass[k][2])).join(', ') };
      const tu = pageNow();
      h.mcAdopt();
      (h as any)._mcHoldTrip = true;
      (h as any)._fsInterp.took = [];
      for (const name of CALLBACKS) {
        (h as any)[name] = (...a: unknown[]): void => {
          outbox.push(name, a.length);
          for (const x of a) outbox.push(x === null || typeof x !== 'object' ? x : null);
        };
      }
      acc.acc = m.acc[0]; acc.lastDt = m.acc[1]; acc.steps = m.acc[2];
      g = h;
      enc = new MirrorEncoder(h, makeViewSpec(h, [(RoundShell as any).prototype], [(RoundShell as any).prototype, (BotShell as any).prototype, (ShapeShell as any).prototype, (HfShell as any).prototype, Vector.prototype]), WORLD_CLASSES, lib);
      enc.seed();
      const ts = pageNow();
      encodes = 0; errorsInARow = 0; pend.length = 0; outbox.length = 0; guardOn = false;
      post({ t: 'ready', seq: m.seq, size: enc.size, unfilled: r.unfilled.slice(0, 20), rebuilt: r.rebuilt, search: (self as any).location?.search ?? '', tm: [tg, tu - tg, ts - tu, pageNow()], rb });
      return;
    }
    if (m.t === 'tick') {
      pend.push(m);
      if (!runQueued) { runQueued = true; ch.port2.postMessage(0); }
      return;
    }
    if (m.t === 'handback') {
      const tg = pageNow();
      if (pend.length) { try { run(); } catch (e) { if (firstTime('the last run', e)) console.error('[second core] the last run', e); post({ t: 'error', message: 'the last run: ' + errText(e), fatal: false }); } }
      if (g === null || lib === null) { post({ t: 'world', seq: m.seq, pack: null }); return; }
      const tr = pageNow();
      let out: ReturnType<typeof packWorld>;
      try { out = packWorld(g, WORLD_CLASSES, { lib, mods: WORLD_MODULES, keepOwn: new Set(PAGE_ONLY), hot: HOT_CLASSES, libSkip: packRowUnbuilt }); }
      catch (e) {
        if (SMALL_FIX.MC1187 === 0) throw e;
        if (firstTime('the hand-back', e)) console.error('[second core] the hand-back', e);
        post({ t: 'error', message: 'the hand-back: ' + errText(e), fatal: false });
        post({ t: 'world', seq: m.seq, pack: null });
        g = null; enc = null; pend.length = 0;
        return;
      }
      const tp = pageNow();
      post({ t: 'world', seq: m.seq, pack: out.pack, acc: [acc.acc, acc.lastDt, acc.steps], tm: [tg, tr - tg, tp - tr, pageNow()] });
      out.restore();
      g = null; enc = null; pend.length = 0;
      return;
    }
    if (m.t === 'stop') { g = null; enc = null; pend.length = 0; return; }
  } catch (e) {
    if (firstTime('message ' + String(m && m.t), e)) console.error('[second core] message ' + String(m && m.t), e);
    post({ t: 'error', message: errText(e), stack: String((e as { stack?: unknown })?.stack ?? '').slice(0, 1500), fatal: true });
  }
};
post({ t: 'up' });

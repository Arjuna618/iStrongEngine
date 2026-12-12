import type { GameLogic } from '../GameLogic';
import type { StepAccumulator } from '../fixedStep';

export interface McHookSession {
  readonly phase: 'off' | 'early' | 'starting' | 'on' | 'ending';
  holds(v: GameLogic): boolean;
  frame(dt: number): boolean;
  frac(): number;
  maybeStart(v: GameLogic, acc: StepAccumulator, nowMs: number, dtMs?: number): void;
  settled(v?: GameLogic): Promise<void>;
  guardFrame(frameMs: number): void;
  coresLine(v: GameLogic): string;
  whole(v: GameLogic, keepEarly?: boolean): Promise<void>;
}

let _s: McHookSession | null = null;
export function mcSession(): McHookSession | null { return _s; }
export function setMcSession(s: McHookSession | null): void { _s = s; }
export function mcAsked(): boolean { return typeof location !== 'undefined' && !/[?&]mc=0(?:&|$)/.test(location.search); }

export function mcSettled(v?: GameLogic): Promise<void> {
  const s = mcSession();
  return s !== null ? s.settled(v) : Promise.resolve();
}

export function mcWhole(v: GameLogic, keepEarly = false): Promise<void> {
  const s = mcSession();
  return s !== null ? s.whole(v, keepEarly) : Promise.resolve();
}

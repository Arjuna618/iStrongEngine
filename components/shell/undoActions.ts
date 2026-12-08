import type { GameLogic } from '../../game/GameLogic';
import { toolStore } from './toolStore';
import { SMALL_FIX } from '../../game/smallFixSwitch';

interface UndoStep { scope: string; run: () => void; epoch: number; mapMark: object | null; redo?: () => void; seq: number }

const UNDO_LIMIT = 40;
const steps: UndoStep[] = [];
const redos: UndoStep[] = [];
const listeners = new Set<() => void>();
const told = () => listeners.forEach(l => l());
let pushed = 0;
let undoSeq = 0;
let mapUndoSeq = 0;

export function pushUndoAction(logic: GameLogic, run: () => void, scope: string = toolStore.get(), redo?: () => void): void {
  pushed++;
  steps.push({ scope, run, epoch: logic.projectEpoch, mapMark: logic.mapEditMark(), redo, seq: 0 });
  if (steps.length > UNDO_LIMIT) steps.splice(0, steps.length - UNDO_LIMIT);
  for (let i = redos.length - 1; i >= 0; i--) if (redos[i].scope === scope) redos.splice(i, 1);
  told();
}

export function undoActionsStamp(): number { return pushed; }

function newestOf(logic: GameLogic, scope: string): number {
  for (let i = steps.length - 1; i >= 0; i--) {
    if (steps[i].epoch !== logic.projectEpoch) { steps.splice(i, 1); continue; }
    if (steps[i].scope === scope) return i;
  }
  return -1;
}

function newerThanMap(logic: GameLogic, s: UndoStep): boolean { const m = logic.mapEditMark(); return s.scope !== 'map-designer' || m === s.mapMark || (SMALL_FIX.R1073 !== 0 && m === null); }

export function undoActionIn(logic: GameLogic, scope: string): boolean {
  const i = newestOf(logic, scope);
  if (i < 0 || !newerThanMap(logic, steps[i])) return false;
  const [s] = steps.splice(i, 1);
  s.run();
  if (s.redo) {
    redos.push({ scope: s.scope, run: s.redo, redo: s.run, epoch: s.epoch, mapMark: logic.mapEditMark(), seq: ++undoSeq });
    if (redos.length > UNDO_LIMIT) redos.splice(0, redos.length - UNDO_LIMIT);
  }
  told();
  return true;
}

export function canUndoActionIn(logic: GameLogic, scope: string): boolean {
  const i = newestOf(logic, scope);
  return i >= 0 && newerThanMap(logic, steps[i]);
}

function newestRedoOf(logic: GameLogic, scope: string): number {
  for (let i = redos.length - 1; i >= 0; i--) {
    const r = redos[i];
    if (r.epoch !== logic.projectEpoch || (r.scope === 'map-designer' && r.mapMark !== logic.mapEditMark())) { redos.splice(i, 1); continue; }
    if (r.scope === scope) return i;
  }
  return -1;
}

export function redoActionIn(logic: GameLogic, scope: string): boolean {
  const i = newestRedoOf(logic, scope);
  if (i < 0) return false;
  const [r] = redos.splice(i, 1);
  r.run();
  pushed++;
  steps.push({ scope: r.scope, run: r.redo!, epoch: r.epoch, mapMark: logic.mapEditMark(), redo: r.run, seq: 0 });
  if (steps.length > UNDO_LIMIT) steps.splice(0, steps.length - UNDO_LIMIT);
  told();
  return true;
}

export function canRedoActionIn(logic: GameLogic, scope: string): boolean { return newestRedoOf(logic, scope) >= 0; }

export function noteMapUndo(): void { mapUndoSeq = ++undoSeq; }

export function redoActionIsNewer(logic: GameLogic, scope: string): boolean {
  const i = newestRedoOf(logic, scope);
  return i >= 0 && redos[i].seq > mapUndoSeq;
}

export function clearUndoActions(): void { if (steps.length || redos.length) { steps.length = 0; redos.length = 0; told(); } }

export function subscribeUndoActions(fn: () => void): () => void { listeners.add(fn); return () => { listeners.delete(fn); }; }

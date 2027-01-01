import React, { createContext, useCallback, useContext, useRef } from 'react';
import type { GameLogic } from '../../game/GameLogic';
import { toolStore } from '../shell/toolStore';
import { pushUndoAction, undoActionsStamp } from '../shell/undoActions';
import { SMALL_FIX } from '../../game/smallFixSwitch';
import { settingsNow, settingsChange, settingsWith, type SettingsNow, type SettingsChange } from '../shell/settingsDiff';

const JOIN_MS = 500;
const NO_TOOLS: ReadonlySet<string> = new Set(['tank', 'turret', 'settings']);

let _logic: GameLogic | null = null;
let _isEngine: () => boolean = () => false;
let _replaying = 0;
let _inside = 0;
let _pointerDown = false;

interface Gesture { before: unknown; after: unknown; scope: string; timer: number; owned: boolean; end: () => void; from: SettingsNow; to: SettingsNow; mode: { from: number; to: number } }
function _push(logic: GameLogic, c: SettingsChange, scope: string, mode: { from: number; to: number }): void {
  const pick = mode.from !== mode.to;
  const put = (side: 'was' | 'now') => {
    const before = settingsNow(logic.state);
    _replaying++;
    try { logic.putSettings(settingsWith(logic.state, c, side)); } finally { _replaying--; }
    const after = settingsNow(logic.state);
    c = (side === 'was' ? settingsChange(after, before, pick) : settingsChange(before, after, pick)) ?? c;
    if (pick) logic.clearMapEditHistory();
  };
  pushUndoAction(logic, () => put('was'), scope, () => put('now'), mode);
  logic.endMapWorldJoin();
}
const _open = new Set<Gesture>();

function _isTextField(el: Element | null): boolean {
  if (!el) return false;
  if ((el as HTMLElement).isContentEditable || el.tagName === 'TEXTAREA') return true;
  if (el.tagName !== 'INPUT') return false;
  const t = (el as HTMLInputElement).type;
  return t === 'text' || t === 'number' || t === 'search' || t === '' || t === 'email' || t === 'url';
}
function _handOn(): boolean { return _pointerDown || _isTextField(document.activeElement); }
function _recheck(): void { for (const g of Array.from(_open)) if (!g.timer && !_handOn()) g.end(); }

export function installSettingUndo(logic: GameLogic, isEngine: () => boolean): () => void {
  _logic = logic;
  _isEngine = isEngine;
  const down = () => { _pointerDown = true; _write?.end(); };
  const up = () => { _pointerDown = false; if (_open.size) _recheck(); };
  const out = () => { if (_open.size) window.setTimeout(_recheck, 0); };
  window.addEventListener('pointerdown', down, true);
  window.addEventListener('pointerup', up, true);
  window.addEventListener('pointercancel', up, true);
  window.addEventListener('focusout', out, true);
  return () => {
    window.removeEventListener('pointerdown', down, true);
    window.removeEventListener('pointerup', up, true);
    window.removeEventListener('pointercancel', up, true);
    window.removeEventListener('focusout', out, true);
    flushSettingUndo();
    if (_logic === logic) _logic = null;
  };
}

let _write: Gesture | null = null;
export function settingWrite(act: () => void): void {
  const logic = _logic;
  if (SMALL_FIX.U959 === 0 || SMALL_FIX.C840 === 0 || _inside > 0 || _replaying > 0 || !logic || !_isEngine() || logic.state.isTestMode || NO_TOOLS.has(toolStore.get())) { act(); return; }
  let g = _write;
  if (g === null) {
    flushSettingUndo();
    const fresh: Gesture = { before: 0, after: 0, scope: toolStore.get(), timer: 0, owned: false, end: () => {}, from: settingsNow(logic.state), to: {}, mode: { from: logic.modeStamp, to: 0 } };
    fresh.end = () => {
      if (fresh.timer) { window.clearTimeout(fresh.timer); fresh.timer = 0; }
      _open.delete(fresh);
      if (_write === fresh) _write = null;
      if (fresh.owned || undoActionsStamp() !== stamp0 || _logic !== logic) return;
      const c = settingsChange(fresh.from, fresh.to, fresh.mode.from !== fresh.mode.to);
      if (c) _push(logic, c, fresh.scope, fresh.mode);
    };
    const stamp0 = undoActionsStamp();
    g = _write = fresh;
    _open.add(g);
  }
  const edits = logic.mapEditCommits;
  _inside++;
  try { act(); } finally { _inside--; }
  g.to = settingsNow(logic.state);
  g.mode.to = logic.modeStamp;
  if (logic.mapEditCommits !== edits) g.owned = true;
  const gg = g;
  if (!gg.timer) gg.timer = window.setTimeout(() => { gg.timer = 0; if (!_pointerDown) gg.end(); }, 0);
}

export function flushSettingUndo(): void { for (const g of Array.from(_open)) g.end(); }

const _NoUndo = createContext(false);
export function NoSettingUndo({ children }: { children?: React.ReactNode }): React.ReactElement {
  return React.createElement(_NoUndo.Provider, { value: true }, children);
}

function _same(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  try { return JSON.stringify(a) === JSON.stringify(b); } catch { return false; }
}

export function useSettingUndo<T>(value: T, onChange: ((v: T) => void) | undefined, off?: boolean): (v: T) => void {
  const noUndo = useContext(_NoUndo) || off === true;
  const valueRef = useRef(value);
  valueRef.current = value;
  const changeRef = useRef(onChange);
  changeRef.current = onChange;
  const noRef = useRef(noUndo);
  noRef.current = noUndo;
  const earRef = useRef<SettingEar<T> | null>(null);
  if (earRef.current === null) earRef.current = new SettingEar<T>(() => valueRef.current, () => changeRef.current, () => noRef.current);
  return useCallback((v: T) => { earRef.current!.change(v); }, []);
}

export class SettingEar<T> {
  private g: Gesture | null = null;
  constructor(private readonly valueOf: () => T, private readonly handlerOf: () => ((v: T) => void) | undefined, private readonly offOf: () => boolean) {}
  change(v: T): void {
    const h = this.handlerOf();
    if (!h) return;
    const logic = _logic;
    if (SMALL_FIX.U959 === 0 || _replaying > 0 || this.offOf() || !logic || !_isEngine() || logic.state.isTestMode || NO_TOOLS.has(toolStore.get())) { h(v); return; }
    let g = this.g;
    if (g === null) {
      const fresh: Gesture = { before: this.valueOf(), after: v, scope: toolStore.get(), timer: 0, owned: false, end: () => {}, from: settingsNow(logic.state), to: {}, mode: { from: logic.modeStamp, to: 0 } };
      fresh.end = () => {
        if (fresh.timer) { window.clearTimeout(fresh.timer); fresh.timer = 0; }
        _open.delete(fresh);
        if (this.g === fresh) this.g = null;
        if (fresh.owned || !_logic) return;
        const c = SMALL_FIX.C840 !== 0 ? settingsChange(fresh.from, fresh.to, fresh.mode.from !== fresh.mode.to) : null;
        if (c) { _push(_logic, c, fresh.scope, fresh.mode); return; }
        if (_same(fresh.before, fresh.after)) return;
        const before = fresh.before as T, after = fresh.after as T;
        const put = (x: T) => { const hh = this.handlerOf(); if (!hh) return; _replaying++; try { hh(x); } finally { _replaying--; } };
        pushUndoAction(_logic, () => put(before), fresh.scope, () => put(after));
      };
      g = fresh;
      this.g = g;
      _open.add(g);
    }
    const mark = logic.mapEditMark(), stamp = undoActionsStamp(), edits = logic.mapEditCommits;
    g.after = v;
    _inside++;
    try { h(v); } finally { _inside--; }
    g.to = settingsNow(logic.state);
    g.mode.to = logic.modeStamp;
    if ((SMALL_FIX.C840 !== 0 ? logic.mapEditCommits !== edits : logic.mapEditMark() !== mark) || undoActionsStamp() !== stamp) g.owned = true;
    if (g.timer) window.clearTimeout(g.timer);
    const gg = g;
    gg.timer = window.setTimeout(() => { gg.timer = 0; if (!_handOn()) gg.end(); }, JOIN_MS);
  }
}

export function UndoRange(p: Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value' | 'type'> & { value: number; onValue: (v: number) => void }): React.ReactElement {
  const { value, onValue, ...rest } = p;
  const change = useSettingUndo(value, onValue);
  return React.createElement('input', { ...rest, type: 'range', value, onChange: (e: React.ChangeEvent<HTMLInputElement>) => change(Number(e.target.value)) });
}

export function UndoText(p: Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value' | 'type'> & { value: string; onValue: (v: string, e: React.ChangeEvent<HTMLInputElement>) => void }): React.ReactElement {
  const { value, onValue, ...rest } = p;
  const last = useRef<React.ChangeEvent<HTMLInputElement> | null>(null);
  const change = useSettingUndo<string>(value, (v) => { const e = last.current; last.current = null; if (e) onValue(v, e); else onValue(v, { target: { value: v }, currentTarget: { value: v }, stopPropagation: () => {} } as unknown as React.ChangeEvent<HTMLInputElement>); });
  return React.createElement('input', { ...rest, type: 'text', value, onChange: (e: React.ChangeEvent<HTMLInputElement>) => { last.current = e; change(e.target.value); } });
}

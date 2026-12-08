import { useEffect } from 'react';
import type { GameLogic } from '../../game/GameLogic';
import { cancelMapEditInteraction, clearMapEditSelection } from '../../game/MapEditor';
import { deleteMapEditorSelection, closeFreeShape, undoFreePoint, nudgePickedPoints, pickAllPoints } from '../../game/MapEditorInput';

import { type Tool, TOOL_ORDER } from '../shell/engineTools';
import { toolStore } from '../shell/toolStore';
import { flushDesignHistory } from '../shell/historyRecorder';
import { turretListMarks } from './InstalledTurretsList';
import { undoActionIn, canUndoActionIn, redoActionIn, canRedoActionIn, redoActionIsNewer, noteMapUndo } from '../shell/undoActions';
import { flushSettingUndo } from '../kit/settingUndo';
import { SMALL_FIX } from '../../game/smallFixSwitch';
import { shortcutKey } from '../../utils/shortcutKey';

interface EditorShortcutDeps {
  logic: GameLogic | null;
  setTool: (tool: Tool) => void;
  isTestMode: boolean;
  enabled: boolean;
  onEscapeToMenu?: () => void;
}

export function editorRedo(logic: GameLogic): boolean {
  const t = toolStore.get();
  if (SMALL_FIX.U959 === 0) { if (t !== 'map-designer') return false; return logic.redoMapEdit(); }
  if (t === 'tank' || t === 'turret') return false;
  flushSettingUndo();
  if (t === 'map-designer') return (redoActionIsNewer(logic, t) && redoActionIn(logic, t)) || logic.redoMapEdit() || redoActionIn(logic, t);
  return redoActionIn(logic, t);
}

export function editorUndo(logic: GameLogic): boolean {
  const activeTool = toolStore.get();
  if (activeTool === 'turret' || activeTool === 'tank') {
    if (!logic.state.isTestMode && logic.state.canvasEntityKind !== 'tank') return false;
    flushDesignHistory();
    return logic.undoDesign();
  }
  flushSettingUndo();
  if (activeTool === 'map-designer') {
    if (undoActionIn(logic, activeTool)) return true;
    if (!logic.undoMapEdit()) return false;
    noteMapUndo();
    return true;
  }
  return undoActionIn(logic, activeTool);
}

export function editorDelete(logic: GameLogic): boolean {
  const activeTool = toolStore.get();
  if (activeTool === 'turret') {
    if (!logic.state.isTestMode && logic.state.canvasEntityKind !== 'tank') return false;
    if (logic.pen.on) { logic.penBack(); return true; }
    if (logic.pe.on) return logic.pointEditDelete();
    const scope = logic.state.autoSubTurretEditMode ? 'base:' + logic.state.autoSubTurretParentId : (logic.state.activeBodyLayerId ?? 'main');
    const marks = turretListMarks.get(scope) ?? [];
    const edited = logic.state.autoSubTurretEditMode ? logic.state.autoSubTurretSelectedId : (logic.state.selectMode ? logic.state.selectedTurretId : null);
    let did = true;
    if (marks.length > 1 || (marks.length === 1 && marks[0] !== edited)) {
      logic.removeTurrets(marks);
    } else if (logic.state.autoSubTurretEditMode && logic.state.autoSubTurretSelectedId) {
      logic.removeAutoSubTurret(logic.state.autoSubTurretSelectedId);
    } else if (logic.state.selectMode && logic.state.selectedTurretId) {
      logic.removeTurret(logic.state.selectedTurretId);
    } else if (!logic.state.autoSubTurretEditMode && logic.removePickedLayer()) {
    } else did = false;
    if (logic.onStateChange) logic.onStateChange(logic.state);
    return did;
  }
  if (activeTool === 'map-designer' && logic.mapEditor.hasSelection) {
    deleteMapEditorSelection(logic);
    return true;
  }
  return false;
}

export function editorEditState(logic: GameLogic): { canUndo: boolean; canRedo: boolean; canDelete: boolean } {
  const t = toolStore.get();
  const tankShown = logic.state.canvasEntityKind === 'tank';
  const canUndo = (t === 'turret' || t === 'tank') ? tankShown && logic.designHistory.canUndo() : t === 'map-designer' ? canUndoActionIn(logic, t) || logic.canUndoMapEdit() : canUndoActionIn(logic, t);
  const canRedo = SMALL_FIX.U959 === 0 ? (t === 'map-designer' && logic.canRedoMapEdit())
    : t === 'map-designer' ? (logic.canRedoMapEdit() || canRedoActionIn(logic, t)) : (t !== 'tank' && t !== 'turret' && canRedoActionIn(logic, t));
  const s = logic.state;
  const canDelete = t === 'turret'
    ? tankShown && ((s.autoSubTurretEditMode && !!s.autoSubTurretSelectedId) || (s.selectMode && !!s.selectedTurretId) || (turretListMarks.get(s.autoSubTurretEditMode ? 'base:' + s.autoSubTurretParentId : (s.activeBodyLayerId ?? 'main'))?.length ?? 0) > 0
        || (!s.autoSubTurretEditMode && logic.partPicked && s.activeBodyLayerId !== null))
    : t === 'map-designer' && logic.mapEditor.hasSelection;
  return { canUndo, canRedo, canDelete };
}

function holdsArrows(el: Element | null): boolean {
  if (!el) return false;
  const tag = el.tagName;
  if (tag === 'INPUT') { const ty = (el as HTMLInputElement).type; return ty === 'range' || ty === 'radio'; }
  return tag === 'SELECT' || el.getAttribute('role') === 'slider';
}

function isTextInput(el: Element | null): boolean {
  if (!el) return false;
  const tag = el.tagName;
  if (tag === 'TEXTAREA') return true;
  if (tag === 'INPUT') {
    const type = (el as HTMLInputElement).type;
    return type !== 'range' && type !== 'checkbox' && type !== 'radio';
  }
  return (el as HTMLElement).isContentEditable === true;
}

export function useEditorShortcuts({ logic, setTool, isTestMode, enabled, onEscapeToMenu }: EditorShortcutDeps) {

  useEffect(() => {
    const suppressSliderUpDown = (e: KeyboardEvent) => {
      if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') &&
          (e.target as HTMLElement)?.tagName === 'INPUT' &&
          (e.target as HTMLInputElement)?.type === 'range') {
        e.preventDefault();
      }
    };
    window.addEventListener('keydown', suppressSliderUpDown, true);
    return () => window.removeEventListener('keydown', suppressSliderUpDown, true);
  }, []);

  useEffect(() => {
    if (!logic) return;

    const handler = (e: KeyboardEvent) => {
      if (isTestMode) return;
      const sk = shortcutKey(e);
      if (!enabled) return;
      if (document.querySelector('[aria-modal="true"]')) return;
      if (e.defaultPrevented || document.querySelector('.k-drop, .k-ctx')) return;

      const activeTool = toolStore.get();
      const focused = document.activeElement;
      const typing = isTextInput(focused);

      if ((e.ctrlKey || e.metaKey) && ((sk === 'z' && e.shiftKey) || (SMALL_FIX.U959 !== 0 && sk === 'y' && !e.shiftKey))) {
        if (typing) return;
        if (activeTool === 'map-designer' || (SMALL_FIX.U959 !== 0 && activeTool !== 'tank' && activeTool !== 'turret')) {
          e.preventDefault();
          editorRedo(logic);
        }
        return;
      }

      if ((e.ctrlKey || e.metaKey) && sk === 'z' && !e.shiftKey) {
        if (typing) return;
        e.preventDefault();
        editorUndo(logic);
        return;
      }

      if (activeTool === 'map-designer' && logic.mapEditor.freeActive && !typing) {
        if (e.key === 'Enter') { e.preventDefault(); closeFreeShape(logic); return; }
        if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); undoFreePoint(logic); return; }
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (typing) return;
        if (activeTool === 'turret' && e.key === 'Delete') {
          e.preventDefault();
          editorDelete(logic);
        } else if (activeTool === 'map-designer' && logic.mapEditor.hasSelection) {
          e.preventDefault();
          editorDelete(logic);
        }
        if (!(activeTool === 'turret' && e.key === 'Backspace')) return;
      }

      if (e.key === 'Escape') {
        if (logic.ce.phase !== 0) { logic.ceCancel(); if (logic.onStateChange) logic.onStateChange(logic.state); return; }
        if (logic.isMapDesignerActive) {
          const me = logic.mapEditor;
          if (me.dragArmed || me.dragActive || me.zoneDragActive || me.vtxDrag !== -1 || me.freeActive
              || me.placeStrokeActive || me.eraseStrokeActive) {
            logic.endMapEditStroke();
            cancelMapEditInteraction(me);
            if (logic.onStateChange) logic.onStateChange(logic.state);
            return;
          }
          if (me.vtxMode) {
            me.vtxMode = false; me.vtxSel = -1;
            if (logic.onStateChange) logic.onStateChange(logic.state);
            return;
          }
          if (me.tool !== 'none' && me.tool !== 'select') {
            me.tool = 'none';
            logic.endMapEditStroke();
            cancelMapEditInteraction(me);
            if (logic.onStateChange) logic.onStateChange(logic.state);
            return;
          }
          if (me.hasSelection) {
            clearMapEditSelection(me);
            if (logic.onStateChange) logic.onStateChange(logic.state);
            return;
          }
        }
        if (logic.state.presetPreviewTurrets.length > 0) {
          logic.cancelPresetPreview();
          if (logic.onStateChange) logic.onStateChange(logic.state);
          return;
        }
        if (logic.state.autoSubTurretSelectMode) {
          logic.setAutoSubTurretSelectMode(false);
          if (logic.onStateChange) logic.onStateChange(logic.state);
          return;
        }
        if (logic.state.selectMode) {
          logic.setSelectMode(false);
          if (logic.onStateChange) logic.onStateChange(logic.state);
          return;
        }
        if (activeTool === 'turret' && logic.state.canvasEntityKind === 'tank') {
          if (logic.pen.on) { logic.setPen(false); return; }
          if (logic.pe.on) { logic.setPointEdit(false); return; }
          if (logic.state.autoSubTurretEditMode) { logic.exitAutoSubTurretMode(); if (logic.onStateChange) logic.onStateChange(logic.state); return; }
          if (logic.turretPlacing && logic.isTurretPlacementEnabled) { logic.setTurretPlacing(false); return; }
          if (logic.partPicked) { logic.pickPart(logic.state.activeBodyLayerId, true); return; }
        }
        if (logic.isMapDesignerActive && logic.mapEditor.tool === 'select') {
          logic.mapEditor.tool = 'none';
          logic.endMapEditStroke();
          cancelMapEditInteraction(logic.mapEditor);
          clearMapEditSelection(logic.mapEditor);
          if (logic.onStateChange) logic.onStateChange(logic.state);
          return;
        }
        if (onEscapeToMenu) onEscapeToMenu();
        return;
      }

      if (activeTool === 'map-designer' && logic.mapEditor.vtxMode && !typing) {
        const step = e.shiftKey ? 1 : 0.25;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0, dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        if ((dx !== 0 || dy !== 0) && nudgePickedPoints(logic, dx, dy)) { e.preventDefault(); return; }
        if ((e.ctrlKey || e.metaKey) && sk === 'a' && pickAllPoints(logic)) { e.preventDefault(); return; }
      }

      const _arrow = e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown';
      if (activeTool === 'turret' && !typing && !(_arrow && holdsArrows(focused)) && logic.canvasEditKey(sk, e.ctrlKey || e.metaKey, e.shiftKey)) { e.preventDefault(); return; }
      if (activeTool === 'turret' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey && sk === 'v' && logic.turretPlacing
          && logic.isTurretPlacementEnabled && logic.state.canvasEntityKind === 'tank') {
        e.preventDefault();
        if (logic.state.presetPreviewTurrets.length > 0) logic.cancelPresetPreview();
        logic.setTurretPlacing(false);
        return;
      }

      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        if (typing) return;
        e.preventDefault();
        const idx = TOOL_ORDER.indexOf(activeTool);
        if (e.key === 'ArrowUp') {
          setTool(TOOL_ORDER[idx <= 0 ? TOOL_ORDER.length - 1 : idx - 1]);
        } else {
          setTool(TOOL_ORDER[idx >= TOOL_ORDER.length - 1 ? 0 : idx + 1]);
        }
        return;
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [logic, setTool, isTestMode, enabled, onEscapeToMenu]);
}

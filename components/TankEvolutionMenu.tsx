import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { GameLogic } from '../game/GameLogic';
import { getIconColor, buildTankLibraryMap, getMenuTankLibraryItems, isMenuTank, treeOwnGroups } from '../game/evolutionTree';
import { realmRowReady, realmPageWant, realmPageDrop, realmEnv, realmRowGuns } from '../game/istrong/realmStore';
import { REALM_KEY_HEAD } from '../game/istrong/realm';
import { REALM_BOSS_HEAD } from '../game/istrong/realmPages';
import { realmCardWords, realmShotStep } from '../game/istrong/realmCards';
import { realmIsDread } from '../game/istrong/realmStore';
import { dreadSetGuns } from '../game/istrong/realmDreads';
import { dreadCardShot } from '../utils/dreadCards';
import type { PackData } from '../game/istrong/packBuild';
import { pageCardLabel } from '../game/bookTrees';
import { isGameDark } from '../utils/gameColors';
import { gameThemeVersion } from '../utils/gameTheme';
import { useHudScale } from '../utils/useGuiScale';
import { getEffectiveDPR, getEffectiveViewportHeight, getEffectiveViewportWidth } from '../utils/zoomCompensation';
import { teamOverrideColor } from '../types';
import type { LibraryItem, TankConfig } from '../types';
import {
  hudColors, hudTileBands, hudUpLayout, hudUpFitCols, hudUpTileX, hudUpTileY, hudUpSpinAngle, hudSlideStep,
  HUD_UP_TILE, HUD_UP_SPIN, HUD_UP_BAND_SPLIT, HUD_UP_BAND_ALPHA, HUD_RING, HUD_UP_ICON, HUD_ICON_OUTLINE,
  HUD_UP_NAME_FONT, HUD_UP_KEY_FONT, HUD_UP_NAME_DX, HUD_UP_KEY_RIGHT, HUD_UP_TEXT_BOTTOM, HUD_UP_KEYS,
  HUD_UP_ORIGIN, HUD_DU_TEXT, HUD_DU_W, HUD_DU_H, HUD_DU_FONT, HUD_STROKE_F, HUD_FONT_FAMILY, hudUpNameFit, hudUpNameRests,
} from '../utils/hudArras';
import { FADE_EM, newTextSlide, slideHover, slideLeave, slideStep, slideFadeLeft, slideFadeRight } from '../utils/textGlide';
import type { TextSlide } from '../utils/textGlide';
import { registerTextFadeRoot } from './shell/textFade';
import { hudBuildIcon, hudDrawIcon, hudIconCurrent, hudIconSame } from '../utils/hudIcon2d';
import { hudSlideLayer } from '../utils/hudLayer';
import type { HudIcon } from '../utils/hudIcon2d';
import { keepStyle } from '../utils/keptStyle';
import { mobileActive, mobHud, mobTilesChanged } from '../utils/mobileMode';
import { mobTileColY, MOB_FIT_W } from '../utils/mobileArras';
import { SMALL_FIX } from '../game/smallFixSwitch';
import { onPicturesLost } from '../utils/pictureLoss';
import type { HudUpLayout, HudColors } from '../utils/hudArras';
import { hc, hudCards, HcKept, hcTextOn, hcMeasure, hudCanvasRegister, hudCanvasDuPressed, useHudCanvasOn, useHudNone } from './hudCanvas';
const HUD_DU_CSS = `
.hud-du .hud-du-bands { background: linear-gradient(to bottom, var(--du-t) 60%, var(--du-b) 60%); }
.hud-du:hover .hud-du-bands { background: linear-gradient(to bottom, var(--du-th) 60%, var(--du-bh) 60%); }
.hud-du:active .hud-du-bands { background: linear-gradient(to bottom, var(--du-tp) 60%, var(--du-bh) 60%); }
`;

let _spinSec = 0;

const ICON_SPIN_EVERY_FRAME: boolean = typeof location !== 'undefined' && /[?&]oldiconspin(?:[=&]|$)/.test(location.search);
const ICON_STEP_PX = 0.25;

const _icons = new WeakMap<TankConfig, Map<string, HudIcon>>();
const _stepGuns = new WeakMap<TankConfig, Map<string, readonly string[]>>();
function stepGunsFor(config: TankConfig, step: string, file: string): readonly string[] {
  let m = _stepGuns.get(config);
  if (m === undefined) { m = new Map(); _stepGuns.set(config, m); }
  let ids = m.get(step);
  if (ids === undefined) { ids = realmIsDread(file) ? dreadSetGuns(config as unknown as PackData, step === 'D0' ? 0 : 1) : realmRowGuns(file, step); m.set(step, ids); }
  return ids;
}
function iconFor(config: TankConfig, dark: boolean, body: string | undefined, step = '', file = ''): HudIcon {
  let m = _icons.get(config);
  if (!m) { m = new Map(); _icons.set(config, m); }
  const key = (dark ? 'd' : 'l') + gameThemeVersion() + '|' + (body ?? '') + (step === '' ? '' : '|' + step);
  let ic = m.get(key);
  if (!ic || !hudIconCurrent(ic, config)) {
    if (step === '') ic = hudBuildIcon(config, dark, body);
    else ic = hudBuildIcon(config, dark, body, stepGunsFor(config, step, file));
    m.set(key, ic);
  }
  return ic;
}
const _upSteps = new Map<string, string>();
let _upStepsOf = '';
function _upShotsOf(hand: string, tankMap: Map<string, LibraryItem>, tiles: readonly { fileName: string; item: LibraryItem | null; body: string | undefined; wait: boolean }[],
  draws: TileDraw[], dark: boolean): void {
  if (hand !== _upStepsOf) { _upStepsOf = hand; _upSteps.clear(); }
  for (let j = 0; j < tiles.length; j++) {
    const t = tiles[j], had = draws[j].icon;
    const dread = realmIsDread(t.fileName);
    if (t.wait || t.item === null || had === null || !(t.fileName.startsWith(REALM_KEY_HEAD) || dread)) continue;
    let step = _upSteps.get(t.fileName);
    if (step === undefined) {
      step = dread ? dreadCardShot(hand, t.fileName, tiles.map((q) => q.fileName), dark) : realmShotStep(hand, t.fileName);
      if (step.charAt(0) === 'L') {
        const h = realmRowReady(hand) ? tankMap.get(hand) : undefined;
        if (h === undefined) continue;
        if (!hudIconSame(had, iconFor(h.fileData.data as TankConfig, dark, t.body))) step = '';
      }
      _upSteps.set(t.fileName, step);
    }
    if (step !== '') draws[j].icon = iconFor(t.item.fileData.data as TankConfig, dark, t.body, step, t.fileName);
  }
}

const _bands = new Map<string, { top: string; bottom: string }>();
function bandsFor(i: number, dark: boolean): { top: string; bottom: string } {
  const hex = getIconColor(i, dark);
  const key = hex + (dark ? 'd' : 'l');
  let b = _bands.get(key);
  if (!b) { b = hudTileBands(hex, dark); _bands.set(key, b); }
  return b;
}

interface TileDraw { cx: number; cy: number; icon: HudIcon | null; }

interface PanelAnim {
  p: number;
  target: number;
  raf: number;
  lastMs: number;
  shown: readonly string[] | null;
  dismissing: boolean;
  heard: boolean;
  list: readonly string[];
  got: Set<string>;
  left: number;
  askMs: number;
  word: boolean;
  asked: boolean;
  paused: boolean;
  root: HTMLDivElement | null;
  canvas: HTMLCanvasElement | null;
  ctx: CanvasRenderingContext2D | null;
  tiles: TileDraw[];
  hidePx: number;
  iconPx: number;
  outlinePx: number;
  dpr: number;
  shownX: number;
  paintedRoot: HTMLDivElement | null;
  layered: boolean;
  drawnSec: number;
  phone: boolean;
  rows: number;
  colY: number;
  bump: () => void;
  frame: (nowMs: number) => void;
}

function paintSlide(a: PanelAnim): void {
  const root = a.root;
  if (!root) return;
  const x = -(1 - a.p) * a.hidePx;
  if (root !== a.paintedRoot) a.layered = false;
  if (root !== a.paintedRoot || x !== a.shownX) {
    root.style.transform = `translateX(${x}px)`;
    a.paintedRoot = root; a.shownX = x;
  }
  a.layered = hudSlideLayer(root, a.p !== a.target, a.layered);
  if (a.phone) { mobHud.tileRowsTarget = a.rows * a.target; mobHud.tileTarget = a.target; mobHud.tileColY = a.colY; mobHud.tileP = a.p; publishPhoneRows(a.rows * a.p); }
}

function publishPhoneRows(tr: number): void {
  if (tr === mobHud.tileRows) return;
  mobHud.tileRows = tr;
  mobTilesChanged();
}

function drawIcons(a: PanelAnim): void {
  const cv = a.canvas;
  if (!cv) return;
  if (!a.ctx) a.ctx = cv.getContext('2d');
  const ctx = a.ctx;
  if (!ctx) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, cv.width, cv.height);
  a.drawnSec = _spinSec;
  const angle = hudUpSpinAngle(_spinSec);
  const tiles = a.tiles;
  for (let i = 0; i < tiles.length; i++) {
    const t = tiles[i];
    if (t.icon) hudDrawIcon(ctx, t.icon, t.cx, t.cy, a.iconPx, angle, a.outlinePx, a.dpr);
  }
}

let _upWant: readonly string[] | null = null;
const NO_LISTS: readonly string[] = [];
function _upCardsReady(list: readonly string[], a: PanelAnim): boolean {
  let ready = true;
  for (let i = 0; i < list.length; i++) if (!realmRowReady(list[i])) { ready = false; break; }
  if (ready) { if (_upWant !== null) { realmPageDrop('menu'); _upWant = null; } return true; }
  if (_upWant === null || !_sameList(_upWant, list)) { _upWant = list; realmPageWant('menu', NO_LISTS, treeOwnGroups, list, () => a.bump()); }
  return false;
}

const UP_COMING: readonly string[] = [''];
const UP_WORD = 'Loading...', UP_WORD_MS = 150, UP_FILL_MS = 2, UP_FILL_FIRST = 12, UP_FILL_MOST = 6, UP_REST_MS = 100;
function upTick(a: PanelAnim, nowMs: number): void {
  if (a.left === 0 || a.asked) return;
  if (!a.word && nowMs - a.askMs >= UP_WORD_MS) { a.word = true; a.asked = true; a.bump(); return; }
  for (let i = 0; i < a.list.length; i++) if (a.list[i] !== '' && !a.got.has(a.list[i]) && realmRowReady(a.list[i])) { a.asked = true; a.bump(); return; }
}
function _upMake(list: readonly string[]): void {
  let ready = true;
  for (let i = 0; i < list.length; i++) if (!realmRowReady(list[i])) { ready = false; break; }
  if (ready) { if (_upWant !== null) { realmPageDrop('menu'); _upWant = null; } return; }
  if (_upWant === null || !_sameList(_upWant, list)) { _upWant = list; realmPageWant('menu', NO_LISTS, treeOwnGroups, list, NO_CALL); }
}
const NO_CALL = (): void => { };
const _upKeyWait: boolean[] = [];
export function upKeyWaits(code: string): boolean {
  if (_upKeyWait.length === 0 || code.length !== 4 || !code.startsWith('Key')) return false;
  for (let i = 0; i < _upKeyWait.length; i++) if (_upKeyWait[i] && HUD_UP_KEYS[i] === code[3]) return true;
  return false;
}

function _sameList(x: readonly string[], y: readonly string[]): boolean {
  if (x === y) return true;
  if (x.length !== y.length) return false;
  for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return false;
  return true;
}

const _upSays: string[] = [];
let _upSaysFor = '';
const _upPartName = (file: string): string | undefined => realmEnv().fileOf(file)?.name;
function _upSayOf(hand: string, tanks: Map<string, LibraryItem>, tiles: { i: number; fileName: string; name: string; wait: boolean; say: string }[],
  keyOf: (i: number) => string | undefined, u: number): void {
  if (SMALL_FIX.R1327 === 0) return;
  let any = false, sig = hand + '|' + u + '|' + (keyOf(0) ?? '');
  for (const t of tiles) {
    if (!t.wait && (t.fileName.startsWith(REALM_KEY_HEAD) || t.fileName.startsWith(REALM_BOSS_HEAD) || realmIsDread(t.fileName))) any = true;
    sig += '|' + t.i + (t.wait ? '' : t.name);
  }
  if (!any) return;
  if (sig !== _upSaysFor) {
    const handName = tanks.get(hand)?.name;
    if (handName === undefined) return;
    _upSaysFor = sig;
    const fpx = HUD_UP_NAME_FONT * u, kpx = HUD_UP_KEY_FONT * u;
    const long = (t: { i: number; name: string }): boolean => {
      const key = keyOf(t.i);
      hudUpNameFit((hcMeasure(t.name, fpx) + HUD_STROKE_F * fpx) / u, key ? (hcMeasure(`[${key}]`, kpx) + HUD_STROKE_F * kpx) / u : 0, _upFitOut);
      return _upFitOut[3] > 0;
    };
    realmCardWords(handName, hand, tiles.map((t) => (t.wait ? '' : t.name)), tiles.map((t) => t.fileName),
      tiles.map((t) => !t.wait && (t.fileName.startsWith(REALM_KEY_HEAD) || realmIsDread(t.fileName) || (t.fileName.startsWith(REALM_BOSS_HEAD) && long(t)))), _upPartName, _upSays);
  }
  for (let j = 0; j < tiles.length; j++) if (!tiles[j].wait) tiles[j].say = _upSays[j];
}

function newAnim(): PanelAnim {
  const a: PanelAnim = {
    p: 0, target: 0, raf: 0, lastMs: 0, shown: null, dismissing: false, heard: true, list: NO_LISTS, got: new Set(), left: 0, askMs: 0, word: false, asked: false, paused: false,
    root: null, canvas: null, ctx: null, tiles: [], hidePx: 0, iconPx: 0, outlinePx: 0, dpr: 1,
    shownX: NaN, paintedRoot: null, layered: false, drawnSec: NaN, phone: false, rows: 0, colY: 0, bump: () => {}, frame: () => {},
  };
  a.frame = (nowMs: number) => {
    a.raf = 0;
    const dt = nowMs > a.lastMs ? (nowMs - a.lastMs) / 1000 : 0;
    a.lastMs = nowMs;
    if (!a.paused) _spinSec += dt;
    if (a.left !== 0) upTick(a, nowMs);
    if (a.p !== a.target) a.p = hudSlideStep(a.p, a.target, dt);
    if (a.p === 0 && a.target === 0) {
      a.shown = null; a.dismissing = false;
      a.bump();
      return;
    }
    paintSlide(a);
    if (ICON_SPIN_EVERY_FRAME || !(Math.abs(_spinSec - a.drawnSec) * HUD_UP_SPIN * (a.iconPx * 0.5 + a.outlinePx) * a.dpr < ICON_STEP_PX)) drawIcons(a);
    if (!a.paused || a.p !== a.target || a.left !== 0) a.raf = requestAnimationFrame(a.frame);
  };
  return a;
}

function fitColsNow(scale: number): number {
  return SMALL_FIX.GH735 !== 0 && scale > 0 ? hudUpFitCols(getEffectiveViewportWidth() / scale) : 0;
}
function useFitCols(scale: number): number {
  const [cols, setCols] = useState<number>(() => fitColsNow(scale));
  useEffect(() => {
    if (SMALL_FIX.GH735 === 0) return;
    const onResize = () => { const n = fitColsNow(scale); setCols(p => (p === n ? p : n)); };
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [scale]);
  return cols;
}

interface UpTile { i: number; fileName: string; name: string; say: string; key: string | undefined; wait: boolean; }
const _upCv = {
  on: false, a: null as PanelAnim | null, logic: null as GameLogic | null, tiles: [] as UpTile[], lay: null as HudUpLayout | null,
  u: 1, dark: false, col: null as HudColors | null, sig: '',
  coming: false, hold: false,
};
const _upWords: string[] = [];
let _upRestAt = 0, _upRestDue = false;
const _upA = new HcKept(), _upB = new HcKept(), _upDu = new HcKept();
let _upKSig = '', _upKK = NaN, _upKDark = false, _upKDu = -1;
let _upIconCv: HTMLCanvasElement | null = null;
let _upX = 0, _upK = 1, _upLive = false, _upDrawn = false;

function _upBands(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, top: string, bottom: string): void {
  const g = c.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, top); g.addColorStop(HUD_UP_BAND_SPLIT, top);
  g.addColorStop(HUD_UP_BAND_SPLIT, bottom); g.addColorStop(1, bottom);
  c.globalAlpha = HUD_UP_BAND_ALPHA;
  c.fillStyle = g;
  c.fillRect(x, y, w, h);
  c.globalAlpha = 1;
}
function _upRing(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, k: number, ink: string): void {
  c.lineWidth = HUD_RING * k; c.strokeStyle = ink; c.lineJoin = 'round';
  c.strokeRect(x, y, w, h);
}
function _upText(c: CanvasRenderingContext2D, s: string, x: number, y: number, font: number, k: number, col: HudColors, align: CanvasTextAlign): void {
  const px = font * k;
  hcTextOn(c, px, align);
  c.lineWidth = HUD_STROKE_F * px; c.strokeStyle = col.ink; c.strokeText(s, x, y);
  c.fillStyle = col.text; c.fillText(s, x, y);
}

interface UpName {
  name: string; cut: number; sx: number; sy: number; sw: number; sh: number; wx: number; ww: number; ty: number;
  fade: number; px: number; lw: number; slide: TextSlide; out: boolean;
}
let _upNm: (UpName | null)[] = [];
let _upHov = -1, _upBusy = 0, _upCutN = 0;
const _upFitOut: number[] = [0, 0, 0, 0];
const _upRests: number[] = [], _upPageRests: number[] = [];
let _upPageSig = '';
function _upRestsOf(names: readonly string[], keys: readonly (string | undefined)[], k: number, out: number[]): void {
  out.length = 0;
  if (SMALL_FIX.R1252 === 0) { for (let i = 0; i < names.length; i++) out.push(0); return; }
  const px = HUD_UP_NAME_FONT * k, kpx = HUD_UP_KEY_FONT * k;
  const room = keys.map((key) => { hudUpNameFit(0, key ? (hcMeasure(`[${key}]`, kpx) + HUD_STROKE_F * kpx) / k : 0, _upFitOut); return _upFitOut[1] - _upFitOut[0]; });
  hudUpNameRests(names, (i) => room[i], (s) => hcMeasure(s, px) / k, HUD_STROKE_F * HUD_UP_NAME_FONT, FADE_EM * HUD_UP_NAME_FONT, out);
}
let _upScr: HTMLCanvasElement | null = null, _upScrC: CanvasRenderingContext2D | null = null;
let _upFade: CanvasGradient | null = null;
onPicturesLost(() => { _upScr = null; _upScrC = null; _upFade = null; });

function _upScratch(w: number, h: number): CanvasRenderingContext2D | null {
  if (_upScrC === null) {
    if (typeof document === 'undefined') return null;
    const cv = document.createElement('canvas');
    const c = cv.getContext('2d');
    if (c === null) return null;
    _upScr = cv; _upScrC = c;
    _upFade = c.createLinearGradient(0, 0, 1, 0); _upFade.addColorStop(0, 'rgba(0,0,0,0)'); _upFade.addColorStop(1, 'rgba(0,0,0,1)');
  }
  const cv = _upScr!;
  if (w > cv.width || h > cv.height) { cv.width = Math.max(w, cv.width); cv.height = Math.max(h, cv.height); }
  return _upScrC;
}

function _upNameCut(dst: CanvasRenderingContext2D, n: UpName, dx: number, dy: number, col: HudColors): void {
  const c = _upScratch(n.sw, n.sh);
  if (c === null || _upScr === null) return;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = 1;
  c.clearRect(0, 0, n.sw, n.sh);
  c.save();
  c.beginPath(); c.rect(n.wx, 0, n.ww, n.sh); c.clip();
  hcTextOn(c, n.px, 'left');
  const tx = n.wx + n.lw / 2 - n.slide.x;
  c.lineWidth = n.lw; c.strokeStyle = col.ink; c.strokeText(n.name, tx, n.ty);
  c.fillStyle = col.text; c.fillText(n.name, tx, n.ty);
  c.restore();
  const fl = slideFadeLeft(n.fade, n.slide.x), fr = slideFadeRight(n.fade, n.cut, n.slide.x);
  c.globalCompositeOperation = 'destination-out';
  if (fl > 0.05 && _upFade !== null) { c.setTransform(-fl, 0, 0, 1, n.wx + fl, 0); c.fillStyle = _upFade; c.fillRect(0, 0, 1, n.sh); }
  if (fr > 0.05 && _upFade !== null) { c.setTransform(fr, 0, 0, 1, n.wx + n.ww - fr, 0); c.fillStyle = _upFade; c.fillRect(0, 0, 1, n.sh); }
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = 'source-over';
  dst.drawImage(_upScr, 0, 0, n.sw, n.sh, dx, dy, n.sw, n.sh);
}

function _upNameAt(cB: CanvasRenderingContext2D, j: number, t: UpTile, x: number, y: number, k: number, col: HudColors): void {
  const px = HUD_UP_NAME_FONT * k, lw = HUD_STROKE_F * px, kpx = HUD_UP_KEY_FONT * k;
  const keyW = t.key ? (hcMeasure(`[${t.key}]`, kpx) + HUD_STROKE_F * kpx) / k : 0;
  const w = (hcMeasure(t.say, px) + lw) / k;
  hudUpNameFit(w, keyW, _upFitOut);
  const l = _upFitOut[0], r = _upFitOut[1], at = _upFitOut[2], over = _upFitOut[3];
  if (over <= 0) {
    const c0 = HUD_UP_TILE / 2 + (t.key ? HUD_UP_NAME_DX : 0);
    _upText(cB, t.say, x + (at === c0 - w / 2 ? c0 : at + w / 2) * k, y, HUD_UP_NAME_FONT, k, col, 'center');
    return;
  }
  const wl = x + l * k, wr = x + r * k;
  const sh = Math.ceil(px * 1.5 + lw) + 2;
  const sx = Math.floor(wl), sy = Math.round(y - sh / 2);
  const nm: UpName = { name: t.say, cut: over * k, sx, sy, sw: Math.ceil(wr) - sx, sh, wx: wl - sx, ww: wr - wl, ty: y - sy,
    fade: FADE_EM * px, px, lw, slide: newTextSlide((_upRests[j] || 0) * k), out: false };
  _upNm[j] = nm; _upCutN++;
  _upNameCut(cB, nm, sx, sy, col);
}

function _upNamePut(nm: UpName, col: HudColors): void {
  const c = _upB.reopen();
  if (c !== null) { c.clearRect(nm.sx, nm.sy, nm.sw, nm.sh); _upNameCut(c, nm, nm.sx, nm.sy, col); _upB.end(); }
  nm.out = false;
}

function _upWordsAt(cB: CanvasRenderingContext2D, j: number, t: UpTile, m0: number, cols: number, k: number, col: HudColors): void {
  const x = m0 + hudUpTileX(t.i, cols) * k, y = m0 + hudUpTileY(t.i, cols) * k;
  if (t.name !== '') {
    if (SMALL_FIX.R1187N !== 0) _upNameAt(cB, j, t, x, y + (HUD_UP_TILE - HUD_UP_TEXT_BOTTOM - HUD_UP_NAME_FONT / 2) * k, k, col);
    else _upText(cB, t.say, x + (HUD_UP_TILE / 2 + (t.key ? HUD_UP_NAME_DX : 0)) * k, y + (HUD_UP_TILE - HUD_UP_TEXT_BOTTOM - HUD_UP_NAME_FONT / 2) * k,
      HUD_UP_NAME_FONT, k, col, 'center');
  }
  if (t.key) _upText(cB, `[${t.key}]`, x + (HUD_UP_TILE - HUD_UP_KEY_RIGHT) * k, y + (HUD_UP_TILE - HUD_UP_TEXT_BOTTOM - HUD_UP_KEY_FONT / 2) * k,
    HUD_UP_KEY_FONT, k, col, 'right');
}
function _upWordsStep(tiles: readonly UpTile[], m0: number, cols: number, k: number, col: HudColors, last: boolean): void {
  let n = 0;
  for (let j = 0; j < tiles.length; j++) if (tiles[j].say !== _upWords[j]) n++;
  const rest = last || hc.nowMs - _upRestAt >= UP_REST_MS;
  if (n === 0 && !(rest && _upRestDue)) return;
  const c = _upB.reopen();
  if (c === null) return;
  const was = _upRests.slice();
  _upRestDue = !rest;
  if (rest) { _upRestAt = hc.nowMs; _upRestsOf(tiles.map((t) => (t.wait ? '' : t.say)), tiles.map((t) => t.key), k, _upRests); }
  const T = HUD_UP_TILE * k, h = Math.ceil(HUD_UP_NAME_FONT * k * 1.5 + HUD_STROKE_F * HUD_UP_NAME_FONT * k) + 4;
  for (let j = 0; j < tiles.length; j++) {
    const t = tiles[j], nm = _upNm[j];
    if (t.say === _upWords[j] && (nm === null || was[j] === _upRests[j] || nm.slide.on || nm.out)) continue;
    if (nm !== null) { _upNm[j] = null; _upCutN--; if (_upHov === j) _upHov = -1; }
    const x = m0 + hudUpTileX(t.i, cols) * k, mid = m0 + (hudUpTileY(t.i, cols) + HUD_UP_TILE - HUD_UP_TEXT_BOTTOM - HUD_UP_NAME_FONT / 2) * k;
    c.clearRect(Math.floor(x), Math.floor(mid - h / 2), Math.ceil(T) + 1, h);
    _upWordsAt(c, j, t, m0, cols, k, col);
    _upWords[j] = t.say;
  }
  _upB.end();
}
function _upSlidesStep(px: number, py: number, col: HudColors): void {
  if (_upCutN === 0) return;
  const now = hc.nowMs, k = hc.dpr;
  const j = _upHit(px, py);
  const hov = j >= 0 && _upNm[j] ? j : -1;
  if (hov !== _upHov) {
    const was = _upHov >= 0 ? _upNm[_upHov] : null;
    if (was) slideLeave(was.slide, k, now);
    const on = hov >= 0 ? _upNm[hov] : null;
    if (on) slideHover(on.slide, on.cut, k, now);
    _upHov = hov;
    _upBusy = 1;
  }
  if (_upBusy === 0) return;
  let busy = 0;
  for (let i = 0; i < _upNm.length; i++) {
    const nm = _upNm[i];
    if (nm === null || (!nm.slide.on && !nm.out)) continue;
    const moved = slideStep(nm.slide, now);
    if (!nm.slide.on) {
      if (moved || nm.out) _upNamePut(nm, col);
    } else if (moved && !nm.out) {
      const c = _upB.reopen();
      if (c !== null) { c.clearRect(nm.sx, nm.sy, nm.sw, nm.sh); _upB.end(); }
      nm.out = true;
    }
    if (nm.slide.on || nm.out) busy++;
  }
  _upBusy = busy;
}
function _upSlidesDraw(ctx: CanvasRenderingContext2D, X: number, Y: number, col: HudColors): void {
  for (let i = 0; i < _upNm.length; i++) {
    const nm = _upNm[i];
    if (nm !== null && nm.out) _upNameCut(ctx, nm, X + nm.sx, Y + nm.sy, col);
  }
}

function _upDraw(ctx: CanvasRenderingContext2D, px: number, py: number): boolean {
  const m = _upCv, a = m.a, lay = m.lay, col = m.col;
  _upLive = false;
  if (m.on && a !== null && a.left !== 0) {
    upTick(a, hc.nowMs);
    if (m.hold) { _upDrawn = false; return false; }
  }
  if (!m.on || a === null || a.shown === null || lay === null || col === null) { _upDrawn = false; if (_upBusy > 0 || _upHov >= 0) _upKSig = ''; return false; }
  const nowMs = hc.nowMs;
  const dt = _upDrawn && nowMs > a.lastMs ? (nowMs - a.lastMs) / 1000 : 0;
  a.lastMs = nowMs;
  _upDrawn = true;
  if (!a.paused) _spinSec += dt;
  if (a.p !== a.target) a.p = hudSlideStep(a.p, a.target, dt);
  if (a.p === 0 && a.target === 0) {
    a.shown = null; a.dismissing = false; _upDrawn = false;
    if (_upBusy > 0 || _upHov >= 0) _upKSig = '';
    a.bump();
    return false;
  }
  const dpr = hc.dpr, k = m.u * dpr;
  const x0 = Math.round(-(1 - a.p) * a.hidePx * dpr);
  _upX = x0; _upK = k; _upLive = !a.dismissing;
  hudCards.foot = (lay.height - HUD_UP_ORIGIN) * k * a.p; hudCards.right = lay.width * k * a.p;
  const m0 = Math.ceil(HUD_RING / 2 * k) + 1;
  const T = HUD_UP_TILE * k;
  if (!_upA.live || !_upB.live || m.sig !== _upKSig || k !== _upKK || m.dark !== _upKDark) {
    _upKSig = m.sig; _upKK = k; _upKDark = m.dark;
    const W = Math.ceil(lay.width * k) + 2 * m0, H = Math.ceil(lay.height * k) + 2 * m0;
    const cA = _upA.begin(W, H);
    if (cA !== null) {
      for (let j = 0; j < m.tiles.length; j++) {
        const t = m.tiles[j];
        const x = m0 + hudUpTileX(t.i, lay.cols) * k, y = m0 + hudUpTileY(t.i, lay.cols) * k;
        const b = bandsFor(t.i, m.dark);
        _upBands(cA, x, y, T, T, b.top, b.bottom);
        _upRing(cA, x, y, T, T, k, col.ink);
      }
      _upA.end();
    }
    const cB = _upB.begin(W, H);
    _upNm = new Array<UpName | null>(m.tiles.length).fill(null); _upHov = -1; _upBusy = 0; _upCutN = 0;
    if (cB !== null) {
      _upRestsOf(m.tiles.map((t) => (t.wait ? '' : t.say)), m.tiles.map((t) => t.key), k, _upRests);
      _upWords.length = 0;
      for (let j = 0; j < m.tiles.length; j++) { _upWordsAt(cB, j, m.tiles[j], m0, lay.cols, k, col); _upWords.push(m.tiles[j].say); }
      _upB.end();
    }
    _upKDu = -1;
    a.drawnSec = NaN;
  } else if (SMALL_FIX.R1265 !== 0) _upWordsStep(m.tiles, m0, lay.cols, k, col, a.left === 0);
  _upA.draw(ctx, x0 - m0, -m0);
  if (_upIconCv === null) _upIconCv = document.createElement('canvas');
  if (a.canvas !== _upIconCv) { a.canvas = _upIconCv; a.ctx = null; a.drawnSec = NaN; }
  const bw = Math.max(1, Math.round(lay.width * m.u * dpr)), bh = Math.max(1, Math.round(lay.height * m.u * dpr));
  if (_upIconCv.width !== bw || _upIconCv.height !== bh) { _upIconCv.width = bw; _upIconCv.height = bh; a.ctx = null; a.drawnSec = NaN; }
  if (ICON_SPIN_EVERY_FRAME || !(Math.abs(_spinSec - a.drawnSec) * HUD_UP_SPIN * (a.iconPx * 0.5 + a.outlinePx) * a.dpr < ICON_STEP_PX)) drawIcons(a);
  ctx.drawImage(_upIconCv, x0, 0);
  if (SMALL_FIX.R1187N !== 0) _upSlidesStep(px, py, col);
  _upB.draw(ctx, x0 - m0, -m0);
  if (_upBusy > 0) _upSlidesDraw(ctx, Math.round(x0 - m0), Math.round(-m0), col);
  if (m.coming) return false;
  const bx = x0 + lay.btnLeft * k, by = lay.btnTop * k, BW = HUD_DU_W * k, BH = HUD_DU_H * k;
  const over = _upLive && px >= bx && px < bx + BW && py >= by && py < by + BH;
  const st = hudCanvasDuPressed() ? 2 : over ? 1 : 0;
  if (!_upDu.live || st !== _upKDu) {
    _upKDu = st;
    const cD = _upDu.begin(BW + 2 * m0, BH + 2 * m0);
    if (cD !== null) {
      _upBands(cD, m0, m0, BW, BH, st === 2 ? col.duTopPressed : st === 1 ? col.duTopHover : col.duTop, st === 0 ? col.duBottom : col.duBottomHover);
      _upRing(cD, m0, m0, BW, BH, k, col.ink);
      _upText(cD, HUD_DU_TEXT, m0 + BW / 2, m0 + BH / 2, HUD_DU_FONT, k, col, 'center');
      _upDu.end();
    }
  }
  _upDu.draw(ctx, bx - m0, by - m0);
  const hot = over || !_upLive ? -2 : _upHit(px, py);
  return over || (hot >= 0 && !m.tiles[hot].wait);
}

function _upHit(x: number, y: number): number {
  const m = _upCv, lay = m.lay;
  if (!_upLive || lay === null || !(x === x)) return -2;
  const k = _upK, T = HUD_UP_TILE * k;
  for (let j = 0; j < m.tiles.length; j++) {
    const t = m.tiles[j];
    const tx = _upX + hudUpTileX(t.i, lay.cols) * k, ty = hudUpTileY(t.i, lay.cols) * k;
    if (x >= tx && x < tx + T && y >= ty && y < ty + T) return j;
  }
  if (m.coming) return -2;
  const bx = _upX + lay.btnLeft * k, by = lay.btnTop * k;
  if (x >= bx && x < bx + HUD_DU_W * k && y >= by && y < by + HUD_DU_H * k) return -1;
  return -2;
}

function _upPick(j: number): void {
  const m = _upCv, a = m.a, logic = m.logic;
  if (a === null || logic === null || a.dismissing) return;
  if (j === -1) { a.heard = false; a.dismissing = true; logic.dismissEvolutionMenu(); return; }
  const t = m.tiles[j];
  if (t && !t.wait) logic.evolveToTank(t.fileName, true);
}
function _upRects(): { tiles: number[][]; du: number[]; live: boolean; wait?: boolean[]; say?: string[] } {
  const m = _upCv, lay = m.lay, k = _upK, T = HUD_UP_TILE * k;
  if (lay === null || !_upDrawn) return { tiles: [], du: [], live: false };
  return {
    tiles: m.tiles.map(t => [_upX + hudUpTileX(t.i, lay.cols) * k, hudUpTileY(t.i, lay.cols) * k, T, T]),
    du: [_upX + lay.btnLeft * k, lay.btnTop * k, HUD_DU_W * k, HUD_DU_H * k], live: _upLive, wait: m.tiles.map(t => t.wait), say: m.tiles.map(t => t.say),
  };
}
hudCanvasRegister(null, { draw: _upDraw, hit: _upHit, pick: _upPick, rects: _upRects });

const TankEvolutionMenu: React.FC<{ logic: GameLogic; dark?: boolean }> = ({ logic, dark: darkProp }) => {
  keepStyle('k-hud-du', HUD_DU_CSS);
  const cvHud = useHudCanvasOn();
  const noHud = useHudNone();
  const s = logic.state;
  const dark = darkProp ?? isGameDark();
  const scale = useHudScale();
  const [, setTick] = useState(0);

  const tankMap = useMemo(() => {
    const map = buildTankLibraryMap(s.tankLibrary, s.gameModeConfig.mode);
    const menuItems = getMenuTankLibraryItems(dark);
    for (const [name, item] of menuItems) map.set(name, item);
    return map;
  }, [s.tankLibrary, dark, s.gameModeConfig.mode]);

  const handlePick = useCallback(
    (fileName: string) => logic.evolveToTank(fileName, true),
    [logic],
  );

  const animRef = useRef<PanelAnim | null>(null);
  if (animRef.current === null) animRef.current = newAnim();
  const a = animRef.current;
  a.bump = () => setTick(t => t + 1);

  const watching = logic.spectatedTank() !== null;
  const live0 = !watching && s.evolutionMenuVisible && s.availableEvolutions.length > 0 ? s.availableEvolutions : null;
  if (live0 === null && _upWant !== null) { realmPageDrop('menu'); _upWant = null; }
  const wait = SMALL_FIX.R1265 !== 0;
  if (wait && live0 !== null) _upMake(live0);
  const coming = wait && live0 === null && !watching && s.evolutionMenuVisible;
  const live = wait ? (coming ? UP_COMING : live0) : live0 !== null && SMALL_FIX.R1187W !== 0 && !_upCardsReady(live0, a) ? null : live0;
  if (watching && a.shown !== null) a.dismissing = true;
  if (live !== null && SMALL_FIX.R1156 !== 0 && a.dismissing && !a.heard && a.shown !== null && _sameList(live, a.shown)) {
    a.target = 0;
  } else if (live !== null) {
    if (a.shown === null) a.p = 0;
    a.shown = live; a.target = 1; a.dismissing = false;
  } else if (a.shown !== null) {
    if (a.dismissing) { a.target = 0; a.heard = true; }
    else { a.shown = null; a.p = 0; a.target = 0; }
  }
  a.paused = s.paused;

  const list = a.shown;
  if (wait) {
    a.asked = false;
    if (list === null) { a.list = NO_LISTS; a.left = 0; }
    else if (!_sameList(a.list, list)) {
      if (a.list !== UP_COMING) { a.askMs = performance.now(); a.word = false; }
      a.list = list; a.got.clear();
    }
  }
  _upKeyWait.length = 0;
  const phone = mobileActive();
  const fitCols = useFitCols(scale);
  const lay = list ? hudUpLayout(list.length, phone, fitCols) : null;
  a.phone = phone;
  a.rows = lay ? lay.rows * lay.scale : 0;
  a.colY = lay && list && phone ? mobTileColY(list.length, lay.cols, lay.rows, lay.scale, MOB_FIT_W) : 0;
  const col = hudColors(dark);
  const u = scale * (lay ? lay.scale : 1);
  a.hidePx = lay ? lay.hideDist * u : 0;
  a.iconPx = HUD_UP_ICON * u;
  a.outlinePx = HUD_ICON_OUTLINE * u;
  a.dpr = getEffectiveDPR();

  const tiles: { i: number; fileName: string; item: LibraryItem | null; body: string | undefined; name: string; wait: boolean; say: string }[] = [];
  const onMenuPage = isMenuTank(s.currentTankFileName ?? '');
  const draws: TileDraw[] = [];
  if (list && lay) {
    let left = 0, made = 0, fillEnd = 0;
    const fillMost = a.got.size === 0 ? UP_FILL_FIRST : UP_FILL_MOST;
    for (let i = 0; i < list.length; i++) {
      if (wait) {
        let ok = a.got.has(list[i]);
        if (!ok && list[i] !== '' && realmRowReady(list[i])) {
          if (made === 0) fillEnd = performance.now() + UP_FILL_MS;
          if (made === 0 || (made < fillMost && performance.now() < fillEnd)) { made++; ok = true; a.got.add(list[i]); }
        }
        if (i < HUD_UP_KEYS.length) _upKeyWait.push(!ok);
        if (!ok) {
          left++;
          tiles.push({ i, fileName: list[i], item: null, body: undefined, name: a.word ? UP_WORD : '', wait: true, say: a.word ? UP_WORD : '' });
          draws.push({ cx: 0, cy: 0, icon: null });
          continue;
        }
      }
      const item = tankMap.get(list[i]);
      if (!item) continue;
      const cfg = item.fileData.data as TankConfig;
      const body = teamOverrideColor(logic.playerTankColorTeamIndex(list[i], cfg.keepOwnColor), dark);
      const name = (onMenuPage ? pageCardLabel(list[i]) : undefined) ?? item.name;
      tiles.push({ i, fileName: list[i], item, body, name, wait: false, say: name });
      draws.push({
        cx: (hudUpTileX(i, lay.cols) + HUD_UP_TILE / 2) * u,
        cy: (hudUpTileY(i, lay.cols) + HUD_UP_TILE / 2) * u,
        icon: iconFor(cfg, dark, body),
      });
    }
    if (wait) a.left = left;
    const hand = s.currentTankFileName;
    if (hand && !onMenuPage && SMALL_FIX.R1328 !== 0) _upShotsOf(hand, tankMap, tiles, draws, dark);
    if (hand && !onMenuPage) _upSayOf(hand, tankMap, tiles, (i) => (!(SMALL_FIX.R1024 !== 0 && phone) && i < HUD_UP_KEYS.length ? HUD_UP_KEYS[i] : undefined), u);
  }
  a.tiles = draws;
  const hold = wait && list === UP_COMING && !a.word;
  const fadeOff = useRef<(() => void) | null>(null);
  const setRoot = useCallback((el: HTMLDivElement | null) => {
    a.root = el; if (el === null && SMALL_FIX.G726 !== 0) a.paintedRoot = null;
    if (fadeOff.current !== null) { fadeOff.current(); fadeOff.current = null; }
    if (el !== null && SMALL_FIX.R1187N !== 0) fadeOff.current = registerTextFadeRoot(el);
  }, [a]);
  const setCanvas = useCallback((el: HTMLCanvasElement | null) => {
    if (el !== a.canvas) { a.canvas = el; a.ctx = null; }
  }, [a]);

  const boxW = lay ? lay.width * u : 0;
  const boxH = lay ? lay.height * u : 0;

  _upCv.on = cvHud && !!list && !!lay;
  if (_upCv.on && lay) {
    const ts: UpTile[] = [];
    let sig = lay.cols + '|' + (dark ? 'd' : 'l');
    for (const t of tiles) {
      const key = !(SMALL_FIX.R1024 !== 0 && phone) && t.i < HUD_UP_KEYS.length ? HUD_UP_KEYS[t.i] : undefined;
      ts.push({ i: t.i, fileName: t.fileName, name: t.name, say: t.say, key, wait: t.wait });
      sig += '|' + t.i + ':' + (wait ? t.fileName : t.name) + ':' + (key ?? '');
    }
    _upCv.a = a; _upCv.logic = logic; _upCv.tiles = ts; _upCv.lay = lay; _upCv.u = u; _upCv.dark = dark; _upCv.col = col; _upCv.sig = sig;
    _upCv.coming = wait && list === UP_COMING; _upCv.hold = hold;
    a.drawnSec = NaN;
  }

  useLayoutEffect(() => {
    if (cvHud || noHud) { if (a.raf !== 0) { cancelAnimationFrame(a.raf); a.raf = 0; } return; }
    if (a.phone && !a.shown) { mobHud.tileRowsTarget = 0; mobHud.tileTarget = 0; mobHud.tileP = 0; publishPhoneRows(0); }
    if (!a.shown) return;
    const cv = a.canvas;
    if (cv) {
      const bw = Math.max(1, Math.round(boxW * a.dpr));
      const bh = Math.max(1, Math.round(boxH * a.dpr));
      if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh; a.ctx = null; }
    }
    paintSlide(a);
    drawIcons(a);
    if (a.raf === 0 && (!a.paused || a.p !== a.target || a.left !== 0)) {
      a.lastMs = performance.now();
      a.raf = requestAnimationFrame(a.frame);
    }
  });
  useEffect(() => () => {
    _upKeyWait.length = 0;
    if (a.raf !== 0) { cancelAnimationFrame(a.raf); a.raf = 0; }
    if (_upCv.a === a) { _upCv.on = false; _upCv.a = null; }
    if (SMALL_FIX.R1151B !== 0) _upDrawn = false;
  }, [a]);

  if (!list || !lay || cvHud || noHud) return null;
  if (hold) return null;
  const overflow = boxH > getEffectiveViewportHeight();
  const ringInset = -HUD_RING / 2 * u;
  const ringStyle: React.CSSProperties = {
    position: 'absolute', left: ringInset, top: ringInset, right: ringInset, bottom: ringInset,
    border: `${HUD_RING * u}px solid ${col.ink}`, borderRadius: (HUD_RING / 2) * u, pointerEvents: 'none',
  };
  const ring = (w: number, h: number) => SMALL_FIX.R945 !== 0
    ? <svg width={w} height={h} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible', pointerEvents: 'none' }}>
        <rect x={0} y={0} width={w} height={h} fill="none" stroke={col.ink} strokeWidth={HUD_RING * u} strokeLinejoin="round" />
      </svg>
    : <div style={ringStyle} />;
  const text = (font: number): React.CSSProperties => ({
    position: 'absolute', fontFamily: HUD_FONT_FAMILY, fontWeight: 'bold', fontSize: font * u,
    lineHeight: `${font * u}px`, height: font * u, color: col.text, whiteSpace: 'pre',
    WebkitTextStroke: `${HUD_STROKE_F * font * u}px ${col.ink}`, paintOrder: 'stroke fill',
    letterSpacing: 'normal', pointerEvents: 'none',
  });
  const dismissing = a.dismissing;
  const pageName = (t: { i: number; say: string }, onPhone: boolean, j: number): React.ReactNode => {
    const keyOf = (i: number): string | undefined => (!(SMALL_FIX.R1024 !== 0 && onPhone) && i < HUD_UP_KEYS.length ? HUD_UP_KEYS[i] : undefined);
    const key = keyOf(t.i);
    if (j === 0) {
      const sig = tiles.map((x) => x.i + x.say).join('|') + '|' + u + '|' + onPhone;
      if (sig !== _upPageSig) { _upPageSig = sig; _upRestsOf(tiles.map((x) => (x.wait ? '' : x.say)), tiles.map((x) => keyOf(x.i)), u, _upPageRests); }
    }
    const fpx = HUD_UP_NAME_FONT * u, kpx = HUD_UP_KEY_FONT * u, lw = HUD_STROKE_F * fpx;
    const keyW = key ? (hcMeasure(`[${key}]`, kpx) + HUD_STROKE_F * kpx) / u : 0;
    const w = (hcMeasure(t.say, fpx) + lw) / u;
    hudUpNameFit(w, keyW, _upFitOut);
    const l = _upFitOut[0], r = _upFitOut[1], at = _upFitOut[2], over = _upFitOut[3];
    const top = (HUD_UP_TILE - HUD_UP_TEXT_BOTTOM - HUD_UP_NAME_FONT) * u;
    if (over <= 0) {
      const c0 = HUD_UP_TILE / 2 + (key ? HUD_UP_NAME_DX : 0);
      return <div key="fit" style={{ ...text(HUD_UP_NAME_FONT), zIndex: 1, left: (at === c0 - w / 2 ? c0 : at + w / 2) * u, top, transform: 'translateX(-50%)' }}>{t.say}</div>;
    }
    const rest = Math.round((_upPageRests[j] || 0) * u * 10) / 10;
    return (
      <div key={'cut' + rest} className="k-fade" data-kfade-rest={rest > 0 ? rest : undefined} style={{
        ...text(HUD_UP_NAME_FONT), zIndex: 1, left: l * u, width: (r - l) * u, top: top - 0.25 * fpx,
        height: 1.5 * fpx, lineHeight: `${1.5 * fpx}px`, paddingLeft: lw / 2, paddingRight: lw / 2, boxSizing: 'border-box',
      }}>{t.say}</div>
    );
  };

  return (
    <div
      ref={setRoot}
      className="absolute custom-scrollbar"
      style={{
        top: 0, left: 0, maxHeight: '100%',
        overflowY: overflow ? 'auto' : 'hidden', overflowX: 'hidden',
        pointerEvents: overflow ? 'auto' : 'none',
      }}
    >
      <div style={{ position: 'relative', width: boxW, height: boxH }}>
        {tiles.map((t, j) => {
          const b = bandsFor(t.i, dark);
          return (
            <div
              key={t.fileName}
              onClick={dismissing || t.wait ? undefined : () => handlePick(t.fileName)}
              data-kfade-row={SMALL_FIX.R1187N !== 0 ? '' : undefined}
              style={{
                position: 'absolute', left: hudUpTileX(t.i, lay.cols) * u, top: hudUpTileY(t.i, lay.cols) * u,
                width: HUD_UP_TILE * u, height: HUD_UP_TILE * u,
                cursor: t.wait ? undefined : 'var(--cur-pointer)', pointerEvents: dismissing ? 'none' : 'auto',
              }}
            >
              <div style={{
                position: 'absolute', inset: 0, opacity: HUD_UP_BAND_ALPHA,
                background: `linear-gradient(to bottom, ${b.top} ${HUD_UP_BAND_SPLIT * 100}%, ${b.bottom} ${HUD_UP_BAND_SPLIT * 100}%)`,
              }} />
              {ring(HUD_UP_TILE * u, HUD_UP_TILE * u)}
              {SMALL_FIX.R1187N !== 0 && pageName(t, phone, j)}
            </div>
          );
        })}

        <canvas
          ref={setCanvas}
          style={{ position: 'absolute', left: 0, top: 0, width: boxW, height: boxH, pointerEvents: 'none' }}
        />

        {tiles.map(t => {
          const x = hudUpTileX(t.i, lay.cols);
          const y = hudUpTileY(t.i, lay.cols);
          const key = !(SMALL_FIX.R1024 !== 0 && phone) && t.i < HUD_UP_KEYS.length ? HUD_UP_KEYS[t.i] : undefined;
          return (
            <React.Fragment key={t.fileName}>
              {SMALL_FIX.R1187N === 0 && <div style={{
                ...text(HUD_UP_NAME_FONT),
                left: (x + HUD_UP_TILE / 2 + (key ? HUD_UP_NAME_DX : 0)) * u,
                top: (y + HUD_UP_TILE - HUD_UP_TEXT_BOTTOM - HUD_UP_NAME_FONT) * u,
                transform: 'translateX(-50%)',
              }}>{t.say}</div>}
              {key && (
                <div style={{
                  ...text(HUD_UP_KEY_FONT),
                  left: (x + HUD_UP_TILE - HUD_UP_KEY_RIGHT) * u,
                  top: (y + HUD_UP_TILE - HUD_UP_TEXT_BOTTOM - HUD_UP_KEY_FONT) * u,
                  transform: 'translateX(-100%)',
                }}>{`[${key}]`}</div>
              )}
            </React.Fragment>
          );
        })}

        <div
          className="hud-du"
          onClick={dismissing ? undefined : () => { a.heard = false; a.dismissing = true; logic.dismissEvolutionMenu(); }}
          style={{
            position: 'absolute', left: lay.btnLeft * u, top: lay.btnTop * u,
            width: HUD_DU_W * u, height: HUD_DU_H * u, cursor: 'var(--cur-pointer)',
            pointerEvents: dismissing ? 'none' : 'auto',
            visibility: list === UP_COMING ? 'hidden' : undefined,
            ['--du-t' as string]: col.duTop, ['--du-b' as string]: col.duBottom,
            ['--du-th' as string]: col.duTopHover, ['--du-bh' as string]: col.duBottomHover,
            ['--du-tp' as string]: col.duTopPressed,
          } as React.CSSProperties}
        >
          <div className="hud-du-bands" style={{ position: 'absolute', inset: 0, opacity: HUD_UP_BAND_ALPHA }} />
          {ring(HUD_DU_W * u, HUD_DU_H * u)}
          <div style={{
            ...text(HUD_DU_FONT), left: 0, right: 0, top: ((HUD_DU_H - HUD_DU_FONT) / 2) * u, textAlign: 'center',
          }}>{HUD_DU_TEXT}</div>
        </div>
      </div>

    </div>
  );
};

export default TankEvolutionMenu;

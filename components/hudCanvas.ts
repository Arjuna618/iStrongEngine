import { useSyncExternalStore } from 'react';
import type { GameLogic } from '../game/GameLogic';
import { XP_LEVEL_OFFSET, XP_CURVE_COEFF, XP_SCORE_BASE, hudLevelCapOf } from '../game/GameLogic';
import type { EnemyTank, UpgradeStat, GameMessage } from '../types';
import { getStatLabel } from '../types';
import { SMALL_FIX } from '../game/smallFixSwitch';
import { onPicturesLost, pictureLost } from '../utils/pictureLoss';
import { hudKind, hudKindVersion, subscribeHudKind, hudCanvasProbe } from '../utils/hudCanvasSwitch';
import { mobileActive, subscribeMobile } from '../utils/mobileMode';
import { getHudScale } from '../utils/useGuiScale';
import { getEffectiveDPR, getBrowserZoomFactor, getEffectiveViewportHeight } from '../utils/zoomCompensation';
import { gameDark, gameThemeVersion, hudTokensInto } from '../utils/gameTheme';
import type { HudTokens } from '../utils/gameTheme';
import { HudEaseRecord, HudXpView, hudXpAdvance, hudXpView, hudScoreOfXp, roundHalfAway } from '../utils/hudEase';
import {
  hudColors, HudColors, HudBarGeom, HUD_REF_W, HUD_REF_H, HUD_FONT_FAMILY, HUD_STROKE_F, HUD_STROKE_F_BIG, hudFitScale,
  HUD_BAR_LEVEL, HUD_BAR_SCORE, HUD_BAR_KILL, HUD_BAR_SCORE_ALONE, HUD_BAR_OUTLINE, HUD_NAME_X, HUD_NAME_Y, HUD_NAME_FONT,
  HUD_BAR_HEALTH, HUD_HEALTH_LIFT, HUD_HEALTH_MS, hudHealthLift, hudHealthAlpha, hudShieldAlpha,
  hudBarShift, hudKillFill, hudScoreFill, hudKillText, hudScoreText, hudSlideStep,
  HUD_SK_SEG, HUD_SK_CAP0, HUD_SK_TRACK_L, HUD_SK_OUTLINE_R, HUD_SK_TRACK_R, HUD_SK_RIM_R, HUD_SK_SEP_W, HUD_SK_KEY_END,
  HUD_SK_NAME_FONT, HUD_SK_KEY_FONT, HUD_SK_PLUS_FONT, HUD_SK_COUNT_FONT, HUD_SK_COUNT_ABOVE, hudSkillColors, hudSkillHideDist,
  hudSkillRowY, hudSkillFillCap, hudSkillPreview, hudInRevealZone,
  HUD_MSG_TOP, HUD_MSG_BOX, HUD_MSG_PITCH, HUD_MSG_PILL_R, HUD_MSG_FONT, HUD_MSG_ROWS_MAX, HUD_MSG_FADE_MS, hudMsgEval, hudMsgWeight, hudSmoothstep,
} from '../utils/hudArras';

export function hudCanvasOn(): boolean {
  return hudKind() === 'canvas' && !mobileActive();
}
function _subHud(cb: () => void): () => void {
  const a = subscribeHudKind(cb), b = subscribeMobile(cb);
  return () => { a(); b(); };
}
function _snapHud(): number { return (hudKindVersion() << 2) | (hudCanvasOn() ? 1 : 0) | (hudKind() === 'none' ? 2 : 0); }
export function useHudCanvasOn(): boolean {
  return (useSyncExternalStore(_subHud, _snapHud, _snapHud) & 1) === 1;
}
export function useHudNone(): boolean {
  return (useSyncExternalStore(_subHud, _snapHud, _snapHud) & 2) === 2;
}

export const hc = { u: 1, s: 1, dpr: 1, W: 0, H: 0, dark: false, themeV: -1, nowMs: 0, paused: false, frame: 0 };
let _col: HudColors = hudColors(false);
export const hcIg: HudTokens = { stroke: '', text: '', empty: '', pill: '', kills: '' };
export function hcCol(): HudColors { return _col; }

const AT_W = 2048, AT_H = 1024, AT_GAP = 2;
const _at = { cv: null as HTMLCanvasElement | null, c: null as CanvasRenderingContext2D | null, none: false, gen: 1, x: 0, y: 0,
  rowH: 0, clearedFrame: -1 };
let _plX = 0, _plY = 0;
let _atOpen: HcKept | null = null;
function _atShut(): void { const o = _atOpen; if (o !== null && SMALL_FIX.C156 !== 0) { o.end(); o.gen = 0; } }

let _atHears = false;
onPicturesLost(() => { hcAtlasClear(); _at.cv = null; _at.c = null; _at.none = false; _hpPic = null; });
function _atReady(): CanvasRenderingContext2D | null {
  if (_at.c !== null) return _at.c;
  if (_at.none || typeof document === 'undefined') { _at.none = true; return null; }
  const cv = document.createElement('canvas');
  cv.width = AT_W; cv.height = AT_H;
  const c = cv.getContext('2d');
  if (c === null) { _at.none = true; return null; }
  _at.cv = cv; _at.c = c;
  if (!_atHears) { _atHears = true; try { document.fonts.addEventListener('loadingdone', () => { hcAtlasClear(); }); } catch { } }
  return c;
}
export function hcAtlasClear(): void {
  _atShut();
  _at.gen++; _at.x = 0; _at.y = 0; _at.rowH = 0;
  if (SMALL_FIX.G1386 !== 0) _fonts.clear();
  if (_at.c !== null) { _at.c.setTransform(1, 0, 0, 1, 0, 0); _at.c.clearRect(0, 0, AT_W, AT_H); }
}
function _atPlace(w: number, h: number): boolean {
  if (w > AT_W / 2 || h > AT_H / 4) return false;
  if (_at.x + w > AT_W) { _at.y += _at.rowH + AT_GAP; _at.x = 0; _at.rowH = 0; }
  if (_at.y + h > AT_H) {
    if (_at.clearedFrame === hc.frame) return false;
    hcAtlasClear(); _at.clearedFrame = hc.frame;
  }
  _plX = _at.x; _plY = _at.y;
  _at.x += w + AT_GAP;
  if (h > _at.rowH) _at.rowH = h;
  return true;
}

export class HcKept {
  gen = 0;
  x = 0;
  y = 0;
  w = 0;
  h = 0;
  private own: HTMLCanvasElement | null = null;
  private ownC: CanvasRenderingContext2D | null = null;
  private onOwn = false;
  private cur: CanvasRenderingContext2D | null = null;
  get live(): boolean { return this.gen === _at.gen && (this.cur === null || SMALL_FIX.C156 === 0); }
  begin(w: number, h: number): CanvasRenderingContext2D | null {
    _atShut();
    if (this.cur !== null && SMALL_FIX.C156 !== 0) this.end();
    const W = Math.max(1, Math.ceil(w)), H = Math.max(1, Math.ceil(h));
    let c: CanvasRenderingContext2D | null = null;
    if (_atReady() !== null && _atPlace(W, H)) {
      c = _at.c; this.x = _plX; this.y = _plY; this.onOwn = false;
    } else {
      if (this.own === null || pictureLost(this.ownC)) {
        if (typeof document === 'undefined') return null;
        this.own = document.createElement('canvas');
        this.ownC = this.own.getContext('2d');
      }
      const cv = this.own;
      c = this.ownC;
      if (c === null) return null;
      if (W > cv.width || H > cv.height) { cv.width = Math.max(W, cv.width); cv.height = Math.max(H, cv.height); }
      this.x = 0; this.y = 0; this.onOwn = true;
    }
    if (c === null) return null;
    this.gen = _at.gen; this.w = W; this.h = H;
    c.save();
    c.setTransform(1, 0, 0, 1, this.x, this.y);
    c.globalAlpha = 1;
    c.beginPath(); c.rect(0, 0, W, H); c.clip();
    c.clearRect(0, 0, W, H);
    this.cur = c;
    if (!this.onOwn) _atOpen = this;
    return c;
  }
  end(): void { if (this.cur !== null) { this.cur.restore(); this.cur = null; if (_atOpen === this) _atOpen = null; } }
  reopen(): CanvasRenderingContext2D | null {
    _atShut();
    if (!this.live || this.w <= 0 || this.h <= 0) return null;
    const c = this.onOwn ? this.ownC : _at.c;
    if (c === null) return null;
    c.save();
    c.setTransform(1, 0, 0, 1, this.x, this.y);
    c.globalAlpha = 1;
    c.beginPath(); c.rect(0, 0, this.w, this.h); c.clip();
    this.cur = c;
    if (!this.onOwn) _atOpen = this;
    return c;
  }
  draw(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    if (this.w <= 0 || this.h <= 0 || this.gen !== _at.gen) return;
    const src = this.onOwn ? this.own : _at.cv;
    if (src === null) return;
    ctx.drawImage(src, this.x, this.y, this.w, this.h, Math.round(x), Math.round(y), this.w, this.h);
  }
}

const _fonts = new Map<number, string>();
export function hcFont(px: number): string {
  let f = _fonts.get(px);
  if (f === undefined) { f = `bold ${px}px ${HUD_FONT_FAMILY}`; _fonts.set(px, f); }
  return f;
}
export function __hudFontCount(): number { return _fonts.size; }
export function hcTextOn(c: CanvasRenderingContext2D, px: number, align: CanvasTextAlign): void {
  c.font = hcFont(px); c.textAlign = align; c.textBaseline = 'middle'; c.lineJoin = 'round';
}
let _ruler: CanvasRenderingContext2D | null | undefined;
let _rulerPx = -1;
export function hcMeasure(s: string, px: number): number {
  if (_ruler === undefined) {
    try { _ruler = typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null; } catch { _ruler = null; }
  }
  if (_ruler === null || _ruler === undefined) return s.length * px * 0.6;
  if (px !== _rulerPx) { _ruler.font = hcFont(px); _rulerPx = px; }
  return _ruler.measureText(s).width;
}

export class HcText {
  private pic = new HcKept();
  private s = '';
  private px = 0;
  private lw = 0;
  private fill = '';
  private ink = '';
  tw = 0;
  private pad = 0;
  draw(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, px: number, lw: number, fill: string, ink: string, align: CanvasTextAlign): void {
    if (s === '') return;
    if (!this.pic.live || s !== this.s || px !== this.px || lw !== this.lw || fill !== this.fill || ink !== this.ink) this.make(s, px, lw, fill, ink);
    const left = align === 'center' ? x - this.tw / 2 : align === 'right' ? x - this.tw : x;
    this.pic.draw(ctx, left - this.pad, y - this.pic.h / 2);
  }
  private make(s: string, px: number, lw: number, fill: string, ink: string): void {
    this.s = s; this.px = px; this.lw = lw; this.fill = fill; this.ink = ink;
    const tw = hcMeasure(s, px);
    const pad = Math.ceil(lw / 2) + 2;
    let h = Math.ceil(px * 1.5 + lw) + 2;
    if (h & 1) h++;
    this.tw = tw; this.pad = pad;
    const c = this.pic.begin(tw + 2 * pad, h);
    if (c === null) return;
    hcTextOn(c, px, 'left');
    if (lw > 0) { c.lineWidth = lw; c.strokeStyle = ink; c.strokeText(s, pad, h / 2); }
    c.fillStyle = fill;
    c.fillText(s, pad, h / 2);
    this.pic.end();
  }
}

export function hcCapPath(ctx: CanvasRenderingContext2D, xa: number, xb: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(xa, y, r, Math.PI * 0.5, Math.PI * 1.5);
  ctx.arc(xb, y, r, -Math.PI * 0.5, Math.PI * 0.5);
  ctx.closePath();
}
export function hcCap(ctx: CanvasRenderingContext2D, xa: number, xb: number, y: number, r: number, color: string): void {
  hcCapPath(ctx, xa, xb, y, r);
  ctx.fillStyle = color;
  ctx.fill();
}

export interface HudUpgradesPart {
  draw(ctx: CanvasRenderingContext2D, px: number, py: number): boolean;
  hit(x: number, y: number): number;
  pick(i: number): void;
  rects?(): { tiles: number[][]; du: number[]; live: boolean };
}
export const hudCards = { foot: 0, right: 0 };
let _lbDraw: ((ctx: CanvasRenderingContext2D, logic: GameLogic) => void) | null = null;
let _upPart: HudUpgradesPart | null = null;
export function hudCanvasRegister(lb: ((ctx: CanvasRenderingContext2D, logic: GameLogic) => void) | null, up: HudUpgradesPart | null): void {
  if (lb !== null) _lbDraw = lb;
  if (up !== null) _upPart = up;
}

let _px = NaN, _py = NaN;
let _inZone = false;
let _press = 0;
let _pressStat: UpgradeStat | null = null;
let _pressTile = -1;
let _cursor = '';
let _leaveOn = false;

export function hudCanvasCursor(): string { return _cursor; }
export function hudCanvasDuPressed(): boolean { return _press === 3; }

export function hudCanvasPointerMove(logic: GameLogic, x: number, y: number, cx: number, cy: number): void {
  _px = x; _py = y;
  const z = getBrowserZoomFactor();
  _inZone = hudInRevealZone(cx * z, cy * z, getEffectiveViewportHeight(), getHudScale()) && logic.state.playerDead !== true;
}
export function hudCanvasPointerLeave(): void {
  _px = NaN; _py = NaN; _inZone = false;
}
function _pressEnd(): void { _press = 0; _pressStat = null; _pressTile = -1; }
function _blur1384(): void { if (SMALL_FIX.G725 !== 0) hudCanvasPointerLeave(); _pressEnd(); }
export function hudCanvasPointerTaken(): void { hudCanvasPointerLeave(); _pressEnd(); }
function _listenLeave(): void {
  if (_leaveOn || (SMALL_FIX.G725 === 0 && SMALL_FIX.G1384 === 0) || typeof window === 'undefined') return;
  _leaveOn = true;
  if (SMALL_FIX.G725 !== 0) window.addEventListener('mouseout', (e: MouseEvent) => { if (e.relatedTarget === null) hudCanvasPointerLeave(); }, { capture: true, passive: true });
  window.addEventListener('blur', SMALL_FIX.G1384 !== 0 ? _blur1384 : hudCanvasPointerLeave);
}

export function hudCanvasPointerDown(logic: GameLogic, x: number, y: number): boolean {
  _px = x; _py = y;
  if (SMALL_FIX.G1384 !== 0) _pressEnd();
  if (!logic.state.isTestMode || !hudCanvasOn()) return false;
  const t0 = SMALL_FIX.R1150 !== 0 && _upPart !== null ? _upPart.hit(x, y) : -2;
  if (t0 >= 0) { _press = 2; _pressTile = t0; return true; }
  if (t0 === -1) { _press = 3; return true; }
  const st = _skHit(x, y);
  if (st !== null) { _press = 1; _pressStat = st; return true; }
  const t = _upPart !== null ? _upPart.hit(x, y) : -2;
  if (t >= 0) { _press = 2; _pressTile = t; return true; }
  if (t === -1) { _press = 3; return true; }
  return false;
}
export function hudCanvasPointerUp(logic: GameLogic, x: number, y: number): boolean {
  const p = _press;
  if (p === 0) return false;
  _press = 0;
  _px = x; _py = y;
  if (!logic.state.isTestMode || !hudCanvasOn()) return true;
  if (p === 1) {
    const st = SMALL_FIX.R1150 !== 0 && _upPart !== null && _upPart.hit(x, y) !== -2 ? null : _skHit(x, y);
    if (st !== null && st === _pressStat) _skClick(logic, st, x);
    _pressStat = null;
  } else if (_upPart !== null) {
    const t = _upPart.hit(x, y);
    if (p === 2 ? t === _pressTile : t === -1) _upPart.pick(t);
    _pressTile = -1;
  }
  return true;
}

let _lastU = NaN;
export function drawHudCanvas(ctx: CanvasRenderingContext2D, logic: GameLogic, nowMs: number): void {
  const st = logic.state;
  _cursor = ''; hudCards.foot = 0; hudCards.right = 0;
  if (!st.isTestMode || !hudCanvasOn()) {
    _skAnim.p = 0; _skAnim.target = 0; _skN = 0; _skAnim.lastMs = nowMs;
    if (SMALL_FIX.G1384 !== 0) _pressEnd();
    return;
  }
  _listenLeave();
  const dpr = getEffectiveDPR() || 1;
  const s = getHudScale();
  hc.s = s; hc.dpr = dpr; hc.u = s * dpr; hc.W = ctx.canvas.width; hc.H = ctx.canvas.height; hc.nowMs = nowMs; hc.paused = st.paused;
  hc.frame++;
  const dark = gameDark(), tv = gameThemeVersion();
  if (dark !== hc.dark || tv !== hc.themeV || hc.u !== _lastU) {
    hc.dark = dark; hc.themeV = tv; _lastU = hc.u;
    _col = hudColors(dark);
    hudTokensInto(dark, hcIg);
    hcAtlasClear();
  }
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.imageSmoothingEnabled = true;
  const skip = hudCanvasProbe.skip;
  if ((skip & 1) === 0) _drawNameAndBars(ctx, logic);
  if ((skip & 2) === 0) _drawSkillMenu(ctx, logic);
  if ((skip & 4) === 0 && _upPart !== null && _upPart.draw(ctx, _px, _py)) _cursor = 'var(--cur-pointer)';
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  if ((skip & 8) === 0 && !st.paused) _drawMessages(ctx, logic);
  if ((skip & 16) === 0 && _lbDraw !== null) _lbDraw(ctx, logic);
  ctx.restore();
  if (_skHot) _cursor = 'var(--cur-pointer)';
}

export function hudXpOf(logic: GameLogic): number { const w = logic.spectatedTank(); return w !== null ? w.currentXp : logic.state.currentXp; }

const _xpRec: HudEaseRecord = { stampUs: 0, x: NaN, T: NaN };
const _xpView: HudXpView = { level: 0, pct: 0 };
let _xpSubj: string | null = null;
export const hudXpShared = { rec: _xpRec, v: NaN, subj: null as string | null };
let _xpPlacedSeen = -1;
export function hudXpStands(placed: number, rec: HudEaseRecord, target: number): void {
  if (placed === _xpPlacedSeen) return;
  _xpPlacedSeen = placed;
  if (!(rec.x <= target && rec.T <= target)) { rec.x = target; rec.T = target; }
}
export function hudXpShown(v: number): void { if (SMALL_FIX.G1388 !== 0) hudXpShared.v = v; }
export function hudXpJoin(a: { rec: HudEaseRecord; v: number; subj: string }, subj: string, target: number): void {
  if (SMALL_FIX.G1388 === 0) {
    if (a.subj !== subj) { a.subj = subj; a.rec.x = target; a.rec.T = target; a.v = target; }
    return;
  }
  const E = hudXpShared;
  if (E.subj !== subj) { E.subj = subj; _xpRec.x = target; _xpRec.T = target; E.v = target; }
  a.rec = _xpRec; a.subj = subj;
  if (E.v === E.v) a.v = E.v;
}
let _lvText = '', _lvLevel = NaN, _lvName: string | null = '\u0000', _lvFit = 1;
let _scText = '', _scVal = NaN;
let _klText = '', _klK = NaN, _klA = NaN, _klB = NaN;
const _txName = new HcText(), _txLevel = new HcText(), _txScore = new HcText(), _txKill = new HcText(), _txCount = new HcText();

export const hudHealth = { want: false, hp: 1, sh: 0, shield: false, k: 0, page: null as (() => void) | null };
let _hpMs = 0;
export function hudHealthStep(nowMs: number, cold: boolean): void {
  const H = hudHealth, dt = Math.min(100, Math.max(0, nowMs - _hpMs));
  _hpMs = nowMs;
  if (cold) H.k = 0;
  else if (H.want) { if (H.k < 1) H.k = Math.min(1, H.k + dt / HUD_HEALTH_MS); }
  else if (H.k > 0) H.k = Math.max(0, H.k - dt / HUD_HEALTH_MS);
  if (H.page !== null) H.page();
}
let _lift = 0;
let _hpPic: OffscreenCanvas | null = null;
function _healthBody(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, xa: number, xb: number, y: number): void {
  const c = ctx as CanvasRenderingContext2D, u = hc.u, g = HUD_BAR_HEALTH, r = g.h / 2, wide = (g.x1 - g.x0 + g.h) * u, col = _col, H = hudHealth;
  hcCap(c, xa, xb, y, (r + HUD_BAR_OUTLINE) * u, col.ink);
  c.save();
  hcCapPath(c, xa, xb, y, r * u);
  c.clip();
  c.fillStyle = col.track;
  c.fillRect(xa - r * u - 1, y - r * u - 1, xb - xa + 2 * r * u + 2, 2 * r * u + 2);
  if (H.hp > 0) { const dx = hudBarShift(g, H.hp) * wide; hcCap(c, xa + dx, xb + dx, y, r * u, col.health); }
  if (H.shield && H.sh > 0) { const dx = hudBarShift(g, H.sh) * wide, a = c.globalAlpha; c.globalAlpha = a * hudShieldAlpha(H.sh); hcCap(c, xa + dx, xb + dx, y, r * u, col.shield); c.globalAlpha = a; }
  c.restore();
}
function _drawHealth(ctx: CanvasRenderingContext2D): void {
  const a = hudHealthAlpha(hudHealth.k);
  if (!(a > 0)) return;
  const g = HUD_BAR_HEALTH, xa = _X(g.x0), xb = _X(g.x1), y = _Yb(g.y);
  if (a >= 1) { _healthBody(ctx, xa, xb, y); return; }
  const pad = Math.ceil((g.h / 2 + HUD_BAR_OUTLINE) * hc.u) + 2, w = Math.ceil(xb - xa) + 2 * pad, h = 2 * pad, x0 = Math.floor(xa) - pad, y0 = Math.floor(y) - pad;
  if (_hpPic === null) _hpPic = new OffscreenCanvas(w, h); else if (_hpPic.width !== w || _hpPic.height !== h) { _hpPic.width = w; _hpPic.height = h; }
  const c = _hpPic.getContext('2d');
  if (c === null) return;
  c.clearRect(0, 0, w, h);
  _healthBody(c, xa - x0, xb - x0, y - y0);
  ctx.globalAlpha = a; ctx.drawImage(_hpPic, x0, y0); ctx.globalAlpha = 1;
}

function _X(vx: number): number { return hc.W / 2 + (vx - HUD_REF_W / 2) * hc.u; }
function _Yb(vy: number): number { return hc.H - (HUD_REF_H - vy) * hc.u; }

function _bar(ctx: CanvasRenderingContext2D, g: HudBarGeom, frac: number, fill: string, text: string, fit: number, tx: HcText): void {
  const u = hc.u, col = _col;
  const r = g.h / 2, ro = r + HUD_BAR_OUTLINE, L = g.x1 - g.x0;
  const xa = _X(g.x0), xb = _X(g.x1), y = _Yb(g.y) - _lift;
  hcCap(ctx, xa, xb, y, ro * u, col.ink);
  ctx.save();
  hcCapPath(ctx, xa, xb, y, r * u);
  ctx.clip();
  ctx.fillStyle = col.track;
  ctx.fillRect(xa - r * u - 1, y - r * u - 1, xb - xa + 2 * r * u + 2, 2 * r * u + 2);
  const dx = hudBarShift(g, frac) * (L + g.h) * u;
  hcCap(ctx, xa + dx, xb + dx, y, r * u, fill);
  ctx.restore();
  const px = g.font * u * fit;
  tx.draw(ctx, text, (xa + xb) / 2, y, px, HUD_STROKE_F * px, col.text, col.ink, 'center');
}

function _drawNameAndBars(ctx: CanvasRenderingContext2D, logic: GameLogic): void {
  const st = logic.state, col = _col;
  const w: EnemyTank | null = logic.spectatedTank();
  _lift = Math.round(hudHealthLift(hudHealth.k) * HUD_HEALTH_LIFT * hc.u);
  _drawHealth(ctx);
  const target = hudScoreOfXp(hudXpOf(logic), XP_SCORE_BASE);
  const subj = w !== null ? w.id : '';
  if (SMALL_FIX.G1388 !== 0) { if (subj !== hudXpShared.subj) { hudXpShared.subj = subj; _xpRec.x = target; _xpRec.T = target; } }
  else if (subj !== _xpSubj) { _xpSubj = subj; _xpRec.x = target; _xpRec.T = target; }
  const vamp = st.gameModeConfig.vampirism === true;
  if (subj === '') hudXpStands(logic.xpPlaced, _xpRec, target);
  const v = hudXpAdvance(_xpRec, target, Math.floor(hc.nowMs * 1000), vamp && !logic.tankDying);
  hudXpShown(v);
  const name = w !== null ? (w.displayName || '') : logic.playerShownName();
  if (name !== '') {
    const px = HUD_NAME_FONT * hc.u;
    _txName.draw(ctx, name, _X(HUD_NAME_X), _Yb(HUD_NAME_Y) - _lift, px, HUD_STROKE_F_BIG * px, col.text, col.ink, 'center');
  }
  const cap = hudLevelCapOf(st.gameModeConfig);
  hudXpView(v, XP_CURVE_COEFF, XP_LEVEL_OFFSET, cap, _xpView);
  if (_xpView.level > cap) _xpView.level = cap;
  const tankName = w !== null ? logic.tankKindWordOf(w) : logic.playerTankDisplayName();
  const nm = tankName || null;
  if (_xpView.level !== _lvLevel || nm !== _lvName) {
    _lvText = `Level ${_xpView.level} ${nm ?? ''}`;
    _lvFit = SMALL_FIX.R994 !== 0 ? hudFitScale(_lvText, HUD_BAR_LEVEL) : 1;
    _lvLevel = _xpView.level; _lvName = nm;
  }
  const sv = roundHalfAway(v) - XP_SCORE_BASE;
  const score = (sv > 0 ? sv : 0) + logic.shownScoreStartOf(w);
  if (score !== _scVal) { _scText = hudScoreText(score); _scVal = score; }
  const killsOn = st.showKillsBar;
  _bar(ctx, killsOn ? HUD_BAR_SCORE : HUD_BAR_SCORE_ALONE, hudScoreFill(score, logic.lbShownMax), col.scoreFill, _scText, 1, _txScore);
  if (killsOn) {
    const r993 = SMALL_FIX.R993 !== 0;
    const k = r993 ? (w !== null ? w.tankKills : st.tankKills) : (w !== null ? w.kills : st.kills);
    const as = r993 ? (w !== null ? w.assists : st.assists) : 0;
    const b = r993 ? (w !== null ? w.bossKills : st.bossKills) : (w !== null ? 0 : (st.bossKills ?? 0));
    if (k !== _klK || as !== _klA || b !== _klB) { _klText = hudKillText(k, as, b); _klK = k; _klA = as; _klB = b; }
    _bar(ctx, HUD_BAR_KILL, hudKillFill(k, b, score), col.killFill, _klText, 1, _txKill);
  }
  _bar(ctx, HUD_BAR_LEVEL, _xpView.pct / 100, col.levelFill, _lvText, _lvFit, _txLevel);
}

export const STAT_ORDER: readonly UpgradeStat[] = [
  'bodyDamage', 'maxHealth', 'bulletSpeed', 'bulletHealth', 'bulletPenetration',
  'bulletDamage', 'reload', 'movementSpeed', 'shieldRegen', 'shieldCapacity',
];
const _skColorCache: Record<string, { fill: string; preview: string }> = {};
export function skillColorsOf(stat: UpgradeStat, dark: boolean): { fill: string; preview: string } {
  const key = dark ? stat + '|d' : stat;
  return _skColorCache[key] ?? (_skColorCache[key] = hudSkillColors(stat, dark));
}
export const SK_NAME_FADE_MS = 500;
const _skLabelW = new Map<string, number>();
let _skRuler: CanvasRenderingContext2D | null | undefined;
export function skLabelFits(label: string, M: number): boolean {
  let w = _skLabelW.get(label);
  if (w === undefined) {
    if (_skRuler === undefined) {
      try { const c = document.createElement('canvas'); _skRuler = c.getContext ? c.getContext('2d') : null; } catch { _skRuler = null; }
    }
    if (!_skRuler) return true;
    _skRuler.font = `bold ${HUD_SK_NAME_FONT}px ${HUD_FONT_FAMILY}`;
    w = _skRuler.measureText(label).width + HUD_STROKE_F * HUD_SK_NAME_FONT;
    _skLabelW.set(label, w);
  }
  return w + 8 <= HUD_SK_SEG * M;
}

const _skAnim = { p: 0, target: 0, lastMs: 0 };
let _skMatch = -1;
interface SkRow {
  stat: UpgradeStat;
  W: number; nameOn: boolean; fadeEnd: number; nA0: number; nA1: number; nAt: number;
  pic: HcKept;
  kL: number; kM: number; kW: number; kPts: number; kPrev: number; kNA: number; kLabel: string; kRO: boolean; kU: number; kFy: number;
}
const _skRows: SkRow[] = STAT_ORDER.map((stat) => ({
  stat, W: -1, nameOn: true, fadeEnd: 0, nA0: 1, nA1: 1, nAt: 0, pic: new HcKept(),
  kL: NaN, kM: NaN, kW: NaN, kPts: NaN, kPrev: NaN, kNA: NaN, kLabel: '', kRO: false, kU: NaN, kFy: NaN,
}));
const _skShown: SkRow[] = [];
const _skShownM: number[] = [];
const _skShownL: number[] = [];
const _skShownY: number[] = [];
let _skN = 0, _skSlide = 0, _skPts = 0, _skRO = false, _skHot = false;
let _skHoverStat: UpgradeStat | null = null, _skHoverSeg = -1;
let _skCountText = '', _skCountVal = NaN;
let _skPicX = 0, _skPicTop = 0;

function _easeInOut(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const cx = 3 * 0.42, bx = 3 * (0.58 - 0.42) - cx, ax = 1 - cx - bx;
  let x = t;
  for (let i = 0; i < 8; i++) {
    const fx = ((ax * x + bx) * x + cx) * x - t;
    const dx = (3 * ax * x + 2 * bx) * x + cx;
    if (Math.abs(fx) < 1e-7 || dx === 0) break;
    x -= fx / dx;
  }
  return (3 - 2 * x) * x * x;
}

function _skNameAlpha(r: SkRow, now: number): number {
  const t = (now - r.nAt) / SK_NAME_FADE_MS;
  return t >= 1 ? r.nA1 : r.nA0 + (r.nA1 - r.nA0) * _easeInOut(t);
}

function _Yl(vy: number): number { return hc.H - (HUD_REF_H - vy) * hc.u; }

function _drawSkillMenu(ctx: CanvasRenderingContext2D, logic: GameLogic): void {
  const st = logic.state, now = hc.nowMs, u = hc.u;
  _skHot = false;
  const w = logic.spectatedTank();
  const upg = w !== null ? w.upgrades : st.upgrades;
  const pts = w !== null ? w.skillPoints : st.skillPoints;
  const isMaxed = w !== null ? true : logic.areSkillsMaxed();
  const dead = st.playerDead === true;
  if (dead) _inZone = false;
  const byPoints = pts > 0 && !isMaxed && !dead;
  _skAnim.target = byPoints || _inZone ? 1 : 0;
  if (SMALL_FIX.R1151 !== 0 && logic.matchSerial !== _skMatch) {
    _skMatch = logic.matchSerial;
    _skAnim.p = _skAnim.target; _skAnim.lastMs = now;
    for (let i = 0; i < _skRows.length; i++) _skRows[i].W = -1;
  }
  const dt = now > _skAnim.lastMs ? (now - _skAnim.lastMs) / 1000 : 0;
  _skAnim.lastMs = now;
  if (_skAnim.p !== _skAnim.target) _skAnim.p = hudSlideStep(_skAnim.p, _skAnim.target, dt > 0.1 ? 0.1 : dt);
  _skN = 0;
  if (_skAnim.p <= 0) return;
  const snt = w !== null ? logic.enemyStatNamesType(w) : (st.statNamesType ?? 'generic');
  const caps = w !== null ? w.skillCaps : st.skillCaps;
  let Mmax = 0;
  for (let i = 0; i < STAT_ORDER.length; i++) {
    const id = STAT_ORDER[i];
    const M = caps ? caps[id] : (w !== null ? w.maxPointsPerSkill : st.maxPointsPerSkill);
    if (!(M > 0)) continue;
    _skShown[_skN] = _skRows[i]; _skShownM[_skN] = M; _skShownL[_skN] = upg[id]; _skN++;
    if (M > Mmax) Mmax = M;
  }
  if (_skN === 0) return;
  _skSlide = Math.round(-(1 - _skAnim.p) * hudSkillHideDist(Mmax) * u);
  _skPts = pts; _skRO = w !== null;
  const col = _col, dark = hc.dark;
  const clickable = pts > 0 && !_skRO;
  let hovStat: UpgradeStat | null = null, hovSeg = -1;
  const overUp = SMALL_FIX.R1150 !== 0 && _py === _py && _upPart !== null && _upPart.hit(_px, _py) !== -2;
  for (let r = 0; r < _skN; r++) {
    const row = _skShown[r];
    _skShownY[r] = hudSkillRowY(r, _skN);
    const M = _skShownM[r];
    const fitM = skLabelFits(getStatLabel(row.stat, snt), M);
    if (row.W < 0) { row.W = M; row.nameOn = fitM; row.nA0 = row.nA1 = fitM ? 1 : 0; }
    if (M >= row.W || fitM) {
      if (M !== row.W) row.W = M;
      if (row.nameOn !== fitM) { row.nA0 = _skNameAlpha(row, now); row.nA1 = fitM ? 1 : 0; row.nAt = now; row.nameOn = fitM; }
      row.fadeEnd = 0;
    } else if (row.nameOn) {
      row.nA0 = _skNameAlpha(row, now); row.nA1 = 0; row.nAt = now; row.nameOn = false; row.fadeEnd = now + SK_NAME_FADE_MS;
    } else if (now >= row.fadeEnd) row.W = M;
    if (clickable && _py === _py && !overUp) {
      const yc = _Yl(_skShownY[r]);
      if (_py >= yc - HUD_SK_OUTLINE_R * u && _py < yc + HUD_SK_OUTLINE_R * u) {
        const ox = (HUD_SK_CAP0 - HUD_SK_OUTLINE_R) * u + _skSlide;
        const outR = (HUD_SK_TRACK_L + HUD_SK_SEG * row.W - HUD_SK_TRACK_R + HUD_SK_KEY_END + HUD_SK_OUTLINE_R) * u + _skSlide;
        if (_px >= ox && _px < outR) {
          _skHot = true;
          const j = Math.floor((_px - _skSlide - HUD_SK_TRACK_L * u) / (HUD_SK_SEG * u));
          if (j >= 0 && j < M) { hovStat = row.stat; hovSeg = j; }
          else if (SMALL_FIX.G831 === 0 && _skHoverStat === row.stat) { hovStat = row.stat; hovSeg = _skHoverSeg; }
        }
      }
    }
  }
  _skHoverStat = hovStat; _skHoverSeg = hovSeg;
  for (let r = 0; r < _skN; r++) {
    const row = _skShown[r], M = _skShownM[r], L = _skShownL[r];
    const Lc = L < M ? L : M;
    const preview = clickable && row.stat === hovStat ? hudSkillPreview(Lc, hovSeg, pts, M) : Lc;
    const nA = _skNameAlpha(row, now);
    const label = getStatLabel(row.stat, snt);
    const yc = _Yl(_skShownY[r]);
    const fy = yc - Math.floor(yc);
    if (!row.pic.live || row.kL !== Lc || row.kM !== M || row.kW !== row.W || row.kPts !== pts || row.kPrev !== preview || row.kNA !== nA
        || row.kLabel !== label || row.kRO !== _skRO || row.kU !== u || row.kFy !== fy) {
      _skPaintRow(row, M, Lc, preview, pts, nA, label, col, dark, fy);
      row.kL = Lc; row.kM = M; row.kW = row.W; row.kPts = pts; row.kPrev = preview; row.kNA = nA; row.kLabel = label;
      row.kRO = _skRO; row.kU = u; row.kFy = fy;
    }
    row.pic.draw(ctx, _skPicX + _skSlide, Math.floor(yc) - _skPicTop);
  }
  if (pts > 0 && (!_skRO || SMALL_FIX.G1416 !== 0)) {
    const topM = _skShownM[0];
    const px = HUD_SK_COUNT_FONT * u;
    if (pts !== _skCountVal) { _skCountText = `x${pts}`; _skCountVal = pts; }
    _txCount.draw(ctx, _skCountText, (HUD_SK_TRACK_L + HUD_SK_SEG * topM + 16) * u + _skSlide, _Yl(_skShownY[0] - HUD_SK_COUNT_ABOVE), px,
      HUD_STROKE_F_BIG * px, col.text, col.ink, 'right');
  }
}

function _skPaintRow(row: SkRow, M: number, Lc: number, preview: number, points: number, nA: number, label: string,
    col: HudColors, dark: boolean, fy: number): void {
  const u = hc.u, seg = HUD_SK_SEG, W = row.W, ink = col.ink;
  const sc = skillColorsOf(row.stat, dark);
  const maxed = Lc >= M;
  const nameColor = maxed ? sc.fill : points <= 0 ? col.track : col.text;
  const left = Math.floor((HUD_SK_CAP0 - HUD_SK_OUTLINE_R - 4) * u);
  const outRight = HUD_SK_TRACK_L + seg * W - HUD_SK_TRACK_R + HUD_SK_KEY_END + HUD_SK_OUTLINE_R;
  const right = Math.ceil((outRight + 48) * u);
  const top = Math.ceil(12 * u) + 1;
  _skPicX = left; _skPicTop = top;
  const c = row.pic.begin(right - left, 2 * top + 1);
  if (c === null) return;
  const cy = fy + top;
  const X = (vx: number): number => vx * u - left;
  const disc = (x: number, rad: number, color: string): void => { c.beginPath(); c.arc(x, cy, rad * u, 0, Math.PI * 2); c.fillStyle = color; c.fill(); };
  const seps = (from: number, to: number): void => {
    const sy = (HUD_SK_TRACK_R - HUD_SK_SEP_W / 2) * u;
    c.strokeStyle = ink; c.lineWidth = HUD_SK_SEP_W * u; c.lineCap = 'round';
    for (let i = from; i < to; i++) { const x = X(HUD_SK_TRACK_L + seg * i); c.beginPath(); c.moveTo(x, cy - sy); c.lineTo(x, cy + sy); c.stroke(); }
    c.lineCap = 'butt';
  };
  const fillTo = (lv: number, capV: number, color: string): void => {
    disc(X(capV), HUD_SK_RIM_R, ink);
    if (lv > 0) hcCap(c, X(HUD_SK_CAP0), X(capV), cy, HUD_SK_TRACK_R * u, color); else disc(X(HUD_SK_CAP0), HUD_SK_TRACK_R, color);
  };
  hcCap(c, X(HUD_SK_CAP0), X(outRight - HUD_SK_OUTLINE_R), cy, HUD_SK_OUTLINE_R * u, ink);
  hcCap(c, X(HUD_SK_CAP0), X(HUD_SK_TRACK_L + seg * W - HUD_SK_TRACK_R), cy, HUD_SK_TRACK_R * u, col.track);
  if (preview > Lc) { fillTo(preview, hudSkillFillCap(preview), sc.preview); seps(Lc + 1, preview); }
  fillTo(Lc, hudSkillFillCap(Lc), sc.fill);
  seps(1, Lc);
  const nf = HUD_SK_NAME_FONT * u, kf = HUD_SK_KEY_FONT * u, pf = HUD_SK_PLUS_FONT * u;
  if (nA > 0) {
    c.globalAlpha = nA;
    hcTextOn(c, nf, 'center');
    c.lineWidth = HUD_STROKE_F * nf; c.strokeStyle = ink; c.strokeText(label, X(33 + seg * W / 2), cy);
    c.fillStyle = nameColor; c.fillText(label, X(33 + seg * W / 2), cy);
    c.globalAlpha = 1;
  }
  hcTextOn(c, kf, 'right');
  const keyText = _SK_KEYS[(STAT_ORDER.indexOf(row.stat) + 1) % 10];
  c.lineWidth = HUD_STROKE_F * kf; c.strokeStyle = ink; c.strokeText(keyText, X(40 + seg * W), cy);
  c.fillStyle = nameColor; c.fillText(keyText, X(40 + seg * W), cy);
  const plus = preview > Lc ? preview : Lc;
  if (plus > 0) {
    hcTextOn(c, pf, 'left');
    const t = '+' + plus;
    c.lineWidth = HUD_STROKE_F * pf; c.strokeStyle = ink; c.strokeText(t, X(48.4 + seg * W), cy);
    c.fillStyle = preview > Lc ? col.text : sc.fill; c.fillText(t, X(48.4 + seg * W), cy);
  }
  row.pic.end();
}
const _SK_KEYS: readonly string[] = ['[0]', '[1]', '[2]', '[3]', '[4]', '[5]', '[6]', '[7]', '[8]', '[9]'];

function _skHit(x: number, y: number): UpgradeStat | null {
  if (_skN === 0 || _skAnim.p <= 0 || _skPts <= 0 || _skRO) return null;
  const u = hc.u;
  for (let r = 0; r < _skN; r++) {
    const row = _skShown[r];
    const yc = _Yl(_skShownY[r]);
    if (y < yc - HUD_SK_OUTLINE_R * u || y >= yc + HUD_SK_OUTLINE_R * u) continue;
    const ox = (HUD_SK_CAP0 - HUD_SK_OUTLINE_R) * u + _skSlide;
    const outR = (HUD_SK_TRACK_L + HUD_SK_SEG * row.W - HUD_SK_TRACK_R + HUD_SK_KEY_END + HUD_SK_OUTLINE_R) * u + _skSlide;
    if (x >= ox && x < outR) return row.stat;
  }
  return null;
}

function _skSegAt(x: number, M: number, stat: UpgradeStat): number {
  const u = hc.u;
  const j = Math.floor((x - _skSlide - HUD_SK_TRACK_L * u) / (HUD_SK_SEG * u));
  if (j >= 0 && j < M) return j;
  return SMALL_FIX.G831 === 0 && _skHoverStat === stat ? _skHoverSeg : -1;
}

function _skClick(logic: GameLogic, stat: UpgradeStat, x: number): void {
  for (let r = 0; r < _skN; r++) {
    if (_skShown[r].stat !== stat) continue;
    const M = _skShownM[r], L = _skShownL[r];
    const Lc = L < M ? L : M;
    const seg = SMALL_FIX.G1385 !== 0 ? _skSegAt(x, M, stat) : _skHoverStat === stat ? _skHoverSeg : -1;
    const preview = seg >= 0 ? hudSkillPreview(Lc, seg, _skPts, M) : Lc;
    if (preview > Lc) { if (SMALL_FIX.G1380 !== 0) logic.upgradeStat(stat, preview - Lc, seg); else logic.upgradeStat(stat, preview - Lc); }
    return;
  }
}

export function __hudSkillState(): { n: number; slide: number; p: number; hover: UpgradeStat | null; seg: number; rows: UpgradeStat[] } {
  return { n: _skN, slide: _skSlide, p: _skAnim.p, hover: _skHoverStat, seg: _skHoverSeg, rows: _skShown.slice(0, _skN).map(r => r.stat) };
}

interface MsgRow { id: number; text: string; lines: string[]; maxW: number; wPx: number; pic: HcKept; kU: number; b: number; L: number; }
const _mRows: MsgRow[] = [];
const _mFree: MsgRow[] = [];
const _mB: number[] = new Array(HUD_MSG_ROWS_MAX).fill(0);
const _mL: number[] = new Array(HUD_MSG_ROWS_MAX).fill(0);
const _mWt: number[] = new Array(HUD_MSG_ROWS_MAX).fill(1);
const _mA: number[] = new Array(HUD_MSG_ROWS_MAX).fill(0);
const _mY: number[] = new Array(HUD_MSG_ROWS_MAX).fill(0);
const _mUse: MsgRow[] = [];

function _msgRowFor(id: number, text: string): MsgRow {
  for (let i = 0; i < _mRows.length; i++) if (_mRows[i].id === id && _mRows[i].text === text) return _mRows[i];
  const r = _mFree.pop() ?? { id: 0, text: '', lines: [], maxW: 0, wPx: NaN, pic: new HcKept(), kU: NaN, b: 0, L: 0 };
  r.id = id; r.text = text; r.lines = text.split('\n'); r.wPx = NaN; r.kU = NaN;
  _mRows.push(r);
  return r;
}

let _mModel: GameMessage[] | null = null, _mLastId = -1, _mTall = false;
function _msgHold(msgs: GameMessage[], g: number): number {
  if (msgs !== _mModel) {
    _mModel = msgs; _mLastId = -1;
    while (_mRows.length > 0) _mFree.push(_mRows.pop()!);
  }
  for (let i = 0; i < msgs.length; i++) {
    const m = msgs[i];
    if (m.id <= _mLastId) continue;
    _mLastId = m.id;
    const r = _mFree.pop() ?? { id: 0, text: '', lines: [], maxW: 0, wPx: NaN, pic: new HcKept(), kU: NaN, b: 0, L: 0 };
    r.id = m.id; r.text = m.text; r.lines = m.text.split('\n'); r.wPx = NaN; r.kU = NaN; r.b = m.createdAt; r.L = m.duration;
    _mRows.unshift(r);
  }
  for (let i = _mRows.length - 1; i >= 0; i--) {
    const r = _mRows[i];
    if (i >= HUD_MSG_ROWS_MAX || !(g < r.b + r.L)) { _mRows.splice(i, 1); _mFree.push(r); }
  }
  let tall = false;
  for (let i = 0; i < _mRows.length; i++) {
    const r = _mRows[i];
    _mUse[i] = r; _mB[i] = r.b; _mL[i] = r.L;
    _mWt[i] = hudMsgWeight(r.lines.length);
    if (r.lines.length > 1) tall = true;
  }
  _mTall = tall;
  return _mRows.length;
}

let _noteTo = 0, _noteA = 0, _noteMs = 0;
const _note: MsgRow = { id: -1, text: '', lines: [], maxW: 0, wPx: NaN, pic: new HcKept(), kU: NaN, b: 0, L: 0 };
export function hudStandingNote(text: string): void {
  _noteTo = text === '' ? 0 : 1;
  if (text !== '' && text !== _note.text) { _note.text = text; _note.lines = text.split('\n'); _note.wPx = NaN; _note.kU = NaN; }
}
function _noteStep(ctx: CanvasRenderingContext2D): number {
  const dt = Math.min(100, Math.max(0, hc.nowMs - _noteMs));
  _noteMs = hc.nowMs;
  if (_noteA !== _noteTo) _noteA = _noteTo > _noteA ? Math.min(1, _noteA + dt / HUD_MSG_FADE_MS) : Math.max(0, _noteA - dt / HUD_MSG_FADE_MS);
  if (!(_noteA > 0)) return 0;
  if (!_note.pic.live || _note.kU !== hc.u) _msgPaint(_note);
  ctx.globalAlpha = _noteA;
  _note.pic.draw(ctx, hc.W / 2 - _note.pic.w / 2, Math.round(HUD_MSG_TOP * hc.s * hc.dpr) - 1);
  ctx.globalAlpha = 1;
  return hudSmoothstep(_noteA) * hudMsgWeight(_note.lines.length);
}

function _drawMessages(ctx: CanvasRenderingContext2D, logic: GameLogic): void {
  const msgs = logic.state.messages;
  const g = logic.gameNow();
  let n = 0;
  let tall = false;
  if (SMALL_FIX.G1387 !== 0) {
    n = _msgHold(msgs, g); tall = _mTall;
  } else for (let i = msgs.length - 1; i >= 0 && n < HUD_MSG_ROWS_MAX; i--) {
    const m = msgs[i];
    if (!(g < m.createdAt + m.duration)) continue;
    const row = _msgRowFor(m.id, m.text);
    _mUse[n] = row; _mB[n] = m.createdAt; _mL[n] = m.duration;
    _mWt[n] = hudMsgWeight(row.lines.length);
    if (row.lines.length > 1) tall = true;
    n++;
  }
  if (SMALL_FIX.G1387 === 0 && _mRows.length !== n) {
    for (let i = _mRows.length - 1; i >= 0; i--) {
      const r = _mRows[i];
      let used = false;
      for (let k = 0; k < n; k++) if (_mUse[k] === r) { used = true; break; }
      if (!used) { _mRows.splice(i, 1); _mFree.push(r); }
    }
  }
  const under = _noteStep(ctx);
  if (n === 0) return;
  hudMsgEval(_mB, _mL, n, g, _mA, _mY, tall ? _mWt : undefined);
  const u = hc.u;
  const top = Math.round(HUD_MSG_TOP * hc.s * hc.dpr);
  const pitch = HUD_MSG_PITCH * u;
  for (let i = 0; i < n; i++) {
    const a = _mA[i];
    if (!(a > 0)) continue;
    const row = _mUse[i];
    if (!row.pic.live || row.kU !== u) _msgPaint(row);
    const yk = _mY[i] + under;
    const k = Math.round(yk);
    const dy = Math.abs(yk - k) < 1e-9 ? Math.round(k * pitch) : yk * pitch;
    ctx.globalAlpha = a < 1 ? a : 1;
    row.pic.draw(ctx, hc.W / 2 - row.pic.w / 2, top + dy - 1);
  }
  ctx.globalAlpha = 1;
}

function _msgPaint(row: MsgRow): void {
  const u = hc.u;
  const px = HUD_MSG_FONT * u, pad = HUD_MSG_PILL_R * u, boxH = HUD_MSG_BOX * u;
  if (row.wPx !== px) {
    row.maxW = 0;
    for (let i = 0; i < row.lines.length; i++) { const w = hcMeasure(row.lines[i], px); if (w > row.maxW) row.maxW = w; }
    row.wPx = px;
  }
  const lines = row.lines.length;
  const pw = row.maxW + 2 * pad, ph = lines * boxH;
  const c = row.pic.begin(Math.ceil(pw) + 2, Math.ceil(ph) + 2);
  row.kU = u;
  if (c === null) return;
  c.beginPath();
  c.roundRect(1, 1, pw, ph, HUD_MSG_PILL_R * u);
  c.fillStyle = hcIg.pill;
  c.fill();
  hcTextOn(c, px, 'left');
  c.lineWidth = HUD_STROKE_F_BIG * px;
  c.strokeStyle = hcIg.stroke;
  c.fillStyle = hcIg.text;
  for (let i = 0; i < lines; i++) {
    const y = 1 + (i + 0.5) * boxH;
    c.strokeText(row.lines[i], 1 + pad, y);
    c.fillText(row.lines[i], 1 + pad, y);
  }
  row.pic.end();
}

const _ab = (globalThis as unknown as { __hud196?: Record<string, unknown> }).__hud196;
if (_ab) {
  _ab.probe = (): unknown => {
    const u = hc.u, rows: { stat: UpgradeStat; y: number; x0: number; seg: number; M: number; L: number }[] = [];
    for (let r = 0; r < _skN; r++) {
      rows.push({ stat: _skShown[r].stat, y: _Yl(_skShownY[r]), x0: (HUD_SK_TRACK_L + HUD_SK_SEG * 0.5) * u + _skSlide, seg: HUD_SK_SEG * u, M: _skShownM[r], L: _skShownL[r] });
    }
    return { rows, pts: _skPts, p: _skAnim.p, cursor: _cursor, frame: hc.frame, up: _upPart !== null && _upPart.rects ? _upPart.rects() : null };
  };
}

import type { GameLogic } from '../game/GameLogic';
import { mobileActive } from './mobileMode';
import { loadingView } from './loadingScreen';

const WAKE_S = 1.5;
const VIDEO_MOST_S = 300, VIDEO_FPS = 60, VIDEO_W = 2560, VIDEO_H = 1440;
const TIP = 'Tip: Press X to take a screenshot or Z to record a video.', TIP_FIRST_S = 30, TIP_EVERY_S = 360, TIP_MOST = 5;
const TYPES = ['video/mp4;codecs=avc1.640034', 'video/mp4;codecs=avc1.640033', 'video/mp4', 'video/webm;codecs=vp8', 'video/webm'];

interface Video {
  m: MediaRecorder; cv: HTMLCanvasElement; c: CanvasRenderingContext2D; bag: Blob[];
  s: number; next: number; over: boolean;
  wake: boolean;
}
let _video: Video | null = null, _awake = false;
let _last = 0, _tipLeft = TIP_FIRST_S, _tips = 0;

function _save(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
function _say(logic: GameLogic, text: string): void { if (logic.state.isTestMode) logic.pushMessage(text); }
function _live(logic: GameLogic): boolean { return logic.state.isTestMode && !logic.state.paused && loadingView() === null; }

export function takePicture(logic: GameLogic, canvas: HTMLCanvasElement): void {
  if (!_live(logic)) return;
  canvas.toBlob((b) => {
    if (b === null) { _say(logic, 'The screenshot did not work.'); return; }
    _save(b, 'iStrongEngine screenshot.png');
    _say(logic, 'Screenshot saved to your downloads.');
  }, 'image/png');
}

export function videoKey(logic: GameLogic, canvas: HTMLCanvasElement): void {
  if (_video !== null) { _end(); return; }
  if (!_live(logic)) return;
  _begin(logic, canvas, 0);
  if (_video !== null) _say(logic, 'Recording started! Press Z to stop.');
}
function _end(): void {
  const v = _video;
  if (v === null || v.over) return;
  v.over = true;
  if (v.m.state !== 'inactive') v.m.stop();
}
function _begin(logic: GameLogic, canvas: HTMLCanvasElement, from: number): void {
  const can = typeof MediaRecorder !== 'undefined' && typeof canvas.captureStream === 'function';
  let i = from;
  while (can && i < TYPES.length && !MediaRecorder.isTypeSupported(TYPES[i])) i++;
  if (!can || i >= TYPES.length) { _say(logic, 'This browser cannot record videos.'); return; }
  const k = Math.min(1, VIDEO_W / canvas.width, VIDEO_H / canvas.height), cv = document.createElement('canvas');
  cv.width = Math.max(2, Math.round(canvas.width * k / 2) * 2); cv.height = Math.max(2, Math.round(canvas.height * k / 2) * 2);
  const c = cv.getContext('2d', { alpha: false });
  if (c === null) { _say(logic, 'This browser cannot record videos.'); return; }
  const type = TYPES[i], kind = type.startsWith('video/mp4') ? 'mp4' : 'webm';
  try {
    const stream = cv.captureStream();
    const m = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: Math.round(Math.min(12e6, Math.max(6e6, cv.width * cv.height * 6))) });
    const v: Video = { m, cv, c, bag: [], s: 0, next: 0, over: false, wake: !_awake };
    m.ondataavailable = (e) => { if (e.data.size > 0) v.bag.push(e.data); };
    m.onstop = () => {
      for (const t of stream.getTracks()) t.stop();
      if (_video === v) _video = null;
      if (v.wake && !v.over && v.bag.length > 0) { _awake = true; _begin(logic, canvas, i); }
      else if (!v.wake && v.bag.length > 0) {
        _save(new Blob(v.bag, { type: 'video/' + kind }), 'iStrongEngine video.' + kind);
        _say(logic, v.s >= VIDEO_MOST_S ? 'Recording stopped! Saving file... One video can be 5 minutes long.' : 'Recording stopped! Saving file...');
      } else if (!v.over) _begin(logic, canvas, i + 1);
      else _say(logic, 'The video was too short to save.');
    };
    c.drawImage(canvas, 0, 0, cv.width, cv.height);
    m.start(1000);
    _video = v;
  } catch { _begin(logic, canvas, i + 1); }
}

export function captureFrame(logic: GameLogic, canvas: HTMLCanvasElement, time: number): void {
  const st = logic.state, dt = Math.min(0.25, Math.max(0, (time - _last) / 1000));
  _last = time;
  if (!st.isTestMode) { if (!logic.tripping) { _tipLeft = TIP_FIRST_S; _tips = 0; _end(); } return; }
  const v = _video;
  if (v !== null && !v.over && v.m.state !== 'inactive') {
    if (st.paused) { if (v.m.state === 'recording') v.m.pause(); }
    else {
      if (v.m.state === 'paused') { v.m.resume(); v.next = 0; }
      v.s += dt;
      if (v.wake && v.s >= WAKE_S) v.m.stop();
      else if (v.s >= VIDEO_MOST_S) _end();
      else if (time + 2 >= v.next) {
        v.next = Math.max(v.next + 1000 / VIDEO_FPS, time);
        const W = v.cv.width, H = v.cv.height, k = Math.min(W / canvas.width, H / canvas.height), w = Math.round(canvas.width * k), h = Math.round(canvas.height * k);
        if (w < W - 2 || h < H - 2) v.c.clearRect(0, 0, W, H);
        if (w < W - 2 || h < H - 2) v.c.drawImage(canvas, (W - w) >> 1, (H - h) >> 1, w, h); else v.c.drawImage(canvas, 0, 0, W, H);
      }
    }
  }
  if (_tips >= TIP_MOST || st.paused) return;
  _tipLeft -= dt;
  if (_tipLeft > 0 || st.playerDead || loadingView() !== null || mobileActive()) return;
  _tips++; _tipLeft = TIP_EVERY_S;
  logic.pushMessage(TIP);
}
export function captureHidden(): void { if (_video !== null && !_video.over && _video.m.state === 'recording') _video.m.pause(); }

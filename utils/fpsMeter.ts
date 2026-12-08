export const FPS_WINDOW_MS = 1000;
const RING = 2048;
const MASK = RING - 1;
const _t = new Float64Array(RING);
let _n = 0;
export function fpsNoteFrame(t: number): void {
  _t[_n & MASK] = t;
  _n++;
}

export function fpsMeasured(): number {
  if (_n < 2) return 0;
  const last = _t[(_n - 1) & MASK];
  const lim = _n > RING ? _n - RING : 0;
  let oldest = last, gaps = 0;
  for (let i = _n - 2; i >= lim; i--) {
    const ti = _t[i & MASK];
    if (last - ti > FPS_WINDOW_MS) break;
    oldest = ti;
    gaps++;
  }
  return gaps > 0 && last > oldest ? (gaps * 1000) / (last - oldest) : 0;
}

export function _resetFpsMeter(): void { _n = 0; }

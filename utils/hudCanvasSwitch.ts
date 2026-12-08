export type HudKind = 'canvas' | 'dom' | 'none';

const _q: string = typeof location !== 'undefined' ? location.search : '';
export const HUD_CANVAS: boolean = !/[?&]domhud(?:[=&]|$)/.test(_q);

let _kind: HudKind = HUD_CANVAS ? 'canvas' : 'dom';
let _ver = 0;
const _subs = new Set<() => void>();

export const hudCanvasProbe = { skip: 0 };

export function hudKind(): HudKind { return _kind; }
export function hudKindVersion(): number { return _ver; }
export function subscribeHudKind(cb: () => void): () => void {
  _subs.add(cb);
  return () => { _subs.delete(cb); };
}

if (/[?&]hudab(?:[=&]|$)/.test(_q)) {
  (globalThis as unknown as { __hud196: { set(k: HudKind): void; skip(m: number): void } }).__hud196 = {
    skip(m: number): void { hudCanvasProbe.skip = m | 0; },
    set(k: HudKind): void {
      if (k === _kind || (k !== 'canvas' && k !== 'dom' && k !== 'none')) return;
      _kind = k; _ver++;
      _subs.forEach(cb => cb());
    },
  };
}

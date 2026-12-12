import { SMALL_FIX } from '../../game/smallFixSwitch';

export function outOfLayout(el: Element): boolean {
  for (let e: Element | null = el; e !== null; e = e.parentElement) {
    const h = e as HTMLElement;
    if (h.style !== undefined && h.style.contentVisibility === 'hidden') return true;
    const c = h.classList;
    if (c !== undefined && c.contains('k-tool-layer') && !c.contains('k-tool-layer-on') && !c.contains('k-tool-layer-measure')) return true;
  }
  return false;
}

const _calls = new Set<() => void>();
let _mo: MutationObserver | null = null;

export function whenLayersChange(fn: () => void): () => void {
  _calls.add(fn);
  if (_mo === null && typeof MutationObserver !== 'undefined' && typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
    const mo = new MutationObserver(() => { Array.from(_calls).forEach(f => f()); });
    _mo = mo;
    const above = new Set<HTMLElement>();
    document.querySelectorAll<HTMLElement>('[data-tool-layer]').forEach(layer => {
      mo.observe(layer, { attributes: true, attributeFilter: ['class'] });
      for (let e = layer.parentElement; e !== null; e = e.parentElement) {
        if (!above.has(e) && e.style.contentVisibility !== '') { above.add(e); mo.observe(e, { attributes: true, attributeFilter: ['style'] }); }
      }
    });
  }
  return () => {
    _calls.delete(fn);
    if (_calls.size === 0 && _mo !== null) { _mo.disconnect(); _mo = null; }
  };
}

export function holdsMeasure(el: Element | null | undefined): boolean {
  return SMALL_FIX.R1187F !== 0 && el != null && outOfLayout(el);
}

export function releaseLocks(): void {
  if (SMALL_FIX.R1187F === 0 || typeof document === 'undefined' || !document.documentElement) return;
  void document.documentElement.offsetWidth;
}

export interface LayoutWait { (el: Element, fn: () => void): void; stop(): void }
interface Waiting { at: Element | null; run: (() => void) | null }
const _waits = new Set<Waiting>();
let _offWaits: (() => void) | null = null;
function dropWait(w: Waiting): void {
  w.at = null; w.run = null; _waits.delete(w);
  if (_waits.size === 0 && _offWaits !== null) { _offWaits(); _offWaits = null; }
}
function runWaits(within?: Element): void {
  const ready: Waiting[] = [];
  Array.from(_waits).forEach(w => {
    if (w.at === null || w.run === null || !w.at.isConnected) { dropWait(w); return; }
    if (within !== undefined && !within.contains(w.at)) return;
    if (!outOfLayout(w.at)) ready.push(w);
  });
  if (ready.length === 0) return;
  releaseLocks();
  for (const w of ready) { const f = w.run; dropWait(w); if (f !== null) f(); }
}
export function layoutWait(): LayoutWait {
  const w: Waiting = { at: null, run: null };
  const wait = ((el: Element, fn: () => void): void => {
    w.at = el; w.run = fn;
    _waits.add(w);
    if (_offWaits === null) _offWaits = whenLayersChange(() => runWaits());
  }) as LayoutWait;
  wait.stop = (): void => dropWait(w);
  return wait;
}

export function measureWaitingNow(layer: Element): void {
  if (SMALL_FIX.R1187F === 0) return;
  runWaits(layer);
}

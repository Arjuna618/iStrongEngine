import { SMALL_FIX } from '../smallFixSwitch';

const gone = (v: unknown): boolean => v === undefined || typeof v === 'function' || typeof v === 'symbol';
function copy(o: unknown): unknown {
  if (typeof o === 'number') return Number.isFinite(o) ? (o === 0 ? 0 : o) : null;
  if (typeof o !== 'object' || o === null) return o;
  if (Array.isArray(o)) {
    const n = o.length, a: unknown[] = new Array(n);
    for (let i = 0; i < n; i++) a[i] = gone(o[i]) ? null : copy(o[i]);
    return a;
  }
  const c: Record<string, unknown> = { ...(o as Record<string, unknown>) };
  for (const k in c) {
    const v = c[k];
    if (gone(v)) return slowly(o as Record<string, unknown>);
    if (typeof v === 'object' ? v !== null : typeof v === 'number' && (v === 0 || !Number.isFinite(v))) c[k] = copy(v);
  }
  return c;
}
function slowly(o: Record<string, unknown>): unknown {
  const c: Record<string, unknown> = {};
  for (const k of Object.keys(o)) if (!gone(o[k])) c[k] = copy(o[k]);
  return c;
}
export const packCopy = <T>(o: T): T => (SMALL_FIX.R1365 !== 0 && typeof o === 'object' ? copy(o) : JSON.parse(JSON.stringify(o))) as T;

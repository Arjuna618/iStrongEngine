import type { GameState } from '../../types';
import { fieldsOf } from '../../game/project/fieldMap';

const FIELDS: readonly (keyof GameState)[] = [...fieldsOf('world'), ...fieldsOf('mode'), ...fieldsOf('enemies')];
const OF_MODE: ReadonlySet<keyof GameState> = new Set([...fieldsOf('world'), ...fieldsOf('mode')]);

export type SettingsNow = Partial<GameState>;
export function settingsNow(s: GameState): SettingsNow {
  const o: Record<string, unknown> = {};
  for (const k of FIELDS) o[k] = s[k];
  return o as SettingsNow;
}

type Row = Record<string, unknown>;
type Change =
  | { k: 'value'; was?: { v: unknown }; now?: { v: unknown }; at?: number }
  | { k: 'words'; in: Record<string, Change> }
  | { k: 'rows'; key: string; in: Map<unknown, Change> };
export type SettingsChange = Record<string, Change>;

const _copy = (v: unknown): { v: unknown } => ({ v: v !== null && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v });
const _plain = (v: unknown): v is Row => v !== null && typeof v === 'object' && !Array.isArray(v);

function _keyOf(a: unknown[], b: unknown[]): string | null {
  for (const key of ['id', 'portalId']) {
    let ok = a.length + b.length > 0;
    for (const list of [a, b]) {
      const seen = new Set<unknown>();
      for (const r of list) {
        const id = _plain(r) ? r[key] : undefined;
        if ((typeof id !== 'string' && typeof id !== 'number') || seen.has(id)) { ok = false; break; }
        seen.add(id);
      }
      if (!ok) break;
    }
    if (ok) return key;
  }
  return null;
}

function _change(a: unknown, b: unknown): Change | null {
  if (Object.is(a, b)) return null;
  if (_plain(a) && _plain(b)) {
    const out: Record<string, Change> = {};
    let any = false;
    for (const w of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const inA = w in a, inB = w in b;
      const c: Change | null = inA && inB ? _change(a[w], b[w]) : { k: 'value', was: inA ? _copy(a[w]) : undefined, now: inB ? _copy(b[w]) : undefined };
      if (c) { out[w] = c; any = true; }
    }
    return any ? { k: 'words', in: out } : null;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    const key = _keyOf(a, b);
    if (key === null) return JSON.stringify(a) === JSON.stringify(b) ? null : { k: 'value', was: _copy(a), now: _copy(b) };
    const out = new Map<unknown, Change>();
    const stay = (x: unknown[], y: unknown[]) => { const ids = new Set(y.map(r => (r as Row)[key])); return x.map(r => (r as Row)[key]).filter(id => ids.has(id)).join('\n'); };
    if (stay(a, b) !== stay(b, a)) return { k: 'value', was: _copy(a), now: _copy(b) };
    const inB = new Map<unknown, unknown>(b.map(r => [(r as Row)[key], r] as [unknown, unknown])), inA = new Set<unknown>(a.map(r => (r as Row)[key]));
    a.forEach((r, i) => {
      const id = (r as Row)[key];
      const c: Change | null = inB.has(id) ? _change(r, inB.get(id)) : { k: 'value', was: _copy(r), at: i };
      if (c) out.set(id, c);
    });
    b.forEach((r, i) => { const id = (r as Row)[key]; if (!inA.has(id)) out.set(id, { k: 'value', now: _copy(r), at: i }); });
    return out.size > 0 ? { k: 'rows', key, in: out } : null;
  }
  return { k: 'value', was: _copy(a), now: _copy(b) };
}

export function settingsChange(was: SettingsNow, now: SettingsNow, pick = false): SettingsChange | null {
  const out: SettingsChange = {};
  let any = false;
  for (const f of FIELDS) {
    const c = _change(was[f], now[f]);
    if (c) { out[f] = pick && OF_MODE.has(f) ? { k: 'value', was: _copy(was[f]), now: _copy(now[f]) } : c; any = true; }
  }
  if (!any) return null;
  const mac = out.multiAreaConfig;
  if (Object.keys(out).length === 1 && mac && mac.k === 'words' && Object.keys(mac.in).every(w => w === 'activeAreaId')) return null;
  return out;
}

const GONE = Symbol('gone');
function _put(live: unknown, c: Change, side: 'was' | 'now'): unknown {
  if (c.k === 'value') { const v = c[side]; return v ? _copy(v.v).v : GONE; }
  if (c.k === 'words') {
    if (!_plain(live)) return live;
    const o: Row = { ...live };
    for (const w of Object.keys(c.in)) {
      const v = _put(o[w], c.in[w], side), had = o[w];
      if (v === GONE) delete o[w];
      else o[w] = w === 'nextId' && typeof v === 'number' && typeof had === 'number' ? Math.max(v, had) : v;
    }
    return o;
  }
  if (!Array.isArray(live)) return live;
  const rows = live.slice();
  const back: [number, unknown][] = [];
  c.in.forEach((ch, id) => {
    const i = rows.findIndex(r => _plain(r) && r[c.key] === id);
    if (ch.k !== 'value') { if (i >= 0) rows[i] = _put(rows[i], ch, side); return; }
    const v = _put(undefined, ch, side);
    if (v === GONE) { if (i >= 0) rows.splice(i, 1); }
    else if (i >= 0) rows[i] = v;
    else back.push([ch.at ?? rows.length, v]);
  });
  back.sort((x, y) => x[0] - y[0]);
  for (const [at, v] of back) rows.splice(Math.min(at, rows.length), 0, v);
  return rows;
}

export function settingsWith(live: GameState, c: SettingsChange, side: 'was' | 'now'): SettingsNow {
  const o: Record<string, unknown> = {};
  for (const f of Object.keys(c) as (keyof GameState)[]) { const v = _put(live[f], c[f], side); if (v !== GONE) o[f] = v; }
  return o as SettingsNow;
}

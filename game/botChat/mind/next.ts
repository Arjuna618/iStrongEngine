import { wordsOf } from './features';
import { framed } from './frames';
import { FIRST_NAMES } from './lexicon';
import { anyName, anyTank, nextText, seek } from './mind';

export interface Goes { readonly id: string; readonly text: string }

const set = (s: string): ReadonlySet<string> => new Set(s.trim().split(/\s+/));
const YES = set('peace.yes team.yes keepup onesec ok already.team already.peace mercy wait.yes ans.gone ans.makeway ans.wannayes afk.pal afk.mate afk.calm');
const NO = set('peace.no no.weak no.meh no.busy no.trust no.dread no.full no.spin no.again only.one has.group other.team wait.no ans.nohelp ans.nocome ans.nofollow ans.stays ans.nomove afk.no');
const TOLD = /^(?:he\.|top\.|us\.tip$|hi\.(?:howme|gowhy)$)/;
const KIND = set('me fav how now fun');
export function groupsOf(id: string): string[] {
  const kind = id.slice(0, id.indexOf('.')), G: string[] = [];
  if (KIND.has(kind)) G.push('*' + kind);
  if (TOLD.test(id)) G.push('*told');
  if (YES.has(id)) G.push('*yes');
  if (NO.has(id)) G.push('*no');
  G.push('*any');
  return G;
}
export function placesOf(id: string, said: string, cases: readonly string[], up: readonly string[]): string[] {
  read();
  const P: string[] = [];
  for (const w of said.split(' ')) { const k = id + '~' + w; if (_blocks.has(k)) P.push(k); }
  for (const c of cases) P.push(id + '#' + c);
  P.push(id);
  for (const u of up) if (P.indexOf(u) < 0) P.push(u);
  for (const g of groupsOf(id)) P.push(g);
  return P;
}

export function spelled(row: string): string[] {
  let out = [''];
  for (const p of row.split(/(\[[^\]]*\])/)) {
    if (p === '') continue;
    const alt = p.charCodeAt(0) === 91 ? p.slice(1, -1).split('|') : [p], next: string[] = [];
    for (const o of out) for (const a of alt) if (next.length < 400) next.push(o + a);
    out = next;
  }
  return out.map((s) => s.replace(/\s+/g, ' ').trim()).filter((s) => s !== '');
}

interface Block { goes: Goes; rows: string[] }
interface Room { ways: Map<string, Goes>; list: { W: string[]; goes: Goes }[] }
let _text = '';
const _blocks = new Map<string, Block[]>(), _rooms = new Map<string, Room | null>();
function read(): void {
  const t = nextText();
  if (t === _text) return;
  _text = t; _blocks.clear(); _rooms.clear();
  let at: string[] = [], b: Block | null = null;
  for (const l of t.split('\n')) {
    const c = l.charCodeAt(0);
    if (c === 64) { at = l.slice(1).split(' '); b = null; }
    else if (c === 61) {
      const k = l.indexOf('<');
      b = { goes: { id: l.slice(1, k < 0 ? undefined : k), text: k < 0 ? '' : l.slice(k + 1) }, rows: [] };
      for (const p of at) { const B = _blocks.get(p); if (B === undefined) _blocks.set(p, [b]); else B.push(b); }
    } else if (l !== '' && b !== null) b.rows.push(l);
  }
}
const ROOMS = 40;
function roomOf(place: string): Room | null {
  read();
  let r = _rooms.get(place);
  if (r !== undefined) return r;
  const B = _blocks.get(place);
  if (B === undefined) r = null;
  else {
    r = { ways: new Map(), list: [] };
    const more: [string[], Goes][] = [];
    for (const b of B) for (const row of b.rows) for (const way of spelled(row)) {
      const W = wordsOf(way), k = W.join(' ');
      if (W.length === 0 || r.ways.has(k)) continue;
      r.ways.set(k, b.goes); r.list.push({ W, goes: b.goes }); more.push([W, b.goes]);
    }
    const add = (W: readonly string[] | null, g: Goes): void => { if (W === null) return; const k = W.join(' '); if (!r!.ways.has(k)) r!.ways.set(k, g); };
    for (const [W, g] of more) { const K = anyTank(W) ?? (W.some((w) => FIRST_NAMES.has(w)) ? anyName(W) : null); add(K, g); add(framed(W), g); if (K !== null) add(framed(K), g); }
  }
  if (_rooms.size >= ROOMS) for (const k of _rooms.keys()) { _rooms.delete(k); break; }
  _rooms.set(place, r);
  return r;
}
export function goesNext(places: readonly string[], line: string): Goes | null {
  const W = wordsOf(line);
  if (W.length === 0) return null;
  for (const p of places) {
    const r = roomOf(p);
    if (r === null) continue;
    const g = seek(W, (A, a, z) => r.ways.get(a === 0 && z === A.length ? A.join(' ') : A.slice(a, z).join(' ')) ?? null);
    if (g !== null) return g;
  }
  return null;
}
export function goalsAt(places: readonly string[]): ReadonlyMap<string, Goes> {
  read();
  const M = new Map<string, Goes>();
  for (const p of places) {
    const here = new Set<string>();
    for (const b of _blocks.get(p) ?? []) {
      const { id, text } = b.goes, was = M.get(id);
      if (was === undefined) { M.set(id, b.goes); here.add(id); }
      else if (here.has(id) && was.text !== text && was.text !== '') M.set(id, { id, text: '' });
    }
  }
  return M;
}
export const waysAt = (place: string): readonly { W: string[]; goes: Goes }[] => roomOf(place)?.list ?? [];
export const nextPlaces = (): string[] => { read(); return [..._blocks.keys()]; };

import { wordsOf } from './features';
import { reach } from './file';

const LONG: Record<string, string> = {};
for (const row of `u:you|r:are|ur:your|y:why|im:i am|dont:do not|cant:can not|whats:what is|wheres:where is|whos:who is|hows:how is|wanna:want to|gonna:going to|gotta:got to|idk:i do not know|ppl:people|rn:right now|brb:be right back|gtg:have to go|afk:away|theyre:they are|isnt:is not|arent:are not|wont:will not|didnt:did not|doesnt:does not|havent:have not|ill:i will|ive:i have|thats:that is|its:it is|hes:he is|shes:she is|theres:there is|lets:let us|bestie:best friend|besties:best friends|goodnight:good night|goodmorning:good morning|tdm:team|ffa:free for all|xp:experience|hp:health|gg:good game|wbu:what about you`.split('|')) { const k = row.indexOf(':'); LONG[row.slice(0, k)] = row.slice(k + 1); }
Object.setPrototypeOf(LONG, null);
export const plainOf = (text: string, names: (w: string) => boolean): string => wordsOf(text).map((w) => (w === '#' ? '7' : names(w) ? 'bob' : LONG[w] ?? w)).join(' ');
const RW = ['peace', 'team', 'provoke', 'leave', 'keepup', 'help', 'attack', 'come', 'wait', 'stop', 'move', 'hello', 'bye', 'thanks', 'sorry', 'laugh', 'praise', 'howareyou', 'doing', 'why', 'areyoubot', 'yes', 'no', 'you', 'all', 'nobody', 'name', 'again', 'question'];
export const RULE_PIECES = 2 + 2 * RW.length;
export const ruleOf = (s: string): number => (s === '' || s === 'none' ? 1 : 2 + 2 * Math.max(0, RW.indexOf(s.slice(0, -1))) + (s.endsWith('2') ? 1 : 0));

interface Dense { w: Float32Array; b: Float32Array; I: number; O: number }
interface Layer { q: Dense; k: Dense; v: Dense; o: Dense; f1: Dense; f2: Dense; g1: Float32Array; b1: Float32Array; g2: Float32Array; b2: Float32Array }
interface Mini {
  L: Layer[]; H: number; D: number; F: number; C: number; heat: number;
  voc: Map<string, number>; rule0: number; cls: number; sep: number; unk: number; most: number;
  emb: Packed; pos: Float32Array; g: Float32Array; b: Float32Array; head: Dense;
  classes: string[];
}
let _mini: Mini | null = null;
export const miniReady = (): boolean => _mini !== null;
export const miniClasses = (): readonly string[] => _mini?.classes ?? [];

interface Packed { rows: number; cols: number; s: Float32Array; g: Uint8Array; v: Uint8Array }
const GROUP = 32;
function rowOf(p: Packed, r: number, out: Float32Array, at: number): void {
  const n = p.cols, G = Math.ceil(n / GROUP), s = p.s[r] / (255 * 7), v0 = (r * n) >> 1;
  for (let g = 0; g < G; g++) {
    const k = s * p.g[r * G + g], a = g * GROUP, z = Math.min(n, a + GROUP);
    for (let i = a; i < z; i += 2) { const b = p.v[v0 + (i >> 1)]; out[at + i] = ((b & 15) - 8) * k; out[at + i + 1] = ((b >> 4) - 8) * k; }
  }
}
const pause = (): Promise<void> => new Promise((ok) => setTimeout(ok, 0));

let _asked = 0;
export function askMini(): void {
  if (_mini !== null || _asked < 0 || _asked >= 3 || typeof fetch !== 'function') return;
  const tries = _asked + 1;
  _asked = -1;
  void (async () => {
    try {
      const u = reach(new URL('./mini.bin', import.meta.url));
      if (u === null) { _asked = 3; return; }
      const r = await fetch(u);
      if (!r.ok) throw new Error(String(r.status));
      await setMini(await r.arrayBuffer());
    } catch { _asked = tries; }
  })();
}
export async function setMini(buf: ArrayBuffer): Promise<void> {
  const n = new DataView(buf).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))) as { v: number; L: number; H: number; D: number; F: number; heat: number; rule0: number; most: number; at: Record<string, [number, number, number, number]> };
  if (head.v !== 2) throw new Error('mini.bin: another version');
  const part = (k: string): ArrayBuffer => buf.slice(head.at[k][0], head.at[k][0] + head.at[k][1]), f32 = (k: string): Float32Array => new Float32Array(part(k));
  const pack = (k: string): Packed => { const [, , rows, cols] = head.at[k + '.v']; return { rows, cols, s: f32(k + '.s'), g: new Uint8Array(part(k + '.g')), v: new Uint8Array(part(k + '.v')) }; };
  const dense = async (k: string): Promise<Dense> => {
    const p = pack(k + '.w'), w = new Float32Array(p.rows * p.cols);
    for (let r = 0; r < p.rows; r++) { rowOf(p, r, w, r * p.cols); if (r % 256 === 255) await pause(); }
    await pause();
    return { w, b: f32(k + '.b'), I: p.cols, O: p.rows };
  };
  const L: Layer[] = [];
  for (let i = 0; i < head.L; i++) { const p = `l${i}.`; L.push({ q: await dense(p + 'q'), k: await dense(p + 'k'), v: await dense(p + 'v'), o: await dense(p + 'o'), f1: await dense(p + 'f1'), f2: await dense(p + 'f2'), g1: f32(p + 'ln1.g'), b1: f32(p + 'ln1.b'), g2: f32(p + 'ln2.g'), b2: f32(p + 'ln2.b') }); }
  const list = async (k: string): Promise<string[]> => (await new Response(new Blob([part(k)]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()).split('\n');
  const words = await list('Z'), classes = await list('K'), voc = new Map<string, number>();
  for (let i = 0; i < words.length; i++) voc.set(words[i], i);
  _mini = { L, H: head.H, D: head.D, F: head.F, C: classes.length, heat: head.heat, voc, rule0: head.rule0, cls: voc.get('[CLS]')!, sep: voc.get('[SEP]')!, unk: voc.get('[UNK]')!, most: head.most, emb: pack('emb.word'), pos: f32('emb.pos'), g: f32('emb.ln.g'), b: f32('emb.ln.b'), head: await dense('head'), classes };
}

export interface MiniJob {
  T: number; x: Float32Array; q: Float32Array; k: Float32Array; v: Float32Array; f: Float32Array;
  l: number; part: number; t: number;
  z: Float32Array | null;
}
function norm(x: Float32Array, at: number, D: number, g: Float32Array, b: Float32Array): void {
  let m = 0, v = 0;
  for (let i = 0; i < D; i++) m += x[at + i];
  m /= D;
  for (let i = 0; i < D; i++) { const d = x[at + i] - m; v += d * d; }
  v = 1 / Math.sqrt(v / D + 1e-12);
  for (let i = 0; i < D; i++) x[at + i] = (x[at + i] - m) * v * g[i] + b[i];
}
function through(d: Dense, x: Float32Array, at: number, y: Float32Array, to: number): void {
  const { w, b, I, O } = d;
  for (let o = 0, r = 0; o < O; o++) {
    let s0 = 0, s1 = 0, s2 = 0, s3 = 0;
    for (let i = 0; i < I; i += 4, r += 4) { s0 += w[r] * x[at + i]; s1 += w[r + 1] * x[at + i + 1]; s2 += w[r + 2] * x[at + i + 2]; s3 += w[r + 3] * x[at + i + 3]; }
    y[to + o] = s0 + s1 + s2 + s3 + b[o];
  }
}
const BEND_N = 4096, BEND = new Float32Array(BEND_N + 2);
{
  const erf = (x: number): number => { const a = Math.abs(x); if (a > 5) return x < 0 ? -1 : 1; let s = a, t = a; for (let n = 1; n < 120; n++) { t *= (-a * a) / n; s += t / (2 * n + 1); if (Math.abs(t) < 1e-12) break; } return (x < 0 ? -1 : 1) * Math.min(1, (2 / Math.sqrt(Math.PI)) * s); };
  for (let i = 0; i <= BEND_N + 1; i++) { const x = -5 + (10 * i) / BEND_N; BEND[i] = 0.5 * x * (1 + erf(x * Math.SQRT1_2)); }
}
const bend = (x: number): number => { if (x <= -5) return 0; if (x >= 5) return x; const p = (x + 5) * (BEND_N / 10), i = p | 0; return BEND[i] + (p - i) * (BEND[i + 1] - BEND[i]); };

export const miniWord = (w: string): boolean => _mini !== null && _mini.voc.has(w);
export function piecesOf(text: string, names: (w: string) => boolean, rules: string): number[] {
  const m = _mini!, out: number[] = [];
  for (const w of plainOf(text, names).split(' ')) {
    if (w === '') continue;
    const n0 = out.length;
    for (let at = 0; at < w.length;) {
      let z = w.length, id: number | undefined;
      for (; z > at; z--) { id = m.voc.get((at > 0 ? '##' : '') + w.slice(at, z)); if (id !== undefined) break; }
      if (id === undefined) { out.length = n0; out.push(m.unk); break; }
      out.push(id); at = z;
    }
  }
  return [m.cls, ...(m.rule0 >= 0 ? [m.rule0 + ruleOf(rules) - 1] : []), ...out.slice(0, m.most - 2), m.sep];
}
export function miniStart(text: string, names: (w: string) => boolean, rules: string): MiniJob | null {
  const m = _mini;
  if (m === null) return null;
  const P = piecesOf(text, names, rules), T = P.length, D = m.D, x = new Float32Array(T * D);
  for (let t = 0; t < T; t++) { rowOf(m.emb, P[t], x, t * D); for (let i = 0; i < D; i++) x[t * D + i] += m.pos[t * D + i]; norm(x, t * D, D, m.g, m.b); }
  return { T, x, q: new Float32Array(T * D), k: new Float32Array(T * D), v: new Float32Array(T * D), f: new Float32Array(m.F), l: 0, part: 0, t: 0, z: null };
}
const _y = new Float32Array(2048), _s = new Float32Array(64);
export function miniWork(j: MiniJob, most: number): boolean {
  const m = _mini;
  if (m === null || j.z !== null) return true;
  const D = m.D, H = m.H, d = D / H, T = j.T, x = j.x, root = 1 / Math.sqrt(d);
  for (let done = 0; done < most;) {
    if (j.l >= m.L.length) {
      const h = new Float32Array(D), z = new Float32Array(m.C);
      for (let t = 0; t < T; t++) for (let i = 0; i < D; i++) h[i] += x[t * D + i] / T;
      through(m.head, h, 0, z, 0);
      let top = -1e9, sum = 0;
      for (let c = 0; c < m.C; c++) if (z[c] > top) top = z[c];
      for (let c = 0; c < m.C; c++) { z[c] = Math.exp((z[c] - top) * m.heat); sum += z[c]; }
      for (let c = 0; c < m.C; c++) z[c] /= sum;
      j.z = z;
      return true;
    }
    const L = m.L[j.l], t = j.t, at = t * D;
    if (j.part === 0) { through(L.q, x, at, j.q, at); through(L.k, x, at, j.k, at); through(L.v, x, at, j.v, at); done += 3 * D * D; }
    else if (j.part === 1) {
      _y.fill(0, 0, D);
      for (let h = 0; h < H; h++) {
        const o = h * d; let top = -1e9, sum = 0;
        for (let u = 0; u < T; u++) { let s = 0; const a = at + o, b = u * D + o; for (let i = 0; i < d; i++) s += j.q[a + i] * j.k[b + i]; s *= root; _s[u] = s; if (s > top) top = s; }
        for (let u = 0; u < T; u++) { _s[u] = Math.exp(_s[u] - top); sum += _s[u]; }
        for (let u = 0; u < T; u++) { const s = _s[u] / sum, b = u * D + o; for (let i = 0; i < d; i++) _y[o + i] += s * j.v[b + i]; }
      }
      through(L.o, _y, 0, _y, D);
      for (let i = 0; i < D; i++) x[at + i] += _y[D + i];
      norm(x, at, D, L.g1, L.b1); done += D * D + 2 * T * D;
    } else if (j.part === 2) {
      through(L.f1, x, at, j.f, 0);
      for (let i = 0; i < m.F; i++) j.f[i] = bend(j.f[i]);
      done += D * m.F;
    } else {
      through(L.f2, j.f, 0, _y, 0);
      for (let i = 0; i < D; i++) x[at + i] += _y[i];
      norm(x, at, D, L.g2, L.b2); done += D * m.F;
    }
    if (j.part === 2) j.part = 3;
    else if (++j.t >= T) { j.t = 0; if (j.part === 3) { j.part = 0; j.l++; } else j.part++; }
    else if (j.part === 3) j.part = 2;
  }
  return false;
}

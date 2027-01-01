import { Cam3, FALL_X, FALL_Y, farBehind, NEAR_FROM, NEAR_TO, WALL_H } from './camera';
import { LOOK3D } from './looks';
import { Chase } from './chase';
import { Sink, type Rec, STRIDE, DECAL, GLOW } from './sink';
import { Steer } from './steer';
import { Stones } from './stones';
import { Pen } from './pen';
import { VERT } from './meshes';
import { buildCell, CELL, FACE_VERT, LINE_INST, PAST, WallMesh, type WallBox } from './walls';
import { fillWhole } from './fill';
import type { Signs } from '../../utils/view3d';
import * as S from './shaders';

type GL = WebGL2RenderingContext;
type RGB = ArrayLike<number>;

export interface Paint {
  readonly floor: Float64Array; readonly out: Float64Array; readonly grid: Float64Array; gridShare: number;
  readonly haze: Float64Array; readonly air: Float64Array; readonly sky: readonly [Float64Array, Float64Array, Float64Array]; readonly tree: Float64Array;
  ink: RGB; shade: RGB; shadow: RGB; tone: RGB; env: RGB; moon: RGB;
}
const LIGHT = { haze: [0.83, 0.84, 0.83], sky: [[0.53, 0.64, 0.74], [0.67, 0.75, 0.80], [0.82, 0.85, 0.85]], tree: [0.52, 0.58, 0.54],
  ink: [0.47, 0.47, 0.56], shade: [0.77, 0.75, 0.84], shadow: [0.165, 0.160, 0.205, 0.54], gridShare: 0.045, tone: [0.92, 0.98, 0.98, 0.97], env: [0.95, 0.95, 0.94, 0], ground: 1.02, moon: [1, 1, 1, 0] } as const;
const DARK = { haze: [0.150, 0.140, 0.185], sky: [[0.085, 0.065, 0.165], [0.145, 0.110, 0.235], [0.235, 0.190, 0.320]], tree: [0.075, 0.070, 0.100],
  ink: [0.44, 0.45, 0.54], shade: [0.74, 0.72, 0.84], shadow: [0.026, 0.024, 0.042, 0.44], gridShare: 0.04, tone: [0.88, 0.96, 0.95, 0.92], env: [1.22, 1.22, 1.20, 0.115], ground: 1.3, moon: [0.93, 0.91, 0.84, 1] } as const;

const AIR_DAY = [0.70, 0.765, 0.815] as const, AIR_NIGHT = [0.125, 0.105, 0.195] as const, MOONLIT = [0.049, 0.047, 0.039] as const;
const SKY_DARKENS = 0.3;

const SUN: RGB = (() => { const v = [0.42, -0.50, 0.76], l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; })();
const BEHIND = 0.3, BEHIND_LINES = 0.55;
const GLASS = 0.62, GLASS_LINES = 0.9;

const CAST = 1024;

interface Prog { p: WebGLProgram; u: Map<string, WebGLUniformLocation | null>; v: number }
interface GpuRec { mesh: WebGLBuffer; a: WebGLBuffer; aCap: number; va: WebGLVertexArrayObject; t: WebGLBuffer | null; tCap: number; vt: WebGLVertexArrayObject | null; h: WebGLBuffer | null; hCap: number; vh: WebGLVertexArrayObject | null }
interface GpuWalls { faces: WebGLBuffer; lines: WebGLBuffer; vf: WebGLVertexArrayObject; vl: WebGLVertexArrayObject; nf: number; nl: number; x: number; y: number; sum: number; lie: number; used: number }

const NAMES = ['solid', 'shadow', 'wall', 'wallShadow', 'line', 'ground', 'decal', 'flat', 'blur', 'less', 'shade', 'glow', 'ring', 'pen', 'penWall', 'ink', 'cast'] as const;
type Name = typeof NAMES[number];

let _noise: Uint8Array | null = null;
function noise(n: number): Uint8Array {
  if (_noise !== null) return _noise;
  const out = new Uint8Array(n * n * 4), sum = new Float32Array(n * n);
  let seed = 1391;
  const rnd = (): number => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  for (let c = 0; c < 4; c++) {
    sum.fill(0);
    let amp = 1, total = 0;
    for (let cell = 32; cell >= 4; cell /= 2) {
      const g = n / cell, v = new Float32Array(g * g);
      for (let i = 0; i < v.length; i++) v[i] = rnd();
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const fx = x / cell, fy = y / cell, ix = fx | 0, iy = fy | 0;
        const sx = (fx - ix) * (fx - ix) * (3 - 2 * (fx - ix)), sy = (fy - iy) * (fy - iy) * (3 - 2 * (fy - iy));
        const i1 = (ix + 1) % g, j1 = (iy + 1) % g;
        const a = v[iy * g + ix] + (v[iy * g + i1] - v[iy * g + ix]) * sx, b = v[j1 * g + ix] + (v[j1 * g + i1] - v[j1 * g + ix]) * sx;
        sum[y * n + x] += (a + (b - a) * sy) * amp;
      }
      total += amp; amp *= 0.5;
    }
    for (let i = 0; i < sum.length; i++) out[i * 4 + c] = Math.max(0, Math.min(255, Math.round((0.5 + (sum[i] / total - 0.5) * 1.5) * 255)));
  }
  return _noise = out;
}

export class View3D implements Signs {
  readonly cam = new Cam3();
  readonly chase = new Chase();
  readonly stones = new Stones();
  readonly steer = new Steer();
  readonly ring = { k: 0, hid: 0, px: 1.6, f: new Float64Array(3), e: new Float64Array(3) };
  private ringDraw(gl: GL): void {
    const q = this.ring, s = this.steer;
    if (!(q.k > 0.004) || !s.on) return;
    const u = this.use(gl, 'ring'), px = q.px * this.vw / this.W, go = s.go, fill = u.get('uFill') ?? null;
    gl.uniform4f(u.get('uAt') ?? null, s.rx, s.ry, 1, s.r); gl.uniform2f(u.get('uLean') ?? null, s.up, s.flat); gl.uniform2f(u.get('uPx') ?? null, px, Math.max(1, 0.55 * px));
    gl.uniform4f(u.get('uEdge') ?? null, q.e[0], q.e[1], q.e[2], 0.10 + 0.12 * go);
    gl.disable(gl.CULL_FACE); gl.depthMask(false); gl.bindVertexArray(this.none);
    const a = q.k * (0.62 + 0.38 * go);
    gl.uniform4f(fill, q.f[0], q.f[1], q.f[2], a); gl.drawArrays(gl.TRIANGLES, 0, 6);
    if (q.hid > 0.01) { gl.depthFunc(gl.GREATER); gl.uniform4f(fill, q.f[0], q.f[1], q.f[2], a * 0.4 * q.hid); gl.drawArrays(gl.TRIANGLES, 0, 6); gl.depthFunc(gl.LEQUAL); }
    gl.depthMask(true); gl.enable(gl.CULL_FACE);
  }
  tall = 0;
  brow = 0;
  lifted = 0;
  readonly sink = new Sink();
  readonly pen = new Pen(this.sink);
  slant = 1;
  still: { chase: 0 | 1; yaw: number; line: number; low: number; lens: number } | null = null;
  private gl: GL | null = null;
  private gen = -1;
  private progs: Partial<Record<Name, Prog>> = {};
  private waiting: { name: Name; p: WebGLProgram; vs: WebGLShader; fs: WebGLShader }[] | null = null;
  failed = false;
  private recs: (GpuRec | undefined)[] = [];
  private tex: WebGLTexture | null = null;
  private none: WebGLVertexArrayObject | null = null;
  private decV: WebGLVertexArrayObject | null = null; private decQ: WebGLBuffer | null = null; private decB: WebGLBuffer | null = null; private decCap = 0; private decVerts = 0; private decAt = 0;
  private flats = new Map<number, { b: WebGLBuffer; v: WebGLVertexArrayObject; n: number; x: number; y: number; used: number }>();
  private cells = new Map<number, GpuWalls>(); private seen: GpuWalls[] = []; private near: WallBox[] = []; private mesh = new WallMesh();
  private lies = new Int32Array(64); private sums = new Int32Array(32); private bitsF = new Float32Array(8); private bits = new Int32Array(this.bitsF.buffer);
  private px = 0; private py = 0; private W = 1; private H = 1; private vw = 1; private vh = 1; private zoom = 1;
  private spot = 1;
  gloom = 0;
  dkStep = 1;
  pumpkinMoon = false;
  windA = 0; windB = 0;
  blow(dt: number): void { const s = Math.min(dt, 0.1) * LOOK3D.wind; this.windA = (this.windA + s * 0.6 / 360) % 1; this.windB = (this.windB + s * 0.17 / 360) % 1; }
  readonly dark = new Uint8Array(65536);
  darkOn = false;
  private darkT: WebGLTexture | null = null;
  private readonly wallTint = new Float64Array(3);
  private tintWalls(): void {
    const p = this.paint, d = this.sink.dec, t = this.wallTint, X = this.cam.S * this.cam.aspect * 0.8, Y = this.cam.S * (0.8 + 0.5 * this.cam.chase);
    t[0] = p.floor[0]; t[1] = p.floor[1]; t[2] = p.floor[2];
    for (let i = 0; i < this.pen.polyN; i++) {
      const q = this.pen.polys[i], pts = this.pen.pts;
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (let k = q.at; k < q.at + q.n; k++) { const x = pts[k * 2] - this.px, y = pts[k * 2 + 1] - this.py; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      const w = Math.min(x1, X) - Math.max(x0, -X), h = Math.min(y1, Y) - Math.max(y0, -Y);
      if (!(w > 0 && h > 0)) continue;
      const a = q.a * w * h / (4 * X * Y);
      t[0] += (q.r - t[0]) * a; t[1] += (q.g - t[1]) * a; t[2] += (q.b - t[2]) * a;
    }
    for (let i = 0, o = 0; i < this.sink.decN; i++, o += DECAL) {
      if (d[o + 4] !== 0 || d[o + 6] !== 0) continue;
      const w = Math.min(d[o] + d[o + 2], X) - Math.max(d[o] - d[o + 2], -X), h = Math.min(d[o + 1] + d[o + 3], Y) - Math.max(d[o + 1] - d[o + 3], -Y);
      if (w <= 0 || h <= 0) continue;
      const a = d[o + 11] * w * h / (4 * X * Y);
      t[0] += (d[o + 8] - t[0]) * a; t[1] += (d[o + 9] - t[1]) * a; t[2] += (d[o + 10] - t[2]) * a;
    }
    const l = 0.3 * t[0] + 0.59 * t[1] + 0.11 * t[2] + 1e-3;
    for (let i = 0; i < 3; i++) t[i] = p.env[i] * (1 + 0.24 * (Math.min(t[i] / l, 2) - 1));
  }
  private paint: Paint = { floor: new Float64Array(3), out: new Float64Array(3), grid: new Float64Array(3), gridShare: 0, haze: new Float64Array(3), air: new Float64Array(3), sky: [new Float64Array(3), new Float64Array(3), new Float64Array(3)], tree: new Float64Array(3), ink: LIGHT.ink, shade: LIGHT.shade, shadow: LIGHT.shadow, tone: LIGHT.tone, env: LIGHT.env, moon: LIGHT.moon };

  ready(gl: GL, gen: number): boolean {
    if (this.gl !== gl || this.gen !== gen) { this.forget(); this.gl = gl; this.gen = gen; this.start(gl); }
    if (this.failed) return false;
    if (this.waiting === null) return true;
    const ext = gl.getExtension('KHR_parallel_shader_compile');
    if (ext !== null) for (const w of this.waiting) if (!gl.getProgramParameter(w.p, ext.COMPLETION_STATUS_KHR)) return false;
    for (const w of this.waiting) {
      if (!gl.getProgramParameter(w.p, gl.LINK_STATUS)) {
        this.failed = !gl.isContextLost();
        if (this.failed) console.error('3D view: ' + w.name + ': ' + (gl.getShaderInfoLog(w.vs) || '') + (gl.getShaderInfoLog(w.fs) || '') + (gl.getProgramInfoLog(w.p) || ''));
        return false;
      }
      gl.deleteShader(w.vs); gl.deleteShader(w.fs);
      const u = new Map<string, WebGLUniformLocation | null>(), n = gl.getProgramParameter(w.p, gl.ACTIVE_UNIFORMS) as number;
      for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(w.p, i); if (a !== null) { const nm = a.name.replace('[0]', ''); u.set(nm, gl.getUniformLocation(w.p, a.name)); } }
      this.progs[w.name] = { p: w.p, u, v: 0 };
    }
    this.waiting = null;
    this.buffers(gl);
    return true;
  }

  private start(gl: GL): void {
    const src: Record<Name, [string, string]> = {
      solid: [S.THING_VS('SOLID'), S.THING_FS('SOLID')], shadow: [S.THING_VS('SHADOW'), S.THING_FS('SHADOW')],
      wall: [S.WALL_VS('SOLID'), S.WALL_FS('SOLID')], wallShadow: [S.WALL_VS('SHADOW'), S.WALL_FS('SHADOW')], line: [S.LINE_VS, S.LINE_FS],
      ground: [S.GROUND_VS, S.GROUND_FS], decal: [S.DECAL_VS, S.DECAL_FS], flat: [S.FLAT_VS, S.FLAT_FS],
      blur: [S.GROUND_VS, S.BLUR_FS], less: [S.GROUND_VS, S.LESS_FS], shade: [S.GROUND_VS, S.SHADE_FS], glow: [S.GLOW_VS, S.GLOW_FS], ring: [S.RING_VS, S.RING_FS],
      pen: [S.THING_VS('SOLID'), S.PEN_FS], penWall: [S.WALL_VS('SOLID'), S.PEN_WALL_FS], ink: [S.GROUND_VS, S.INK_FS], cast: [S.CAST_VS, S.CAST_FS],
    };
    this.failed = false; this.waiting = [];
    for (const name of NAMES) {
      if (src[name][0] === '') continue;
      const vs = gl.createShader(gl.VERTEX_SHADER)!, fs = gl.createShader(gl.FRAGMENT_SHADER)!, p = gl.createProgram()!;
      gl.shaderSource(vs, src[name][0]); gl.compileShader(vs);
      gl.shaderSource(fs, src[name][1]); gl.compileShader(fs);
      gl.attachShader(p, vs); gl.attachShader(p, fs); gl.linkProgram(p);
      this.waiting.push({ name, p, vs, fs });
    }
  }

  private buffers(gl: GL): void {
    this.none = gl.createVertexArray();
    this.tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, noise(256));
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    this.darkT = gl.createTexture();
    gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, this.darkT);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 256, 256, 0, gl.RED, gl.UNSIGNED_BYTE, this.dark);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.activeTexture(gl.TEXTURE0);
    const N = 10, q: number[] = [];
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const a = -1 + (2 * i) / N, b = -1 + (2 * (i + 1)) / N, c = -1 + (2 * j) / N, d = -1 + (2 * (j + 1)) / N;
      q.push(a, c, b, c, b, d, a, c, b, d, a, d);
    }
    this.decVerts = q.length / 2;
    this.decV = gl.createVertexArray(); this.decQ = gl.createBuffer(); this.decB = gl.createBuffer(); this.decCap = 0; this.decAt = 0;
    gl.bindVertexArray(this.decV);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.decQ); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(q), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.decB);
    for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(1 + i); gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, DECAL * 4, i * 16); gl.vertexAttribDivisor(1 + i, 1); }
    gl.bindVertexArray(null);
  }

  free(): void {
    const gl = this.gl;
    if (gl === null) return;
    if (!gl.isContextLost()) {
      if (this.waiting !== null) for (const w of this.waiting) { gl.deleteShader(w.vs); gl.deleteShader(w.fs); gl.deleteProgram(w.p); }
      for (const n of NAMES) { const p = this.progs[n]; if (p) gl.deleteProgram(p.p); }
      for (const r of this.recs) if (r) this.letGo(gl, r);
      for (const f of this.flats.values()) { gl.deleteBuffer(f.b); gl.deleteVertexArray(f.v); }
      this.sheetsGo(gl);
      gl.deleteTexture(this.tex); gl.deleteTexture(this.darkT); gl.deleteVertexArray(this.none); gl.deleteVertexArray(this.decV); gl.deleteBuffer(this.decQ); gl.deleteBuffer(this.decB);
    }
    this.forget();
  }
  rest(): void {
    this.sink.noWalls();
    if (this.gl !== null && !this.gl.isContextLost()) this.sheetsGo(this.gl);
  }
  private sheetsGo(gl: GL): void {
    for (let i = 0; i < 3; i++) gl.deleteTexture(this.penT[i]);
    gl.deleteFramebuffer(this.penF);
    for (let i = 0; i < 4; i++) { gl.deleteTexture(this.softT[i]); gl.deleteFramebuffer(this.softF[i]); }
    gl.deleteRenderbuffer(this.softR); gl.deleteFramebuffer(this.softRF);
    for (let i = 0; i < 2; i++) { gl.deleteTexture(this.castT[i]); gl.deleteFramebuffer(this.castF[i]); }
    for (const c of this.cells.values()) { gl.deleteBuffer(c.faces); gl.deleteBuffer(c.lines); gl.deleteVertexArray(c.vf); gl.deleteVertexArray(c.vl); }
    this.noSheets();
  }
  private noSheets(): void {
    this.penT[0] = this.penT[1] = this.penT[2] = null; this.penF = null; this.penW = this.penH = 0;
    this.softT.fill(null); this.softF.fill(null); this.softR = null; this.softRF = null; this.softW = this.softH = 0;
    this.castT.fill(null); this.castF.fill(null); this.castSum = 0; this.castOn = false;
    this.cells.clear(); this.seen.length = 0;
  }
  private forget(): void {
    this.gl = null; this.gen = -1; this.progs = {}; this.waiting = null; this.recs = []; this.flats.clear();
    this.noSheets();
    this.tex = null; this.darkT = null; this.none = null; this.decV = null; this.decQ = null; this.decB = null; this.decCap = 0; this.failed = false;
  }

  begin(px: number, py: number, zoom: number, W: number, H: number, vw: number, vh: number): void {
    this.px = px; this.py = py; this.zoom = zoom; this.W = W; this.H = H; this.vw = vw; this.vh = vh;
    const q = this.still;
    this.cam.look = q === null ? this.chase.look * this.chase.inside : 0;
    if (q === null) this.cam.set(W, H, zoom, this.slant, this.chase.k, this.chase.shown, this.chase.line, this.chase.drop, this.chase.close, this.chase.sees);
    else this.cam.set(W, H, zoom, 1, q.chase, q.yaw, q.line, q.low, 1, 1, q.lens);
    this.stood = -1;
    this.spot = this.cam.scaleSpot();
    this.sink.begin(px, py, this.spot * vw / W, WALL_H, this.reachX(), this.reachY());
    this.glass();
    this.pen.begin();
  }

  private thru = 0; private thruL = 0; private thruA = 0; private thruB = 1;
  private glass(): void {
    const c = this.cam, h = this.chase, a = 1 - c.chase, g = c.chase * h.vast * (1 - h.inside), n = a + g;
    this.thru = this.thruL = 0; if (this.still !== null || !(n > 1e-3)) return;
    this.thru = BEHIND * a + GLASS * g; this.thruL = BEHIND_LINES * a + GLASS_LINES * g;
    const r = 1.2 * h.half + WALL_H / Math.tan(Math.max(0.3, h.line));
    this.thruA = (c.S * NEAR_FROM * a + r * g) / n; this.thruB = (c.S * NEAR_TO * a + 1.35 * r * g) / n;
  }

  x = 0; y = 0; k = 1; s = 1;
  get own(): number { return this.chase.inside * this.chase.k; }
  at(x: number, y: number, z: number): void {
    const c = this.cam;
    c.project(x - this.px, y - this.py, z);
    this.x = this.px + (c.px - this.W / 2) / this.zoom; this.y = this.py + (c.py - this.H / 2) / this.zoom;
    this.k = c.depth > 0.1 * c.D0 ? Math.min(c.scaleAt() / this.spot, 1.8) : 0;
    const h = 1 - c.mist(x - this.px, y - this.py, Math.max(z, 24));
    this.s = h > 0.6 ? 1 : h / 0.6;
    if (this.s > 0 && this.k > 0 && c.px > -400 && c.px < this.W + 400 && c.py > -400 && c.py < this.H + 400) {
      const far = this.shuts(x, y) ? 1 : 1 - (1 - c.chase) * c.nearby(x - this.px, y - this.py);
      if (far > 0) this.s *= this.past(x, y, Math.max(z, 24), far);
      if (this.darkOn) {
        const far = Math.min(1, c.haze(x - this.px, y - this.py) * 5), w = c.chase + (1 - c.chase) * far;
        if (w > 0) this.s *= 1 - w * this.darkAt(x, y);
      }
    }
  }
  private shuts(x: number, y: number): boolean {
    const s = this.sink, a = s.shutAt;
    for (let i = 0; i < s.shutN; i++) if (Math.abs(a[i * 2] - x) < 1 && Math.abs(a[i * 2 + 1] - y) < 1) return true;
    return false;
  }
  foot(x: number, y: number, r: number, flat: number): number {
    const c = this.cam;
    if (!(c.chase > 0)) return 0;
    let a = x - this.px, b = y - this.py;
    const dx = c.ex - a, dy = c.ey - b, l = Math.sqrt(dx * dx + dy * dy), q = l > 1 ? Math.min(r / l, 0.5) : 0;
    a += dx * q; b += dy * q;
    c.project(a, b, 0);
    if (!(c.depth > 0.05 * c.D0)) return 0;
    this.s *= 1 - c.chase * c.mist(a, b, 0);
    return c.chase * (this.py + (c.py - this.H / 2) / this.zoom - flat);
  }
  veil(x: number, y: number, signX: number, signY: number, half: number): number {
    const c = this.cam, n = this.sink.solidN;
    if (!(c.chase > 0)) return 1;
    if (this.stood !== n) this.standing(n);
    c.project(x - this.px, y - this.py, 0);
    const own = c.depth, px = (signX - this.px) * this.zoom + this.W / 2, py = (signY - this.py) * this.zoom + this.H / 2, w = Math.max(1, half * this.zoom), s = this.stand, d = this.sink.solids;
    let seen = 0; const up = c.eyeUp();
    for (let i = -2; i <= 2; i++) { c.ray(px + i * 0.45 * w, py, own); seen += this.chase.open(this.px + c.gx, this.py + c.gy, c.gz, c.ex - c.gx, c.ey - c.gy, up, c.bend, 0); }
    seen = (seen / 5 - 0.35) / 0.55;
    if (seen <= 0) return 0;
    let free = 1; const wall = seen >= 1 ? 1 : seen * seen * (3 - 2 * seen);
    for (let i = 0, o = 0; i < n; i++, o += 5) {
      const r = s[o + 4], ry = s[o + 3], v = (py - s[o + 1]) / ry;
      if (!(ry > 0) || v >= 1 || v <= -1 || s[o] + s[o + 2] < px - w || s[o] - s[o + 2] > px + w || d[i * 4 + 2] * 0.4 > own - r) continue;
      const dx = d[i * 4] - x, dy = d[i * 4 + 1] - y, near = 0.3 * d[i * 4 + 2];
      if (dx * dx + dy * dy < near * near) continue;
      const h = s[o + 2] * Math.sqrt(1 - v * v), over = Math.min(px + w, s[o] + h) - Math.max(px - w, s[o] - h);
      if (over > 0 && (free *= 1 - Math.min(1, over / (2 * w))) <= 0.5) break;
    }
    const q = (free - 0.5) / 0.44, open = q <= 0 ? 0 : q >= 1 ? 1 : q * q * (3 - 2 * q);
    return (1 - c.chase * (1 - open)) * wall;
  }
  private stand = new Float32Array(5 * 512); private stood = -1;
  private standing(n: number): void {
    this.stood = n;
    if (this.stand.length < n * 5) this.stand = new Float32Array(n * 10);
    const s = this.stand, d = this.sink.solids, c = this.cam;
    for (let i = 0; i < n; i++) {
      const r = d[i * 4 + 2], h = d[i * 4 + 3] / 2, o = i * 5;
      c.project(d[i * 4] - this.px, d[i * 4 + 1] - this.py, h);
      const k = c.depth > 0.05 * c.D0 ? c.scaleAt() : 0;
      s[o] = c.px; s[o + 1] = c.py; s[o + 2] = r * k; s[o + 3] = Math.sqrt(r * r * c.sin * c.sin + h * h * c.cos * c.cos) * k; s[o + 4] = c.depth;
    }
  }
  private darkAt(x: number, y: number): number {
    const d = this.dark, one = 40 * this.dkStep, fx = x / one, fy = y / one, i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j, a = (j & 255) << 8, b = ((j + 1) & 255) << 8, i0 = i & 255, i1 = (i + 1) & 255;
    return ((d[a | i0] * (1 - u) + d[a | i1] * u) * (1 - v) + (d[b | i0] * (1 - u) + d[b | i1] * u) * v) / 255;
  }
  past(x: number, y: number, z: number, much = this.cam.chase): number { const c = this.cam; if (c.under(x - this.px, y - this.py, z)) return 1 - much; return this.chase.open(x, y, z, c.ex - x + this.px, c.ey - y + this.py, c.eyeUp(), c.bend, 14, much); }
  reachX(): number { return this.cam.reachX(); }
  reachY(): number { return this.cam.reachY(); }
  reachDown(): number { if (this.cam.chase > 0) return this.reachY(); this.cam.ground(this.W / 2, this.H, 0); return this.cam.gy + 60; }
  widen(b: { minX: number; minY: number; maxX: number; maxY: number }): void {
    const x = this.reachX(), y = this.reachY();
    b.minX = this.px - x; b.maxX = this.px + x; b.minY = this.py - y; b.maxY = this.py + y;
  }
  ground(o: Float64Array, plain: number): boolean {
    const c = this.cam, sn = c.yawS, cs = c.yawC, half = this.W / 2;
    const ahead = (py: number): number => { c.ground(half, py, 0, 99); return c.gx * sn - c.gy * cs; };
    const wide = (f: number): number => { c.project(f * sn, -f * cs, 0); return half / c.scaleAt(); };
    const from = ahead(this.H), top = ahead(0), low = ahead(plain * this.zoom); let near = Math.max(from + 1, 0), to = Math.max(near, Math.min(top, this.reachY()));
    for (let i = 0; i < 12; i++) { const m = (near + to) / 2; if (c.mist(m * sn, -m * cs, 24) < 0.7) near = m; else to = m; }
    o[0] = sn; o[1] = cs; o[2] = from; o[3] = to; o[4] = wide(from); o[5] = wide(to); o[6] = top; o[7] = Math.max(0, (top - low) / plain);
    return c.chase > 0.5;
  }
  sees(x: number, y: number, r: number): boolean { return this.cam.sees(x - this.px, y - this.py, r, WALL_H); }
  far(H: number, zoom: number): number { return farBehind(H, zoom); }
  wallTop(): number { return WALL_H; }
  builtX(): number { return this.reachX() + CELL + 2 * WALL_H; }
  builtY(): number { return Math.max(this.reachY(), this.reachDown()) + CELL + 3 * WALL_H; }

  colours(dark: boolean, floor: RGB, out: RGB, grid: RGB): void {
    const t = dark ? DARK : LIGHT, p = this.paint, k = 0.94 * this.gloom, night = dark ? SKY_DARKENS * this.gloom : k;
    p.gridShare = t.gridShare; p.ink = t.ink; p.shade = t.shade; p.shadow = t.shadow; p.tone = t.tone; p.env = t.env; p.moon = t.moon;
    for (let i = 0; i < 3; i++) {
      this.sink.ground[i] = floor[i];
      p.floor[i] = floor[i] * t.env[i] * t.ground + t.env[3]; p.out[i] = out[i] * t.env[i] + t.env[3]; p.grid[i] = grid[i] * t.env[i] + t.env[3];
      if (dark && LOOK3D.ground !== 0) { p.floor[i] += MOONLIT[i]; p.out[i] += 0.6 * MOONLIT[i]; p.grid[i] += MOONLIT[i]; }
      const air = dark ? AIR_NIGHT[i] : AIR_DAY[i]; p.air[i] = air + (0.03 - air) * k;
      p.haze[i] = t.haze[i] + (0.03 - t.haze[i]) * k; p.tree[i] = t.tree[i] + (0.015 - t.tree[i]) * k;
      for (let j = 0; j < 3; j++) p.sky[j][i] = t.sky[j][i] + (0.03 - t.sky[j][i]) * night;
    }
  }

  private sent = new Float64Array(76); private ver = 1; private sentN = 0; private sentNew = false;
  private mark(v: number): void { if (this.sent[this.sentN] !== v) { this.sent[this.sentN] = v; this.sentNew = true; } this.sentN++; }
  private marks(): void {
    const c = this.cam, p = this.paint; this.sentN = 0; this.sentNew = false;
    this.mark(c.F); this.mark(c.aspect); this.mark(c.D); this.mark(c.bend); this.mark(c.sin); this.mark(c.cos); this.mark(c.A); this.mark(c.B); this.mark(c.S);
    this.mark(c.yawC); this.mark(c.yawS); this.mark(c.lift); this.mark(c.chase); this.mark(this.spot); this.mark(c.from); this.mark(c.to); this.mark(this.chase.cell);
    this.mark(this.vw); this.mark(this.vh); this.mark(this.W); this.mark(this.zoom); this.mark(this.softW); this.mark(this.softH); this.mark(this.gloom); this.mark(this.slant); this.mark(this.pumpkinMoon ? 1 : 0);
    for (let i = 0; i < 3; i++) { this.mark(p.haze[i]); this.mark(p.air[i]); this.mark(p.tree[i]); this.mark(p.sky[0][i]); this.mark(p.sky[1][i]); this.mark(p.sky[2][i]); this.mark(p.ink[i]); this.mark(p.shade[i]); this.mark(this.wallTint[i]); }
    for (let i = 0; i < 4; i++) { this.mark(p.tone[i]); this.mark(p.env[i]); this.mark(p.moon[i]); this.mark(p.shadow[i]); }
    if (this.sentNew) this.ver++;
  }
  private use(gl: GL, name: Name): Map<string, WebGLUniformLocation | null> {
    const q = this.progs[name]!, u = q.u;
    gl.useProgram(q.p);
    if (q.v !== this.ver) { q.v = this.ver; this.send(gl, name, u); }
    const cam = u.get('uCam'); if (cam !== undefined) gl.uniform2f(cam, this.px, this.py);
    const live = u.get('uLive'); if (live !== undefined) gl.uniform3fv(live, this.sink.live);
    const wind = u.get('uWind'); if (wind !== undefined) gl.uniform2f(wind, this.windA, this.windB);
    const ca = u.get('uCaA'); if (ca !== undefined) { const k = 1 / (this.castU * CAST); gl.uniform4f(ca, k, (this.px - this.castX) * k, (this.py - this.castY) * k, this.castOn ? 1 : 0); }
    const dk = u.get('uDkA'); if (dk !== undefined) gl.uniform4f(dk, 1 / (10240 * this.dkStep), (this.px / (10240 * this.dkStep) + 0.5 / 256) % 1, (this.py / (10240 * this.dkStep) + 0.5 / 256) % 1, this.darkOn ? this.cam.chase : 0);
    return u;
  }
  private send(gl: GL, name: Name, u: Map<string, WebGLUniformLocation | null>): void {
    const c = this.cam, p = this.paint;
    const g = (n: string): WebGLUniformLocation | null => u.get(n) ?? null;
    if (u.has('uC')) gl.uniform4f(g('uC'), c.F / c.aspect, c.F, c.D, c.bend);
    if (u.has('uT')) gl.uniform4f(g('uT'), c.sin, c.cos, c.A, c.B);
    if (u.has('uY')) gl.uniform4f(g('uY'), c.yawC, c.yawS, c.lift, c.chase);
    if (u.has('uHz')) gl.uniform4f(g('uHz'), 1 / (c.S * c.aspect), 1 / c.S, c.from, 1 / (c.to - c.from));
    if (u.has('uOv')) gl.uniform4f(g('uOv'), c.ex, c.ey, Math.sqrt(c.bend), Math.sqrt(c.eyeUp()));
    if (u.has('uSky')) { const K = this.skyU; for (let i = 0; i < 9; i++) K[i] = p.sky[i / 3 | 0][i % 3]; gl.uniform3fv(g('uSky'), K); }
    if (u.has('uTree')) gl.uniform3f(g('uTree'), p.tree[0], p.tree[1], p.tree[2]);
    if (u.has('uHalf')) gl.uniform1f(g('uHalf'), c.S);
    if (u.has('uSlant')) gl.uniform1f(g('uSlant'), this.slant);
    if (u.has('uHazeC')) gl.uniform3f(g('uHazeC'), p.haze[0], p.haze[1], p.haze[2]);
    if (u.has('uAirC')) gl.uniform3f(g('uAirC'), p.air[0], p.air[1], p.air[2]);
    if (u.has('uPx')) gl.uniform2f(g('uPx'), 2 / this.vw, 2 / this.vh);
    if (u.has('uFall')) gl.uniform3f(g('uFall'), FALL_X, FALL_Y, 0.4);
    if (u.has('uL')) gl.uniform3f(g('uL'), SUN[0], SUN[1], SUN[2]);
    if (u.has('uInk')) gl.uniform3f(g('uInk'), p.ink[0], p.ink[1], p.ink[2]);
    if (u.has('uShade')) gl.uniform3f(g('uShade'), p.shade[0], p.shade[1], p.shade[2]);
    if (u.has('uTone')) gl.uniform4f(g('uTone'), p.tone[0], p.tone[1], p.tone[2], p.tone[3]);
    if (u.has('uEnv')) { const e = name === 'wall' || name === 'line' ? this.wallTint : p.env; gl.uniform4f(g('uEnv'), e[0], e[1], e[2], p.env[3]); }
    if (u.has('uMoon')) gl.uniform4f(g('uMoon'), p.moon[0], p.moon[1], p.moon[2], p.moon[3] * (1 - SKY_DARKENS * this.gloom));
    if (u.has('uMoonK')) gl.uniform1f(g('uMoonK'), this.pumpkinMoon ? 1 : 0);
    if (u.has('uDark')) gl.uniform4f(g('uDark'), p.shadow[0], p.shadow[1], p.shadow[2], p.shadow[3]);
    if (u.has('uWho')) { gl.uniform1i(g('uWho'), 4); gl.uniform1i(g('uInkC'), 5); gl.uniform1i(g('uFar'), 6); }
    if (u.has('uM')) { gl.uniform1i(g('uM'), 4); if (u.has('uStep')) gl.uniform2f(g('uStep'), 1 / this.softW, 1 / this.softH); if (u.has('uWide')) gl.uniform1i(g('uWide'), 5); }
    if (u.has('uN')) gl.uniform1i(g('uN'), 3);
    if (u.has('uDk')) gl.uniform1i(g('uDk'), 7);
    if (u.has('uCa')) gl.uniform1i(g('uCa'), 8);
    if (u.has('uDkC')) gl.uniform1f(g('uDkC'), this.chase.cell);
    if (u.has('uW')) { const w = 2.7 * this.spot * this.vw / this.W; gl.uniform3f(g('uW'), Math.max(w, 1.1) * c.D0 / c.D, 0.9, Math.max(w * 2.4, 2)); }
  }

  private letGo(gl: GL, r: GpuRec): void { gl.deleteBuffer(r.mesh); gl.deleteBuffer(r.a); gl.deleteVertexArray(r.va); if (r.t) gl.deleteBuffer(r.t); if (r.vt) gl.deleteVertexArray(r.vt); if (r.h) gl.deleteBuffer(r.h); if (r.vh) gl.deleteVertexArray(r.vh); }
  private recOf(gl: GL, r: Rec): GpuRec {
    let g = this.recs[r.at];
    if (g === undefined) {
      const mesh = gl.createBuffer()!;
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh); gl.bufferData(gl.ARRAY_BUFFER, r.mesh.data, gl.STATIC_DRAW);
      const a = gl.createBuffer()!;
      g = { mesh, a, aCap: 0, va: this.vao(gl, mesh, a), t: null, tCap: 0, vt: null, h: null, hCap: 0, vh: null };
      this.recs[r.at] = g;
    }
    return g;
  }
  private vao(gl: GL, mesh: WebGLBuffer, inst: WebGLBuffer): WebGLVertexArrayObject {
    const v = gl.createVertexArray()!;
    gl.bindVertexArray(v);
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh);
    const at = [0, 3, 6, 9, 13], size = [3, 3, 3, 4, 1];
    for (let i = 0; i < 5; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size[i], gl.FLOAT, false, VERT * 4, at[i] * 4); }
    gl.bindBuffer(gl.ARRAY_BUFFER, inst);
    for (let i = 0; i < 5; i++) { gl.enableVertexAttribArray(5 + i); gl.vertexAttribPointer(5 + i, 4, gl.FLOAT, false, STRIDE * 4, i * 16); gl.vertexAttribDivisor(5 + i, 1); }
    gl.bindVertexArray(null);
    return v;
  }

  private upload(gl: GL): boolean {
    let thin = false;
    const recs = this.sink.recs, gone = this.sink.dropped;
    while (gone.length > 0) { const at = gone.pop()!, r = this.recs[at]; if (r !== undefined) { this.letGo(gl, r); delete this.recs[at]; } }
    this.shutOn = this.sink.shutOut();
    for (let i = 0; i < recs.length; i++) {
      const r = recs[i];
      if (r.n === 0 && r.tn === 0 && r.hn === 0) continue;
      const g = this.recOf(gl, r);
      if (r.n > 0) {
        gl.bindBuffer(gl.ARRAY_BUFFER, g.a);
        if (g.aCap < r.a.length) { gl.bufferData(gl.ARRAY_BUFFER, r.a.byteLength, gl.DYNAMIC_DRAW); g.aCap = r.a.length; }
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, r.a, 0, r.n * STRIDE);
      }
      if (r.tn > 0) {
        thin = true;
        if (g.t === null) { g.t = gl.createBuffer()!; g.vt = this.vao(gl, g.mesh, g.t); }
        gl.bindBuffer(gl.ARRAY_BUFFER, g.t);
        if (g.tCap < r.t.length) { gl.bufferData(gl.ARRAY_BUFFER, r.t.byteLength, gl.DYNAMIC_DRAW); g.tCap = r.t.length; }
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, r.t, 0, r.tn * STRIDE);
      }
      if (r.hn > 0) {
        if (g.h === null) { g.h = gl.createBuffer()!; g.vh = this.vao(gl, g.mesh, g.h); }
        gl.bindBuffer(gl.ARRAY_BUFFER, g.h);
        if (g.hCap < r.h.length) { gl.bufferData(gl.ARRAY_BUFFER, r.h.byteLength, gl.DYNAMIC_DRAW); g.hCap = r.h.length; }
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, r.h, 0, r.hn * STRIDE);
      }
    }
    return thin;
  }
  private shutOn = false;
  private things(gl: GL, thin: boolean, skin: boolean, shut = false, behind = false): void {
    const recs = this.sink.recs;
    for (let i = 0; i < recs.length; i++) {
      const r = recs[i], n = shut ? r.hn : thin ? (behind ? r.tk : r.tn) : r.n;
      if (n === 0) continue;
      const g = this.recs[r.at]!;
      gl.bindVertexArray(shut ? g.vh : thin ? g.vt : g.va);
      if (skin) gl.drawArraysInstanced(gl.TRIANGLES, 0, r.mesh.hull, n); else gl.drawArraysInstanced(gl.TRIANGLES, r.mesh.skip, r.mesh.verts - r.mesh.skip, n);
    }
  }

  private wallMesh(gl: GL): void {
    const b = this.sink.boxes, n = this.sink.boxN, now = this.sink.frame, seen = this.seen;
    seen.length = 0;
    if ((now & 255) === 0) for (const [k, c] of this.cells) if (now - c.used > 1200) {
      gl.deleteBuffer(c.faces); gl.deleteBuffer(c.lines); gl.deleteVertexArray(c.vf); gl.deleteVertexArray(c.vl); this.cells.delete(k);
    }
    if (n === 0) return;
    const x = this.reachX(), y = this.reachY(), i0 = Math.floor((this.px - x) / CELL), i1 = Math.floor((this.px + x + 1.2 * WALL_H) / CELL);
    const j0 = Math.floor((this.py - y - 1.2 * WALL_H) / CELL), j1 = Math.floor((this.py + this.reachDown() + 2 * WALL_H) / CELL), high = j1 - j0 + 1, all = (i1 - i0 + 1) * high;
    if (all <= 0) return;
    if (this.sums.length < all) { this.sums = new Int32Array(all * 2); this.lies = new Int32Array(all * 2); }
    const sums = this.sums, lies = this.lies, F = this.bitsF, B = this.bits;
    sums.fill(0, 0, all); lies.fill(0, 0, all);
    for (let i = 0; i < n; i++) {
      const w = b[i];
      const a0 = Math.max(i0, Math.floor((w.x0 - PAST) / CELL)), a1 = Math.min(i1, Math.floor((w.x1 + PAST) / CELL));
      const b0 = Math.max(j0, Math.floor((w.y0 - PAST) / CELL)), b1 = Math.min(j1, Math.floor((w.y1 + PAST) / CELL));
      if (a0 > a1 || b0 > b1) continue;
      F[0] = w.x0; F[1] = w.y0; F[2] = w.x1; F[3] = w.y1; F[4] = w.r; F[5] = w.g; F[6] = w.b; F[7] = w.a;
      let h = 0x2f6e2b1, l = 0;
      for (let k = 0; k < 8; k++) { h = Math.imul(h ^ B[k], 0x5bd1e995); h ^= h >>> 15; if (k === 3) l = h; }
      for (let q = a0; q <= a1; q++) for (let r = b0; r <= b1; r++) { const s = (q - i0) * high + r - j0; sums[s] = (Math.imul(sums[s], 31) + h) | 1; lies[s] = (Math.imul(lies[s], 31) + l) | 1; }
    }
    for (let q = i0; q <= i1; q++) for (let r = j0; r <= j1; r++) {
      const slot = (q - i0) * high + r - j0, sum = sums[slot];
      if (sum === 0) continue;
      const key = (q + 32768) * 65536 + r + 32768;
      let c = this.cells.get(key);
      if (c !== undefined) c.used = now;
      if (this.cam.chase > 0 && !this.cam.sees((q + 0.5) * CELL - this.px, (r + 0.5) * CELL - this.py, 0.75 * CELL + 1.2 * WALL_H, WALL_H)) continue;
      if (c === undefined) { c = this.newCell(gl, q * CELL, r * CELL); c.used = now; this.cells.set(key, c); }
      c.lie = lies[slot];
      if (c.sum !== sum) {
        c.sum = sum;
        const list = this.near, x0 = c.x - PAST, y0 = c.y - PAST, x1 = c.x + CELL + PAST, y1 = c.y + CELL + PAST;
        list.length = 0;
        for (let i = 0; i < n; i++) { const w = b[i]; if (w.x1 > x0 && w.x0 < x1 && w.y1 > y0 && w.y0 < y1) list.push(w); }
        const m = this.mesh;
        buildCell(list, c.x, c.y, WALL_H, m);
        c.nf = m.nf; c.nl = m.nl;
        gl.bindBuffer(gl.ARRAY_BUFFER, c.faces); gl.bufferData(gl.ARRAY_BUFFER, m.faces, gl.DYNAMIC_DRAW, 0, Math.max(1, m.nf * FACE_VERT));
        gl.bindBuffer(gl.ARRAY_BUFFER, c.lines); gl.bufferData(gl.ARRAY_BUFFER, m.lines, gl.DYNAMIC_DRAW, 0, Math.max(1, m.nl * LINE_INST));
      }
      if (c.nf > 0 || c.nl > 0) seen.push(c);
    }
  }
  private newCell(gl: GL, x: number, y: number): GpuWalls {
    const make = (stride: number, sizes: number[], each: number): [WebGLBuffer, WebGLVertexArrayObject] => {
      const buf = gl.createBuffer()!, v = gl.createVertexArray()!;
      gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      let at = 0;
      for (let i = 0; i < sizes.length; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, sizes[i], gl.FLOAT, false, stride * 4, at * 4); if (each > 0) gl.vertexAttribDivisor(i, each); at += sizes[i]; }
      gl.bindVertexArray(null);
      return [buf, v];
    };
    const [faces, vf] = make(FACE_VERT, [3, 3, 4], 0), [lines, vl] = make(LINE_INST, [3, 3, 3, 4], 1);
    return { faces, lines, vf, vl, nf: 0, nl: 0, x, y, sum: 0, lie: 0, used: 0 };
  }
  private wallPieces(gl: GL, u: Map<string, WebGLUniformLocation | null>, lines: boolean): void {
    const at = u.get('uAt') ?? null, seen = this.seen;
    for (let i = 0; i < seen.length; i++) {
      const c = seen[i];
      gl.uniform2f(at, this.px - c.x, this.py - c.y);
      if (lines) { if (c.nl > 0) { gl.bindVertexArray(c.vl); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, c.nl); } }
      else if (c.nf > 0) { gl.bindVertexArray(c.vf); gl.drawArrays(gl.TRIANGLES, 0, c.nf); }
    }
  }

  private outlines(gl: GL): void {
    const pen = this.pen, now = this.sink.frame, dn = this.sink.decN; let done = 0;
    if (dn > 0) {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.decB);
      const d = this.sink.dec;
      if (this.decCap < d.length) { gl.bufferData(gl.ARRAY_BUFFER, d.byteLength, gl.DYNAMIC_DRAW); this.decCap = d.length; }
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, d, 0, dn * DECAL);
    }
    if (pen.polyN > 0) {
      let u = this.use(gl, 'flat');
      for (let i = 0; i < pen.polyN; i++) {
        const p = pen.polys[i];
        if (p.after > done) { this.decals(gl, done, p.after); done = p.after; u = this.use(gl, 'flat'); }
        let f = this.flats.get(p.hash);
        if (f === undefined) {
          const x0 = pen.pts[p.at * 2], y0 = pen.pts[p.at * 2 + 1], loop: [number, number][] = [];
          for (let k = 0; k < p.n; k++) loop.push([pen.pts[(p.at + k) * 2] - x0, pen.pts[(p.at + k) * 2 + 1] - y0]);
          const tri = fillWhole(loop) ?? [], out: number[] = [];
          const cut = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number, deep: number): void => {
            const l1 = Math.hypot(bx - ax, by - ay), l2 = Math.hypot(cx - bx, cy - by), l3 = Math.hypot(ax - cx, ay - cy), m = Math.max(l1, l2, l3);
            if (m < 160 || deep > 12) { out.push(ax, ay, bx, by, cx, cy); return; }
            if (m === l1) { const x = (ax + bx) / 2, y = (ay + by) / 2; cut(ax, ay, x, y, cx, cy, deep + 1); cut(x, y, bx, by, cx, cy, deep + 1); }
            else if (m === l2) { const x = (bx + cx) / 2, y = (by + cy) / 2; cut(ax, ay, bx, by, x, y, deep + 1); cut(ax, ay, x, y, cx, cy, deep + 1); }
            else { const x = (ax + cx) / 2, y = (ay + cy) / 2; cut(ax, ay, bx, by, x, y, deep + 1); cut(x, y, bx, by, cx, cy, deep + 1); }
          };
          for (let k = 0; k + 5 < tri.length; k += 6) cut(tri[k], tri[k + 1], tri[k + 2], tri[k + 3], tri[k + 4], tri[k + 5], 0);
          const b = gl.createBuffer()!, v = gl.createVertexArray()!;
          gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.STATIC_DRAW);
          gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
          f = { b, v, n: out.length / 2, x: x0, y: y0, used: now };
          this.flats.set(p.hash, f);
        }
        f.used = now;
        if (f.n === 0) continue;
        gl.bindVertexArray(f.v);
        gl.uniform2f(u.get('uAt') ?? null, this.px - f.x, this.py - f.y);
        gl.uniform4f(u.get('uCol') ?? null, p.r, p.g, p.b, p.a);
        gl.drawArrays(gl.TRIANGLES, 0, f.n);
      }
    }
    if ((now & 255) === 0) for (const [k, f] of this.flats) if (now - f.used > 600) { gl.deleteBuffer(f.b); gl.deleteVertexArray(f.v); this.flats.delete(k); }
    this.decals(gl, done, dn);
  }
  private decals(gl: GL, from: number, to: number): void {
    if (to <= from) return;
    this.use(gl, 'decal');
    gl.bindVertexArray(this.decV);
    if (from !== this.decAt) {
      this.decAt = from; gl.bindBuffer(gl.ARRAY_BUFFER, this.decB);
      for (let i = 0; i < 3; i++) gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, DECAL * 4, (from * DECAL + i * 4) * 4);
    }
    gl.drawArraysInstanced(gl.TRIANGLES, 0, this.decVerts, to - from);
  }

  private softT: (WebGLTexture | null)[] = [null, null, null, null]; private softF: (WebGLFramebuffer | null)[] = [null, null, null, null]; private softW = 0; private softH = 0;
  private softR: WebGLRenderbuffer | null = null; private softRF: WebGLFramebuffer | null = null;
  private shadows(gl: GL, thin: boolean): void {
    const q = Math.max(2, Math.ceil(this.vh / 440)), w = Math.max(1, Math.ceil(this.vw / q)), h = Math.max(1, Math.ceil(this.vh / q)), w4 = Math.max(1, Math.ceil(w / 4)), h4 = Math.max(1, Math.ceil(h / 4)), T = this.softT, F = this.softF;
    gl.activeTexture(gl.TEXTURE4);
    if (w !== this.softW || h !== this.softH) {
      this.softW = w; this.softH = h;
      for (let i = 0; i < 4; i++) {
        if (T[i] === null) T[i] = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, T[i]);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, i < 2 ? w : w4, i < 2 ? h : h4, 0, gl.RED, gl.UNSIGNED_BYTE, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        if (F[i] === null) F[i] = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, F[i]);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T[i], 0);
      }
      if (this.softR === null) { this.softR = gl.createRenderbuffer(); this.softRF = gl.createFramebuffer(); }
      gl.bindRenderbuffer(gl.RENDERBUFFER, this.softR); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, gl.R8, w, h); gl.bindRenderbuffer(gl.RENDERBUFFER, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.softRF); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, this.softR);
    }
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.viewport(0, 0, w, h); gl.disable(gl.DEPTH_TEST); gl.disable(gl.STENCIL_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.softRF);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.blendEquation(gl.MAX);
    if (this.seen.length > 0) this.wallPieces(gl, this.use(gl, 'wallShadow'), false);
    this.use(gl, 'shadow'); this.things(gl, false, true); if (this.shutOn) this.things(gl, false, true, true); if (thin) this.things(gl, true, true);
    gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.softRF); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, F[0]); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
    let at = this.use(gl, 'blur').get('uStep') ?? null;
    gl.bindVertexArray(this.none);
    gl.bindFramebuffer(gl.FRAMEBUFFER, F[1]); gl.bindTexture(gl.TEXTURE_2D, T[0]); gl.uniform2f(at, 1 / w, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, F[0]); gl.bindTexture(gl.TEXTURE_2D, T[1]); gl.uniform2f(at, 0, 1 / h); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.viewport(0, 0, w4, h4);
    this.use(gl, 'less'); gl.bindVertexArray(this.none);
    gl.bindFramebuffer(gl.FRAMEBUFFER, F[2]); gl.bindTexture(gl.TEXTURE_2D, T[0]); gl.drawArrays(gl.TRIANGLES, 0, 3);
    at = this.use(gl, 'blur').get('uStep') ?? null; gl.bindVertexArray(this.none);
    gl.bindFramebuffer(gl.FRAMEBUFFER, F[3]); gl.bindTexture(gl.TEXTURE_2D, T[2]); gl.uniform2f(at, 1 / w4, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, F[2]); gl.bindTexture(gl.TEXTURE_2D, T[3]); gl.uniform2f(at, 0, 1 / h4); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, T[0]);
    gl.activeTexture(gl.TEXTURE0);
  }

  private castT: (WebGLTexture | null)[] = [null, null]; private castF: (WebGLFramebuffer | null)[] = [null, null];
  private castU = 1; private castX = 0; private castY = 0; private castSum = 0; private castOn = false;
  private castMap(gl: GL): void {
    this.castOn = this.seen.length > 0 && this.progs.cast !== undefined;
    if (!this.castOn) return;
    const need = 2 * (Math.max(this.reachX(), this.reachY(), this.reachDown()) + 1.2 * WALL_H) / (CAST - 128);
    if (need > this.castU || need < this.castU * 0.6) this.castU = Math.pow(2, Math.ceil(Math.log2(need) * 2) / 2);
    const st = 64 * this.castU, half = CAST / 2 * this.castU, x = Math.round(this.px / st) * st - half, y = Math.round(this.py / st) * st - half;
    const B = this.bits, F = this.bitsF; F[0] = x; F[1] = y; F[2] = this.castU;
    let h = this.seen.length | 1;
    for (let i = 0; i < 3; i++) h = Math.imul(h ^ B[i], 0x5bd1e995) ^ (h >>> 15);
    for (let i = 0; i < this.seen.length; i++) { const c = this.seen[i]; h = Math.imul(h ^ c.lie, 0x5bd1e995) ^ (h >>> 15); h = Math.imul(h ^ (c.x * 31 + c.y | 0), 0x1b873593) ^ (h >>> 13); }
    if (h === this.castSum) return;
    this.castSum = h; this.castX = x; this.castY = y;
    const T = this.castT, D = this.castF;
    gl.activeTexture(gl.TEXTURE8);
    for (let i = 0; i < 2; i++) if (T[i] === null) {
      T[i] = gl.createTexture(); D[i] = gl.createFramebuffer();
      gl.bindTexture(gl.TEXTURE_2D, T[i]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, CAST, CAST, 0, gl.RG, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, D[i]); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T[i], 0);
    }
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.viewport(0, 0, CAST, CAST); gl.disable(gl.DEPTH_TEST); gl.disable(gl.STENCIL_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, D[0]); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.blendEquation(gl.MAX);
    this.wallPieces(gl, this.use(gl, 'cast'), false);
    gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND);
    const at = this.use(gl, 'blur').get('uStep') ?? null;
    gl.activeTexture(gl.TEXTURE4); gl.bindVertexArray(this.none);
    gl.bindFramebuffer(gl.FRAMEBUFFER, D[1]); gl.bindTexture(gl.TEXTURE_2D, T[0]); gl.uniform2f(at, 1 / CAST, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, D[0]); gl.bindTexture(gl.TEXTURE_2D, T[1]); gl.uniform2f(at, 0, 1 / CAST); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, null);
    gl.activeTexture(gl.TEXTURE0);
  }

  private penT: (WebGLTexture | null)[] = [null, null, null]; private penF: WebGLFramebuffer | null = null; private penW = 0; private penH = 0;
  private sheet(gl: GL): void {
    const w = this.vw, h = this.vh, T = this.penT;
    if (w !== this.penW || h !== this.penH) {
      this.penW = w; this.penH = h;
      if (this.penF === null) this.penF = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.penF);
      gl.activeTexture(gl.TEXTURE4);
      for (let i = 0; i < 3; i++) {
        if (T[i] === null) T[i] = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, T[i]);
        if (i < 2) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        else gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, w, h, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, i === 0 ? gl.COLOR_ATTACHMENT0 : i === 1 ? gl.COLOR_ATTACHMENT1 : gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, T[i], 0);
      }
      gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    }
  }
  private sheetFree(gl: GL): void {
    for (let i = 0; i < 3; i++) { gl.activeTexture(gl.TEXTURE4 + i); gl.bindTexture(gl.TEXTURE_2D, null); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.penF);
    gl.viewport(0, 0, this.vw, this.vh);
  }
  private inkOver(gl: GL, full: number, thin: boolean, share: number): void {
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, full - this.vh, this.vw, this.vh);
    for (let i = 0; i < 3; i++) { gl.activeTexture(gl.TEXTURE4 + i); gl.bindTexture(gl.TEXTURE_2D, this.penT[i]); }
    gl.activeTexture(gl.TEXTURE0);
    const u = this.use(gl, 'ink');
    if (share < 0) gl.uniform2f(u.get('uNr') ?? null, this.thruA, this.thruB);
    gl.uniform4f(u.get('uAsk') ?? null, full - this.vh, Math.max(2.5, Math.min(14, 3.3 * this.spot * this.vw / this.W)), thin ? 1 : 0, share);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    gl.bindVertexArray(this.none); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
  }
  private lines(gl: GL, full: number, thin: boolean, walls: boolean): void {
    this.sheet(gl);
    this.sheetFree(gl);
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
    if (!thin) gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    this.use(gl, 'pen'); this.things(gl, thin, false);
    if (!thin && walls) {
      if (this.thru > 0) {
        gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.NOTEQUAL, 0, 1); gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
        this.inkOver(gl, full, false, -this.thruL);
        gl.disable(gl.STENCIL_TEST);
        this.sheetFree(gl);
        gl.disable(gl.BLEND);
      }
      if (this.shutOn) { this.use(gl, 'pen'); this.things(gl, false, false, true); }
      this.wallPieces(gl, this.use(gl, 'penWall'), false);
    } else if (!thin && this.shutOn) this.things(gl, false, false, true);
    if (thin && walls && this.thru > 0) { gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.ALWAYS, 8, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE); gl.stencilMask(8); }
    this.inkOver(gl, full, thin, 1);
    gl.stencilMask(255); gl.disable(gl.STENCIL_TEST);
  }

  private hidden(gl: GL, full: number): void {
    let any = false;
    for (let i = 0, l = this.sink.recs; i < l.length && !any; i++) for (let q = 0, t = l[i].t; q < l[i].tk; q++) { const o = q * STRIDE, r = this.thruB + Math.max(t[o + 4], t[o + 5]); if (t[o] * t[o] + t[o + 1] * t[o + 1] < r * r) { any = true; break; } }
    if (!any) return;
    gl.enable(gl.STENCIL_TEST); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
    let u = this.use(gl, 'solid');
    gl.colorMask(false, false, false, false); gl.depthMask(false); gl.depthFunc(gl.GREATER);
    gl.stencilFunc(gl.EQUAL, 5, 9); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE); gl.stencilMask(4);
    this.things(gl, true, false, false, true);
    gl.stencilMask(255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP); gl.stencilFunc(gl.EQUAL, 5, 13);
    gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
    this.things(gl, true, false, false, true);
    gl.colorMask(true, true, true, true); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform1f(u.get('uHid') ?? null, this.thru); gl.uniform2f(u.get('uNr') ?? null, this.thruA, this.thruB);
    this.things(gl, true, false, false, true);
    gl.uniform1f(u.get('uHid') ?? null, 0); gl.depthMask(true); gl.disable(gl.STENCIL_TEST);
    this.sheet(gl); this.sheetFree(gl);
    gl.disable(gl.BLEND); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    u = this.use(gl, 'pen'); gl.uniform1f(u.get('uHid') ?? null, this.thruL); this.things(gl, true, false, false, true); gl.uniform1f(u.get('uHid') ?? null, 0);
    gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 1, 9);
    this.inkOver(gl, full, true, -1);
    gl.disable(gl.STENCIL_TEST);
  }

  draw(bounds: Float64Array, boxes: number, full: number): void {
    const gl = this.gl!, p = this.paint;
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, this.darkT);
    if (this.darkOn && this.cam.chase > 0) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 256, 256, gl.RED, gl.UNSIGNED_BYTE, this.dark);
    gl.activeTexture(gl.TEXTURE0);
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.disable(gl.CULL_FACE); gl.colorMask(true, true, true, true); gl.depthMask(true); gl.stencilMask(255);
    gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clearStencil(0);
    const thin = this.upload(gl);
    this.wallMesh(gl); this.tintWalls(); this.marks();
    this.shadows(gl, thin); this.castMap(gl);
    gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D, this.castT[0]); gl.activeTexture(gl.TEXTURE0);
    gl.viewport(0, full - this.vh, this.vw, this.vh);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);

    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.ALWAYS); gl.depthMask(true); gl.disable(gl.BLEND);
    const g = this.use(gl, 'ground'), at = (n: string): WebGLUniformLocation | null => g.get(n) ?? null;
    gl.uniform3f(at('uFloor'), p.floor[0], p.floor[1], p.floor[2]); gl.uniform3f(at('uOut'), p.out[0], p.out[1], p.out[2]);
    gl.uniform4f(at('uGrid'), p.grid[0], p.grid[1], p.grid[2], p.gridShare * Math.min(1, 0.45 + 0.55 * this.vw / this.W));
    const n = Math.min(S.AREAS, boxes), A = this.areaU;
    for (let i = 0; i < n; i++) { A[i * 4] = bounds[i * 4] - this.px; A[i * 4 + 1] = bounds[i * 4 + 1] - this.py; A[i * 4 + 2] = bounds[i * 4 + 2] - this.px; A[i * 4 + 3] = bounds[i * 4 + 3] - this.py; }
    if (n > 0) gl.uniform4fv(at('uArea'), A, 0, n * 4);
    gl.uniform1i(at('uAreas'), n);
    gl.bindVertexArray(this.none);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.DEPTH_TEST); gl.depthMask(false);

    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.outlines(gl);

    const walls = this.seen.length > 0;
    gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, this.softT[2]); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, this.softT[0]); gl.activeTexture(gl.TEXTURE0);
    gl.blendFuncSeparate(gl.ONE, gl.SRC_ALPHA, gl.ZERO, gl.ONE);
    this.use(gl, 'shade'); gl.bindVertexArray(this.none); gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND);
    gl.enable(gl.CULL_FACE); gl.frontFace(gl.CW); gl.cullFace(gl.BACK);
    const show = walls && this.thru > 0;
    if (show) { gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.ALWAYS, 2, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE); }
    this.use(gl, 'solid'); this.things(gl, false, false);

    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (walls) {
      gl.cullFace(gl.BACK);
      const u = this.use(gl, 'wall'), over = u.get('uOver') ?? null;
      gl.uniform1f(over, 0);
      if (show) {
        gl.colorMask(false, false, false, false); gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
        this.wallPieces(gl, u, false);
        gl.colorMask(true, true, true, true); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE); gl.stencilMask(1);
        gl.stencilFunc(gl.EQUAL, 1, 2); this.wallPieces(gl, u, false);
        gl.uniform1f(over, this.thru); gl.uniform2f(u.get('uNr') ?? null, this.thruA, this.thruB);
        gl.stencilFunc(gl.EQUAL, 3, 2); this.wallPieces(gl, u, false);
        gl.stencilMask(255); gl.disable(gl.STENCIL_TEST);
      } else this.wallPieces(gl, u, false);
      if (this.shutOn) { this.use(gl, 'solid'); this.things(gl, false, false, true); }
      gl.disable(gl.CULL_FACE);
      const v = this.use(gl, 'line'), core = v.get('uCore') ?? null;
      gl.colorMask(false, false, false, false); gl.uniform1f(core, 0.6); this.wallPieces(gl, v, true);
      gl.colorMask(true, true, true, true); gl.depthMask(false); gl.uniform1f(core, 0); this.wallPieces(gl, v, true);
      gl.depthMask(true); gl.enable(gl.CULL_FACE);
    } else if (this.shutOn) { this.use(gl, 'solid'); this.things(gl, false, false, true); }

    this.lines(gl, full, false, walls);

    const L = this.sink.glowN;
    if (L > 0) {
      const u = this.use(gl, 'glow'), d = this.sink.glows, at0 = u.get('uAt') ?? null, how = u.get('uHow') ?? null, fill = u.get('uFill') ?? null, edge = u.get('uEdge') ?? null;
      gl.disable(gl.CULL_FACE); gl.depthMask(false); gl.bindVertexArray(this.none);
      for (let i = 0; i < L; i++) {
        const q = i * GLOW;
        gl.uniform4f(at0, d[q], d[q + 1], d[q + 2], d[q + 3]); gl.uniform1f(how, d[q + 5]);
        gl.uniform4f(fill, d[q + 7], d[q + 8], d[q + 9], d[q + 6]); gl.uniform4f(edge, d[q + 10], d[q + 11], d[q + 12], d[q + 4]);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }
      gl.depthMask(true); gl.enable(gl.CULL_FACE);
    }

    this.ringDraw(gl);

    if (thin) {
      gl.colorMask(false, false, false, false);
      if (show) { gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.ALWAYS, 8, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE); gl.stencilMask(8); }
      gl.cullFace(gl.BACK); this.use(gl, 'solid'); this.things(gl, true, false);
      gl.stencilMask(255); gl.disable(gl.STENCIL_TEST);
      gl.colorMask(true, true, true, true); gl.depthMask(false);
      this.things(gl, true, false);
      gl.depthMask(true);
      this.lines(gl, full, true, walls);
      if (show) this.hidden(gl, full);
    }

    gl.disable(gl.CULL_FACE); gl.frontFace(gl.CCW); gl.cullFace(gl.BACK);
    gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null); gl.useProgram(null);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.clearStencil(255);
  }
  private areaU = new Float32Array(4 * S.AREAS);
  private skyU = new Float32Array(9);
}

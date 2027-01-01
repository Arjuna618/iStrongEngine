import { BRIM, BRIM_GROUND, MIST, WALL_H } from './camera';
import { look } from './looks';

const HEAD = `#version 300 es
precision highp float;
precision highp int;
uniform vec4 uY;
vec2 turnIn(vec2 p) { return vec2(p.x * uY.x + p.y * uY.y, p.y * uY.x - p.x * uY.y); }
vec2 turnOut(vec2 p) { return vec2(p.x * uY.x - p.y * uY.y, p.x * uY.y + p.y * uY.x); }
`;

const CAM = `
uniform vec4 uC;
uniform vec4 uT;
vec4 proj(vec3 p) {
  float h = p.z - dot(p.xy, p.xy) * uC.w;
  vec2 q = turnIn(p.xy);
  float d = uC.z - q.y * uT.y - h * uT.x;
  return vec4(q.x * uC.x, (h * uT.y - q.y * uT.x - uY.z) * uC.y, d * uT.z + uT.w, d);
}
vec4 nearer(vec4 c, float b) { c.z += uT.w * b / (max(c.w, 2. * max(b, 0.) - uT.w / (1. + uT.z)) - b); return c; }
float facing(vec3 n, vec3 p) {
  vec2 q = turnIn(p.xy), m = turnIn(n.xy);
  return dot(normalize(vec3(-q.x, uY.z + q.y * uT.x - p.z * uT.y, uC.z - q.y * uT.y - p.z * uT.x)), vec3(m.x, n.z * uT.y - m.y * uT.x, m.y * uT.y + n.z * uT.x));
}
`;

const GONE = `if (hazeWay(w.xy) >= 1. + 135. * uHz.x * uHz.w) c.z = 1.5 * c.w;`;

const HAZE = `
uniform vec4 uHz;
uniform vec3 uHazeC;${look('air', `
uniform vec3 uAirC; `)}
float hazeWay(vec2 p) {
  vec2 q = p * uHz.xy; q *= q;
  float m = mix(sqrt(sqrt(dot(q, q))), length(p) * uHz.x, uY.w);
  return (m - uHz.z) * uHz.w;
}
float hazeAt(vec2 p) { return smoothstep(0., 1., hazeWay(p)); }
uniform vec4 uOv;
float brim(vec2 p, float a, float b) { return uOv.z > 0. ? smoothstep(a, b, length(p - uOv.xy) * uOv.z / uOv.w) : 0.; }
bool under(vec3 w) { return length(w.xy - uOv.xy) * uOv.z > uOv.w * 1.004 + sqrt(max(w.z, 0.)); }
float mistAt(vec3 w, float high) {
  float h = hazeAt(w.xy);
  if (uOv.z <= 0.) return h;
  float s = length(w.xy - uOv.xy) * uOv.z, sunk = max(0., s - uOv.w);
  return max(h, smoothstep(${BRIM}, 1., s / uOv.w) * (1. - smoothstep(0., high, w.z - sunk * sunk)));
}
uniform sampler2D uDk;
uniform vec4 uDkA;
float darkOf(vec2 p) { return uDkA.w > 0. ? uDkA.w * textureLod(uDk, p * uDkA.x + uDkA.yz, 0.).r : 0.; }
vec3 inAir(vec3 c, vec2 p, float hz) {
  if (uDkA.w > 0.) c = mix(c, vec3(.03), darkOf(p));
  return mix(c, ${look('air', 'mix(uAirC, uHazeC, smoothstep(0., .55, hz))', 'uHazeC')}, hz);
}
`;

const SKY = `
uniform vec3 uSky[3]; uniform vec3 uTree; uniform vec4 uMoon; uniform float uHalf;
uniform vec2 uCam;
${look('sky', `uniform vec2 uWind;
`)}float hash(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
const float TURN = 30.6;
float clump(float x, float at, float cell, float seed) {
  float h = at, i = floor(x / cell), all = floor(TURN / cell + .5);
  for (float k = -1.; k < 1.5; k++) {
    float j = mod(i + k, all), r1 = hash(vec2(j, seed)), r2 = hash(vec2(j, seed + 4.));
    float r = cell * (.70 + .30 * r1), e = x - (i + k + .5 + .3 * (r2 - .5)) * cell;
    if (abs(e) < r) h = max(h, at + .5 * cell * r2 + sqrt(r * r - e * e));
  }
  return h;
}
float n1(float x, float all) { x *= all / TURN; float i = floor(x), f = x - i; f = f * f * (3. - 2. * f); return mix(hash(vec2(mod(i, all), all)), hash(vec2(mod(i + 1., all), all)), f); }
${look('moon', `uniform float uMoonK;
vec3 pumpkin(vec3 s, vec2 q, float f) {
  const vec3 X = vec3(.8439, -.2392, .4802), Y = vec3(.1253, .9582, .2571), Z = vec3(-.5216, -.1568, .8387), A = vec3(.4802, .2571, .8387);
  const float H = .088;
  vec3 p = vec3(dot(X.xy, q), dot(Y.xy, q), dot(Z.xy, q)), a = (H - p) / A, b = (-H - p) / A;
  float t = min(a.x, min(a.y, a.z)), in1 = t - max(b.x, max(b.y, b.z));
  float on = smoothstep(0., 2.5 * f, in1);
  if (on <= 0.) return s;
  vec3 h = p + t * A;
  float next = a.x + a.y + a.z - t - max(a.x, max(a.y, a.z));
  bool front = a.z <= t;
  vec3 c = uMoon.rgb * (front ? 1. : a.y <= t ? .93 : .74);
  c *= 1. - .22 * (1. - smoothstep(.006, .006 + 2. * f, next));
  if (front) {
    vec2 u = h.xy / H; float g = 1.2 * f / H;
    vec2 e = vec2(abs(u.x) - .45, u.y - .28);
    float eye = max(-e.y - .24, abs(e.x) * 1.5 + e.y - .30), nose = max(-u.y - .22, abs(u.x) * 1.5 + u.y - .06);
    float zig = abs(fract(u.x * 2.6) - .5) * .34, mouth = max(abs(u.y + .60 - .20 * u.x * u.x - zig) - .085, abs(u.x) - .68);
    c = mix(c, uMoon.rgb * vec3(.40, .38, .44), 1. - smoothstep(-g, g, min(min(eye, nose), mouth)));
  }
  return mix(s, c, on * uMoon.a);
}
`)}
float overOf(vec3 d, float oy, float a, float b, float c) {
  float over = (c - b * b / (4. * a)) / uHalf;
  if (uY.w > 0.) {
    float l = length(d.xy), k = 2. * oy * d.y / l * uC.w;
    over = mix(over, (atan(d.z / l) + atan(sqrt(4. * uC.w * c) + k)) * 4.8701, uY.w);
  }
  return over;
}
vec3 skyOf(vec3 d, float over, float f) {
  float an = atan(d.x, -d.y) + atan(uY.y, uY.x);
  float x = an * 4.8701 + uCam.x / uHalf * .012 * (1. - uY.w);
  vec3 s = mix(uSky[2], uSky[1], smoothstep(.12, .55, over));
  s = mix(s, uSky[0], smoothstep(.55, 1.5, over));
${look('sky', `  if (uMoon.a <= 0.) {
    float m = length(vec2(mod(x - 3.4 + .5 * TURN, TURN) - .5 * TURN, (over - .95) * 1.2));
    s += vec3(.13, .10, .035) * exp(-m * m * .5) * dot(uSky[2], vec3(.4));
  }
  float bow = .05 * sin(x * 6.2831853 * 2. / TURN);
  for (int i = 0; i < 2; i++) {
    vec2 at = i == 0 ? vec2(2. * x / TURN + .31 - uWind.x, over * .34 + bow * 2. + .13) : vec2(x / TURN - uWind.y, over * .17 + bow);
    vec4 cl = textureLod(uN, at, 2.6), up = textureLod(uN, at + vec2(.004, i == 0 ? .030 : .018), 2.6);
    float m = cl.r * .66 + cl.b * .34, k = smoothstep(.46, i == 0 ? .80 : .72, m), li = smoothstep(-.03, .09, m - up.r * .66 - up.b * .34);
    s = mix(s, mix(mix(uSky[1], uSky[2], .5), uSky[2] * 1.04, li), (i == 0 ? .30 : .70) * k * smoothstep(.1, .5, over));
  }
`, `
  vec4 cl = textureLod(uN, vec2(x / TURN, over * .16 + .05 * sin(x * 6.2831853 * 2. / TURN)), 1.);
  s = mix(s, uSky[2], .55 * smoothstep(.46, .72, cl.r * .7 + cl.b * .3) * smoothstep(.1, .4, over));
`)}  if (uMoon.a > 0.) {
    ${look('moon', `vec2 q = vec2(mod(x - 1.42 + .5 * TURN, TURN) - .5 * TURN, over - .42);
    float m = length(q);
    if (uMoonK > .5) {
      q.y -= mix(.04, .10, uY.w); m = length(q);
      s += uMoon.rgb * uMoon.a * (.30 * exp(-m * m * 9.) + .16 * exp(-m * m * 40.)) * (.75 + .5 * textureLod(uN, vec2(x / TURN * 4., over * .5), 1.).r);
      s = pumpkin(s, q, f);
    } else {
      s += uMoon.rgb * uMoon.a * .34 * exp(-m * m * 14.);
      s = mix(s, uMoon.rgb, uMoon.a * (1. - smoothstep(.074, .080, m)));
    }`, `float m = length(vec2(mod(x - 1.42 + .5 * TURN, TURN) - .5 * TURN, over - .42));
    s += uMoon.rgb * uMoon.a * .34 * exp(-m * m * 14.);
    s = mix(s, uMoon.rgb, uMoon.a * (1. - smoothstep(.074, .080, m)));`)}
  }
${look('sky', `  float hill = .27 + .17 * n1(x, 9.) + .03 * n1(x, 29.);
  s = mix(s, mix(uTree, uSky[2], .70), .8 * (1. - smoothstep(hill - 1.5 * f, hill + 1.5 * f, over)));
`)}  float far1 = clump(x, .15 + .08 * n1(x, 24.), .17, 21.), near1 = clump(x, .07 + .10 * n1(x, 33.), .12, 53.);
  s = mix(s, mix(uTree, uSky[2], .42), 1. - smoothstep(far1 - f, far1 + f, over));
  s = mix(s, uTree, 1. - smoothstep(near1 - f, near1 + f, over));
${look('air', `  float lie = .015 + .075 * n1(x, 12.) + .035 * n1(x, 31.);
  return mix(uHazeC, s, smoothstep(lie, lie + .20, over));`, `  return mix(uHazeC, s, smoothstep(.10, .27, over));   // the mist the farthest walls stand in`)}
}
`;
const FAR = SKY + `
vec3 afar(vec3 c, vec3 w, vec2 at, float hz) {
  c = inAir(c, at, hz);
  if (hz > .3) {
    vec4 p = proj(w);
    vec2 v = p.xy / p.w / uC.xy;
    vec3 d = vec3(v.x, -uT.y - v.y * uT.x, -uT.x + v.y * uT.y), back = uHazeC;
    float oy = uC.z * uT.y - uY.z * uT.x, a = dot(d.xy, d.xy) * uC.w, b = d.z + 2. * oy * d.y * uC.w, e = uC.z * uT.x + uY.z * uT.y + oy * oy * uC.w;
    if (a > 1e-9 && !(b * b - 4. * a * e > 0. && b < 0.)) back = skyOf(d, overOf(d, oy, a, b, e), .006 + 4.8701 * uPx.y / uC.y);
    c = mix(c, back, smoothstep(.3, 1., hz));
  }
  return c;
}
`;

export const THING_VS = (pass: 'SOLID' | 'SHADOW'): string => HEAD + `#define ${pass}
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aH; layout(location=3) in vec4 aE; layout(location=4) in float aT;
layout(location=5) in vec4 i0;
layout(location=6) in vec4 i1;
layout(location=7) in vec4 i2;
layout(location=8) in vec4 i3;
layout(location=9) in vec4 i4;
${CAM}
uniform vec2 uPx;
uniform vec3 uFall;
uniform vec3 uW;
uniform vec4 uOv;
flat out vec4 vC; flat out vec4 vM; flat out float vI; flat out float vK;
out vec3 vN; out vec4 vE; out vec3 vO; out vec3 vW; out float vT; out vec4 vR;
invariant gl_Position;
vec3 turned(vec3 p) {
  if (i3.w < 0.) {
    float s1 = sin(i4.x), c1 = cos(i4.x), s2 = sin(i4.y), c2 = cos(i4.y);
    float y1 = p.y * c1 - p.z * s1, z1 = p.z * c1 + p.y * s1;
    p = vec3(p.x * c2 - s2 * z1, y1, z1 * c2 + p.x * s2);
  } else if (i4.w != 0.) { float s3 = sin(i4.w), c3 = cos(i4.w); p = vec3(p.x * c3 - p.z * s3, p.y, p.z * c3 + p.x * s3); }
  float s = sin(i0.w), c = cos(i0.w);
  return vec3(p.x * c - p.y * s, p.x * s + p.y * c, p.z);
}
void main() {
  vec3 p = aP, side = aN;
  bool sheet = aT < 0.;
  if (sheet) { float on = max(i4.x, 0.); p.z = sqrt(max(0., 1. - on * on * dot(p.xy, p.xy))); side = vec3(on * on * p.xy / i1.xy, p.z / i1.z); }
  if (aT > 1.5) p.x = i4.x;
  float wide = mix(1., i1.w, clamp(p.x, 0., 1.)), lean = aT > .2 && aT < .3 ? 1. : i1.w * i4.z, tall = mix(1., lean, clamp(p.x, 0., 1.));
  if (i1.w != 1. || lean != 1.) p.yz *= vec2(wide, tall);
  vec4 along = aE; if (aT <= .2) along.xy *= abs(aN.z) > abs(aN.y) ? wide : tall;
  vec3 w = turned(p * i1.xyz) + i0.xyz;
  vC = i2; vM = i3; vK = aT > .2 && aT < .3 ? i4.z : 0.;
  if (vK > .5) w = turned(p * i1.xyz * mix(.97, 1., smoothstep(0., .2, facing(normalize(turned(side / i1.xyz)), w)))) + i0.xyz;
  float far = uC.z - turnIn(i0.xy).y * uT.y - i0.z * uT.x;
  vM.y = i3.y * clamp(uW.x * uC.z / max(far, 1.), uW.y, uW.z); vO = aP * 0.5; vE = along; vT = aT;
  float small = min(min(i1.x, i1.y), i1.z);
  vI = aT > .5 ? -1. : vM.y * clamp(small * .055, .16, 1.);
  vM.y *= clamp(.45 + small * .055, .55, 1.);
  if (sheet) {
    vec2 q = i0.xy - uOv.xy;
    float l2 = dot(q, q), up = uOv.w * uOv.w - uOv.z * uOv.z * l2 - i0.z, seen = i1.x * uC.y / (max(far, 1.) * uPx.y), b = i4.x;
    if (b > 0.) {
      up *= i1.x / (b * i1.z);
      float d = 1. / sqrt(l2 + up * up + 1.), s = up * d, k = sqrt(l2) * d, m = sqrt(1. - b * b);
      seen *= s * m + k * b > 0. ? min(1., (1. - k * m + s * b) / b) : 0.;
    } else { up -= i1.z; seen *= max(up, 0.) / sqrt(l2 + up * up + 1.); if (b < 0.) seen /= -b; }
    vM.y = max(vM.y, mix(1.1, 2., smoothstep(6., 18., seen)));
    vT = -smoothstep(2.5, 8., seen);
  }
  if (i1.w != 1. || lean != 1.) { side.x -= (i1.w - 1.) * aP.y * aN.y + (lean - 1.) * aP.z * aN.z * wide / tall; side.z *= wide / tall; }
  vN = turned(sheet ? side : side / i1.xyz);
  vR = vec4(sheet ? vec3(0., 0., 1.) : turned((aP - vec3(0., 0., i3.w < 0. ? 0. : .5)) * i1.xyz), i3.w < 0. ? .5 + .5 * (w.z - i0.z) / i1.z : aP.z);
#ifdef SHADOW
  vec3 hn = turned(aH);
  w = vec3(w.xy + hn.xy * min(5., small * .14) + max(w.z, 0.) * uFall.xy, uFall.z);
  vW = w;
  gl_Position = proj(w);
#else
  vW = w;
  vec4 c = proj(w);
  float step = i3.w < 0. ? vK > .5 ? fract(i3.z - .0347) * .3 + .0346 : fract(i3.z) : aT > 1.5 && i4.x > .99 ? .22 * i1.y * wide + i4.y : i4.y;
  gl_Position = sheet && vT > -.01 ? vec4(2., 2., 2., 1.) : nearer(c, step);
#endif
}`;

const PAINT = `
uniform vec3 uL;
uniform sampler2D uN;
uniform vec3 uInk;
uniform vec3 uShade;
uniform vec4 uTone;
uniform vec4 uEnv;
vec3 tone(vec3 c) { return mix(mix(vec3(dot(c, vec3(.3, .59, .11))), c, uTone.x) * uTone.yzw, vec3(1.), uEnv.w * .5); }
vec3 inkOf(vec3 c) { return c * uInk; }
`;

const CASTS = `
uniform sampler2D uCa;
uniform vec4 uCaA;
uniform vec3 uFall;
float walled(vec3 w) {
  if (uCaA.w < .5) return 0.;
  vec2 m = textureLod(uCa, (w.xy + w.z * uFall.xy) * uCaA.x + uCaA.yz, 0.).rg;
  return m.r < .01 ? 0. : smoothstep(.08, .92, m.r) * smoothstep(.05, .2, m.g / m.r - w.z / ${WALL_H.toFixed(1)});
}`;
export const CAST_VS = look('cast', HEAD + `
layout(location=0) in vec3 aP;
uniform vec2 uAt; uniform vec3 uFall; uniform vec4 uCaA;
out float vH;
void main() { vH = aP.z / ${WALL_H.toFixed(1)}; gl_Position = vec4(((aP.xy - uAt + aP.z * uFall.xy) * uCaA.x + uCaA.yz) * 2. - 1., 0., 1.); }`);
export const CAST_FS = look('cast', HEAD + `
in float vH; out vec4 o;
void main() { o = vec4(1., vH, 0., 1.); }`);

const HID = `
uniform float uHid; uniform vec2 uNr;
float shown(float a, vec3 w) { return uHid > 0. ? min(a, uHid) * (1. - smoothstep(uNr.x, uNr.y, length(w.xy))) : a; }`;
export const THING_FS = (pass: 'SOLID' | 'SHADOW'): string => HEAD + `#define ${pass}
flat in vec4 vC; flat in vec4 vM; flat in float vI;
in vec3 vN; in vec4 vE; in vec3 vO; in vec3 vW; in float vT; in vec4 vR;
${CAM}
uniform vec2 uPx;
${HAZE}${PAINT}${pass === 'SOLID' ? HID + FAR + look('cast', CASTS) : ''}
out vec4 o;
void main() {
#if defined(SHADOW)
  float hz = max(hazeAt(vW.xy), brim(vW.xy, .84, 1.));
  if (hz >= 1. || under(vW)) discard;
  o = vec4((1. - hz) * clamp(vC.a * 1.4, 0., 1.) * (1. - darkOf(vW.xy)));
#else
  float hz = mistAt(vW, ${MIST}.);
  if (hz >= 1. || under(vW)) discard;
  vec3 base = tone(vC.rgb);
  vec2 uv = vO.xy * .55 + vO.z * vec2(.31, .47) + vec2(vM.z * .37, vM.z * .73);
  vec4 n = texture(uN, uv);
  vec3 ink = inkOf(base);
  base *= .985 + .03 * smoothstep(.3, .7, n.g);
  float l0 = dot(normalize(vN), uL), l = l0 + (n.r - .5) * .05;
  float aa = max(fwidth(l), 1e-4);
  vec3 turns = fwidth(normalize(vN)); float bent = smoothstep(2e-5, 4e-4, max(turns.x, max(turns.y, turns.z)));
  vec3 c = mix(base * uShade, base, smoothstep(-aa, aa, l - .24));${look('cast', `
  vec3 cool = base * uShade; `)}
  if (bent < 1.) {
    vec3 N = normalize(vN);
    float up = smoothstep(.1, .95, N.z), side = 1. - up;
    float f = dot(normalize(N + .42 * side * normalize(vR.xyz + 1e-4)), uL);
    float k = smoothstep(-.55, 1., f) * mix(.80, 1.06, up) + side * ((n.g - .5) * .16 + (n.b - .5) * .08);
    vec3 dark = uShade * mix(uShade, vec3(1.), .35);
    vec3 face = base * mix(dark, vec3(1.), clamp(k, 0., 1.)) * (1. + .05 * max(k - .9, 0.) * 10. * (1. - smoothstep(.93, .99, N.z)));
    face *= mix(1., mix(.84, 1.03, smoothstep(0., .8, vR.w)), side);
    c = mix(face, c, bent);${look('cast', `
    cool *= mix(mix(.88, 1.04, clamp(k, 0., 1.)) * mix(1., mix(.92, 1.02, vR.w), side), 1., bent);`)}
  }${look('cast', `
  c = mix(c, min(c, cool), walled(vW));`)}
  if (vI < 0.) c = mix(ink * .5, ink * .16, clamp((vT - 1.) * 2.2, 0., 1.));
  c = mix(c, vec3(1.), clamp(vM.x, 0., 1.) * (vI < 0. ? .25 : 1.));
  vec4 e = vE / max(fwidth(vE), vec4(1e-6));
  float m = min(min(e.x, e.y), min(e.z, e.w)), wd = vI * (.58 + .14 * n.b);
  c = mix(c, ink, 1. - smoothstep(wd - .8, wd + .8, m));
  o = vec4(afar(c, vW, vW.xy, hz), 1.) * shown(vC.a, vW);
#endif
}`;

const FACE = `
vec3 seenAs(vec3 n) { vec2 q = turnIn(n.xy); return vec3(q.x, n.z * uT.y - q.y * uT.x, q.y * uT.y + n.z * uT.x); }
vec2 folded(vec3 f) {
  f /= abs(f.x) + abs(f.y) + abs(f.z);
  if (f.z < 0.) f.xy = (1. - abs(f.yx)) * vec2(f.x < 0. ? -1. : 1., f.y < 0. ? -1. : 1.);
  return f.xy * .5 + .5;
}
vec2 faceOf(vec3 n) { return folded(seenAs(n)); }`;
export const PEN_FS = HEAD + `
flat in vec4 vC; flat in vec4 vM; flat in float vK;
in vec3 vN; in vec3 vO; in vec3 vW; in float vT;
${CAM}${FACE}
uniform vec2 uPx;
${HAZE}${PAINT}${HID}${FAR}
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
void main() {
  float hz = mistAt(vW, ${MIST}.);
  if (hz >= 1. || under(vW)) discard;
  vec3 n = normalize(vN);
  float g = 1. + .09 * sin(vO.x * 5.3 + vO.y * 4.1 + vO.z * 3.7 + vM.z * 40.) - .24 * dot(n, uL);
  bool drawn = vT > .05 && vT < .15;
  vec3 f = seenAs(n);
  if (drawn) { float a = vM.w * 2.0944 + .5; vec3 u = vec3(cos(a), sin(a), 0.); f = normalize(f + .2 * (u - dot(u, f) / (1. + max(f.z, -.5)) * (f + vec3(0., 0., 1.)))); }
  else if (vM.w > .5) { float a = vM.w * 2.0944; n = normalize(n + mix(.03, .18, clamp(-vT, 0., 1.)) * (cos(a) * vec3(n.z, 0., -n.x) + sin(a) * vec3(0., n.z, -n.y))); }
  o0 = vec4((floor(fract(vM.z) * 253.) + 1.) / 255., drawn ? folded(f) : faceOf(n), vM.y * g / 16.);
  vec3 own = vC.rgb;
  if (vK > .5) {
    float k = vK - .5; own = mix(vec3(mod(k, 256.), mod(floor(k / 256.), 256.), floor(k / 65536.)) / 255., own, smoothstep(.3, .45, facing(n, vW)));
  }
  vec3 c = mix(inkOf(tone(own)), vec3(1.), vM.x * .5);
  o1 = vec4(afar(c, vW, vW.xy, hz), uHid > 0. ? min(vC.a, uHid) : vC.a);
}`;
export const PEN_WALL_FS = HEAD + `${CAM}${FACE}
in vec3 vN; in vec3 vW; in vec3 vO; in vec4 vC;
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
void main() { o0 = vec4(1., faceOf(normalize(vN)), 0.); o1 = vec4(0.); }`;
export const INK_FS = HEAD + `
in vec2 vQ;
uniform sampler2D uWho; uniform sampler2D uInkC;
uniform highp sampler2D uFar;
uniform vec4 uC; uniform vec4 uT; uniform vec2 uPx;
uniform vec2 uNr;
uniform vec4 uAsk;
out vec4 o;
const float WIDER = 2.5;
const vec2 K[16] = vec2[16](vec2(0.8000,0.0000), vec2(0.5657,0.5657), vec2(0.0000,0.8000), vec2(-0.5657,0.5657), vec2(-0.8000,0.0000), vec2(-0.5657,-0.5657), vec2(-0.0000,-0.8000), vec2(0.5657,-0.5657), vec2(0.3880,0.1607), vec2(0.1607,0.3880), vec2(-0.1607,0.3880), vec2(-0.3880,0.1607), vec2(-0.3880,-0.1607), vec2(-0.1607,-0.3880), vec2(0.1607,-0.3880), vec2(0.3880,-0.1607));
ivec2 hi;
ivec2 inside(ivec2 q) { return clamp(q, ivec2(0), hi); }
float far(ivec2 p) { return uT.w / (2. * texelFetch(uFar, p, 0).r - 1. - uT.z); }
vec3 faces(vec4 t) {
  vec3 n = vec3(t.gb * 2. - 1., 0.); n.z = 1. - abs(n.x) - abs(n.y);
  float b = max(-n.z, 0.); n.x += n.x < 0. ? b : -b; n.y += n.y < 0. ? b : -b;
  return normalize(n);
}
vec3 place(ivec2 p, float w) { return vec3(((vec2(p) + .5) * uPx - 1.) * w / uC.xy, -w); }
bool edge(ivec2 a, ivec2 b, vec4 ta, vec4 tb, out float gap) {
  float wa = far(a), wb = far(b);
  bool first = wa <= wb;
  vec3 na = faces(ta), nb = faces(tb), to = place(b, wb) - place(a, wa);
  gap = ta.r > 0. && tb.r > 0. ? max(abs(dot(na, to)), abs(dot(nb, to))) : 1e3;
  if ((ta.a <= 0.) != (tb.a <= 0.) && ta.r > 0. && tb.r > 0.) gap = max(0., abs(dot(ta.a <= 0. ? na : nb, to)) - 1.5 * min(wa, wb) * uPx.y / uC.y);
  float t = max(ta.a, tb.a);
  if (t <= 0. || ((first ? ta.a : tb.a) <= 0. && gap > 3.)) return false;
  if (uAsk.z > .5) {
    float pa = ta.a <= 0. ? 1. : texelFetch(uInkC, a, 0).a, pb = tb.a <= 0. ? 1. : texelFetch(uInkC, b, 0).a;
    if ((gap > 6. ? first ? pa : pb : min(pa, pb)) > .998) return false;
  }
  return gap > .15 || dot(na, nb) < .998;
}
float sureOf(vec4 ta, vec4 tb, float gap, float off) {
  if (ta.a <= 0. || tb.a <= 0.) return (ta.a <= 0.) == (off > 0.) ? 1. - smoothstep(.3, 3., gap) : 1.;
  return max(smoothstep(.15, .6, gap), 1. - smoothstep(.9955, .998, dot(faces(ta), faces(tb))));
}
float walk(vec2 at, vec2 to, float most, inout ivec2 qa, inout ivec2 qb, inout float gap) {
  ivec2 a = inside(ivec2(floor(at)));
  vec4 ta = texelFetch(uWho, a, 0);
  for (float i = 1.; i <= 16.; i++) {
    if (i > most) break;
    ivec2 b = inside(ivec2(floor(at + to * i)));
    vec4 tb = texelFetch(uWho, b, 0);
    float g;
    if (tb.r != ta.r && edge(a, b, ta, tb, g)) { qa = a; qb = b; gap = g; return dot(vec2(a + b) * .5 + .5 - at, to); }
    a = b; ta = tb;
  }
  return 99.;
}
int stairOf(ivec2 q, ivec2 up, int k, float id, bool of) {
  bool a = (texelFetch(uWho, inside(q + up * k), 0).r == id) == of, b = (texelFetch(uWho, inside(q + up * (k + 1)), 0).r == id) == of;
  if (a) return !b ? k : (texelFetch(uWho, inside(q + up * (k + 2)), 0).r == id) != of ? k + 1 : 99;
  return (texelFetch(uWho, inside(q + up * (k - 1)), 0).r == id) == of ? k - 1 : 99;
}
float stairs(ivec2 p, vec2 to, float d0, ivec2 near, out float even) {
  even = 0.;
  bool lies = abs(to.y) >= abs(to.x);
  float c = lies ? abs(to.y) : abs(to.x), id = texelFetch(uWho, near, 0).r;
  int sg = (lies ? to.y : to.x) < 0. ? -1 : 1, at = int(floor(d0 / c));
  ivec2 up = lies ? ivec2(0, sg) : ivec2(sg, 0), on = lies ? ivec2(1, 0) : ivec2(0, 1);
  bool of = texelFetch(uWho, p, 0).r == id;
  int l = stairOf(p, up, at, id, of);
  if (l == 99) l = stairOf(p, up, at - 2, id, of);
  if (l == 99) l = stairOf(p, up, at + 2, id, of);
  if (l == 99) return d0;
  int r = l;
  float sum = float(l) + .5, had = 1., m = 0.;
  for (int i = 1; i < 9; i++) {
    l = stairOf(p - on * i, up, l, id, of); if (l == 99) break;
    r = stairOf(p + on * i, up, r, id, of); if (r == 99) break;
    float e = .5 * float(l + r) + .5, k = (1. + cos(float(i) * .349066)) * (1. - smoothstep(.55, 1.05, abs(e - sum / had)));
    if (k <= 0.) break;
    sum += e * k; had += k; m = float(r - l) / float(2 * i);
    if (i == 8) even = 1. - smoothstep(.35, .8, abs(e - sum / had));
  }
  return abs(sum / had) * inversesqrt(1. + m * m);
}
float evenly(float d, ivec2 p, vec2 to, float d0, ivec2 near) {
  float even, e = stairs(p, to, d0, near, even);
  return mix(d, e, max(1. - smoothstep(1.4, 2.6, d), even));
}
const vec3 LUM = vec3(.3, .59, .11);
vec4 inkAt(ivec2 a, ivec2 b, float gap, float off, out float wide) {
  vec4 ta = texelFetch(uWho, a, 0), tb = texelFetch(uWho, b, 0), ia = texelFetch(uInkC, a, 0), ib = texelFetch(uInkC, b, 0);
  float wa = ta.a, wb = tb.a, sure = sureOf(ta, tb, gap, off);
  if (uAsk.z > .5) { if (ia.a > .998) ia = ib; else if (ib.a > .998) ib = ia; }
  ia.a *= sure; ib.a *= sure;
  if (wa <= 0. || wb <= 0.) { wide = max(wa, wb); return wa > 0. ? ia : ib; }
  float first = smoothstep(-2., 2., off);
  float touch = 1. - smoothstep(1., 9., gap);
  wide = mix(mix(wb, wa, first), .5 * (wa + wb), touch);
  return mix(mix(ib, ia, first), dot(ia.rgb, LUM) < dot(ib.rgb, LUM) ? ia : ib, touch);
}
vec4 nearest(ivec2 p, float me, float R) {
  float w = far(p), w1 = w, id = me, G = R + WIDER;
  for (int i = 0; i < 16; i++) {
    ivec2 q = inside(p + ivec2(round(K[i] * G)));
    float r = texelFetch(uWho, q, 0).r;
    if (r == id || r == me) continue;
    float v = far(q);
    if (v < w) { w1 = w; w = v; id = r; } else w1 = min(w1, v);
  }
  float clear = smoothstep(7., 21., w1 - w);
  if (id == me || clear <= 0.) return vec4(0.);
  vec2 to = vec2(0.);
  for (int i = 0; i < 16; i++) if (texelFetch(uWho, inside(p + ivec2(round(K[i] * G))), 0).r == id) to += K[i];
  if (dot(to, to) < 1e-4) return vec4(0.);
  to = normalize(to);
  vec2 c = vec2(p) + .5;
  ivec2 a0, b0;
  float g0, d0 = walk(c, to, R * .8 + 1.5, a0, b0, g0), wide;
  if (d0 > 98. || texelFetch(uWho, b0, 0).r != id) return vec4(0.);
  float d = evenly(d0, p, to, d0, b0);
  vec4 ink = inkAt(a0, b0, g0, far(b0) - far(a0), wide);
  float h = min(wide * 8., R * .8);
  return vec4(ink.rgb, 1.) * ink.a * clear * (1. - smoothstep(h - .75, h + .75, d));
}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy) - ivec2(0, int(uAsk.x));
  hi = textureSize(uWho, 0) - 1;
  float R = uAsk.y, G = R + WIDER, me = texelFetch(uWho, p, 0).r;
  vec2 to = vec2(0.);
  float other = me; bool three = false;
  for (int i = 0; i < 16; i++) {
    float r = texelFetch(uWho, inside(p + ivec2(round(K[i] * G))), 0).r;
    if (r == me) continue;
    to += K[i] * (i < 8 ? 1. : 4.5);
    if (other == me) other = r; else if (r != other) three = true;
  }
  vec4 top = three ? nearest(p, me, R) : vec4(0.);
  if (other == me) discard;
  float strong = uAsk.w;
  if (strong < 0.) {
    float v = far(p);
    for (int i = 0; i < 16; i++) v = min(v, far(inside(p + ivec2(round(K[i] * G)))));
    strong *= smoothstep(uNr.x, uNr.y, length(place(p, v) + vec3(0., uY.z, uC.z))) - 1.;
    if (strong < .004) discard;
  }
  if (dot(to, to) < .04) to = vec2(0., 1.);
  to = normalize(to);
  vec2 c = vec2(p) + .5, side = vec2(-to.y, to.x);
  float most = R * .8 + 1.5, g, g0, g1, g2, g3, g4, ga;
  ivec2 a, b, x, y, a0, b0, a1, b1, a2, b2, a3, b3, a4, b4;
  bool turned = false;
  float d1 = walk(c - side * 2., to, most, a1, b1, g1), d2 = walk(c + side * 2., to, most, a2, b2, g2), d0 = walk(c, to, most, a0, b0, g0);
  float d3 = walk(c - side, to, most, a3, b3, g3), d4 = walk(c + side, to, most, a4, b4, g4);
  float n = float(d0 < 99.) + float(d1 < 99.) + float(d2 < 99.);
  vec4 dd = vec4(d1, d3, d4, d2), ww = vec4(lessThan(dd, vec4(99.))) * vec4(1., 2., 2., 1.);
  float w5 = dot(ww, vec4(1.)) + (d0 < 99. ? 3. : 0.);
  float d = n > 0. ? (dot(ww, min(dd, vec4(99.))) + (d0 < 99. ? 3. * d0 : 0.)) / w5 + (9. - w5) * .1 : 99.;
  if (d0 < 99.) d = evenly(d, p, to, d0, far(a0) <= far(b0) ? a0 : b0);
  for (float k = 1.; k < 8.; k++) {
    if (d < 1.5) break;
    float e = walk(c, to * cos(k * .785398) + side * sin(k * .785398), min(most, d + .1), x, y, g);
    if (e + .4 < d) { d = e + .2; a = x; b = y; ga = g; turned = true; }
  }
  if (d > 98.) { if (top.a <= 0.) discard; o = top * strong; return; }
  vec4 ink; float wide;
  if (turned) ink = inkAt(a, b, ga, far(b) - far(a), wide);
  else if (n < 2.5) ink = d0 < 99. ? inkAt(a0, b0, g0, far(b0) - far(a0), wide) : d1 < 99. ? inkAt(a1, b1, g1, far(b1) - far(a1), wide) : inkAt(a2, b2, g2, far(b2) - far(a2), wide);
  else {
    float w0, w1, w2, w3, w4, k3 = d3 < 99. ? 2. : 0., k4 = d4 < 99. ? 2. : 0.;
    ink = 2. * inkAt(a0, b0, g0, far(b0) - far(a0), w0) + inkAt(a1, b1, g1, far(b1) - far(a1), w1) + inkAt(a2, b2, g2, far(b2) - far(a2), w2);
    wide = 2. * w0 + w1 + w2;
    if (k3 > 0.) { ink += k3 * inkAt(a3, b3, g3, far(b3) - far(a3), w3); wide += k3 * w3; }
    if (k4 > 0.) { ink += k4 * inkAt(a4, b4, g4, far(b4) - far(a4), w4); wide += k4 * w4; }
    ink /= 4. + k3 + k4; wide /= 4. + k3 + k4;
  }
  float h = min(wide * 8., R * .8);
  o = vec4(ink.rgb, 1.) * ink.a * (1. - smoothstep(h - .75, h + .75, d));
  o = (o * (1. - top.a) + top) * strong;
}`;

export const GLOW_VS = HEAD + `
${CAM}
uniform vec4 uAt; uniform float uHow;
out vec2 vQ;
void main() {
  vQ = vec2(gl_VertexID == 1 || gl_VertexID == 2 || gl_VertexID == 4 ? 1. : -1., gl_VertexID >= 2 && gl_VertexID != 3 ? 1. : -1.);
  vec3 w = uAt.xyz + uAt.w * (vec3(turnOut(vec2(vQ.x, -uT.x * vQ.y)), uT.y * vQ.y));
  vec4 c = proj(w), f = proj(w + uHow * uAt.w * vec3(turnOut(vec2(0., uT.y)), uT.x));
  c.z = f.z / f.w * c.w;
  gl_Position = c;
}`;
export const GLOW_FS = HEAD + `
in vec2 vQ;
uniform vec4 uAt; uniform vec4 uFill; uniform vec4 uEdge; uniform float uHow; uniform vec3 uL; uniform vec4 uT;
${HAZE}
out vec4 o;
void main() {
  float d = length(vQ), aa = max(fwidth(d), 1e-4);
  if (d >= 1.) discard;
  float line = smoothstep(uEdge.a - aa, uEdge.a, d);
  vec3 c = uFill.rgb;
  if (uHow > .5) {
    vec2 l = turnIn(uL.xy), to = normalize(vec2(l.x, uL.z * uT.y - l.y * uT.x));
    float g = dot(vQ / max(d, .01), to), wd = .055 * smoothstep(.55, .95, g);
    c = mix(c, uEdge.rgb, max(line * .5, (1. - smoothstep(wd - aa, wd + aa, abs(d - .78))) * step(.55, g)));
  } else c = mix(c, uEdge.rgb, line * .6);
  float hz = max(hazeAt(uAt.xy), brim(uAt.xy, ${BRIM_GROUND}, 1.));
  o = vec4(inAir(c, uAt.xy, hz), 1.) * uFill.a * (1. - smoothstep(.3, 1., hz)) * (1. - smoothstep(1. - aa, 1., d));
}`;

export const RING_VS = HEAD + `
${CAM}
uniform vec4 uOv; uniform vec4 uAt; uniform vec2 uLean;
out vec2 vQ;
void main() {
  vec2 q = vec2(gl_VertexID == 1 || gl_VertexID == 2 || gl_VertexID == 4 ? 1. : -1., gl_VertexID >= 2 && gl_VertexID != 3 ? 1. : -1.), away = normalize(uAt.xy - uOv.xy);
  vQ = q * 1.5;
  gl_Position = nearer(proj(uAt.xyz + uAt.w * vec3(vec2(-away.y, away.x) * vQ.x + away * vQ.y * uLean.y, (vQ.y + 1.5) * uLean.x)), 3.);
}`;
export const RING_FS = HEAD + `
in vec2 vQ;
uniform vec4 uFill; uniform vec4 uEdge; uniform vec2 uPx;
out vec4 o;
void main() {
  float d = length(vQ); vec2 n = vQ / max(d, 1e-5); float way = (d - 1.) / max(length(vec2(dot(n, dFdx(vQ)), dot(n, dFdy(vQ)))), 1e-5), a = abs(way);
  float rim = 1. - smoothstep(uPx.x + uPx.y - .5, uPx.x + uPx.y + .5, a), line = 1. - smoothstep(uPx.x - .5, uPx.x + .5, a), in1 = (1. - smoothstep(-.5, .5, way)) * uEdge.a;
  float all = max(rim, in1);
  if (all < .004) discard;
  o = vec4(mix(uEdge.rgb, uFill.rgb, rim > in1 ? line : 1.), 1.) * all * uFill.a;
}`;

const LIVELY = `
uniform vec3 uLive[3];
vec4 lively(vec4 c) { return c.r < 0. ? vec4(mix(uLive[2], c.r < -1.5 ? uLive[1] : uLive[0], c.g), c.a) : c; }`;

export const WALL_VS = (pass: 'SOLID' | 'SHADOW'): string => HEAD + `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aC;
${CAM}${HAZE}
uniform vec2 uAt;
uniform vec3 uFall;${LIVELY}
out vec3 vN; out vec3 vW; out vec3 vO; out vec4 vC;
void main() {
  vec3 w = vec3(aP.xy - uAt, aP.z);
  vO = aP; vN = aN; vC = lively(aC);
  ${pass === 'SHADOW' ? 'w = vec3(w.xy + w.z * uFall.xy, uFall.z);' : ''}
  vW = w;
  vec4 c = proj(w);
  ${GONE}
  gl_Position = c;
}`;

export const WALL_FS = (pass: 'SOLID' | 'SHADOW'): string => HEAD + `
in vec3 vN; in vec3 vW; in vec3 vO; in vec4 vC;
${CAM}
uniform vec2 uPx;
${HAZE}${PAINT}${pass === 'SOLID' ? FAR : ''}
${pass === 'SHADOW' ? '' : `
uniform float uDkC;
float roofDark(vec2 p) {
  float d = darkOf(p);
  for (int i = 0; i < 8; i++) { float a = float(i) * .7853982; vec2 e = vec2(cos(a), sin(a)); d = max(d, darkOf(p + uDkC * e / max(abs(e.x), abs(e.y)))); }
  return d;
}`}
uniform float uOver;
uniform vec2 uNr;
out vec4 o;
void main() {
  float hz = ${pass === 'SHADOW' ? 'hazeAt(vW.xy)' : `mistAt(vW, ${MIST}.)`};
  ${pass === 'SHADOW' ? 'if (hz >= 1. || under(vW)) discard; o = vec4((1. - hz) * (1. - darkOf(vW.xy)));' : `
  if (under(vW)) discard;
  vec2 uv = vN.z > .5 ? vO.xy : (abs(vN.y) > .5 ? vec2(vO.x, vO.z * 2.) : vec2(vO.y, vO.z * 2.));
  vec4 n = texture(uN, uv / 300.);
  vec3 c = vC.rgb * uEnv.xyz + uEnv.w${look('walls', ' * vec3(1.50, 1.46, 1.34)')};
  c *= min(1., .92 / max(max(c.r, c.g), c.b));
${look('walls', `  if (vN.z < .5) {
    float up = clamp(vO.z / ${WALL_H.toFixed(1)} + (n.g - .5) * .22 + (n.b - .5) * .08, 0., 1.);
    c *= (dot(vN, uL) > 0. ? vec3(.69, .68, .70) : vec3(.52, .52, .57)) * mix(.76, 1.13, up * (1.6 - .6 * up));
  } else c *= vec3(1.015, 1.005, .98) * (.965 + .07 * n.r);
`, `  c *= (.98 + .04 * smoothstep(.25, .75, n.r));
  if (vN.z < .5) c *= dot(vN, uL) > 0. ? vec3(.68, .68, .72) : vec3(.52, .52, .56);
`)}  ${look('walls', 'if (vN.z >= .5 && uDkA.w > 0.)', 'else if (uDkA.w > 0.)')} c = mix(c, vec3(.03), 1. - (1. - roofDark(vW.xy)) / max(1. - darkOf(vW.xy), 1e-3));
  o = vec4(afar(c, vW, vW.xy + vN.xy * 30., hz), 1.) * vC.a * (1. - (uOver > 0. ? uOver * (1. - smoothstep(uNr.x, uNr.y, length(vW.xy))) : 0.));`}
}`;

export const LINE_VS = HEAD + `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aD; layout(location=2) in vec3 aS;
layout(location=3) in vec4 aC;
${CAM}${HAZE}
uniform vec2 uAt; uniform vec2 uPx; uniform vec3 uW;
uniform float uCore;
${LIVELY}
out vec2 vG; out vec3 vW; out float vS; out float vHalf; out vec4 vC;
void main() {
  float on = gl_VertexID == 1 || gl_VertexID == 2 || gl_VertexID == 4 ? 1. : 0., side = gl_VertexID >= 2 && gl_VertexID != 3 ? 1. : -1.;
  vec3 w = vec3(aP.xy - uAt, aP.z) + aD * aS.x * on;
  vec4 a = proj(w), b = proj(w + aD);
  vec2 d = (b.xy * a.w - a.xy * b.w) / uPx;
  float l = length(d); d = l > 1e-5 ? d / l : vec2(1., 0.);
  float k = uC.z / max(a.w, 1.);
  float own = aS.z, g = (aS.y + aS.x * on) * .035 + own * 9.;
  float wd = clamp(uW.x * k, uW.y, uW.z) * 1.3 * (1. + .13 * sin(g * .8) * sin(g * .37 + 1.3));
  if (aS.z < 0.) wd *= .72;
  vC = lively(aC);
  float off = sin(g * .7 + own * 3.) * min(k, 1.2) * .3;
  float h = wd * .5 + 1.;
  a.xy += vec2(-d.y, d.x) * (side * h + off) * uPx * a.w;
  a = nearer(a, uCore > 0. ? -3. : 4.);
  if (hazeWay(w.xy) >= 1. + 135. * uHz.x * uHz.w) a.z = 1.5 * a.w;
  vG = (w.xy + uAt) * .06; vW = w; vS = side * h; vHalf = wd * .5;
  gl_Position = a;
}`;
export const LINE_FS = HEAD + `
in vec2 vG; in vec3 vW; in float vS; in float vHalf; in vec4 vC;
${CAM}
uniform vec2 uPx; uniform float uCore;
${HAZE}${PAINT}${FAR}
out vec4 o;
void main() {
  if (under(vW)) discard;
  float gr = texture(uN, vG + vW.z * .05).r - .5;
  float a = clamp(vHalf + min(.22 * vHalf, .7) * gr + .5 - abs(vS), 0., 1.) * vC.a;
  if (uCore > 0. && a < mix(uCore, .97, smoothstep(.8, 1.5, vHalf))) discard;
  o = vec4(afar((vC.rgb * uEnv.xyz + uEnv.w) * vec3(.33, .33, .37), vW, vW.xy, mistAt(vW, ${MIST}.)), 1.) * a;
}`;

export const BLUR_FS = HEAD + `
in vec2 vQ; uniform sampler2D uM; uniform vec2 uStep; out vec4 o;
void main() {
  vec2 q = vQ * .5 + .5;
  o = texture(uM, q) * .2270270 + (texture(uM, q + uStep * 1.3846154) + texture(uM, q - uStep * 1.3846154)) * .3162162
    + (texture(uM, q + uStep * 3.2307692) + texture(uM, q - uStep * 3.2307692)) * .0702703;
}`;
export const LESS_FS = HEAD + `
in vec2 vQ; uniform sampler2D uM; uniform vec2 uStep; out vec4 o;
void main() {
  vec2 q = vQ * .5 + .5;
  o = .25 * (texture(uM, q + uStep) + texture(uM, q - uStep) + texture(uM, q + vec2(uStep.x, -uStep.y)) + texture(uM, q + vec2(-uStep.x, uStep.y)));
}`;
export const SHADE_FS = HEAD + `
in vec2 vQ; uniform sampler2D uM; uniform sampler2D uWide; uniform vec4 uDark; out vec4 o;
void main() {
  vec2 q = vQ * .5 + .5;
  float m = texture(uM, q).r, w = texture(uWide, q).r;
  m = 1. - (1. - m) * (1. - ${look('ground', '.42', '.3')} * w);
  if (m < .002) discard;
  o = vec4(uDark.rgb * m, 1. - m * (1. - uDark.a));
}`;

export const GROUND_VS = HEAD + `
out vec2 vQ;
void main() { vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); vQ = p; gl_Position = vec4(p, 0., 1.); }`;
export const AREAS = 32;
export const GROUND_FS = HEAD + `
in vec2 vQ;
${HAZE}
uniform vec4 uC; uniform vec4 uT;
uniform sampler2D uN;
${SKY}
uniform vec3 uFloor; uniform vec3 uOut; uniform vec4 uGrid;
uniform vec4 uArea[${AREAS}]; uniform int uAreas;
uniform float uSlant;
out vec4 o;
void main() {
  float u = vQ.x / uC.x, v = vQ.y / uC.y;
  vec3 d = vec3(u, -uT.y - v * uT.x, -uT.x + v * uT.y);
  float oy = uC.z * uT.y - uY.z * uT.x, oz = uC.z * uT.x + uY.z * uT.y;
  float a = dot(d.xy, d.xy) * uC.w, b = d.z + 2. * oy * d.y * uC.w, c = oz + oy * oy * uC.w;
  float q = b * b - 4. * a * c;
  float t = q > 0. && b < 0. ? 2. * c / (-b + sqrt(q)) : -1.;
  if (a < 1e-9) t = b < 0. ? -c / b : -1.;
  float out1 = t > 0. && a > 1e-9 ? (-b + sqrt(max(q, 0.))) / (2. * a) : 0.;
  gl_FragDepth = out1 > 0. ? clamp(.5 + .5 * (uT.z + uT.w / out1), 0., 1.) : 1.;
  vec2 p = turnOut(vec2(d.x * t, oy + d.y * t));
  vec2 w = p + uCam;
  float px = max(length(dFdx(p)), length(dFdy(p)));
  vec4 n = textureLod(uN, w * .00125, 0.), n2 = textureLod(uN, w * .0055 + .37, 0.);
  if (t > 0.) {
    float hz = max(hazeAt(p), brim(p, ${BRIM_GROUND}, 1.));
    float in1 = 0., edge = 1e9;
    for (int i = 0; i < uAreas; i++) {
      vec2 e = min(p - uArea[i].xy, uArea[i].zw - p);
      float m = min(e.x, e.y);
      in1 = max(in1, smoothstep(-px, px, m));
      edge = min(edge, abs(m));
    }
    vec3 g = mix(uOut, uFloor, in1);
${look('ground', `    float grain = textureLod(uN, w * .0125, log2(max(px * 3.2, 1.))).b - .5;
    g *= 1. + ((n.r - .5) * .085 + (n2.g - .5) * .022 + grain * .055) * uSlant;
`, `    g *= 1. + .05 * (smoothstep(.3, .7, n.r) - .5) * uSlant;   // large and quiet, with no border
`)}    vec2 gw = w + (n2.rb - .5) * .7;
    vec2 gd = abs(fract(gw / 30. + .5) - .5) * 30.;
    float gl = min(gd.x, gd.y);
    float gwid = px * .7;
    float fade = clamp(1.6 - px * .16, 0., 1.) * mix(.3, .8, smoothstep(.34, .62, .5 * (n2.g + n.b)));
    g = mix(g, uGrid.rgb, uGrid.a * fade * (1. - smoothstep(gwid, gwid + px, gl)));
    if (edge < 1e8) g = mix(g, g * .55, 1. - smoothstep(1.9, 1.9 + px, edge));
    o = vec4(inAir(g, p, hz), 1.);
    return;
  }
  float over = overOf(d, oy, a, b, c);
  o = vec4(skyOf(d, over, fwidth(over) + .006), 1.);
}`;

export const DECAL_VS = HEAD + `
layout(location=0) in vec2 aQ;
layout(location=1) in vec4 i0;
layout(location=2) in vec4 i1;
layout(location=3) in vec4 i2;
${CAM}
out vec2 vL; out vec2 vP; out vec3 vS; flat out vec4 vA; flat out vec4 vB; flat out vec4 vC;
void main() {
  vec2 hq = i0.zw / 10.;
  float sag = i1.z == 0. ? min(60., 1.15 * dot(hq, hq) * uC.w * uT.y / max(uT.x, .05)) : 0.;
  vec2 h = i0.zw + (i1.x == 0. ? 2. + sag : i1.x == 3. ? i1.y + 2. + sag : 0.);
  vL = aQ * h;
  vec2 p = i0.xy + vL;
  vP = p; vA = i0; vB = i1; vC = i2;
  vec4 c = proj(vec3(p, i1.z));
  if (i1.z > 0.) c = nearer(c, 4.);
  vS = c.xyw;
  gl_Position = c;
}`;
const PAINTED = `
uniform vec4 uEnv;
vec3 painted(vec3 c) { float s = max(min(c.r, c.g) - c.b - abs(c.r - c.g), 0.); return c * (1. + min(uEnv.w * 7. * s, .34)); }`;
export const DECAL_FS = HEAD + `
in vec2 vL; in vec2 vP; in vec3 vS; flat in vec4 vA; flat in vec4 vB; flat in vec4 vC;
${HAZE}${PAINTED}
uniform sampler2D uN; uniform vec2 uCam; uniform vec4 uC; uniform vec4 uT;
out vec4 o;
void main() {
  vec2 P = vP, L = vL;
  if (vB.z == 0.) {
    vec2 q = vS.xy / vS.z / uC.xy;
    vec3 d = vec3(q.x, -uT.y - q.y * uT.x, -uT.x + q.y * uT.y);
    float oy = uC.z * uT.y - uY.z * uT.x, a = dot(d.xy, d.xy) * uC.w, b = d.z + 2. * oy * d.y * uC.w, c = uC.z * uT.x + uY.z * uT.y + oy * oy * uC.w, z = b * b - 4. * a * c;
    if (z > 0. && b < 0.) { float t = a < 1e-9 ? -c / b : 2. * c / (-b + sqrt(z)); P = turnOut(vec2(d.x * t, oy + d.y * t)); L = P - vA.xy; }
  }
  vec2 sh = vB.w > 0. ? (texture(uN, (P + uCam) * .0027).rg - .5) * 2.5 * vB.w : vec2(0.);
  float wob = sh.x;
  float d;
  if (vB.x == 0. || vB.x == 3.) { vec2 e = vA.zw - abs(L + sh); d = min(e.x, e.y); if (vB.x == 3.) d = vB.y - abs(d); }
  else { float r = length(L / vA.zw), k = min(vA.z, vA.w); d = (1. - r) * k + wob; if (vB.x == 2.) d = min(d, (r - vB.y) * k - wob); }
  float f = max(fwidth(d), 1e-4);
  float half1 = vB.x > 0. ? .5 : vC.a > .999 ? 1. : (1. - sqrt(1. - vC.a)) / max(vC.a, 1e-3);
  float a = clamp(d / f + half1, 0., 1.) * vC.a;
  if (a <= 0.) discard;
  float hz = max(hazeAt(P), brim(P, .7, 1.));
  if (hz >= 1.) discard;
  o = vec4(inAir(painted(vC.rgb), P, hz), 1.) * a;
}`;

export const FLAT_VS = HEAD + `
layout(location=0) in vec2 aP;
${CAM}
uniform vec2 uAt;
out vec2 vP;
void main() { vP = aP - uAt; gl_Position = proj(vec3(vP, 0.)); }`;
export const FLAT_FS = HEAD + `
in vec2 vP; uniform vec4 uCol;
${HAZE}${PAINTED}
out vec4 o;
void main() {
  float hz = max(hazeAt(vP), brim(vP, .7, 1.));
  if (hz >= 1. || under(vec3(vP, 0.))) discard;
  o = vec4(inAir(painted(uCol.rgb), vP, hz), 1.) * uCol.a;
}`;

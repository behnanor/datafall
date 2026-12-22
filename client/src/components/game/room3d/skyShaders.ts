// GLSL for the sky around the WebGL room. Positions are percentages of the play area, like in the HTML sky, and
// follow the same camera zoom and pan. Everything is drawn at the far end of the depth range, so the room covers it.

const skyCommon = /* glsl */ `
precision highp float;
uniform float uTime;
uniform vec2 uView;     // play area in CSS pixels
uniform vec3 uCamera;   // zoom, pan x, pan y
float hash1(float n) { return fract(sin(n * 91.3458) * 47453.5453); }
float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec4 skyPosition(vec2 px) {
  vec2 p = (px * uCamera.x + uCamera.yz) / (uView * 0.5);
  return vec4(p.x, -p.y, 0.99999, 1.0);
}
vec2 percent(vec2 p) { return (p / 100.0 - 0.5) * uView; }
mat2 turn(float a) { float c = cos(a); float s = sin(a); return mat2(c, s, -s, c); }
`;

// pow(x, 2.0) is undefined for a negative x.
const sq = 'float sq(float x) { return x * x; }';

const noise = /* glsl */ `
float noise3(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float n = dot(i, vec3(1.0, 57.0, 113.0));
  return mix(
    mix(mix(hash1(n), hash1(n + 1.0), f.x), mix(hash1(n + 57.0), hash1(n + 58.0), f.x), f.y),
    mix(mix(hash1(n + 113.0), hash1(n + 114.0), f.x), mix(hash1(n + 170.0), hash1(n + 171.0), f.x), f.y), f.z);
}
float fbm3(vec3 p) {
  float a = 0.5;
  float s = 0.0;
  for (int i = 0; i < 4; i++) { s += a * noise3(p); p = p * 2.07 + 3.1; a *= 0.5; }
  return s;
}
`;

// ---------------------------------------------------------------- background colour, haze and grading
export const backdropVert = /* glsl */ `
out vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.999995, 1.0);
}`;

export const backdropFrag = /* glsl */ `
precision highp float;
uniform vec3 uBackground;
uniform sampler2D uHaze;
uniform float uHazeGain;
uniform vec4 uGrade;   // tint, multiply, edge shade, top haze
in vec2 vUv;
out vec4 outColor;
void main() {
  vec3 c = mix(uBackground, vec3(0.008, 0.024, 0.090), uGrade.x);
  c += texture(uHaze, vUv).rgb * uHazeGain;
  c *= 1.0 - uGrade.y * mix(1.0, 0.35, vUv.y);
  float d = length((vUv - 0.5) * 2.0) / 1.414;
  c *= 1.0 - uGrade.z * smoothstep(0.4, 1.0, d);
  c += vec3(0.22, 0.74, 0.97) * uGrade.w * (1.0 - smoothstep(0.0, 0.58, length((vUv - vec2(0.5, 0.74)) * vec2(1.4, 1.0))));
  outColor = vec4(c, 1.0);
}`;

// ---------------------------------------------------------------- stars
export const starVert = /* glsl */ `
${skyCommon}
in vec4 aStar;        // x%, y%, size, opacity
in vec4 aStarColor;   // rgb, twinkle speed (0 = steady)
uniform float uPixelRatio;
out vec3 vColor;
void main() {
  float twinkle = aStarColor.a > 0.0 ? 0.72 + 0.28 * sin(uTime * aStarColor.a + aStar.x * 7.0 + aStar.y) : 1.0;
  vColor = aStarColor.rgb * aStar.w * twinkle;
  gl_Position = skyPosition(percent(aStar.xy));
  gl_PointSize = max(aStar.z * uCamera.x * uPixelRatio * 4.0, 3.0);
}`;

export const starFrag = /* glsl */ `
precision highp float;
in vec3 vColor;
out vec4 outColor;
void main() {
  vec2 q = abs(gl_PointCoord - 0.5) * 2.0;
  float d = length(q);
  float core = smoothstep(0.42, 0.12, d);
  float rays = max(0.0, 1.0 - q.x * 9.0) * (1.0 - q.y) + max(0.0, 1.0 - q.y * 9.0) * (1.0 - q.x);
  outColor = vec4(vColor * (core * 1.25 + rays * 0.35), 0.0);
}`;

// ---------------------------------------------------------------- small planets
export const planetVert = /* glsl */ `
${skyCommon}
in vec4 aPlace;    // x%, y%, diameter in px, bob period
in vec4 aKind;     // 0 gas, 1 rocky, 2 ice, 3 ringed; seed
in vec3 aLight;
in vec3 aDark;
uniform float uMotion;
out vec2 vP;
flat out vec4 vKind;
flat out vec3 vLight;
flat out vec3 vDark;
void main() {
  vP = position.xy * 4.0;                    // the planet itself has radius 1
  vKind = aKind;
  vLight = aLight;
  vDark = aDark;
  float r = aPlace.z * 0.5;
  vec2 px = percent(aPlace.xy) + vec2(r) + vec2(0.0, 3.0 * sin(uTime * 6.28318 / aPlace.w + aKind.y * 6.0)) * uMotion;
  gl_Position = skyPosition(px + vec2(vP.x, -vP.y) * r);
}`;

export const planetFrag = /* glsl */ `
precision highp float;
uniform float uTime;
float hash1(float n) { return fract(sin(n * 91.3458) * 47453.5453); }
${noise}
in vec2 vP;
flat in vec4 vKind;
flat in vec3 vLight;
flat in vec3 vDark;
out vec4 outColor;
void main() {
  vec3 sun = normalize(vec3(-0.55, 0.55, 0.62));
  float d = length(vP);
  float aa = fwidth(d);
  float disc = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, d);
  vec3 n = vec3(vP, sqrt(max(1.0 - d * d, 0.0)));
  float a = uTime * 0.12 + vKind.y * 20.0;
  vec3 q = vec3(n.x * cos(a) + n.z * sin(a), n.y, n.z * cos(a) - n.x * sin(a));
  float t;
  if (vKind.x < 0.5 || vKind.x > 2.5) t = 0.5 + 0.5 * sin(q.y * 9.0 + 2.4 * fbm3(q * 2.2 + vKind.y * 9.0));
  else if (vKind.x < 1.5) t = smoothstep(0.3, 0.62, fbm3(q * 3.2 + vKind.y * 9.0));
  else t = 0.55 + 0.45 * smoothstep(0.42, 0.5, abs(q.y) + 0.25 * fbm3(q * 4.0));
  vec3 c = mix(vDark, vLight, 0.25 + 0.65 * t);
  float lit = 0.10 + 1.05 * max(dot(n, sun), 0.0);
  c = c * lit + vLight * pow(1.0 - n.z, 3.0) * 0.55 * smoothstep(-0.4, 0.6, dot(n, sun));
  float alpha = disc;
  c *= disc;
  c += vLight * 0.20 * exp(-max(d - 1.0, 0.0) * 5.0) * (1.0 - disc);
  if (vKind.x > 2.5) {
    vec2 r = mat2(0.94, 0.34, -0.34, 0.94) * vP;
    float e = length(r * vec2(1.0, 3.6));
    float ring = smoothstep(1.25, 1.32, e) * (1.0 - smoothstep(1.78, 1.86, e)) * (0.55 + 0.45 * sin(e * 26.0));
    ring *= r.y > 0.0 ? 1.0 - disc : 1.0;
    c = mix(c, vLight * 0.85, ring * 0.75);
    alpha = max(alpha, ring * 0.75);
  }
  outColor = vec4(c * 0.9, alpha * 0.9);
}`;

// ---------------------------------------------------------------- satellites, crystals, comets, whales...
export const spriteVert = /* glsl */ `
${skyCommon}
in vec4 aPlace;    // x%, y%, size, opacity
in vec4 aMove;     // drift x, drift y, duration, delay
in vec4 aLook;     // atlas cell, rotation, motion (0 idle, 1 float, 2 drift, 3 sweep), pulse
in vec3 aAccent;
in vec3 aSecondary;
uniform float uMotion;
uniform float uCells;
out vec2 vUv;
out vec2 vQ;
flat out vec3 vAccent;
flat out vec3 vSecondary;
flat out float vAlpha;
void main() {
  float phase = (uTime + aMove.w * 3.0) / aMove.z;
  float motion = aLook.z * uMotion;
  vec2 offset = vec2(0.0);
  float angle = aLook.y;
  float alpha = aPlace.w;
  float scale = 1.0;
  if (aLook.z > 2.5) {
    // Comets cross the whole sky, slower than the drawn ones jumped.
    float t = fract(phase);
    offset = vec2(aMove.x / 100.0 * uView.x, aMove.y) * t;
    angle = aMove.x > 0.0 ? 0.0 : 3.14159;
    alpha *= smoothstep(0.0, 0.1, t) * (1.0 - smoothstep(0.9, 1.0, t)) * uMotion;
  } else if (motion > 0.5) {
    float s = sin(phase * 6.28318);
    offset = vec2(aMove.x * s, -aMove.y * sin(phase * 6.28318 * 0.5 + 1.0));
    angle += 0.17 * s;
    alpha *= 0.86 + 0.14 * cos(phase * 6.28318);
    scale = 1.0 + aLook.w * 0.12 * s;
  }
  float half_ = aPlace.z * 0.5;
  vec2 q = position.xy * 2.0;               // -1..1, the drawing fills the middle half
  vQ = q;
  vec2 cell = q * 0.5 + 0.5;
  vUv = vec2((aLook.x + cell.x) / uCells, cell.y);
  vAccent = aAccent;
  vSecondary = aSecondary;
  vAlpha = alpha;
  vec2 px = percent(aPlace.xy) + vec2(half_) + offset + turn(angle) * vec2(q.x, -q.y) * aPlace.z * scale;
  gl_Position = skyPosition(px);
}`;

export const spriteFrag = /* glsl */ `
precision highp float;
uniform sampler2D uAtlas;   // r = outline, g = filled detail, b = dark body
in vec2 vUv;
in vec2 vQ;
flat in vec3 vAccent;
flat in vec3 vSecondary;
flat in float vAlpha;
out vec4 outColor;
void main() {
  vec3 m = texture(uAtlas, vUv).rgb;
  vec3 body = vec3(0.020, 0.030, 0.060) + vSecondary * 0.12 * (0.6 + 0.4 * vQ.y);
  vec3 c = body * m.b;
  c = mix(c, vSecondary * 0.95, m.g * 0.8);
  c = mix(c, vAccent * 1.05, m.r);
  float a = max(m.b * 0.9, max(m.r, m.g * 0.8));
  outColor = vec4(c, a) * vAlpha;
}`;

// ---------------------------------------------------------------- passing ships
export const shipVert = /* glsl */ `
${skyCommon}
in vec4 aPath;     // start x%, y%, end x%, y%
in vec4 aFlight;   // start time, duration, size, atlas cell
uniform float uCells;
out vec2 vUv;
out vec2 vQ;
flat out float vAlpha;
flat out float vCell;
void main() {
  float t = (uTime - aFlight.x) / max(aFlight.y, 0.01);
  vec2 from = percent(aPath.xy);
  vec2 to = percent(aPath.zw);
  float dir = to.x >= from.x ? 1.0 : -1.0;
  vec2 q = position.xy * 2.0;
  vQ = q;
  vCell = aFlight.w;
  vAlpha = t < 0.0 || t > 1.0 ? 0.0 : smoothstep(0.0, 0.05, t) * (1.0 - smoothstep(0.95, 1.0, t));
  vUv = vec2(q.x * 0.5 + 0.5, (aFlight.w + 1.0 - (q.y * 0.5 + 0.5)) / uCells);
  float slope = atan((to.y - from.y) * dir, abs(to.x - from.x) + 1.0) * 0.6;
  float a = aFlight.w == 4.0 ? uTime * 1.1 * dir : slope * dir + 0.05 * sin(uTime * 1.3);
  vec2 local = turn(a) * vec2(q.x * dir, -q.y * 0.5) * aFlight.z * 2.2;
  gl_Position = skyPosition(mix(from, to, t) + local);
  if (vAlpha <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;

export const shipFrag = /* glsl */ `
precision highp float;
${sq}
uniform float uTime;
uniform float uCells;
uniform sampler2D uAtlas;
in vec2 vUv;
in vec2 vQ;
flat in float vAlpha;
flat in float vCell;
out vec4 outColor;
void main() {
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
  vec4 s = texture(uAtlas, uv);
  // The atlas marks lights and engines with colours above the hull's brightness: let those glow.
  float peak = max(s.r, max(s.g, s.b));
  vec3 c = s.rgb * (1.0 + 1.6 * smoothstep(0.62, 0.95, peak));
  float a = s.a;
  if (vCell != 0.0 && vCell != 4.0) {
    // Engine trail behind the hull
    float along = clamp((-0.42 - vQ.x) / 0.58, 0.0, 1.0);
    float flame = step(vQ.x, -0.42) * pow(1.0 - along, 1.8) * exp(-sq(vQ.y * (5.0 + 9.0 * along)));
    flame *= 0.85 + 0.15 * sin(uTime * 34.0 + vQ.x * 20.0);
    c += mix(vec3(1.0, 0.45, 0.12), vec3(0.35, 0.75, 1.0), step(2.5, vCell)) * flame * 1.5;
  }
  outColor = vec4(c, a) * vAlpha;
}`;

// ---------------------------------------------------------------- big planet of a room theme
export const orbitalVert = /* glsl */ `
${skyCommon}
uniform vec4 uPlace;   // left%, top%, radius px, scale
uniform vec2 uBox;     // size of the old drawing in px, the position is its top left corner
out vec2 vP;
void main() {
  vP = position.xy * 4.4;
  vec2 px = percent(uPlace.xy) + uBox * 0.5 * uPlace.w;
  gl_Position = skyPosition(px + vec2(vP.x, -vP.y) * uPlace.z * uPlace.w);
}`;

export const orbitalFrag = /* glsl */ `
precision highp float;
${sq}
uniform float uTime;
uniform int uType;     // 0 ice, 1 lava, 2 gas giant, 3 black hole, 4 binary star, 5 nebula, 6 battle station
uniform vec3 uPrimary;
uniform vec3 uSecondary;
uniform vec3 uAccent;
uniform vec3 uRing;
uniform float uRings;
uniform float uGain;
in vec2 vP;
out vec4 outColor;
float hash1(float n) { return fract(sin(n * 91.3458) * 47453.5453); }
float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
${noise}
const vec3 SUN = vec3(-0.53, 0.53, 0.66);

vec3 spin(vec3 n, float speed) {
  float a = uTime * speed;
  return vec3(n.x * cos(a) + n.z * sin(a), n.y, n.z * cos(a) - n.x * sin(a));
}

vec4 star(vec2 p, float r, vec3 color) {
  float d = length(p) / r;
  float disc = 1.0 - smoothstep(0.97, 1.03, d);
  vec3 n = vec3(p / r, sqrt(max(1.0 - d * d, 0.0)));
  float f = fbm3(vec3(n.xy * 3.0, n.z * 2.0 + uTime * 0.25));
  vec3 c = mix(color, vec3(1.0), 0.25 + 0.55 * f) * (0.75 + 0.55 * n.z);
  float corona = exp(-max(d - 1.0, 0.0) * 3.2) * (0.75 + 0.35 * noise3(vec3(normalize(p + 1e-4) * 3.0, uTime * 0.5)));
  return vec4(c * disc + color * corona * 0.55 * (1.0 - disc), disc);
}

void main() {
  float d = length(vP);
  float aa = fwidth(d);
  float disc = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, d);
  vec3 n = vec3(vP, sqrt(max(1.0 - d * d, 0.0)));
  float sun = max(dot(n, SUN), 0.0);
  vec3 c = vec3(0.0);
  float alpha = disc;
  float fade = 1.0 - smoothstep(1.9, 2.2, max(abs(vP.x), abs(vP.y)));

  if (uType == 3) {
    // Black hole: shadow, photon ring and a tilted glowing disc that bends over the top
    float shadow = 1.0 - smoothstep(0.40, 0.43, d);
    vec2 q = mat2(0.96, 0.28, -0.28, 0.96) * vP;
    float e = length(q * vec2(1.0, 3.6));
    float swirl = atan(q.y * 3.6, q.x);
    float bands = 0.45 + 0.55 * noise3(vec3(e * 7.0, cos(swirl - uTime * 0.7 + e * 2.0) * 1.6, sin(swirl - uTime * 0.7 + e * 2.0) * 1.6));
    float disk = smoothstep(0.55, 0.78, e) * exp(-max(e - 0.78, 0.0) * 1.9) * bands;
    disk *= 1.0 + 0.75 * sin(swirl + 2.6);
    float arc = exp(-sq((d - 0.56) * 11.0)) * (0.55 + 0.45 * smoothstep(-0.2, 0.5, vP.y));
    float ring = exp(-sq((d - 0.445) * 42.0));
    float front = q.y < 0.0 ? 1.0 : 1.0 - shadow;
    vec3 hot = mix(uAccent, vec3(1.0), 0.35 * exp(-max(e - 0.75, 0.0) * 3.0));
    c = mix(uPrimary, hot, exp(-max(e - 0.7, 0.0) * 1.8)) * disk * 1.5 * front;
    c += (uAccent * arc * 0.9 + vec3(1.0) * ring * 0.8) * (1.0 - shadow * 0.9);
    c += uPrimary * 0.18 * exp(-d * 1.5) * (1.0 - shadow);
    alpha = max(shadow, clamp(disk * front, 0.0, 0.7));
  } else if (uType == 4) {
    float a = uTime * 0.21;
    vec2 o = vec2(cos(a), sin(a) * 0.42);
    float depth = sin(a);
    vec4 s1 = star(vP + o * 0.62, 0.50, uPrimary);
    vec4 s2 = star(vP - o * 0.86, 0.38, uSecondary);
    c = depth > 0.0 ? s2.rgb * (1.0 - s1.a) + s1.rgb : s1.rgb * (1.0 - s2.a) + s2.rgb;
    alpha = max(s1.a, s2.a);
    // Gas streaming between the two stars
    vec2 m = o * 0.12;
    float bridge = exp(-sq(dot(vP - m, vec2(-o.y, o.x)) * 7.0)) * exp(-sq(dot(vP - m, o) * 1.6));
    c += uAccent * bridge * 0.45 * (1.0 - alpha);
  } else if (uType == 5) {
    vec2 q = vP * vec2(0.62, 0.85);
    float w = fbm3(vec3(q * 1.4, uTime * 0.02));
    float a = fbm3(vec3(q * 1.9 + w * 1.5, uTime * 0.03));
    float b = fbm3(vec3(q * 2.3 - w * 1.2 + 5.0, uTime * 0.025));
    float shape = exp(-dot(q, q) * 1.5);
    c = (uPrimary * pow(smoothstep(0.25, 0.75, a), 1.6) + uSecondary * pow(smoothstep(0.3, 0.8, b), 1.6)) * shape * 1.25;
    c += uAccent * pow(smoothstep(0.45, 0.8, a * b * 2.2), 2.0) * shape * 0.6;
    vec2 g = vP * 5.0;
    float s = hash2(floor(g));
    float twinkle = 0.6 + 0.4 * sin(uTime * (1.0 + s * 3.0) + s * 40.0);
    c += vec3(1.0) * step(0.80, s) * smoothstep(0.13, 0.0, length(fract(g) - 0.5)) * twinkle * shape * 1.4;
    alpha = 0.0;
  } else {
    if (uType == 0) {
      vec3 q = spin(n, 0.03);
      float f = fbm3(q * 2.6);
      float crack = 1.0 - smoothstep(0.0, 0.055, abs(fbm3(q * 3.4 + 4.0) - 0.47));
      float cap = smoothstep(0.55, 0.75, abs(q.y) + 0.22 * f);
      c = mix(uSecondary, uPrimary, smoothstep(0.25, 0.65, f));
      c = mix(c, uAccent, max(cap * 0.8, crack * 0.55));
      c *= 0.10 + 1.0 * sun;
      c += uAccent * crack * 0.22;
      c += vec3(1.0) * pow(max(dot(reflect(-SUN, n), vec3(0.0, 0.0, 1.0)), 0.0), 24.0) * 0.45;
    } else if (uType == 1) {
      vec3 q = spin(n, 0.035);
      float f = fbm3(q * 3.0);
      float vein = 1.0 - smoothstep(0.0, 0.085, abs(fbm3(q * 2.6 + vec3(0.0, uTime * 0.012, 7.0)) - 0.47));
      vec3 crust = mix(vec3(0.03, 0.012, 0.012), uSecondary * 0.55, f);
      c = crust * (0.18 + 1.1 * sun);
      float pulse = 0.8 + 0.2 * sin(uTime * 1.1 + q.x * 5.0);
      c += mix(uPrimary, uAccent, vein) * pow(vein, 1.6) * 1.35 * pulse;
      c += uPrimary * smoothstep(0.55, 0.8, f) * 0.5;
    } else if (uType == 2) {
      vec3 q = spin(n, 0.05);
      float w = fbm3(q * vec3(2.0, 5.0, 2.0));
      float band = 0.5 + 0.5 * sin(q.y * 15.0 + w * 3.4);
      c = mix(uSecondary, uPrimary, band);
      c = mix(c, uAccent, smoothstep(0.62, 0.95, 0.5 + 0.5 * sin(q.y * 7.0 + w * 4.0 + 1.2)) * 0.7);
      vec2 storm = (q.xy - vec2(-0.25, -0.18)) * vec2(1.0, 1.9);
      float eye = exp(-dot(storm, storm) * 26.0) * step(0.0, q.z);
      c = mix(c, uAccent * 1.15, eye * 0.85);
      c *= 0.10 + 1.0 * sun;
    } else {
      vec3 q = spin(n, 0.015);
      vec2 g = vec2(atan(q.x, q.z) * 9.0, q.y * 13.0);
      float plate = hash2(floor(g));
      vec2 f = abs(fract(g) - 0.5);
      float seam = smoothstep(0.42, 0.5, max(f.x, f.y));
      vec3 metal = mix(vec3(0.27, 0.30, 0.35), vec3(0.47, 0.51, 0.57), plate * 0.6) * (1.0 - 0.45 * seam);
      float trench = 1.0 - smoothstep(0.03, 0.05, abs(q.y));
      metal *= 1.0 - 0.75 * trench;
      vec2 dish = vP - vec2(-0.40, 0.36);
      float dd = length(dish) / 0.34;
      float bowl = 1.0 - smoothstep(0.97, 1.03, dd);
      metal = mix(metal, vec3(0.13, 0.15, 0.18) * (0.5 + 0.9 * dd), bowl);
      c = metal * (0.07 + 1.05 * sun);
      float lens = exp(-dd * dd * 9.0);
      c += vec3(0.18, 0.95, 0.42) * (lens * (1.0 + 0.45 * sin(uTime * 2.1)) + 0.10 * bowl);
      vec2 wg = g * 4.0;
      c += vec3(1.0, 0.78, 0.35) * step(0.955, hash2(floor(wg))) * (1.0 - bowl) * 0.5 * step(0.1, 1.0 - sun) * step(max(abs(fract(wg.x) - 0.5), abs(fract(wg.y) - 0.5)), 0.25);
    }
    vec3 air = uType == 6 ? vec3(0.45, 0.55, 0.65) : uPrimary;
    float strength = uType == 6 ? 0.25 : 0.8;
    c += air * pow(1.0 - n.z, 3.0) * strength * smoothstep(-0.5, 0.6, dot(n, SUN));
    c *= disc;
    c += air * strength * 0.45 * exp(-max(d - 1.0, 0.0) * 5.5) * (1.0 - disc) * (0.55 + 0.45 * smoothstep(-1.0, 1.0, dot(vP, SUN.xy)));
    if (uRings > 0.5) {
      vec2 r = mat2(0.966, 0.259, -0.259, 0.966) * vP;
      float e = length(r * vec2(1.0, 4.2));
      float ring = smoothstep(1.26, 1.30, e) * (1.0 - smoothstep(1.92, 1.98, e));
      ring *= 0.35 + 0.65 * noise3(vec3(e * 22.0, 1.0, 1.0)) * (1.0 - smoothstep(1.56, 1.58, e) * (1.0 - smoothstep(1.62, 1.64, e)) * 0.9);
      ring *= r.y > 0.0 ? 1.0 - disc : 1.0;
      c = mix(c, uRing * 0.95, ring * 0.8);
      alpha = max(alpha, ring * 0.8);
    }
  }
  outColor = vec4(c * fade * uGain, alpha * fade);
}`;

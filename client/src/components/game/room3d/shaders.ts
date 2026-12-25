// GLSL for the WebGL room. Everything that moves (LEDs, fans, particles, packets on the floor) is a function
// of uTime in here, so an animated room costs the CPU nothing per light.

export const MAX_MACHINES = 24;
export const MAX_RIPPLES = 6;
// Room Grid (lib/roomGrid.ts): cables between linked machines and the Core tap tiles, drawn into the floor.
export const MAX_GRID_LINKS = 24;
export const MAX_CORE_TAPS = 3;

const common = /* glsl */ `
#define N_LIGHTS ${MAX_MACHINES}
#define N_RIPPLES ${MAX_RIPPLES}
precision highp float;
float hash1(float n) { return fract(sin(n * 91.3458) * 47453.5453); }
float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
`;

const lights = /* glsl */ `
uniform vec4 uLightPos[N_LIGHTS];   // x, height of the tower, z, half width of the footprint
uniform vec3 uLightColor[N_LIGHTS];
uniform int uLightCount;
`;

// ---------------------------------------------------------------- tower layers (instanced boxes)
export const towerVert = /* glsl */ `
${common}
in vec4 aBase;    // x, y, z, half width
in vec4 aShape;   // height, face style, tier, seed
in vec3 aColor;
in vec3 aColor2;
in vec4 aInfo;    // machine index, 1 on the top layer, spawn time, seconds of spawn delay
uniform float uTime;
out vec3 vLocal;
out vec3 vNormalW;
out vec3 vWorld;
flat out vec4 vShape;
flat out vec3 vColor;
flat out vec3 vColor2;
flat out vec2 vInfo;
flat out vec2 vDims;
void main() {
  // New layers drop in with a small overshoot.
  float t = clamp((uTime - aInfo.z - aInfo.w) / 0.45, 0.0, 1.0);
  float k = t - 1.0;
  float grow = 1.0 + 2.2 * k * k * k + 1.2 * k * k;
  vec3 local = position;
  vec3 world = vec3(
    aBase.x + local.x * 2.0 * aBase.w * grow,
    aBase.y + local.y * aShape.x * grow + (1.0 - t) * 0.6,
    aBase.z + local.z * 2.0 * aBase.w * grow
  );
  vLocal = vec3(local.x + 0.5, local.y, local.z + 0.5);
  vNormalW = normal;
  vWorld = world;
  vShape = aShape;
  vColor = aColor;
  vColor2 = aColor2;
  vInfo = aInfo.xy;
  vDims = vec2(2.0 * aBase.w, aShape.x);
  gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
}`;

export const towerFrag = /* glsl */ `
${common}
${lights}
uniform float uTime;
uniform float uFlash[N_LIGHTS];
uniform float uHeat[N_LIGHTS];      // Room Grid: 1 = overheated (red flicker)
uniform float uMirror;
in vec3 vLocal;
in vec3 vNormalW;
in vec3 vWorld;
flat in vec4 vShape;
flat in vec3 vColor;
flat in vec3 vColor2;
flat in vec2 vInfo;
flat in vec2 vDims;
out vec4 outColor;

float box(vec2 p, vec2 c, vec2 h) {
  vec2 d = abs(p - c) - h;
  float s = max(d.x, d.y);
  float aa = fwidth(s) + 1e-4;
  return 1.0 - smoothstep(-aa, aa, s);
}

// Spinning fan seen from the front. x = housing, y = lit blades, z = rim
vec3 fan(vec2 p, float r, float speed) {
  float d = length(p) / r;
  float aa = fwidth(d) + 1e-4;
  float inside = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, d);
  float a = atan(p.y, p.x) - uTime * speed;
  float blade = smoothstep(0.15, 0.75, 0.5 + 0.5 * cos(a * 5.0 + d * 2.4)) * smoothstep(0.16, 0.3, d);
  float rim = (1.0 - smoothstep(0.06, 0.06 + 2.0 * aa, abs(d - 0.94))) * inside;
  return vec3(inside, blade * inside * (0.4 + 0.6 * d), rim + (1.0 - smoothstep(0.14, 0.14 + aa * 2.0, d)));
}

void main() {
  int self = int(vInfo.x + 0.5);
  float style = vShape.y;
  float tier = vShape.z;
  float seed = vShape.w;
  bool top = vNormalW.y > 0.5;
  bool right = vNormalW.x > 0.5;

  vec2 uv = top ? vLocal.xz : (right ? vec2(1.0 - vLocal.z, vLocal.y) : vec2(vLocal.x, vLocal.y));
  vec2 dims = top ? vec2(vDims.x) : vDims;
  vec2 p = uv * dims;
  vec2 toEdge = min(p, dims - p);
  float edge = min(toEdge.x, toEdge.y);
  float aa = fwidth(edge) + 1e-4;

  // --- Metal body, lit by a cool key light and by every other tower in the room
  vec3 metal = mix(vec3(0.022, 0.028, 0.055), vColor * 0.085, 0.45);
  float key = top ? 1.5 : (right ? 0.5 : 1.05);
  vec3 lit = metal * key * (0.75 + 0.5 * uv.y);
  vec3 bounce = vec3(0.0);
  for (int i = 0; i < uLightCount; i++) {
    if (i == self) continue;
    vec3 c = vec3(uLightPos[i].x, min(vWorld.y, uLightPos[i].y), uLightPos[i].z);
    vec3 l = c - vWorld;
    float d2 = dot(l, l);
    float nl = top ? 0.35 : max(dot(vNormalW, l) / sqrt(d2 + 1e-3), 0.0);
    bounce += uLightColor[i] * nl / (0.55 + d2 * 1.1);
  }
  lit += bounce * (top ? 0.05 : 0.13) * (0.55 + 0.45 * smoothstep(0.0, 0.08, edge));
  // Light that climbs up from the glowing floor.
  if (!top) lit += vColor * 0.12 * exp(-max(vWorld.y, 0.0) * 2.4);

  vec3 emit = vec3(0.0);

  if (!top) {
    // Recessed front panel
    float inset = box(p, dims * 0.5, dims * 0.5 - 0.035);
    lit *= mix(1.0, 0.55, inset);
    vec2 q = (p - 0.045) / (dims - 0.09);
    float inside = step(0.0, q.x) * step(q.x, 1.0) * step(0.0, q.y) * step(q.y, 1.0);

    if (style < 0.5) {
      // Server rack: slim blades with rows of activity LEDs
      vec2 g = vec2(9.0, 3.0);
      vec2 id = floor(q * g);
      vec2 f = fract(q * g) - 0.5;
      float rate = 2.0 + 6.0 * hash2(id + seed * 7.0);
      float on = step(0.45, hash2(id + seed + floor(uTime * rate)));
      float led = box(f, vec2(0.0), vec2(0.28, 0.17));
      float slot = box(f, vec2(0.0, -0.42), vec2(0.5, 0.05));
      vec3 c = mix(vColor, vColor2, step(0.6, hash2(id * 3.1 + seed)));
      emit += inside * (led * c * (0.07 + on * (0.45 + 0.75 * step(0.7, hash2(id + seed * 3.0)))) + slot * vColor * 0.10);
    } else if (style < 1.5) {
      if (right) {
        // Mining rig, right side: two spinning fans
        float r = min(dims.y * 0.40, dims.x * 0.235);
        vec2 c1 = vec2(dims.x * 0.27, dims.y * 0.5);
        vec2 c2 = vec2(dims.x * 0.73, dims.y * 0.5);
        vec3 a = fan(p - c1, r, 7.0 + tier * 2.0);
        vec3 b = fan(p - c2, r, -(6.0 + tier * 2.0));
        lit *= 1.0 - 0.7 * max(a.x, b.x);
        emit += vColor * ((a.y + b.y) * 0.24 + (a.z + b.z) * 0.62);
      } else {
        // Left side: graphics cards with status lights and hot exhaust slits
        vec2 g = vec2(1.0, 2.0);
        vec2 id = floor(q * g);
        vec2 f = fract(q * g);
        float card = box(f, vec2(0.5, 0.5), vec2(0.47, 0.34));
        float heat = 0.55 + 0.45 * sin(uTime * 2.6 + id.y * 2.1 + seed * 6.3);
        float slit = box(f, vec2(0.36, 0.5), vec2(0.27, 0.07));
        vec2 lf = vec2(fract((f.x - 0.68) * 12.0) - 0.5, (f.y - 0.5) * 2.6);
        float led = box(lf, vec2(0.0), vec2(0.26, 0.24)) * step(0.68, f.x) * step(f.x, 0.93);
        float on = step(0.35, hash2(vec2(floor((f.x - 0.68) * 12.0), id.y) + seed + floor(uTime * 5.0)));
        lit += inside * card * vColor * 0.05;
        emit += inside * (slit * vColor * (0.18 + 0.5 * heat) + led * vColor2 * (0.12 + 1.3 * on));
      }
    } else if (style < 2.5) {
      // Energy tank: plasma moving behind glass
      float y = vWorld.y * 3.2 - uTime * 0.9;
      float x = q.x * 3.0 + seed * 9.0;
      float n = sin(x * 2.1 + sin(y * 1.7 + x) * 1.6) + sin(y * 2.3 - x * 1.4 + uTime * 0.7);
      float plasma = pow(max(0.5 + 0.25 * n, 0.0), 3.0);
      float glass = box(q, vec2(0.5), vec2(0.42, 0.38));
      float bar = 1.0 - box(vec2(fract(q.x * 3.0), 0.5), vec2(0.5), vec2(0.44, 0.6));
      emit += glass * (mix(vColor2, vColor, plasma) * (0.06 + 1.15 * plasma)) * (1.0 - 0.8 * bar);
      emit += glass * vec3(1.0) * pow(plasma, 4.0) * 0.6;
    } else if (style < 3.5) {
      // Blockchain wall: cells fill up one after another
      vec2 g = vec2(5.0, 2.0);
      vec2 id = floor(q * g);
      vec2 f = fract(q * g) - 0.5;
      float order = fract(hash2(id + seed) + uTime * 0.22);
      float cell = box(f, vec2(0.0), vec2(0.37, 0.33));
      float rim = cell - box(f, vec2(0.0), vec2(0.27, 0.21));
      emit += inside * (rim * vColor * 0.32 + cell * vColor * (0.04 + 1.05 * pow(max(1.0 - order, 0.0), 5.0)));
    } else {
      // Overclocked: molten vents
      float f = fract(q.x * 5.0 + 0.6 * q.y);
      float vent = smoothstep(0.22, 0.32, f) * smoothstep(0.82, 0.72, f) * box(q, vec2(0.5), vec2(0.45, 0.36));
      float heat = 0.55 + 0.45 * sin(uTime * 3.4 + floor(q.x * 5.0 + 0.6 * q.y) * 1.9 + vWorld.y * 4.0);
      emit += vent * mix(vColor2, vColor, heat) * (0.12 + 0.95 * heat * heat);
    }
  } else {
    bool cap = vInfo.y > 0.5;
    if (cap) {
      vec2 c = p - dims * 0.5;
      if (style > 0.5 && style < 1.5) {
        vec3 a = fan(c, dims.x * 0.37, 5.0 + tier * 1.5);
        lit *= 1.0 - 0.65 * a.x;
        emit += vColor * (a.y * 0.3 + a.z * 0.7);
      } else {
        // Projector plate under the hologram
        float d = length(c) / dims.x;
        float ring = 1.0 - smoothstep(0.012, 0.03, abs(d - 0.30));
        float sweep = pow(fract(atan(c.y, c.x) / 6.28318 - uTime * 0.35), 3.0);
        emit += vColor * (ring * (0.5 + 1.3 * sweep) + 0.55 * exp(-d * 9.0));
      }
      float corner = box(abs(c), vec2(dims.x * 0.40), vec2(0.035));
      emit += vColor2 * corner * (0.5 + 0.5 * sin(uTime * 3.0 + seed * 20.0));
    }
  }

  // --- Neon frame: thin bright core plus a soft inner falloff
  float core = 1.0 - smoothstep(0.010, 0.010 + 1.6 * aa, edge);
  float halo = exp(-edge * 26.0);
  float frame = top ? (vInfo.y > 0.5 ? 1.0 : 0.35) : 0.85;
  emit += vColor * (core * (0.95 + 0.10 * tier) + halo * 0.16) * frame;

  emit *= 1.0 + uFlash[self] * 1.3;
  float hot = uHeat[self];
  if (hot > 0.0) {
    // Overheated: the neon turns red and stutters, like a tube about to fail.
    float flick = 0.55 + 0.45 * step(0.35, fract(sin(floor(uTime * 9.0) + seed * 40.0) * 43758.5453));
    float lum = dot(emit, vec3(0.3, 0.5, 0.2));
    emit = mix(emit, vec3(1.0, 0.16, 0.07) * (lum * 1.6 + core * 0.9 + halo * 0.3), hot * 0.85) * mix(1.0, flick, hot);
  }
  vec3 c = lit + emit;
  if (uMirror > 0.5) c *= exp(-vWorld.y * 0.75);
  outColor = vec4(c, 1.0);
}`;

// ---------------------------------------------------------------- floor
export const floorVert = /* glsl */ `
out vec3 vWorld;
out vec3 vNormalW;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  vNormalW = normal;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

export const floorFrag = /* glsl */ `
${common}
${lights}
uniform float uTime;
uniform float uSize;
uniform vec2 uResolution;
uniform sampler2D uReflection;
uniform vec3 uTileA;
uniform vec3 uTileB;
uniform vec3 uGrid;
uniform vec4 uRipples[N_RIPPLES];   // x, z, age in seconds, strength
uniform vec3 uRippleColor[N_RIPPLES];
uniform vec3 uCharacter;            // x, z, strength
uniform vec3 uCharacterColor;
uniform vec3 uTarget;               // drop preview: column, row, state (0 off, 1 free, 2 blocked)
uniform vec4 uLinks[${MAX_GRID_LINKS}];    // Room Grid cables: x1, z1, x2, z2 (tile centres)
uniform vec2 uLinkInfo[${MAX_GRID_LINKS}]; // family (0 data, 1 crypto), live (0 or 1)
uniform int uLinkCount;
uniform vec3 uTaps[${MAX_CORE_TAPS}];      // Core taps: x, z of the tile centre, on (0 or 1)
uniform float uGridShow;            // 0 off, 1 normal, ~1.6 while arranging
in vec3 vWorld;
in vec3 vNormalW;
out vec4 outColor;

float packet(float along, float id, float dir) {
  float speed = 0.05 + 0.06 * hash1(id * 3.7);
  float t = fract(dir * along / uSize - uTime * speed + hash1(id + 0.3));
  return pow(t, 15.0) * step(0.35, hash1(id * 1.9 + floor(dir * along / uSize - uTime * speed + hash1(id + 0.3))));
}

void main() {
  vec2 p = vWorld.xz;

  if (vNormalW.y < 0.5) {
    // Sides of the platform
    bool right = vNormalW.x > 0.5;
    float u = right ? p.y : p.x;
    float y = -vWorld.y;
    vec3 c = vec3(0.012, 0.016, 0.034) * (right ? 0.7 : 1.1);
    float strip = 1.0 - smoothstep(0.018, 0.035, abs(y - 0.16));
    float run = pow(0.5 + 0.5 * sin(u * 0.9 - uTime * 1.2 + (right ? 2.0 : 0.0)), 4.0);
    float tick = step(0.93, fract(u * 2.0)) * step(0.05, y) * step(y, 0.11);
    c += uGrid * (strip * (0.55 + 1.1 * run) + tick * 0.5 + 0.10 * exp(-abs(y - 0.16) * 14.0));
    c *= 1.0 - 0.6 * smoothstep(0.2, 0.34, y);
    outColor = vec4(c, 1.0);
    return;
  }

  vec2 cell = floor(p);
  vec2 f = fract(p);
  float checker = mod(cell.x + cell.y, 2.0);
  float line = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y));
  float aa = fwidth(p.x) + fwidth(p.y);

  // Glossy tile with a bevel
  vec3 tint = mix(uTileA, uTileB, checker);
  float bevel = smoothstep(0.02, 0.09, line);
  vec3 base = mix(vec3(0.010, 0.014, 0.028), tint, 0.17) * (0.65 + 0.35 * bevel);
  base *= 0.9 + 0.2 * hash2(cell);

  // Coloured light from the towers, and contact shadow around their feet
  vec3 pool = vec3(0.0);
  float ao = 1.0;
  for (int i = 0; i < uLightCount; i++) {
    vec2 q = abs(p - uLightPos[i].xz) - uLightPos[i].w;
    float d = length(max(q, 0.0));
    float tall = 0.7 + 0.3 * min(uLightPos[i].y, 2.6);
    pool += uLightColor[i] * tall * (0.34 * exp(-d * 5.0) + 0.13 * exp(-d * 1.5));
    ao *= 1.0 - 0.55 * exp(-d * 9.0);
  }
  vec3 c = base * ao + pool * (0.42 + 0.35 * tint) * (0.75 + 0.25 * bevel);

  // Blurred reflection of the towers
  vec2 uvs = gl_FragCoord.xy / uResolution;
  float spread = 2.2 + 2.0 * checker;
  vec3 refl = vec3(0.0);
  for (int i = 0; i < 7; i++) {
    float o = float(i) - 3.0;
    refl += texture(uReflection, uvs + vec2(o * 0.35, o) * spread / uResolution).rgb * (1.0 - abs(o) * 0.2);
  }
  c += refl / 4.6 * (0.62 - 0.22 * checker) * bevel;

  // Grid lines with data packets running along them
  float grid = 1.0 - smoothstep(0.006, 0.006 + aa, line);
  float gx = (1.0 - smoothstep(0.012, 0.012 + aa, abs(p.x - round(p.x))));
  float gz = (1.0 - smoothstep(0.012, 0.012 + aa, abs(p.y - round(p.y))));
  float data = gx * packet(p.y, round(p.x), 1.0) + gz * packet(p.x, round(p.y) + 20.0, -1.0);
  vec3 local = uGrid + pool * 0.8;
  c += uGrid * grid * 0.42 + pool * grid * 0.45 + local * data * 1.25;

  // Bright border
  float border = min(min(p.x, uSize - p.x), min(p.y, uSize - p.y));
  c += uGrid * ((1.0 - smoothstep(0.02, 0.02 + aa, border)) * 1.15 + 0.22 * exp(-border * 9.0));

  // Click shock waves
  for (int i = 0; i < N_RIPPLES; i++) {
    vec4 r = uRipples[i];
    if (r.w <= 0.0) continue;
    float d = distance(p, r.xy);
    float front = r.z * 5.2;
    float off = (d - front) * 3.4;
    float wave = exp(-off * off) * exp(-r.z * 3.2) * r.w;
    c += uRippleColor[i] * wave * (0.22 + 1.5 * grid + 0.25 * bevel);
  }

  // The operator: soft light on the floor and a shadow at the feet
  float cd = distance(p, uCharacter.xy);
  c += uCharacterColor * uCharacter.z * 0.30 * exp(-cd * cd * 2.6);
  c *= 1.0 - 0.6 * uCharacter.z * exp(-cd * cd * 40.0);

  // Room Grid: Core taps are cracked tiles that pulse amber; linked machines are joined by a cable of their colour
  // with light running along it. Overheated ends make the cable dim and red.
  if (uGridShow > 0.0) {
    for (int i = 0; i < ${MAX_CORE_TAPS}; i++) {
      if (uTaps[i].z < 0.5) continue;
      vec2 d = p - uTaps[i].xy;
      float edge = max(abs(d.x), abs(d.y));
      if (edge > 0.5) continue;
      float r = length(d);
      float pulse = 0.75 + 0.25 * sin(uTime * 2.3 + float(i) * 2.1);
      float rimOff = (0.44 - edge) * 22.0;
      float rim = exp(-rimOff * rimOff);
      float a = atan(d.y, d.x);
      float zig = abs(sin(a * 2.5 + sin(r * 17.0 + float(i)) * 0.55 + float(i)));
      float crack = (1.0 - smoothstep(0.0, 0.05 + aa * 2.0, zig * r)) * smoothstep(0.46, 0.30, r) * smoothstep(0.03, 0.08, r);
      vec3 amber = vec3(1.0, 0.62, 0.16);
      c += amber * (rim * 0.75 + crack * 1.6 + 0.45 * exp(-r * r * 14.0)) * pulse * min(uGridShow, 1.3);
    }
    for (int i = 0; i < ${MAX_GRID_LINKS}; i++) {
      if (i >= uLinkCount) break;
      vec2 a = uLinks[i].xy;
      vec2 b = uLinks[i].zw;
      vec2 ab = b - a;
      float t = clamp(dot(p - a, ab) / dot(ab, ab), 0.0, 1.0);
      float d = distance(p, a + ab * t);
      if (d > 0.3) continue;
      bool crypto = uLinkInfo[i].x > 0.5;
      bool live = uLinkInfo[i].y > 0.5;
      vec3 col = crypto ? vec3(1.0, 0.30, 0.22) : vec3(0.15, 0.85, 1.0);
      float cable = 1.0 - smoothstep(0.035, 0.035 + aa * 1.5, d);
      float glow = exp(-d * 16.0);
      float run = fract(t * 1.5 - uTime * 0.9 + float(i) * 0.37);
      float spark = run * run * run * run * run * run * cable;
      float gain = live ? 1.0 : 0.25;
      c += col * (cable * 0.9 + glow * 0.35 + spark * 2.2 * (live ? 1.0 : 0.0)) * gain * min(uGridShow, 1.3);
    }
  }

  if (uTarget.z > 0.5 && cell == uTarget.xy) {
    vec3 t = uTarget.z > 1.5 ? vec3(0.95, 0.22, 0.25) : vec3(0.13, 0.83, 0.93);
    c += t * (0.35 + 0.9 * (1.0 - smoothstep(0.03, 0.07, line)));
  }

  outColor = vec4(c, 1.0);
}`;

// ---------------------------------------------------------------- Room Grid bridges and tap rings (additive)
export const gridVert = /* glsl */ `
out vec3 vPos;
void main() {
  vPos = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

export const gridFrag = /* glsl */ `
precision highp float;
uniform float uTime;
uniform vec3 uColor;
uniform float uGain;
in vec3 vPos;
out vec4 outColor;
void main() {
  // Light running along the bridge (local z), a slow pulse on the rings.
  float run = fract(vPos.z * 1.6 - uTime * 0.9);
  float spark = run * run * run * run * run * run;
  float pulse = 0.8 + 0.2 * sin(uTime * 2.3);
  outColor = vec4(uColor * (0.9 * pulse + 1.6 * spark) * uGain, 0.0);
}`;

// ---------------------------------------------------------------- holograms on top of the towers
export const holoVert = /* glsl */ `
uniform float uTime;
uniform float uSeed;
uniform float uSpin;
uniform float uSpawn;
out vec3 vView;
out float vY;
out float vWorldY;
void main() {
  float a = uTime * uSpin + uSeed * 6.28318;
  mat3 r = mat3(cos(a), 0.0, -sin(a), 0.0, 1.0, 0.0, sin(a), 0.0, cos(a));
  float t = clamp((uTime - uSpawn - 0.35) / 0.5, 0.0, 1.0);
  vec3 q = r * position * (t * t * (3.0 - 2.0 * t));
  q.y += 0.04 * sin(uTime * 1.7 + uSeed * 20.0);
  vec4 w = modelMatrix * vec4(q, 1.0);
  vec4 v = viewMatrix * w;
  vView = v.xyz;
  vY = position.y;
  vWorldY = w.y;
  gl_Position = projectionMatrix * v;
}`;

export const holoFrag = /* glsl */ `
precision highp float;
uniform vec3 uColor;
uniform float uTime;
uniform float uGain;
uniform float uDark;
uniform float uMirror;
in vec3 vView;
in float vY;
in float vWorldY;
out vec4 outColor;
void main() {
  vec3 n = normalize(cross(dFdx(vView), dFdy(vView)));
  float facing = min(abs(n.z), 1.0);
  float light = 0.35 + 0.65 * max(dot(n, normalize(vec3(-0.45, 0.75, 0.5))), 0.0);
  float scan = 0.82 + 0.18 * sin(vY * 90.0 - uTime * 7.0);
  vec3 c = uColor * (light * 0.62 + pow(1.0 - facing, 2.5) * 1.2) * scan;
  c = mix(c, uColor * pow(1.0 - facing, 3.0) * 2.2, uDark);
  c *= uGain;
  if (uMirror > 0.5) c *= exp(-vWorldY * 0.75);
  outColor = vec4(c, 1.0);
}`;

export const lineFrag = /* glsl */ `
precision highp float;
uniform vec3 uColor;
uniform float uGain;
uniform float uMirror;
in vec3 vView;
in float vY;
in float vWorldY;
out vec4 outColor;
void main() {
  vec3 c = uColor * 1.7 * uGain;
  if (uMirror > 0.5) c *= exp(-vWorldY * 0.75);
  outColor = vec4(c, 1.0);
}`;

// ---------------------------------------------------------------- light shafts (instanced camera-facing quads)
export const beamVert = /* glsl */ `
in vec4 aBeam;      // x, y, z, width
in vec4 aBeamColor; // rgb, height
uniform float uTime;
out vec2 vUv;
flat out vec3 vColor;
void main() {
  vUv = uv;
  float flicker = 0.88 + 0.12 * sin(uTime * 2.1 + aBeam.x * 5.0 + aBeam.z * 3.0);
  vColor = aBeamColor.rgb * flicker;
  vec3 right = vec3(0.7071, 0.0, -0.7071);
  float w = aBeam.w * mix(0.8, 1.7, uv.y);
  vec3 world = aBeam.xyz + right * (uv.x - 0.5) * w + vec3(0.0, uv.y * aBeamColor.a, 0.0);
  gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
}`;

export const beamFrag = /* glsl */ `
precision highp float;
in vec2 vUv;
flat in vec3 vColor;
out vec4 outColor;
void main() {
  // Antialiasing can sample a little outside the quad, and pow() of a negative number is a bright NaN on real cards.
  vec2 q = clamp(vUv, 0.0, 1.0);
  float x = (q.x - 0.5) * 2.0;
  float a = 0.7 * pow(max(1.0 - x * x, 0.0), 2.0) * pow(1.0 - q.y, 1.8) * smoothstep(0.0, 0.05, q.y);
  outColor = vec4(vColor * a, 0.0);
}`;

// ---------------------------------------------------------------- particles
export const particleVert = /* glsl */ `
${common}
${lights}
in vec4 aSeed;
uniform float uTime;
uniform float uPixel;   // device pixels per CSS pixel, times the camera zoom
uniform float uSize;
out vec3 vColor;
flat out float vSquare;
void main() {
  vec3 world;
  float size;
  float alpha;
  if (aSeed.w < 0.75 && uLightCount > 0) {
    // Bits of data rising from a tower
    int m = int(floor(aSeed.x * float(uLightCount)));
    vec4 l = uLightPos[m];
    float speed = 0.10 + 0.16 * aSeed.y;
    float life = fract(uTime * speed + aSeed.z);
    float n = floor(uTime * speed + aSeed.z);
    float a = 6.28318 * hash1(aSeed.z * 17.0 + n);
    float r = l.w * (0.9 + 0.7 * hash1(aSeed.y * 31.0 + n)) * (1.0 + 0.35 * life);
    world = vec3(l.x + cos(a + life * 1.4) * r, life * (l.y + 1.5), l.z + sin(a + life * 1.4) * r);
    alpha = smoothstep(0.0, 0.12, life) * pow(1.0 - life, 1.3);
    vColor = uLightColor[m] * alpha * 1.5;
    size = 1.1 + 1.5 * aSeed.y;
    vSquare = 1.0;
  } else {
    // Slow dust in the air
    vec3 b = vec3(aSeed.x, aSeed.y, aSeed.z);
    vec3 q = fract(b + vec3(0.011, 0.007, 0.009) * uTime * (0.4 + b.zxy));
    world = vec3(q.x * 13.0 - 2.5, q.y * 6.0 - 1.4, q.z * 13.0 - 2.5);
    vec3 c = vec3(0.35, 0.55, 0.75);
    for (int i = 0; i < uLightCount; i++) {
      vec3 d = vec3(uLightPos[i].x, uLightPos[i].y * 0.6, uLightPos[i].z) - world;
      c += uLightColor[i] * 0.9 / (0.5 + dot(d, d));
    }
    vColor = c * 0.22 * (0.5 + 0.5 * sin(uTime * (0.4 + aSeed.x) + aSeed.y * 40.0));
    size = 1.6 + 1.4 * aSeed.y;
    vSquare = 0.0;
  }
  gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
  gl_PointSize = max(size * uPixel, 1.5);
}`;

export const particleFrag = /* glsl */ `
precision highp float;
in vec3 vColor;
flat in float vSquare;
out vec4 outColor;
void main() {
  vec2 q = gl_PointCoord - 0.5;
  float a = vSquare > 0.5 ? 1.0 : pow(max(1.0 - length(q) * 2.0, 0.0), 1.6);
  outColor = vec4(vColor * a, 0.0);
}`;

// ---------------------------------------------------------------- full-screen passes
export const screenVert = /* glsl */ `
out vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

// Slow coloured haze behind the room. Rendered tiny and rarely, then stretched.
export const hazeFrag = /* glsl */ `
${common}
uniform float uTime;
uniform float uAspect;
uniform vec3 uHazeA;
uniform vec3 uHazeB;
uniform vec2 uOffset;
in vec2 vUv;
out vec4 outColor;
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash2(i), hash2(i + vec2(1, 0)), f.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float a = 0.5;
  float s = 0.0;
  for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + 11.7; a *= 0.5; }
  return s;
}
void main() {
  vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0) - uOffset;
  float t = uTime * 0.012;
  float w = fbm(p * 1.7 + t);
  float a = fbm(p * 3.1 + vec2(w * 0.9, w * 0.5 - t));
  float b = fbm(p * 2.6 + vec2(w * 0.5 - t * 1.3, w * 0.9) + 7.3);
  float centre = exp(-dot(p, p) * 1.7);
  // A little night blue keeps warm themes from turning muddy green on the dark blue sky.
  vec3 c = mix(uHazeA, vec3(0.16, 0.18, 0.62), 0.4) * pow(smoothstep(0.34, 0.92, a), 1.5)
    + mix(uHazeB, vec3(0.30, 0.14, 0.62), 0.4) * pow(smoothstep(0.36, 0.92, b), 1.5);
  outColor = vec4(c * (0.35 + 0.65 * centre), 1.0);
}`;

export const downFrag = /* glsl */ `
precision highp float;
uniform sampler2D uTex;
uniform vec2 uTexel;
uniform float uPrefilter;
in vec2 vUv;
out vec4 outColor;
void main() {
  vec3 c = texture(uTex, vUv).rgb * 4.0;
  c += texture(uTex, vUv + uTexel * vec2(-1, -1)).rgb;
  c += texture(uTex, vUv + uTexel * vec2(1, -1)).rgb;
  c += texture(uTex, vUv + uTexel * vec2(-1, 1)).rgb;
  c += texture(uTex, vUv + uTexel * vec2(1, 1)).rgb;
  c = clamp(c / 8.0, 0.0, 64.0);  // also stops a NaN from spreading into the glow
  if (uPrefilter > 0.5) {
    float m = max(c.r, max(c.g, c.b));
    c *= smoothstep(0.25, 0.85, m);
    c = min(c, vec3(4.0));
  }
  outColor = vec4(c, 1.0);
}`;

export const upFrag = /* glsl */ `
precision highp float;
uniform sampler2D uTex;
uniform sampler2D uBase;
uniform vec2 uTexel;
uniform float uSpread;
in vec2 vUv;
out vec4 outColor;
void main() {
  vec3 c = texture(uTex, vUv + uTexel * vec2(-2, 0)).rgb;
  c += texture(uTex, vUv + uTexel * vec2(-1, 1)).rgb * 2.0;
  c += texture(uTex, vUv + uTexel * vec2(0, 2)).rgb;
  c += texture(uTex, vUv + uTexel * vec2(1, 1)).rgb * 2.0;
  c += texture(uTex, vUv + uTexel * vec2(2, 0)).rgb;
  c += texture(uTex, vUv + uTexel * vec2(1, -1)).rgb * 2.0;
  c += texture(uTex, vUv + uTexel * vec2(0, -2)).rgb;
  c += texture(uTex, vUv + uTexel * vec2(-1, -1)).rgb * 2.0;
  outColor = vec4(c / 12.0 * uSpread + texture(uBase, vUv).rgb, 1.0);
}`;

export const compositeFrag = /* glsl */ `
${common}
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform float uBloomGain;
in vec2 vUv;
out vec4 outColor;
void main() {
  vec3 c = texture(uScene, vUv).rgb + texture(uBloom, vUv).rgb * uBloomGain;
  c = clamp(c, 0.0, 64.0);
  // Compress by brightness, not per channel: bright neon stays coloured and only the hottest cores turn white.
  float peak = max(c.r, max(c.g, c.b));
  float mapped = 1.0 - exp(-peak * 1.25);
  c *= mapped / max(peak, 1e-4);
  c = mix(c, vec3(mapped), 0.55 * smoothstep(1.1, 3.6, peak));
  c += (hash2(gl_FragCoord.xy) - 0.5) / 255.0;
  outColor = vec4(max(c, 0.0), 1.0);
}`;

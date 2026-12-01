#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;

uniform vec2 uRes;
uniform float uTime;
uniform float uH;
uniform float uView;
uniform float uPedal;
uniform float uStill;
uniform float uBreath;
uniform float uEnergy;
uniform float uBassImpact;
uniform float uMoonPhase;
uniform float uTwoOctave;
uniform float uSkyAlpha;
uniform float uAuroraAlpha;
uniform float uDaoFactor;
uniform vec4 uSwells[8];

// Linear-space palette colors
uniform vec3 uSkyTop;
uniform vec3 uSkyHor;
uniform vec3 uHorGlow;
uniform vec3 uSeaTop;
uniform vec3 uSeaDeep;
uniform vec3 uLightColor;
uniform vec3 uSecondaryColor;
uniform vec3 uClimaxColor;
uniform sampler2D uEnergyTex;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec2 hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x),
    mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 4; i += 1) {
    v += a * vnoise(p);
    p = rot * p * 2.03 + vec2(17.1, 31.7);
    a *= 0.5;
  }
  return v;
}

vec3 starLayer(vec2 px, float scale, float density, float time, float brightMul) {
  vec2 uv = px / scale;
  vec2 id = floor(uv);
  vec2 gv = fract(uv) - 0.5;
  vec2 rnd = hash22(id);
  if (rnd.x > density) return vec3(0.0);

  vec2 pos = (rnd - 0.5) * 0.68;
  vec2 d = gv - pos;
  float dist = length(d);
  float size = 0.042 + 0.055 * fract(rnd.y * 19.7);
  float core = smoothstep(size, 0.0, dist);
  // Subtle 4-ray diffraction spike on brightest hero stars
  float spike = (exp(-abs(d.x) * 44.0) * exp(-abs(d.y) * 8.0) +
                 exp(-abs(d.y) * 44.0) * exp(-abs(d.x) * 8.0)) *
                step(0.65, fract(rnd.x * 41.3));
  float freq = 0.25 + 0.55 * fract(rnd.x * 31.7);
  float twinkle = 0.62 + 0.38 * sin(time * freq * 6.28318 + rnd.y * 27.0);
  float mag = (0.35 + 1.65 * pow(fract(rnd.x * 53.1), 2.2)) * brightMul;

  vec3 tint = mix(uLightColor, uSecondaryColor, fract(rnd.y * 13.7) * 0.75);
  return tint * (core + spike * 0.45) * twinkle * mag;
}

vec3 evaluateSky(vec2 screenUv, float H, float aspect, bool forReflection) {
  float skyT = clamp(screenUv.y / max(H, 0.01), 0.0, 1.0);
  vec3 col = mix(uSkyTop, uSkyHor, pow(skyT, 1.35));

  // Atmospheric twilight horizon band (reacts to sustain pedal + musical energy)
  float distH = max(0.0, H - screenUv.y) / 0.14;
  float horAtm = exp(-distH * distH * 2.2) * (0.42 + uEnergy * 0.65 + uPedal * 0.25);
  col += uHorGlow * horAtm * uSkyAlpha;

  // Shinkai-style wispy clouds catching horizon glow
  if (!forReflection) {
    float cw = fbm(vec2(screenUv.x * 4.5 + uTime * 0.008, screenUv.y * 14.0 - uTime * 0.004));
    float cloudMask = smoothstep(0.50, 0.80, cw) * exp(-pow((screenUv.y - H * 0.78) / 0.14, 2.0));
    vec3 cloudCol = mix(uHorGlow * 0.9, uClimaxColor * 0.45, uEnergy * 0.65);
    col += cloudCol * cloudMask * 0.32 * uSkyAlpha;
  }

  // Milky Way diagonal galactic band + cosmic dust
  vec2 centered = vec2((screenUv.x - 0.5) * aspect, screenUv.y / max(H, 0.01) - 0.48);
  vec2 rotUv = vec2(centered.x * 0.86 - centered.y * 0.50, centered.x * 0.50 + centered.y * 0.86);
  float bandEnv = exp(-pow(rotUv.y / 0.28, 2.0));
  float nebNoise = fbm(rotUv * 3.8 + vec2(uTime * 0.003, 0.0));
  float rift = smoothstep(0.32, 0.78, nebNoise);
  float mwEnergyBoost = 0.55 + uEnergy * 0.85;
  vec3 mwCol = mix(uSecondaryColor * 0.14, uClimaxColor * 0.09, smoothstep(0.45, 0.82, nebNoise));
  col += mwCol * bandEnv * rift * mwEnergyBoost * smoothstep(H, H * 0.55, screenUv.y) * uSkyAlpha;

  // Climax / Easter-egg Astral Aurora Curtain
  float autoAurora = max(uAuroraAlpha, smoothstep(0.42, 0.92, uEnergy) * 0.45);
  if (autoAurora > 0.002) {
    float a1 = vnoise(vec2(screenUv.x * 4.2 + uTime * 0.06, screenUv.y * 2.8 - uTime * 0.03));
    float a2 = vnoise(vec2(screenUv.x * 8.5 - uTime * 0.08, screenUv.y * 5.2 + uTime * 0.04));
    float curtain = smoothstep(0.34, 0.86, a1 * 0.62 + a2 * 0.38);
    float aBand = exp(-pow((screenUv.y - H * 0.36) / (H * 0.30), 2.0));
    vec3 auroraTint = mix(uSecondaryColor, uClimaxColor, clamp(uAuroraAlpha * 4.5 + a1 * 0.5, 0.0, 1.0));
    col += auroraTint * curtain * aBand * autoAurora * 0.52 * uSkyAlpha;
  }

  // Stars (with optional Dao gathering warp)
  vec2 starUv = screenUv;
  if (uDaoFactor > 0.001) {
    vec2 sCenter = vec2(0.5, H * 0.46);
    starUv = mix(starUv, sCenter, uDaoFactor * 0.88);
  }
  vec2 starPx = starUv * uRes;
  float starFade = smoothstep(H, H * 0.62, screenUv.y);
  vec3 stars =
    starLayer(starPx, 42.0, 0.24, uTime, 1.35) +
    starLayer(starPx + 137.0, 22.0, 0.16, uTime, 0.85);
  if (!forReflection) {
    stars += starLayer(starPx + 311.0, 12.0, 0.11, uTime, 0.42);
  }
  col += stars * starFade * (1.0 + bandEnv * 0.9) * uSkyAlpha;

  // Real-date HDR Moon
  vec2 moonPos = vec2(0.78, 0.16 * H / 0.58);
  vec2 delta = (screenUv - moonPos) * vec2(aspect, 1.0);
  float minSide = min(uRes.x, uRes.y);
  float rNorm = 0.019 * (minSide / uRes.y);
  float dist = length(delta);

  float halo = exp(-dist / (rNorm * 3.8)) * 0.26 + exp(-dist / (rNorm * 11.0)) * 0.06;
  col += mix(uLightColor, uSecondaryColor, 0.25) * halo * uSkyAlpha;

  if (dist < rNorm * 1.15) {
    float aa = fwidth(dist);
    float disc = smoothstep(rNorm + aa, rNorm - aa, dist);
    vec2 nxy = delta / max(rNorm, 1e-5);
    float nz = sqrt(max(0.0, 1.0 - dot(nxy, nxy)));
    vec3 normal = vec3(nxy.x, -nxy.y, nz);
    float ang = uMoonPhase * 6.2831853;
    vec3 sunDir = normalize(vec3(-sin(ang), 0.12, -cos(ang)));
    float lit = smoothstep(-0.08, 0.14, dot(normal, sunDir));
    float limb = 0.78 + 0.22 * nz;
    vec3 moonCol = uLightColor * (0.04 + 2.35 * lit) * limb;
    col = mix(col, moonCol, disc * uSkyAlpha);
  }

  return col;
}

float waveHeight(vec2 p, float t, float energyScale) {
  float h = 0.0;
  h += (vnoise(vec2(p.x * 3.6 + t * 0.22, p.y * 1.6 - t * 0.28)) - 0.5) * 0.55;
  h += (vnoise(vec2(p.x * 8.4 - t * 0.18, p.y * 3.4 + t * 0.24)) - 0.5) * 0.30;
  if (uTwoOctave > 0.5) {
    h += (vnoise(vec2(p.x * 18.0 + t * 0.35, p.y * 8.5 - t * 0.32)) - 0.5) * 0.15;
  }
  return h * energyScale;
}

void main() {
  vec2 screenUv = vec2(vUv.x, 1.0 - vUv.y);
  float aspect = uRes.x / max(uRes.y, 1.0);
  float H = uH;
  float seaVis = mix(1.0, 0.35, uView);

  if (screenUv.y < H) {
    vec3 skyCol = evaluateSky(screenUv, H, aspect, false);
    fragColor = vec4(skyCol, 1.0);
    return;
  }

  // Ocean perspective projection
  float dy = max(screenUv.y - H, 0.0008);
  float seaT = clamp(dy / max(1.0 - H, 0.01), 0.0, 1.0);
  float planeZ = 0.055 / dy;
  float planeX = (screenUv.x - 0.5) * planeZ * aspect;

  // Wave normal from multi-octave perspective noise (calms under rest/stillness)
  float waveScale = mix(1.0 + uEnergy * 0.48 + uBassImpact * 0.35, 0.15, uStill);
  float waveSpeed = 1.0 + uEnergy * 0.45;
  float tWave = uTime * waveSpeed;
  vec2 wp = vec2(planeX, planeZ);
  float eps = 0.025;
  float hC = waveHeight(wp, tWave, waveScale);
  float hX = waveHeight(wp + vec2(eps, 0.0), tWave, waveScale);
  float hZ = waveHeight(wp + vec2(0.0, eps), tWave, waveScale);
  vec3 N = normalize(vec3((hC - hX) * 1.4, 1.0, (hC - hZ) * 0.85));

  vec3 V = normalize(vec3((0.5 - screenUv.x) * 0.35, 0.14 + seaT * 0.55, -1.0));
  float fresnel = 0.04 + 0.96 * pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 4.8);

  // Reflected sky sample distorted by water ripples
  vec2 reflUv = vec2(
    clamp(screenUv.x + N.x * (0.04 + seaT * 0.03), 0.0, 1.0),
    clamp(H - dy * (1.15 - N.z * 0.25), 0.0, H - 0.002)
  );
  vec3 reflSky = evaluateSky(reflUv, H, aspect, true);

  vec3 baseSea = mix(uSeaTop, uSeaDeep, pow(seaT, 0.82));
  baseSea *= 1.0 + uBreath * 0.025 * sin(uTime * 0.628);

  // Physical Fresnel water mix
  vec3 col = mix(baseSea, reflSky, clamp(fresnel * (0.45 + 0.45 * uStill), 0.0, 0.92) * seaVis * uSkyAlpha);

  // Moonlit HDR specular glitter path on dark waves
  float stripW = 0.015 + seaT * 0.085;
  float dxMoon = abs((screenUv.x + N.x * 0.02) - 0.78);
  float stripMask = exp(-pow(dxMoon / stripW, 2.0));
  float spec = pow(clamp(0.55 + N.x * 2.2 + N.z * 1.4, 0.0, 1.0), 10.0);
  col += uLightColor * (spec * stripMask * (0.55 + 1.85 * pow(max(0.0, hC + 0.35), 2.0))) * seaVis * uSkyAlpha;

  // Dynamic horizon note energy refracted along ocean ripples
  float refrX = clamp(screenUv.x + N.x * (0.016 + 0.035 * seaT), 0.0, 1.0);
  vec2 horSample = texture(uEnergyTex, vec2(refrX, 0.5)).rg;
  float horNote = horSample.r * 2.4;
  float horBass = horSample.g;
  float distFade = exp(-seaT * mix(3.8, 1.9, clamp(horNote * 0.5 + uEnergy * 0.5, 0.0, 1.0)));
  vec3 noteReflCol = mix(uLightColor, uSecondaryColor, 0.45);
  noteReflCol = mix(noteReflCol, uClimaxColor, clamp(horBass * 0.7, 0.0, 0.8));
  float rippleHighlight = 0.45 + 1.4 * clamp(N.z + 0.35, 0.0, 1.2);
  col += noteReflCol * horNote * distFade * rippleHighlight * 0.32 * seaVis * uSkyAlpha;

  // Bass swells expanding across water plane
  for (int i = 0; i < 8; i += 1) {
    vec4 sw = uSwells[i];
    if (sw.w > 0.5) {
      float age = sw.y;
      float srcX = (sw.x - 0.5) * 1.6 * aspect;
      float d = length(vec2(planeX - srcX, planeZ - 0.25));
      float R = 0.08 * age * 6.5;
      float w = 0.32 + age * 0.14;
      float ring = exp(-pow((d - R) / w, 2.0)) * exp(-age / 3.6);
      col += mix(uSecondaryColor, uClimaxColor, uEnergy * 0.5) * (sw.z * 0.14 * ring) * seaVis;
    }
  }

  fragColor = vec4(col, 1.0);
}

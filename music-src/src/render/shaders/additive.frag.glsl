#version 300 es
precision highp float;

in vec2 vLocal;
in vec4 vA;
in vec4 vB;
out vec4 fragColor;

uniform vec2 uRes;
uniform float uKind;
uniform float uTime;
uniform float uH;
uniform float uOpacity;
uniform float uEnergy;
uniform vec3 uLightColor;
uniform vec3 uSecondaryColor;
uniform vec3 uClimaxColor;
uniform vec3 uUserColor;
uniform vec3 uAmberColor;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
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

void main() {
  float alpha = 0.0;
  vec3 col = uLightColor;

  if (uKind < 0.5) {
    // 0: HDR Starburst onset flash / lighthouse
    float d = length(vLocal);
    float core = exp(-d * d * 12.0) * 1.9;
    float halo = exp(-d * d * 3.2) * 0.42;
    float flare = (exp(-abs(vLocal.x) * 14.0) * exp(-abs(vLocal.y) * 3.0) +
                   exp(-abs(vLocal.y) * 14.0) * exp(-abs(vLocal.x) * 3.0)) * 0.45;
    alpha = (core + halo + flare) * vA.w;
    if (vB.y > 0.5) {
      col = uAmberColor * 1.5;
      alpha += exp(-abs(vLocal.y) * 7.0) * (1.0 - abs(vLocal.x)) * 0.65 * vA.w;
    } else if (vB.x > 0.5) {
      col = uUserColor;
    } else if (vB.z > 0.5) {
      col = mix(uLightColor, uClimaxColor, 0.45 + 0.35 * uEnergy);
    } else {
      col = mix(uLightColor, uSecondaryColor, 0.25);
    }
  } else if (uKind < 1.5) {
    // 1: Perspective ellipse ripple (HDR crisp rim + soft aura)
    float rxPx = max(1.0, vA.z * uRes.x);
    float ryPx = max(1.0, vA.w * uRes.y);
    float distToUnit = abs(length(vLocal) - 1.0);
    vec2 g = vec2(vLocal.x / rxPx, vLocal.y / ryPx);
    float pxDist = distToUnit / max(length(g), 1e-5);
    float rim = exp(-pow(pxDist / 1.15, 2.0)) * 1.45 + exp(-pow(pxDist / 3.8, 2.0)) * 0.28;
    alpha = rim * vB.x;
    if (vB.y > 0.5) col = uUserColor;
    else if (vB.z > 0.5) col = mix(uSecondaryColor, uClimaxColor, 0.5);
    else col = mix(uLightColor, uSecondaryColor, 0.35);
  } else if (uKind < 2.5) {
    if (vB.w > 0.5) {
      // 2B: Upward climax volumetric astral light pillar (vLocal.y: -1=top, +1=horizon)
      float xCore = exp(-vLocal.x * vLocal.x * 16.0);
      float xWide = exp(-vLocal.x * vLocal.x * 2.8) * 0.45;
      float t = clamp(vLocal.y * 0.5 + 0.5, 0.0, 1.0); // 0=top, 1=horizon
      float yGrad = pow(t, 2.1) * smoothstep(1.0, 0.90, t);
      alpha = (xCore + xWide) * yGrad * vB.x * 1.35;
      col = vB.z > 0.5 ? uUserColor : mix(uSecondaryColor, uClimaxColor, 0.45 * (1.0 - t) + uEnergy * 0.35);
    } else {
      // 2A: Shimmering water reflection streak
      float xEnv = exp(-vLocal.x * vLocal.x * 4.0);
      float yMask = smoothstep(-1.0, -0.7, vLocal.y) * smoothstep(1.0, 0.65, vLocal.y);
      float n = vnoise(vec2(vB.y * 13.7, vLocal.y * 9.0 - uTime * 1.5));
      float chop = smoothstep(0.25, 0.78, n);
      alpha = xEnv * yMask * (0.4 + 0.75 * chop) * vB.x * 1.35;
      col = vB.z > 0.5 ? uUserColor : mix(uLightColor, uSecondaryColor, 0.35);
    }
  } else if (uKind < 3.5) {
    // 3: HDR diffraction star
    float d = length(vLocal);
    float core = exp(-d * d * 16.0) * 2.2;
    float halo = exp(-d * d * 3.5) * 0.5;
    float spike = vB.y > 0.5
      ? (exp(-abs(vLocal.x) * 16.0) * exp(-abs(vLocal.y) * 3.5) +
         exp(-abs(vLocal.y) * 16.0) * exp(-abs(vLocal.x) * 3.5)) * 0.6
      : 0.0;
    alpha = (core + halo + spike) * vA.w;
    col = vB.x > 0.5 ? uUserColor : mix(uLightColor, uSecondaryColor, 0.3);
  } else if (uKind < 4.5) {
    // 4: Comet ribbon / constellation / shooting star trail
    float wDist = abs(vLocal.y);
    float core = exp(-wDist * wDist * 14.0) * 1.45;
    float glow = exp(-wDist * wDist * 2.6) * 0.4;
    float taper = vB.w > 0.5 ? smoothstep(0.0, 0.85, vLocal.x) : 1.0;
    alpha = (core + glow) * vB.x * taper;
    if (vB.z > 0.5) col = uUserColor;
    else if (vB.w > 0.5) col = mix(uSecondaryColor, uClimaxColor, vLocal.x * (0.35 + uEnergy * 0.4));
    else col = mix(uLightColor, uSecondaryColor, 0.4);
  } else if (uKind < 5.5) {
    // 5: Rising piano column with glowing glass edges & leading top cap
    float fracY = vLocal.y * 0.5 + 0.5; // 0=top leading edge, 1=bottom
    float edgeMask = smoothstep(1.0, 0.72, abs(vLocal.x));
    float sideRim = exp(-pow((abs(vLocal.x) - 0.78) * 5.5, 2.0)) * 0.65;
    float topCap = exp(-fracY * 18.0) * 1.35 * smoothstep(1.0, 0.6, abs(vLocal.x));
    float yCorner = smoothstep(1.0, 0.88, abs(vLocal.y));
    float screenY = mix(vA.y, vA.z, fracY);
    float heightFade = smoothstep(uH - 0.58, uH, screenY);
    float bodyAlpha = vB.x * 0.85;
    if (vB.y > 0.001 && fracY > vB.y) {
      bodyAlpha *= 0.25;
    }
    alpha = (edgeMask * bodyAlpha + sideRim * bodyAlpha + topCap * vB.x) * yCorner * heightFade;
    col = vB.z > 0.5
      ? uUserColor
      : mix(mix(uLightColor, uClimaxColor, uEnergy * 0.4), uSecondaryColor, fracY * 0.8);
  } else {
    // 6: HDR Stardust ember particle
    float d = length(vLocal);
    float bokeh = exp(-d * d * 8.0) * 1.85 + exp(-d * d * 2.5) * 0.35;
    alpha = bokeh * vA.w;
    col = vB.x > 0.5 ? uUserColor : mix(uSecondaryColor, uClimaxColor, fract(vA.x * 37.1) * 0.55);
  }

  alpha *= uOpacity;
  if (alpha <= 0.001) discard;
  fragColor = vec4(col * alpha, alpha);
}

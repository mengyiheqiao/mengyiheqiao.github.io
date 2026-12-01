#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;

uniform vec2 uRes;
uniform float uH;
uniform float uView;
uniform float uLoadProgress; // 0..1 while loading, 1 when ready
uniform float uIntroPhase;   // 0..1 during 2.4s intro, 1 when done
uniform float uEnergy;       // 0..1 global musical intensity
uniform vec3 uLightColor;    // linear primary
uniform vec3 uSecondaryColor;// linear secondary
uniform vec3 uClimaxColor;   // linear climax accent
uniform sampler2D uEnergyTex;

void main() {
  vec2 screenUv = vec2(vUv.x, 1.0 - vUv.y);
  float dyPx = abs(screenUv.y - uH) * uRes.y;
  float coreLine = exp(-pow(dyPx / 1.15, 2.0));

  // Loading wipe outward from center
  float halfSpan = clamp(uLoadProgress, 0.0, 1.0) * 0.5;
  float spanMask = smoothstep(halfSpan + 0.004, halfSpan - 0.004, abs(screenUv.x - 0.5));
  if (uLoadProgress >= 0.999) spanMask = 1.0;

  vec2 eSample = texture(uEnergyTex, vec2(screenUv.x, 0.5)).rg;
  float noteEnergy = eSample.r * 2.5 * mix(1.0, 0.45, uView);
  float bassShock = eSample.g * mix(1.0, 0.35, uView);

  float baseLine = mix(0.14, 0.42, uView);
  vec3 tint = mix(uLightColor, uSecondaryColor, clamp(uEnergy * 0.6, 0.0, 0.7));
  tint = mix(tint, uClimaxColor, clamp(bassShock * 0.65, 0.0, 0.75));

  // Crisp HDR core at the horizon / key rail
  vec3 col = tint * coreLine * spanMask * (baseLine + noteEnergy * 1.45 + uEnergy * 0.45);

  // Soft upward atmospheric light-curtain above horizon driven by active notes
  float dyAbove = max(0.0, uH - screenUv.y);
  float curtainH = mix(0.025, 0.095, clamp(noteEnergy * 0.5 + uEnergy * 0.6, 0.0, 1.0));
  float curtain = exp(-dyAbove / curtainH) * step(screenUv.y, uH + 0.002);
  col += mix(uSecondaryColor, uClimaxColor, clamp(bassShock, 0.0, 0.8))
    * curtain * spanMask * (noteEnergy * 0.28 + bassShock * 0.22) * (1.0 - uView * 0.6);

  // Intro 0..1.2s twin photon dots splitting outward
  if (uIntroPhase < 0.999) {
    float p = clamp(uIntroPhase, 0.0, 1.0);
    float sep = smoothstep(0.25, 0.55, p) * 0.22;
    float fade = 1.0 - smoothstep(0.65, 1.0, p);
    float dL = length((screenUv - vec2(0.5 - sep, uH)) * vec2(uRes.x, uRes.y));
    float dR = length((screenUv - vec2(0.5 + sep, uH)) * vec2(uRes.x, uRes.y));
    float dots = (exp(-dL / 4.5) + exp(-dR / 4.5)) * 2.4 * fade;
    col += uLightColor * dots;
  }

  fragColor = vec4(col, 1.0);
}

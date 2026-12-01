#version 300 es
precision highp float;
in vec2 vUv;
in vec4 vGeom;
in vec4 vState;
out vec4 fragColor;

uniform float uOpacity;
uniform vec2 uRes;
uniform float uKbNormH;
uniform vec3 uLightColor;    // linear primary
uniform vec3 uSecondaryColor;// linear secondary
uniform vec3 uUserColor;     // linear user glass color

void main() {
  float isBlack = vGeom.z;
  float prog = vGeom.w;
  if (prog <= 0.01 || uOpacity <= 0.01) discard;

  float keyWpx = max(1.0, vGeom.y * uRes.x);
  float keyHpx = max(1.0, (isBlack > 0.5 ? uKbNormH * 0.62 : uKbNormH) * uRes.y * prog);
  vec2 px = vec2(vUv.x * keyWpx, vUv.y * keyHpx);

  // Linear dark obsidian key surfaces (proper contrast in HDR linear pipeline)
  vec3 col;
  if (isBlack > 0.5) {
    vec3 topB = vec3(0.002, 0.003, 0.006);
    vec3 botB = vec3(0.005, 0.008, 0.016);
    col = mix(topB, botB, vUv.y);
    if (px.y < 1.5) {
      col += uSecondaryColor * 0.04;
    }
    if (px.x < 1.0 || px.x > keyWpx - 1.0) {
      col += uSecondaryColor * 0.02;
    }
  } else {
    vec3 topC = vec3(0.006, 0.010, 0.020);
    vec3 botC = vec3(0.013, 0.020, 0.036);
    col = mix(topC, botC, vUv.y);

    // Subtle key rail highlight at horizon
    if (px.y < 1.5) {
      col += uLightColor * 0.045;
    }
    // Crisp 1px etched key gap separator
    if (px.x < 1.0 || px.x > keyWpx - 1.0) {
      col += uLightColor * 0.028;
    }

    // C-key anchor dot (brighter on C4)
    float cFlag = vState.w;
    if (cFlag > 0.5) {
      vec2 dotPos = vec2(keyWpx * 0.5, keyHpx - 12.0);
      float d = length(px - dotPos);
      float dotAlpha = cFlag > 1.5 ? 0.45 : 0.18;
      float dotMask = smoothstep(2.2, 1.0, d);
      col = mix(col, uLightColor * 0.8, dotMask * dotAlpha);
    }
  }

  // Luminous HDR key press glow rising from bottom strike point
  float glow = vState.y;
  if (glow > 0.002) {
    vec2 gDelta = vec2((vUv.x - 0.5) * 1.45, (vUv.y - 0.90) * 1.12);
    float rad = exp(-dot(gDelta, gDelta) * 3.8);
    float topBar = exp(-vUv.y * 12.0) * 0.65;
    vec3 gCol = vState.z > 0.5 ? uUserColor : mix(uLightColor, uSecondaryColor, (1.0 - vUv.y) * 0.5);
    col += gCol * glow * (0.45 + 1.85 * rad + topBar);
  }

  fragColor = vec4(col, uOpacity * prog);
}

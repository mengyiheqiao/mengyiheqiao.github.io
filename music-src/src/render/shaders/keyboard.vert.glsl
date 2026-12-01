#version 300 es
layout(location = 0) in vec2 aCorner; // 0..1
layout(location = 1) in vec4 aKeyGeom; // (x, width, isBlack, morphProgress)
layout(location = 2) in vec4 aKeyState; // (pressAmt, glowAlpha, isUser, isC4orC)

uniform float uH;
uniform float uKbNormH;
uniform float uResY;
uniform float uCamScale;
uniform float uCamOffset;

out vec2 vUv;
out vec4 vGeom;
out vec4 vState;

void main() {
  vUv = aCorner;
  vGeom = aKeyGeom;
  vState = aKeyState;

  float x = aKeyGeom.x * uCamScale + uCamOffset;
  float w = aKeyGeom.y * uCamScale;
  float isBlack = aKeyGeom.z;
  float prog = aKeyGeom.w;

  float keyH = (isBlack > 0.5 ? uKbNormH * 0.62 : uKbNormH) * prog;
  float pressDrop = (aKeyState.x * 1.5) / uResY;
  float topY = uH + pressDrop;
  float botY = topY + keyH;

  float sx = x + (aCorner.x - 0.5) * w;
  float sy = mix(topY, botY, aCorner.y);

  gl_Position = vec4(sx * 2.0 - 1.0, (1.0 - sy) * 2.0 - 1.0, 0.0, 1.0);
}

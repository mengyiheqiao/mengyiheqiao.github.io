#version 300 es
layout(location = 0) in vec2 aCorner; // 0..1 quad corner
layout(location = 1) in vec4 aA;
layout(location = 2) in vec4 aB;

uniform vec2 uRes;
uniform float uKind;
uniform float uH;
uniform float uCamScale;
uniform float uCamOffset;

out vec2 vLocal;
out vec4 vA;
out vec4 vB;

void main() {
  vA = aA;
  vB = aB;
  vLocal = aCorner * 2.0 - 1.0;

  vec2 center = vec2(0.0);
  vec2 halfSize = vec2(0.0);
  float kind = uKind;

  if (kind < 0.5) {
    // 0: Starburst flash / lighthouse: aA=(x,y,radPx,alpha), aB=(isUser, isAmber, isAccent, 0)
    center = vec2(aA.x * uCamScale + uCamOffset, aA.y);
    halfSize = vec2((aA.z * 2.2) / uRes.x, (aA.z * 2.2) / uRes.y);
  } else if (kind < 1.5) {
    // 1: Perspective ellipse ripple: aA=(x,y,rx,ry), aB=(alpha, isUser, isClimax, 0)
    center = vec2(aA.x, aA.y);
    halfSize = vec2(aA.z + 4.0 / uRes.x, aA.w + 4.0 / uRes.y);
  } else if (kind < 2.5) {
    // 2: Water reflection streak OR climax sky pillar:
    // aA=(x,yTop,yBot,widthPx), aB=(alpha,phase,isUser,isPillar)
    center = vec2(aA.x, 0.5 * (aA.y + aA.z));
    float wMul = aB.w > 0.5 ? 5.5 : 2.5;
    halfSize = vec2((aA.w * wMul) / uRes.x, max(0.002, 0.5 * abs(aA.z - aA.y)));
  } else if (kind < 3.5) {
    // 3: HDR diffraction star: aA=(x,y,radPx,alpha), aB=(isUser, spikeFlag, 0, 0)
    center = vec2(aA.x, aA.y);
    float mul = aB.y > 0.5 ? 3.8 : 2.8;
    halfSize = vec2((aA.z * mul) / uRes.x, (aA.z * mul) / uRes.y);
  } else if (kind < 4.5) {
    // 4: Constellation / arpeggio comet / shooting star: aA=(x0,y0,x1,y1), aB=(alpha,widthPx,isUser,isAccent)
    vec2 p0 = aA.xy;
    vec2 p1 = aA.zw;
    vec2 dir = p1 - p0;
    float len = max(length(dir * uRes), 1e-4);
    vec2 nPx = vec2(-dir.y * uRes.y, dir.x * uRes.x) / len;
    vec2 halfW = (nPx * (aB.y + 3.0)) / uRes;
    vec2 posScreen = mix(p0, p1, aCorner.x) + halfW * (aCorner.y * 2.0 - 1.0);
    vLocal = vec2(aCorner.x, aCorner.y * 2.0 - 1.0);
    gl_Position = vec4(posScreen.x * 2.0 - 1.0, (1.0 - posScreen.y) * 2.0 - 1.0, 0.0, 1.0);
    return;
  } else if (kind < 5.5) {
    // 5: Rising piano column: aA=(x,yTop,yBot,widthNorm), aB=(alpha,tailStartFrac,isUser,0)
    center = vec2(aA.x * uCamScale + uCamOffset, 0.5 * (aA.y + aA.z));
    halfSize = vec2(0.5 * aA.w * uCamScale + 3.0 / uRes.x, max(0.001, 0.5 * abs(aA.z - aA.y)));
  } else {
    // 6: Stardust ember particle: aA=(x,y,radPx,alpha), aB=(isUser,0,0,0)
    center = vec2(aA.x * uCamScale + uCamOffset, aA.y);
    halfSize = vec2((aA.z * 2.6) / uRes.x, (aA.z * 2.6) / uRes.y);
  }

  vec2 posScreen = center + vLocal * halfSize;
  gl_Position = vec4(posScreen.x * 2.0 - 1.0, (1.0 - posScreen.y) * 2.0 - 1.0, 0.0, 1.0);
}

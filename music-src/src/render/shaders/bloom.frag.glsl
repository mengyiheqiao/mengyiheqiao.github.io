#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uTex;
uniform vec2 uTexelSize;
uniform int uMode; // 0: soft-knee prefilter + down, 1: down, 2: up
uniform float uThreshold;
uniform float uUpsampleScale;

vec3 prefilter(vec3 c) {
  float br = max(c.r, max(c.g, c.b));
  float knee = 0.18;
  float rq = clamp(br - uThreshold + knee, 0.0, 2.0 * knee);
  float soft = (rq * rq) / max(4.0 * knee, 1e-4);
  float contrib = max(soft, br - uThreshold) / max(br, 1e-4);
  return min(c * clamp(contrib, 0.0, 1.0), vec3(16.0));
}

void main() {
  vec2 h = uTexelSize;
  if (uMode == 0) {
    vec3 c = prefilter(texture(uTex, vUv).rgb) * 4.0;
    c += prefilter(texture(uTex, vUv + vec2(-h.x, -h.y)).rgb);
    c += prefilter(texture(uTex, vUv + vec2( h.x, -h.y)).rgb);
    c += prefilter(texture(uTex, vUv + vec2(-h.x,  h.y)).rgb);
    c += prefilter(texture(uTex, vUv + vec2( h.x,  h.y)).rgb);
    fragColor = vec4(c / 8.0, 1.0);
  } else if (uMode == 1) {
    vec3 c = texture(uTex, vUv).rgb * 4.0;
    c += texture(uTex, vUv + vec2(-h.x, -h.y)).rgb;
    c += texture(uTex, vUv + vec2( h.x, -h.y)).rgb;
    c += texture(uTex, vUv + vec2(-h.x,  h.y)).rgb;
    c += texture(uTex, vUv + vec2( h.x,  h.y)).rgb;
    fragColor = vec4(c / 8.0, 1.0);
  } else {
    vec3 c = texture(uTex, vUv + vec2(-h.x * 2.0, 0.0)).rgb;
    c += texture(uTex, vUv + vec2( h.x * 2.0, 0.0)).rgb;
    c += texture(uTex, vUv + vec2(0.0, -h.y * 2.0)).rgb;
    c += texture(uTex, vUv + vec2(0.0,  h.y * 2.0)).rgb;
    c += texture(uTex, vUv + vec2(-h.x, -h.y)).rgb * 2.0;
    c += texture(uTex, vUv + vec2( h.x, -h.y)).rgb * 2.0;
    c += texture(uTex, vUv + vec2(-h.x,  h.y)).rgb * 2.0;
    c += texture(uTex, vUv + vec2( h.x,  h.y)).rgb * 2.0;
    fragColor = vec4((c / 12.0) * uUpsampleScale, 1.0);
  }
}

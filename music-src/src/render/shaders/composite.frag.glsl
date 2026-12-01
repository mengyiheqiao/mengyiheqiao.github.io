#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform float uBloomStrength;
uniform float uHasBloom;
uniform float uVignette;
uniform float uGrain;
uniform float uTime;
uniform float uDim;
uniform float uEnergy;

vec3 aces(vec3 x) {
  const float a = 2.51;
  const float b = 0.03;
  const float c = 2.43;
  const float d = 0.59;
  const float e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  vec2 centered = vUv - 0.5;
  float dist2 = dot(centered, centered);

  // Subtle edge chromatic dispersion during high-energy drops
  float disp = max(0.0, uEnergy - 0.45) * dist2 * 0.0045;
  vec3 col;
  if (disp > 0.0001) {
    vec2 off = centered * disp;
    col.r = texture(uScene, vUv + off).r;
    col.g = texture(uScene, vUv).g;
    col.b = texture(uScene, vUv - off).b;
  } else {
    col = texture(uScene, vUv).rgb;
  }

  if (uHasBloom > 0.5) {
    float bStr = uBloomStrength * (1.0 + uEnergy * 0.42);
    col += texture(uBloom, vUv).rgb * bStr;
  }

  col *= uDim;
  col = aces(col * 1.15);
  col = pow(col, vec3(1.0 / 2.2));

  // Soft edge vignette (applied in display space)
  col *= 1.0 - dist2 * (uVignette * 1.8);

  // Subtle film grain + anti-banding dither
  float n = hash12(gl_FragCoord.xy + fract(uTime * 17.13) * 100.0) - 0.5;
  col += n * uGrain;

  float dither = (hash12(gl_FragCoord.xy + 19.37) - 0.5) / 255.0;
  col += dither;

  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}

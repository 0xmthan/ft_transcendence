#pragma phaserTemplate(shaderName)
// SIN, COS, DISTANCE, MIN_DEPTH, FIRE, EDGE_FADE and EDGE_PATCHES are defined by SnowEdgeFilter.ts
precision highp float;
uniform sampler2D uMainSampler;
uniform vec2 uCenter;
uniform vec2 uFocus;
uniform float uZoom;
uniform float uRadius;
varying vec2 outTexCoord;

// the inverse of Perspective.project()
vec2 toGround(vec2 screen) {
  float up = uCenter.y - screen.y;
  float forward = up * DISTANCE / (uZoom * DISTANCE * SIN - up * COS);
  float scale = uZoom * DISTANCE / (DISTANCE + forward * COS);
  if (DISTANCE + forward * COS < MIN_DEPTH) {
    scale = uZoom * DISTANCE / MIN_DEPTH;
    forward = up / (SIN * scale);
  }
  return vec2(uFocus.x + (screen.x - uCenter.x) / scale, uFocus.y - forward);
}

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float valueNoise(vec2 p, float cell, float stretch) {
  vec2 f = vec2(p.x / (cell * stretch), p.y / cell);
  vec2 i = floor(f);
  vec2 u = smoothstep(0.0, 1.0, f - i);
  float top = mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x);
  float bottom = mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x);
  return mix(top, bottom, u.y);
}

// the distance from the fire, pushed in or out by fixed sines and noise patches
float edgeValue(vec2 p) {
  vec2 d = p - FIRE;
  float angle = atan(d.y, d.x);
  float wobble = 6.0 * sin(angle * 7.0) + 4.0 * sin(angle * 17.0 + 2.0);
  float patches = valueNoise(p, 140.0, 1.0) * 0.4 + valueNoise(p, 50.0, 1.0) * 0.25 + valueNoise(p, 14.0, 3.0) * 0.2
    + valueNoise(p, 5.0, 1.0) * 0.1 + valueNoise(p, 2.0, 1.0) * 0.05;
  return length(d) - wobble + (patches - 0.5) * 2.0 * EDGE_PATCHES;
}

void main() {
  vec2 screen = vec2(outTexCoord.x, 1.0 - outTexCoord.y) * uCenter * 2.0;
  float snow = clamp((edgeValue(toGround(screen)) - uRadius) / (2.0 * EDGE_FADE) + 0.5, 0.0, 1.0);
  // steep in the middle.. painted patches, not a blur
  snow = smoothstep(0.0, 1.0, smoothstep(0.0, 1.0, snow));
  gl_FragColor = texture2D(uMainSampler, outTexCoord) * snow;
}

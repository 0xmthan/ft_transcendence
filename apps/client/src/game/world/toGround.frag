// SIN, COS, DISTANCE, MIN_DEPTH and FIRE are defined by groundShader.ts
precision highp float;
uniform vec2 uCenter;
uniform vec2 uFocus;
uniform float uZoom;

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

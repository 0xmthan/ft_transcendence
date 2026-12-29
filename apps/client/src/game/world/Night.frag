#pragma phaserTemplate(shaderName)
// NIGHT_ALPHA and MAX_LANTERNS are defined by Night.ts, the rest comes from toGround.frag
uniform float uAmount;
uniform float uLightRadius;
uniform vec3 uLanterns[int(MAX_LANTERNS)];
varying vec2 outTexCoord;

const vec3 NIGHT_COLOR = vec3(0.02, 0.04, 0.12);

float lightAt(float distance, float radius) {
  return 1.0 - smoothstep(radius * 0.45, radius * 1.5 + 1.0, distance);
}

// dark blue over everything, except around the fire and the lanterns
void main() {
  vec2 screen = vec2(outTexCoord.x, 1.0 - outTexCoord.y) * uCenter * 2.0;
  vec2 ground = toGround(screen);
  float dark = 1.0 - lightAt(length(ground - FIRE), uLightRadius);
  // multiplied, so lights that overlap merge
  for (int i = 0; i < int(MAX_LANTERNS); i++) {
    if (uLanterns[i].z > 0.0) dark *= 1.0 - lightAt(length(ground - uLanterns[i].xy), uLanterns[i].z);
  }
  float alpha = NIGHT_ALPHA * uAmount * dark;
  gl_FragColor = vec4(NIGHT_COLOR * alpha, alpha);
}

#pragma phaserTemplate(shaderName)
// NIGHT_ALPHA is defined by Night.ts, the rest comes from toGround.frag
uniform float uAmount;
uniform float uLightRadius;
varying vec2 outTexCoord;

const vec3 NIGHT_COLOR = vec3(0.02, 0.04, 0.12);

// dark blue over everything, except around the fire
void main() {
  vec2 screen = vec2(outTexCoord.x, 1.0 - outTexCoord.y) * uCenter * 2.0;
  float distance = length(toGround(screen) - FIRE);
  float light = 1.0 - smoothstep(uLightRadius * 0.45, uLightRadius * 1.5 + 1.0, distance);
  float alpha = NIGHT_ALPHA * uAmount * (1.0 - light);
  gl_FragColor = vec4(NIGHT_COLOR * alpha, alpha);
}

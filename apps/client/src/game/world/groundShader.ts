import { FIRE } from '@ft/shared';
import { DISTANCE, MIN_DEPTH, TILT, type Perspective } from '../view/Perspective.ts';
import toGroundSource from './toGround.frag?raw';

const float = (value: number) => value.toFixed(4);

export function groundShader(source: string, defines: Record<string, number> = {}) {
  return [
    `#define SIN ${float(Math.sin(TILT))}`,
    `#define COS ${float(Math.cos(TILT))}`,
    `#define DISTANCE ${float(DISTANCE)}`,
    `#define MIN_DEPTH ${float(MIN_DEPTH)}`,
    `#define FIRE vec2(${float(FIRE.x)}, ${float(FIRE.y)})`,
    ...Object.entries(defines).map(([name, value]) => `#define ${name} ${float(value)}`),
    toGroundSource,
    source,
  ].join('\n');
}

// the uniforms toGround() reads
export function setGroundUniforms(view: Perspective, setUniform: (name: string, value: unknown) => void) {
  const { focusX, focusY, zoom, centerX, centerY } = view.settings;
  setUniform('uCenter', [centerX, centerY]);
  setUniform('uFocus', [focusX, focusY]);
  setUniform('uZoom', zoom);
}

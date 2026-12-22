import Phaser from 'phaser';
import { FIRE, SNOW } from '@ft/shared';
import { DISTANCE, MIN_DEPTH, TILT, type Perspective } from '../view/Perspective.ts';
import shaderSource from './SnowEdge.frag?raw';

const NODE = 'FilterSnowEdge';

const float = (value: number) => value.toFixed(4);

// SnowEdge.frag works out for every screen px where it is on the ground, then how much snow is there
const SHADER = [
  `#define SIN ${float(Math.sin(TILT))}`,
  `#define COS ${float(Math.cos(TILT))}`,
  `#define DISTANCE ${float(DISTANCE)}`,
  `#define MIN_DEPTH ${float(MIN_DEPTH)}`,
  `#define FIRE vec2(${float(FIRE.x)}, ${float(FIRE.y)})`,
  `#define EDGE_FADE ${float(70)}`,
  `#define EDGE_PATCHES ${float(90)}`,
  shaderSource,
].join('\n');

class SnowEdgeNode extends Phaser.Renderer.WebGL.RenderNodes.BaseFilterShader {
  constructor(manager: Phaser.Renderer.WebGL.RenderNodes.RenderNodeManager) {
    super(NODE, manager, undefined, SHADER);
  }

  setupUniforms(controller: SnowEdge) {
    const { focusX, focusY, zoom, centerX, centerY } = controller.view.settings;
    this.programManager.setUniform('uCenter', [centerX, centerY]);
    this.programManager.setUniform('uFocus', [focusX, focusY]);
    this.programManager.setUniform('uZoom', zoom);
    this.programManager.setUniform('uRadius', controller.radius);
  }
}

// hides the snow near the fire, out to radius
export class SnowEdge extends Phaser.Filters.Controller {
  radius: number = SNOW.radius;
  view: Perspective;

  constructor(camera: Phaser.Cameras.Scene2D.Camera, view: Perspective) {
    super(camera, NODE);
    this.view = view;
  }
}

export function addSnowEdge(object: Phaser.GameObjects.Mesh2D, view: Perspective) {
  const { renderNodes } = object.scene.renderer as Phaser.Renderer.WebGL.WebGLRenderer;
  if (!renderNodes.hasNode(NODE)) renderNodes.addNodeConstructor(NODE, SnowEdgeNode);
  // external filters are drawn at the size of the screen, not the whole map
  object.enableFilters().setFiltersFocusContext(true);
  const filters = object.filters!.external;
  const edge = new SnowEdge(filters.camera, view);
  filters.add(edge);
  return edge;
}

import Phaser from 'phaser';
import { SNOW } from '@ft/shared';
import type { Perspective } from '../view/Perspective.ts';
import { groundShader, setGroundUniforms } from './groundShader.ts';
import shaderSource from './SnowEdge.frag?raw';

const NODE = 'FilterSnowEdge';

// SnowEdge.frag works out for every screen px where it is on the ground, then how much snow is there
const SHADER = groundShader(shaderSource, { EDGE_FADE: 70, EDGE_PATCHES: 90 });

class SnowEdgeNode extends Phaser.Renderer.WebGL.RenderNodes.BaseFilterShader {
  constructor(manager: Phaser.Renderer.WebGL.RenderNodes.RenderNodeManager) {
    super(NODE, manager, undefined, SHADER);
  }

  setupUniforms(controller: SnowEdge) {
    setGroundUniforms(controller.view, (name, value) => this.programManager.setUniform(name, value));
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

import Phaser from 'phaser';
import { FIRE, type EnemyKind, type EnemyState, type Position, type RoundPhase } from '@ft/shared';
import type { Perspective } from '../view/Perspective.ts';
import { createCharacterShadow } from './CharacterShadow.ts';

const MITE_KEY = 'enemy-mite';
const STALKER_KEY = 'enemy-stalker';
const WISP_KEY = 'enemy-wisp';
const BOSS_KEY = 'enemy-boss';
const FROST_AURA_KEY = 'enemy-frost-aura';

const MITE_ART_SIZE = 128;
const MITE_WORLD_HEIGHT = 46;
const STALKER_ART_WIDTH = 160;
const STALKER_ART_HEIGHT = 192;
const STALKER_WORLD_HEIGHT = 88;
const WISP_ART_WIDTH = 144;
const WISP_ART_HEIGHT = 160;
const WISP_WORLD_HEIGHT = 72;
const BOSS_ART_WIDTH = 240;
const BOSS_ART_HEIGHT = 240;
const BOSS_WORLD_HEIGHT = 132;
const FROST_AURA_RADIUS = 56;

const HEALTH_BAR_BG = 0x0d1117;
const HEALTH_BAR_BORDER = 0xf3f6fa;
const MITE_BAR_COLOR = 0xff7a6b;
const STALKER_BAR_COLOR = 0x66e3ff;
const WISP_BAR_COLOR = 0x38bdf8;
const BOSS_BAR_COLOR = 0xc084fc;
const HEALTH_BAR_HEIGHT = 5;
const HEALTH_BAR_GAP = 8;

const SMOOTH_MS = 65;
const HIT_FLASH_MS = 140;
const BURST_MS = 420;
const DAWN_VANISH_MS = 950;

interface EnemyVisual {
  id: number;
  kind: EnemyKind;
  targetX: number;
  targetY: number;
  displayX: number;
  displayY: number;
  facingLeft: boolean;
  health: number;
  maxHealth: number;
  attackingFire: boolean;
  hitFlashUntil: number;
  phaseOffset: number;
  shadow: Phaser.GameObjects.Image;
  aura: Phaser.GameObjects.Image;
  sprite: Phaser.GameObjects.Image;
  healthBarBg: Phaser.GameObjects.Rectangle;
  healthBarFill: Phaser.GameObjects.Rectangle;
}

interface Shard {
  x: number;
  y: number;
  radius: number;
}

interface EnemyBurst {
  x: number;
  y: number;
  height: number;
  startedAt: number;
  primaryColor: number;
  rimColor: number;
  shards: Shard[];
  graphics: Phaser.GameObjects.Graphics;
}

interface VanishingEnemy {
  x: number;
  y: number;
  facingLeft: boolean;
  startedAt: number;
  shadow: Phaser.GameObjects.Image;
  aura: Phaser.GameObjects.Image;
  sprite: Phaser.GameObjects.Image;
  wisps: Shard[];
  wispGraphics: Phaser.GameObjects.Graphics;
}

function ensureFrostAuraTexture(scene: Phaser.Scene): void {
  if (scene.textures.exists(FROST_AURA_KEY) === true) {
    return;
  }

  const size = FROST_AURA_RADIUS * 2;
  const texture = scene.textures.createCanvas(FROST_AURA_KEY, size, size);
  if (texture === null) {
    return;
  }

  const context = texture.getContext();
  const center = size / 2;
  const gradient = context.createRadialGradient(center, center, 4, center, center, FROST_AURA_RADIUS);
  gradient.addColorStop(0, 'rgba(92, 232, 255, 0.48)');
  gradient.addColorStop(0.5, 'rgba(56, 152, 224, 0.22)');
  gradient.addColorStop(1, 'rgba(20, 48, 96, 0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);
  texture.refresh();
}

function drawMiteLegs(context: CanvasRenderingContext2D): void {
  context.strokeStyle = '#0c1522';
  context.lineWidth = 6;
  context.lineCap = 'round';
  context.lineJoin = 'round';

  const legOffsets = [
    { startX: 34, startY: 82, midX: 16, midY: 76, endX: 10, endY: 102 },
    { startX: 40, startY: 92, midX: 22, midY: 96, endX: 18, endY: 116 },
    { startX: 52, startY: 98, midX: 40, midY: 108, endX: 36, endY: 120 },
    { startX: 94, startY: 82, midX: 112, midY: 76, endX: 118, endY: 102 },
    { startX: 88, startY: 92, midX: 106, midY: 96, endX: 110, endY: 116 },
    { startX: 76, startY: 98, midX: 88, midY: 108, endX: 92, endY: 120 },
  ];

  let index = 0;
  while (index < legOffsets.length) {
    const leg = legOffsets[index];
    context.beginPath();
    context.moveTo(leg.startX, leg.startY);
    context.lineTo(leg.midX, leg.midY);
    context.lineTo(leg.endX, leg.endY);
    context.stroke();
    index++;
  }
}

function drawMiteSpikes(context: CanvasRenderingContext2D): void {
  const spikes = [
    [
      [42, 46],
      [30, 18],
      [56, 38],
    ],
    [
      [54, 40],
      [64, 10],
      [76, 40],
    ],
    [
      [72, 42],
      [98, 20],
      [88, 48],
    ],
  ];

  context.lineWidth = 4;
  context.lineJoin = 'round';
  context.strokeStyle = '#0c1522';
  context.fillStyle = '#d6f4ff';

  let index = 0;
  while (index < spikes.length) {
    const spike = spikes[index];
    context.beginPath();
    context.moveTo(spike[0][0], spike[0][1]);
    context.lineTo(spike[1][0], spike[1][1]);
    context.lineTo(spike[2][0], spike[2][1]);
    context.closePath();
    context.fill();
    context.stroke();
    index++;
  }
}

function ensureMiteTexture(scene: Phaser.Scene): void {
  if (scene.textures.exists(MITE_KEY) === true) {
    return;
  }

  const texture = scene.textures.createCanvas(MITE_KEY, MITE_ART_SIZE, MITE_ART_SIZE);
  if (texture === null) {
    return;
  }

  const context = texture.getContext();
  drawMiteLegs(context);
  drawMiteSpikes(context);

  const bodyGradient = context.createRadialGradient(54, 62, 6, 64, 72, 40);
  bodyGradient.addColorStop(0, '#eefaff');
  bodyGradient.addColorStop(0.55, '#8bc8ee');
  bodyGradient.addColorStop(1, '#3d74ad');

  context.fillStyle = bodyGradient;
  context.strokeStyle = '#0c1522';
  context.lineWidth = 5;
  context.beginPath();
  context.ellipse(64, 74, 38, 30, 0, 0, Math.PI * 2);
  context.fill();
  context.stroke();

  // subtle ice ridge across the shell
  context.strokeStyle = '#d9f5ff';
  context.lineWidth = 3;
  context.beginPath();
  context.arc(64, 69, 25, Math.PI * 1.15, Math.PI * 1.85);
  context.stroke();

  // fierce glowing amber-red eyes
  const eyePositions = [51, 77];
  let eyeIndex = 0;
  while (eyeIndex < eyePositions.length) {
    const eyeX = eyePositions[eyeIndex];
    context.fillStyle = '#0c1522';
    context.beginPath();
    context.arc(eyeX, 76, 8, 0, Math.PI * 2);
    context.fill();

    context.fillStyle = '#ff5a36';
    context.beginPath();
    context.arc(eyeX, 76, 5.5, 0, Math.PI * 2);
    context.fill();

    context.fillStyle = '#ffe082';
    context.beginPath();
    context.arc(eyeX - 1.5, 74.5, 2.2, 0, Math.PI * 2);
    context.fill();
    eyeIndex++;
  }

  // little frost mandibles
  context.strokeStyle = '#0c1522';
  context.lineWidth = 3.5;
  context.beginPath();
  context.moveTo(56, 92);
  context.lineTo(61, 88);
  context.lineTo(64, 92);
  context.lineTo(67, 88);
  context.lineTo(72, 92);
  context.stroke();

  texture.refresh();
}

function drawStalkerHorns(context: CanvasRenderingContext2D): void {
  const horns = [
    [
      [50, 48],
      [22, 12],
      [62, 34],
    ],
    [
      [110, 48],
      [138, 12],
      [98, 34],
    ],
    [
      [38, 72],
      [10, 52],
      [44, 58],
    ],
    [
      [122, 72],
      [150, 52],
      [116, 58],
    ],
  ];

  context.lineWidth = 4.5;
  context.lineJoin = 'round';
  context.strokeStyle = '#060913';

  let index = 0;
  while (index < horns.length) {
    const horn = horns[index];
    const gradient = context.createLinearGradient(horn[1][0], horn[1][1], horn[0][0], horn[0][1]);
    gradient.addColorStop(0, '#c2f6ff');
    gradient.addColorStop(1, '#3b8ec4');
    context.fillStyle = gradient;

    context.beginPath();
    context.moveTo(horn[0][0], horn[0][1]);
    context.lineTo(horn[1][0], horn[1][1]);
    context.lineTo(horn[2][0], horn[2][1]);
    context.closePath();
    context.fill();
    context.stroke();
    index++;
  }
}

function ensureStalkerTexture(scene: Phaser.Scene): void {
  if (scene.textures.exists(STALKER_KEY) === true) {
    return;
  }

  const texture = scene.textures.createCanvas(STALKER_KEY, STALKER_ART_WIDTH, STALKER_ART_HEIGHT);
  if (texture === null) {
    return;
  }

  const context = texture.getContext();
  drawStalkerHorns(context);

  // dark cloaked frost-wraith silhouette with tattered trailing bottom
  const cloakGradient = context.createLinearGradient(80, 26, 80, 184);
  cloakGradient.addColorStop(0, '#2c426e');
  cloakGradient.addColorStop(0.45, '#172240');
  cloakGradient.addColorStop(1, '#090e1c');

  context.fillStyle = cloakGradient;
  context.strokeStyle = '#050811';
  context.lineWidth = 6;
  context.lineJoin = 'round';
  context.beginPath();
  context.moveTo(80, 24);
  context.quadraticCurveTo(118, 28, 128, 72);
  context.quadraticCurveTo(138, 118, 132, 168);
  context.lineTo(114, 152);
  context.lineTo(100, 180);
  context.lineTo(82, 156);
  context.lineTo(62, 182);
  context.lineTo(48, 154);
  context.lineTo(28, 170);
  context.quadraticCurveTo(22, 118, 32, 72);
  context.quadraticCurveTo(42, 28, 80, 24);
  context.closePath();
  context.fill();
  context.stroke();

  // hooded inner shadow cavity
  context.fillStyle = '#060a14';
  context.beginPath();
  context.ellipse(80, 74, 30, 26, 0, 0, Math.PI * 2);
  context.fill();

  // icy shoulder highlights
  context.strokeStyle = 'rgba(148, 232, 255, 0.45)';
  context.lineWidth = 3.5;
  context.beginPath();
  context.moveTo(42, 56);
  context.quadraticCurveTo(80, 32, 118, 56);
  context.stroke();

  // piercing glowing cyan eyes
  const eyes = [
    { x: 66, tilt: 0.25 },
    { x: 94, tilt: -0.25 },
  ];
  let eyeIndex = 0;
  while (eyeIndex < eyes.length) {
    const eye = eyes[eyeIndex];
    const glow = context.createRadialGradient(eye.x, 72, 1, eye.x, 72, 15);
    glow.addColorStop(0, 'rgba(130, 245, 255, 0.95)');
    glow.addColorStop(0.5, 'rgba(72, 210, 255, 0.45)');
    glow.addColorStop(1, 'rgba(72, 210, 255, 0)');
    context.fillStyle = glow;
    context.beginPath();
    context.arc(eye.x, 72, 15, 0, Math.PI * 2);
    context.fill();

    context.save();
    context.translate(eye.x, 72);
    context.rotate(eye.tilt);
    context.fillStyle = '#e8ffff';
    context.beginPath();
    context.ellipse(0, 0, 8, 3.8, 0, 0, Math.PI * 2);
    context.fill();
    context.restore();
    eyeIndex++;
  }

  // cold fissure mouth
  context.strokeStyle = '#6fe8ff';
  context.lineWidth = 3;
  context.lineCap = 'round';
  context.beginPath();
  context.moveTo(64, 92);
  context.lineTo(72, 88);
  context.lineTo(80, 93);
  context.lineTo(88, 88);
  context.lineTo(96, 92);
  context.stroke();

  texture.refresh();
}

function drawBossShoulderSpikes(context: CanvasRenderingContext2D): void {
  const spikes = [
    [
      [48, 76],
      [22, 24],
      [74, 58],
    ],
    [
      [72, 58],
      [58, 12],
      [96, 48],
    ],
    [
      [168, 58],
      [182, 12],
      [144, 48],
    ],
    [
      [192, 76],
      [218, 24],
      [166, 58],
    ],
  ];

  context.lineWidth = 5;
  context.lineJoin = 'round';
  context.strokeStyle = '#0a1322';

  let index = 0;
  while (index < spikes.length) {
    const spike = spikes[index];
    const gradient = context.createLinearGradient(spike[1][0], spike[1][1], spike[0][0], spike[0][1]);
    gradient.addColorStop(0, '#ffffff');
    gradient.addColorStop(0.5, '#b6ebff');
    gradient.addColorStop(1, '#5897cb');
    context.fillStyle = gradient;

    context.beginPath();
    context.moveTo(spike[0][0], spike[0][1]);
    context.lineTo(spike[1][0], spike[1][1]);
    context.lineTo(spike[2][0], spike[2][1]);
    context.closePath();
    context.fill();
    context.stroke();
    index++;
  }
}

function drawBossFist(context: CanvasRenderingContext2D, isRight: boolean): void {
  context.save();
  if (isRight === true) {
    context.translate(BOSS_ART_WIDTH, 0);
    context.scale(-1, 1);
  }

  const armGradient = context.createLinearGradient(20, 82, 66, 198);
  armGradient.addColorStop(0, '#e8f9ff');
  armGradient.addColorStop(0.5, '#9ed4f2');
  armGradient.addColorStop(1, '#4c80b4');

  context.fillStyle = armGradient;
  context.strokeStyle = '#0a1322';
  context.lineWidth = 6;
  context.lineJoin = 'round';

  // massive hulking upper arm & chunky crystal fist
  context.beginPath();
  context.moveTo(64, 82);
  context.lineTo(30, 96);
  context.lineTo(14, 146);
  context.lineTo(18, 192);
  context.lineTo(44, 204);
  context.lineTo(66, 190);
  context.lineTo(60, 146);
  context.lineTo(74, 114);
  context.closePath();
  context.fill();
  context.stroke();

  // angular ice knuckle ridge on the fist
  context.strokeStyle = '#eefaff';
  context.lineWidth = 3.5;
  context.beginPath();
  context.moveTo(26, 152);
  context.lineTo(42, 162);
  context.lineTo(54, 154);
  context.stroke();

  context.restore();
}

function ensureBossTexture(scene: Phaser.Scene): void {
  if (scene.textures.exists(BOSS_KEY) === true) {
    return;
  }

  const texture = scene.textures.createCanvas(BOSS_KEY, BOSS_ART_WIDTH, BOSS_ART_HEIGHT);
  if (texture === null) {
    return;
  }

  const context = texture.getContext();
  drawBossShoulderSpikes(context);

  // heavy planted pillar legs (grounded brute silhouette, completely distinct from floating Stalker)
  const legGradient = context.createLinearGradient(120, 168, 120, 228);
  legGradient.addColorStop(0, '#7ab5dc');
  legGradient.addColorStop(1, '#396494');
  context.fillStyle = legGradient;
  context.strokeStyle = '#0a1322';
  context.lineWidth = 6;
  context.lineJoin = 'round';

  const legs = [
    [
      [74, 168],
      [108, 168],
      [104, 226],
      [66, 226],
    ],
    [
      [132, 168],
      [166, 168],
      [174, 226],
      [136, 226],
    ],
  ];
  let legIndex = 0;
  while (legIndex < legs.length) {
    const leg = legs[legIndex];
    context.beginPath();
    context.moveTo(leg[0][0], leg[0][1]);
    context.lineTo(leg[1][0], leg[1][1]);
    context.lineTo(leg[2][0], leg[2][1]);
    context.lineTo(leg[3][0], leg[3][1]);
    context.closePath();
    context.fill();
    context.stroke();
    legIndex++;
  }

  // huge wide crystalline arms & blocky fists
  drawBossFist(context, false);
  drawBossFist(context, true);

  // massive broad-shouldered glacier-white armored torso
  const torsoGradient = context.createLinearGradient(120, 56, 120, 186);
  torsoGradient.addColorStop(0, '#f4fcff');
  torsoGradient.addColorStop(0.45, '#b4e4fa');
  torsoGradient.addColorStop(1, '#558ec0');

  context.fillStyle = torsoGradient;
  context.strokeStyle = '#0a1322';
  context.lineWidth = 6.5;
  context.lineJoin = 'round';
  context.beginPath();
  context.moveTo(80, 58);
  context.lineTo(160, 58);
  context.lineTo(192, 84);
  context.lineTo(182, 140);
  context.lineTo(164, 182);
  context.lineTo(120, 190);
  context.lineTo(76, 182);
  context.lineTo(58, 140);
  context.lineTo(48, 84);
  context.closePath();
  context.fill();
  context.stroke();

  // glacier facet lines across chest plates
  context.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(58, 92);
  context.lineTo(96, 114);
  context.lineTo(82, 174);
  context.moveTo(182, 92);
  context.lineTo(144, 114);
  context.lineTo(158, 174);
  context.stroke();

  // radiant magenta-violet crystal core set into the broad ice chest
  const coreGlow = context.createRadialGradient(120, 142, 4, 120, 142, 34);
  coreGlow.addColorStop(0, 'rgba(255, 232, 255, 1)');
  coreGlow.addColorStop(0.42, 'rgba(216, 92, 255, 0.78)');
  coreGlow.addColorStop(1, 'rgba(130, 58, 224, 0)');
  context.fillStyle = coreGlow;
  context.beginPath();
  context.arc(120, 142, 34, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = '#f8d0ff';
  context.strokeStyle = '#0a1322';
  context.lineWidth = 4;
  context.beginPath();
  context.moveTo(120, 118);
  context.lineTo(138, 142);
  context.lineTo(120, 166);
  context.lineTo(102, 142);
  context.closePath();
  context.fill();
  context.stroke();

  // hunched angular yeti/golem head tucked between the ice shoulders
  const headGradient = context.createLinearGradient(120, 40, 120, 108);
  headGradient.addColorStop(0, '#eefaff');
  headGradient.addColorStop(1, '#7bb8de');
  context.fillStyle = headGradient;
  context.strokeStyle = '#0a1322';
  context.lineWidth = 5.5;
  context.beginPath();
  context.moveTo(94, 48);
  context.lineTo(146, 48);
  context.lineTo(158, 76);
  context.lineTo(144, 106);
  context.lineTo(96, 106);
  context.lineTo(82, 76);
  context.closePath();
  context.fill();
  context.stroke();

  // heavy shadowed brow & glowing magenta-pink eyes
  context.fillStyle = '#132038';
  context.beginPath();
  context.moveTo(88, 70);
  context.lineTo(120, 78);
  context.lineTo(152, 70);
  context.lineTo(148, 88);
  context.lineTo(92, 88);
  context.closePath();
  context.fill();

  const eyes = [
    { x: 104, tilt: 0.22 },
    { x: 136, tilt: -0.22 },
  ];
  let eyeIndex = 0;
  while (eyeIndex < eyes.length) {
    const eye = eyes[eyeIndex];
    const glow = context.createRadialGradient(eye.x, 79, 1, eye.x, 79, 16);
    glow.addColorStop(0, 'rgba(255, 240, 255, 1)');
    glow.addColorStop(0.5, 'rgba(232, 84, 255, 0.72)');
    glow.addColorStop(1, 'rgba(180, 56, 232, 0)');
    context.fillStyle = glow;
    context.beginPath();
    context.arc(eye.x, 79, 16, 0, Math.PI * 2);
    context.fill();

    context.save();
    context.translate(eye.x, 79);
    context.rotate(eye.tilt);
    context.fillStyle = '#fff2ff';
    context.beginPath();
    context.ellipse(0, 0, 9.5, 4.2, 0, 0, Math.PI * 2);
    context.fill();
    context.restore();
    eyeIndex++;
  }

  // jagged frost jaw / tusks
  context.fillStyle = '#ffffff';
  context.strokeStyle = '#0a1322';
  context.lineWidth = 3;
  const tusks = [
    [
      [100, 102],
      [106, 92],
      [112, 102],
    ],
    [
      [128, 102],
      [134, 92],
      [140, 102],
    ],
  ];
  let tuskIndex = 0;
  while (tuskIndex < tusks.length) {
    const tusk = tusks[tuskIndex];
    context.beginPath();
    context.moveTo(tusk[0][0], tusk[0][1]);
    context.lineTo(tusk[1][0], tusk[1][1]);
    context.lineTo(tusk[2][0], tusk[2][1]);
    context.closePath();
    context.fill();
    context.stroke();
    tuskIndex++;
  }

  texture.refresh();
}

function createShard(maxReach: number): Shard {
  const angle = Math.random() * Math.PI * 2;
  const reach = Phaser.Math.FloatBetween(12, maxReach);
  return {
    x: Math.cos(angle) * reach,
    y: Math.sin(angle) * reach,
    radius: Phaser.Math.FloatBetween(2.5, 6.5),
  };
}

function ensureWispTexture(scene: Phaser.Scene): void {
  if (scene.textures.exists(WISP_KEY) === true) {
    return;
  }

  const texture = scene.textures.createCanvas(WISP_KEY, WISP_ART_WIDTH, WISP_ART_HEIGHT);
  if (texture === null) {
    return;
  }

  const context = texture.getContext();

  // outer crackling blue frostfire flame crown
  const outerFlame = context.createLinearGradient(72, 10, 72, 148);
  outerFlame.addColorStop(0, '#e6ffff');
  outerFlame.addColorStop(0.35, '#46d8ff');
  outerFlame.addColorStop(0.75, '#1d6ce8');
  outerFlame.addColorStop(1, '#10296b');

  context.fillStyle = outerFlame;
  context.strokeStyle = '#071329';
  context.lineWidth = 5;
  context.lineJoin = 'round';
  context.beginPath();
  context.moveTo(72, 10);
  context.quadraticCurveTo(96, 38, 104, 62);
  context.quadraticCurveTo(124, 52, 118, 86);
  context.quadraticCurveTo(120, 122, 92, 142);
  context.quadraticCurveTo(72, 152, 52, 142);
  context.quadraticCurveTo(24, 122, 26, 86);
  context.quadraticCurveTo(20, 52, 40, 62);
  context.quadraticCurveTo(48, 38, 72, 10);
  context.closePath();
  context.fill();
  context.stroke();

  // bright inner frostfire tongue
  const innerFlame = context.createRadialGradient(72, 90, 6, 72, 86, 42);
  innerFlame.addColorStop(0, '#ffffff');
  innerFlame.addColorStop(0.45, '#8cf2ff');
  innerFlame.addColorStop(1, 'rgba(38, 148, 255, 0)');
  context.fillStyle = innerFlame;
  context.beginPath();
  context.ellipse(72, 92, 34, 42, 0, 0, Math.PI * 2);
  context.fill();

  // dark crystalline mask core inside the blue flame
  context.fillStyle = '#0a1630';
  context.strokeStyle = '#6fe8ff';
  context.lineWidth = 2.5;
  context.beginPath();
  context.moveTo(72, 58);
  context.lineTo(94, 88);
  context.lineTo(72, 118);
  context.lineTo(50, 88);
  context.closePath();
  context.fill();
  context.stroke();

  // sharp glowing frostfire eyes
  const eyeOffsets = [
    { x: 62, tilt: 0.28 },
    { x: 82, tilt: -0.28 },
  ];
  let eyeIndex = 0;
  while (eyeIndex < eyeOffsets.length) {
    const eye = eyeOffsets[eyeIndex];
    context.save();
    context.translate(eye.x, 86);
    context.rotate(eye.tilt);
    context.fillStyle = '#ffffff';
    context.beginPath();
    context.ellipse(0, 0, 6.5, 3.2, 0, 0, Math.PI * 2);
    context.fill();
    context.restore();
    eyeIndex++;
  }

  // orbiting blue flame sparks around the wisp
  const sparks = [
    { x: 20, y: 44, r: 5 },
    { x: 124, y: 48, r: 4.5 },
    { x: 112, y: 126, r: 4 },
  ];
  let sparkIndex = 0;
  while (sparkIndex < sparks.length) {
    const spark = sparks[sparkIndex];
    context.fillStyle = '#9ef6ff';
    context.strokeStyle = '#1854c4';
    context.lineWidth = 2.5;
    context.beginPath();
    context.arc(spark.x, spark.y, spark.r, 0, Math.PI * 2);
    context.fill();
    context.stroke();
    sparkIndex++;
  }

  texture.refresh();
}

// draws and animates the co-op day (mite) and night (stalker) enemies from server snapshots
export class Enemies {
  private readonly scene: Phaser.Scene;
  private readonly byId = new Map<number, EnemyVisual>();
  private bursts: EnemyBurst[] = [];
  private vanishing: VanishingEnemy[] = [];
  private currentRoundPhase: RoundPhase | null = null;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  get(id: number): Position | undefined {
    const visual = this.byId.get(id);
    if (visual === undefined) {
      return undefined;
    }
    return { x: visual.displayX, y: visual.displayY };
  }

  flashHit(id: number): void {
    const visual = this.byId.get(id);
    if (visual === undefined) {
      return;
    }
    visual.hitFlashUntil = performance.now() + HIT_FLASH_MS;
  }

  sync(states: readonly EnemyState[], roundPhase: RoundPhase | null = null): void {
    const now = performance.now();
    this.currentRoundPhase = roundPhase;
    const seen = new Set<number>();

    let index = 0;
    while (index < states.length) {
      const state = states[index];
      seen.add(state.id);
      const existing = this.byId.get(state.id);

      if (existing === undefined) {
        this.byId.set(state.id, this.createVisual(state));
      } else {
        if (state.health < existing.health) {
          existing.hitFlashUntil = now + HIT_FLASH_MS;
        }
        const deltaX = state.x - existing.targetX;
        if (Math.abs(deltaX) > 0.5) {
          existing.facingLeft = deltaX < 0;
        }
        existing.targetX = state.x;
        existing.targetY = state.y;
        existing.health = state.health;
        existing.maxHealth = state.maxHealth;
        existing.attackingFire = state.attackingFire;
      }

      index++;
    }

    const entries = Array.from(this.byId.entries());
    let removeIndex = 0;
    while (removeIndex < entries.length) {
      const [id, visual] = entries[removeIndex];
      if (seen.has(id) === false) {
        if (visual.kind === 'stalker' && roundPhase === 'day') {
          this.startDawnVanish(visual, now);
        } else {
          this.spawnDeathBurst(visual);
          this.destroyVisual(visual);
        }
        this.byId.delete(id);
      }
      removeIndex++;
    }
  }

  place(view: Perspective, delta: number, now: number): void {
    const realNow = performance.now();
    const smoothFactor = 1 - Math.exp(-delta / SMOOTH_MS);

    const visuals = Array.from(this.byId.values());
    let index = 0;
    while (index < visuals.length) {
      this.placeVisual(visuals[index], view, smoothFactor, now, realNow);
      index++;
    }

    const remainingBursts: EnemyBurst[] = [];
    let burstIndex = 0;
    while (burstIndex < this.bursts.length) {
      const burst = this.bursts[burstIndex];
      if (this.placeBurst(burst, view, realNow) === true) {
        remainingBursts.push(burst);
      }
      burstIndex++;
    }
    this.bursts = remainingBursts;

    const remainingVanishing: VanishingEnemy[] = [];
    let vanishIndex = 0;
    while (vanishIndex < this.vanishing.length) {
      const item = this.vanishing[vanishIndex];
      if (this.placeVanishing(item, view, realNow) === true) {
        remainingVanishing.push(item);
      }
      vanishIndex++;
    }
    this.vanishing = remainingVanishing;
  }

  clear(): void {
    const visuals = Array.from(this.byId.values());
    let index = 0;
    while (index < visuals.length) {
      this.destroyVisual(visuals[index]);
      index++;
    }
    this.byId.clear();

    let burstIndex = 0;
    while (burstIndex < this.bursts.length) {
      this.bursts[burstIndex].graphics.destroy();
      burstIndex++;
    }
    this.bursts = [];

    let vanishIndex = 0;
    while (vanishIndex < this.vanishing.length) {
      this.destroyVanishing(this.vanishing[vanishIndex]);
      vanishIndex++;
    }
    this.vanishing = [];
    this.currentRoundPhase = null;
  }

  private createVisual(state: EnemyState): EnemyVisual {
    ensureFrostAuraTexture(this.scene);
    let textureKey = MITE_KEY;
    let barWidth = 38;
    let barColor = MITE_BAR_COLOR;
    if (state.kind === 'boss') {
      ensureBossTexture(this.scene);
      textureKey = BOSS_KEY;
      barWidth = 84;
      barColor = BOSS_BAR_COLOR;
    } else if (state.kind === 'stalker') {
      ensureStalkerTexture(this.scene);
      textureKey = STALKER_KEY;
      barWidth = 56;
      barColor = STALKER_BAR_COLOR;
    } else if (state.kind === 'wisp') {
      ensureWispTexture(this.scene);
      textureKey = WISP_KEY;
      barWidth = 48;
      barColor = WISP_BAR_COLOR;
    } else {
      ensureMiteTexture(this.scene);
    }

    const shadow = createCharacterShadow(this.scene);
    const aura = this.scene.add.image(0, 0, FROST_AURA_KEY).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
    const sprite = this.scene.add.image(0, 0, textureKey).setOrigin(0.5, 0.92);
    const healthBarBg = this.scene.add
      .rectangle(0, 0, barWidth, HEALTH_BAR_HEIGHT, HEALTH_BAR_BG, 0.85)
      .setOrigin(0.5, 1)
      .setStrokeStyle(1, HEALTH_BAR_BORDER, 0.3)
      .setVisible(false);
    const healthBarFill = this.scene.add
      .rectangle(0, 0, barWidth, HEALTH_BAR_HEIGHT, barColor, 1)
      .setOrigin(0, 1)
      .setVisible(false);

    return {
      id: state.id,
      kind: state.kind,
      targetX: state.x,
      targetY: state.y,
      displayX: state.x,
      displayY: state.y,
      facingLeft: state.x > FIRE.x,
      health: state.health,
      maxHealth: state.maxHealth,
      attackingFire: state.attackingFire,
      hitFlashUntil: 0,
      phaseOffset: (state.id * 1.37) % (Math.PI * 2),
      shadow,
      aura,
      sprite,
      healthBarBg,
      healthBarFill,
    };
  }

  private placeVisual(
    visual: EnemyVisual,
    view: Perspective,
    smoothFactor: number,
    sceneNow: number,
    realNow: number,
  ): void {
    visual.displayX = visual.displayX + (visual.targetX - visual.displayX) * smoothFactor;
    visual.displayY = visual.displayY + (visual.targetY - visual.displayY) * smoothFactor;

    const at = view.project(visual.displayX, visual.displayY);
    const timeSec = sceneNow / 1000 + visual.phaseOffset;
    const isFlashing = realNow < visual.hitFlashUntil;

    let baseScale = (MITE_WORLD_HEIGHT / MITE_ART_SIZE) * at.scale;
    let hoverPx = Math.abs(Math.sin(timeSec * 9)) * 4.5;
    let tilt = Math.sin(timeSec * 9) * 0.08;
    let shadowScale = 0.62;
    let worldHeight = MITE_WORLD_HEIGHT;
    let showAura = false;
    let auraScale = 0.7;
    let auraAlpha = 0.45;

    if (visual.kind === 'boss') {
      baseScale = (BOSS_WORLD_HEIGHT / BOSS_ART_HEIGHT) * at.scale;
      hoverPx = Math.abs(Math.sin(timeSec * 4.4)) * 4;
      tilt = Math.sin(timeSec * 4.4) * 0.055;
      shadowScale = 1.85;
      worldHeight = BOSS_WORLD_HEIGHT;
      showAura = true;
      auraScale = 1.55 + Math.sin(timeSec * 2.6) * 0.14;
      auraAlpha = 0.52;
    } else if (visual.kind === 'wisp') {
      baseScale = (WISP_WORLD_HEIGHT / WISP_ART_HEIGHT) * at.scale;
      hoverPx = 14 + Math.sin(timeSec * 5.2) * 6;
      tilt = Math.sin(timeSec * 3.8) * 0.08;
      shadowScale = 0.72 - Math.sin(timeSec * 5.2) * 0.08;
      worldHeight = WISP_WORLD_HEIGHT;
      showAura = true;
      auraScale = 1.05 + Math.sin(timeSec * 6.5) * 0.16;
      auraAlpha = 0.62;
    } else if (visual.kind === 'stalker') {
      baseScale = (STALKER_WORLD_HEIGHT / STALKER_ART_HEIGHT) * at.scale;
      hoverPx = 6 + Math.sin(timeSec * 3.2) * 4.5;
      tilt = Math.sin(timeSec * 2.4) * 0.045;
      shadowScale = 1.05 - Math.sin(timeSec * 3.2) * 0.08;
      worldHeight = STALKER_WORLD_HEIGHT;
      showAura = true;
      if (visual.attackingFire === true) {
        const pulse = 0.5 + 0.5 * Math.sin(timeSec * 12);
        auraScale = 1.15 + pulse * 0.45;
        auraAlpha = 0.7 + pulse * 0.3;
        hoverPx = 8 + pulse * 5;
        tilt = Math.sin(timeSec * 12) * 0.1;
      } else {
        auraScale = 0.85 + Math.sin(timeSec * 3.2) * 0.08;
        auraAlpha = 0.38;
      }
    }

    const burningInDaylight = visual.kind === 'stalker' && this.currentRoundPhase === 'day';

    let recoilScale = 1;
    if (isFlashing === true) {
      recoilScale = 1.14;
      let flashColor = 0xdcf6ff;
      if (burningInDaylight === true) {
        flashColor = 0xffe0a3;
      }
      visual.sprite.setTint(flashColor).setTintMode(Phaser.TintModes.FILL);
    } else if (burningInDaylight === true) {
      visual.sprite.setTint(0xffd28a).setTintMode(Phaser.TintModes.MULTIPLY);
    } else {
      visual.sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    }

    if (burningInDaylight === true) {
      visual.aura.setTint(0xffb74d);
      auraAlpha = Math.max(auraAlpha, 0.65);
    } else if (visual.kind === 'wisp') {
      visual.aura.setTint(0x38bdf8);
    } else {
      visual.aura.clearTint();
    }

    visual.shadow
      .setPosition(at.x, at.y)
      .setScale(at.scale * shadowScale, at.groundScaleY * shadowScale)
      .setDepth(at.y - 0.5);

    visual.aura
      .setVisible(showAura)
      .setPosition(at.x, at.y - worldHeight * 0.35 * at.scale)
      .setScale(at.scale * auraScale)
      .setAlpha(auraAlpha)
      .setDepth(at.y - 0.2);

    visual.sprite
      .setPosition(at.x, at.y - hoverPx * at.scale)
      .setScale(baseScale * recoilScale)
      .setFlipX(visual.facingLeft)
      .setRotation(tilt)
      .setDepth(at.y);

    const showBar =
      visual.kind === 'boss' || visual.kind === 'stalker' || visual.kind === 'wisp' || visual.health < visual.maxHealth;
    if (showBar === true && visual.maxHealth > 0) {
      const ratio = Phaser.Math.Clamp(visual.health / visual.maxHealth, 0, 1);
      const barWidth = visual.healthBarBg.width;
      const barY = at.y - (worldHeight + hoverPx + HEALTH_BAR_GAP) * at.scale;
      visual.healthBarBg
        .setVisible(true)
        .setPosition(at.x, barY)
        .setScale(at.scale)
        .setDepth(at.y + 1);
      visual.healthBarFill
        .setVisible(ratio > 0)
        .setPosition(at.x - (barWidth * at.scale) / 2, barY)
        .setScale(at.scale)
        .setSize(barWidth * ratio, HEALTH_BAR_HEIGHT)
        .setDepth(at.y + 1.1);
    } else {
      visual.healthBarBg.setVisible(false);
      visual.healthBarFill.setVisible(false);
    }
  }

  private spawnDeathBurst(visual: EnemyVisual): void {
    if (document.hidden === true) {
      return;
    }

    let shardCount = 12;
    let maxReach = 42;
    let height = MITE_WORLD_HEIGHT * 0.5;
    let primaryColor = 0xbcecff;
    let rimColor = 0x3d74ad;

    if (visual.kind === 'boss') {
      shardCount = 32;
      maxReach = 96;
      height = BOSS_WORLD_HEIGHT * 0.45;
      primaryColor = 0xc8a4ff;
      rimColor = 0x261a5c;
    } else if (visual.kind === 'stalker') {
      shardCount = 20;
      maxReach = 64;
      height = STALKER_WORLD_HEIGHT * 0.45;
      primaryColor = 0x7ae8ff;
      rimColor = 0x162242;
    } else if (visual.kind === 'wisp') {
      shardCount = 18;
      maxReach = 58;
      height = WISP_WORLD_HEIGHT * 0.5;
      primaryColor = 0x6ce8ff;
      rimColor = 0x1d4ed8;
    }

    const shards: Shard[] = [];
    let index = 0;
    while (index < shardCount) {
      shards.push(createShard(maxReach));
      index++;
    }

    this.bursts.push({
      x: visual.displayX,
      y: visual.displayY,
      height,
      startedAt: performance.now(),
      primaryColor,
      rimColor,
      shards,
      graphics: this.scene.add.graphics(),
    });
  }

  private placeBurst(burst: EnemyBurst, view: Perspective, realNow: number): boolean {
    const progress = (realNow - burst.startedAt) / BURST_MS;
    if (progress >= 1) {
      burst.graphics.destroy();
      return false;
    }

    const at = view.project(burst.x, burst.y);
    const spread = 1 - (1 - progress) ** 2;
    burst.graphics
      .clear()
      .setPosition(at.x, at.y - burst.height * at.scale)
      .setScale(at.scale)
      .setAlpha(1 - progress ** 2)
      .setDepth(at.y + 0.8);

    let index = 0;
    while (index < burst.shards.length) {
      const shard = burst.shards[index];
      const shardX = shard.x * spread;
      const shardY = shard.y * spread - 12 * progress + 22 * progress ** 2;
      const radius = shard.radius * (1 - progress * 0.65);
      burst.graphics.fillStyle(burst.rimColor).fillCircle(shardX, shardY + 1, radius + 1);
      burst.graphics.fillStyle(burst.primaryColor).fillCircle(shardX, shardY, radius);
      index++;
    }

    return true;
  }

  private startDawnVanish(visual: EnemyVisual, startedAt: number): void {
    visual.healthBarBg.destroy();
    visual.healthBarFill.destroy();

    if (document.hidden === true) {
      visual.shadow.destroy();
      visual.aura.destroy();
      visual.sprite.destroy();
      return;
    }

    const wisps: Shard[] = [];
    let index = 0;
    while (index < 14) {
      wisps.push({
        x: Phaser.Math.FloatBetween(-28, 28),
        y: Phaser.Math.FloatBetween(-10, 32),
        radius: Phaser.Math.FloatBetween(2.2, 5.2),
      });
      index++;
    }

    visual.sprite.setTint(0xdcf4ff).setTintMode(Phaser.TintModes.ADD);
    this.vanishing.push({
      x: visual.displayX,
      y: visual.displayY,
      facingLeft: visual.facingLeft,
      startedAt,
      shadow: visual.shadow,
      aura: visual.aura,
      sprite: visual.sprite,
      wisps,
      wispGraphics: this.scene.add.graphics(),
    });
  }

  private placeVanishing(item: VanishingEnemy, view: Perspective, realNow: number): boolean {
    const progress = (realNow - item.startedAt) / DAWN_VANISH_MS;
    if (progress >= 1) {
      this.destroyVanishing(item);
      return false;
    }

    const at = view.project(item.x, item.y);
    const eased = 1 - (1 - progress) ** 2;
    const fade = Math.max(0, 1 - progress ** 1.5);
    const baseScale = (STALKER_WORLD_HEIGHT / STALKER_ART_HEIGHT) * at.scale;
    const liftPx = 6 + eased * 62;
    const sway = Math.sin(progress * Math.PI * 3) * 0.08;

    item.shadow
      .setPosition(at.x, at.y)
      .setScale(at.scale * (1.05 * fade), at.groundScaleY * (1.05 * fade))
      .setAlpha(fade * 0.85)
      .setDepth(at.y - 0.5);

    item.aura
      .setVisible(true)
      .setPosition(at.x, at.y - (STALKER_WORLD_HEIGHT * 0.35 + liftPx * 0.6) * at.scale)
      .setScale(at.scale * (0.95 + eased * 0.9))
      .setAlpha(fade * 0.55)
      .setDepth(at.y - 0.2);

    item.sprite
      .setPosition(at.x, at.y - liftPx * at.scale)
      .setScale(baseScale * (1 - progress * 0.42), baseScale * (1 + progress * 0.28))
      .setFlipX(item.facingLeft)
      .setRotation(sway)
      .setAlpha(fade)
      .setDepth(at.y);

    item.wispGraphics
      .clear()
      .setPosition(at.x, at.y - STALKER_WORLD_HEIGHT * 0.4 * at.scale)
      .setScale(at.scale)
      .setAlpha(fade)
      .setDepth(at.y + 0.6);

    let index = 0;
    while (index < item.wisps.length) {
      const wisp = item.wisps[index];
      const wispX = wisp.x * (1 + eased * 0.65) + Math.sin(progress * 6 + index) * 4;
      const wispY = wisp.y - eased * 78;
      const radius = wisp.radius * (1 - progress * 0.55);
      item.wispGraphics.fillStyle(0xbceeff, 0.7).fillCircle(wispX, wispY, radius + 1.2);
      item.wispGraphics.fillStyle(0xfff4d6, 0.9).fillCircle(wispX, wispY, radius);
      index++;
    }

    return true;
  }

  private destroyVanishing(item: VanishingEnemy): void {
    item.shadow.destroy();
    item.aura.destroy();
    item.sprite.destroy();
    item.wispGraphics.destroy();
  }

  private destroyVisual(visual: EnemyVisual): void {
    visual.shadow.destroy();
    visual.aura.destroy();
    visual.sprite.destroy();
    visual.healthBarBg.destroy();
    visual.healthBarFill.destroy();
  }
}

import Phaser from 'phaser';
import { MAP, createGround } from '../world/Ground.ts';
import { Campfire } from '../entities/Campfire.ts';
import { Player } from '../entities/Player.ts';
import { MoveInput } from '../input/MoveInput.ts';
import { FollowCamera } from '../camera/FollowCamera.ts';

// builds the world and wires the parts together
export class MainScene extends Phaser.Scene {
  private player!: Player;
  private moveInput!: MoveInput;
  private followCamera!: FollowCamera;

  constructor() {
    super('main');
  }

  create() {
    const cx = MAP.width / 2;
    const cy = MAP.height / 2;

    createGround(this);
    new Campfire(this, cx, cy);
    this.player = new Player(this, cx, cy + 100);

    this.moveInput = new MoveInput(this);
    this.followCamera = new FollowCamera(this, this.player);
  }

  update(_time: number, delta: number) {
    this.player.move(this.moveInput.direction(), delta);
    this.followCamera.update(delta);
  }
}

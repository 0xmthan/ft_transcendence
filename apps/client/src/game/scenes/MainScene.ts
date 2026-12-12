import Phaser from 'phaser';
import { MAP, createGround } from '../world/Ground.ts';
import { Campfire } from '../entities/Campfire.ts';
import { Player } from '../entities/Player.ts';
import { MoveInput } from '../input/MoveInput.ts';
import { FollowCamera } from '../camera/FollowCamera.ts';

export const PLAYING = 'playing';
export const USERNAME = 'username';

// builds the world and wires the parts together
export class MainScene extends Phaser.Scene {
  private player!: Player;
  private moveInput!: MoveInput;
  private followCamera!: FollowCamera;
  private playing = false;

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

    this.watchRegistry(PLAYING, (value) => this.setPlaying(value === true));
    this.watchRegistry(USERNAME, (value) => this.player.setName(typeof value === 'string' ? value : null));
  }

  private watchRegistry(key: string, apply: (value: unknown) => void) {
    apply(this.registry.get(key));
    const onChange = (_parent: unknown, value: unknown) => apply(value);
    this.registry.events.on(`changedata-${key}`, onChange);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.registry.events.off(`changedata-${key}`, onChange);
    });
  }

  update(_time: number, delta: number) {
    if (this.playing) {
      this.player.move(this.moveInput.direction(), delta);
    }
    this.followCamera.update(delta);
  }

  // turning the keyboard manager off..
  private setPlaying(playing: boolean) {
    this.playing = playing;
    const keyboard = this.input.keyboard!;
    keyboard.manager.enabled = playing;
    keyboard.resetKeys();
  }
}

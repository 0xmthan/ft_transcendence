import Phaser from 'phaser';
import type { GameSnapshot } from '@ft/shared';
import { socket } from '../../realtime/socket.ts';
import { MAP, createGround } from '../world/Ground.ts';
import { Campfire } from '../entities/Campfire.ts';
import { Players } from '../entities/Players.ts';
import { InputSender } from '../input/InputSender.ts';
import { MoveInput, NO_KEYS } from '../input/MoveInput.ts';
import { FollowCamera } from '../camera/FollowCamera.ts';

export const PLAYING = 'playing';
// our user id while we are in a room, null otherwise
export const SELF_ID = 'selfId';

// builds the world and wires the parts together
export class MainScene extends Phaser.Scene {
  private campfire!: Campfire;
  private players!: Players;
  private moveInput!: MoveInput;
  private inputSender!: InputSender;
  private followCamera!: FollowCamera;
  private playing = false;
  private selfId: number | null = null;

  constructor() {
    super('main');
  }

  create() {
    createGround(this);
    this.campfire = new Campfire(this, MAP.width / 2, MAP.height / 2);
    this.players = new Players(this);

    this.moveInput = new MoveInput(this);
    this.inputSender = new InputSender();
    this.followCamera = new FollowCamera(this, this.campfire.body);

    this.watchRegistry(PLAYING, (value) => this.setPlaying(value === true));
    this.watchRegistry(SELF_ID, (value) => this.setSelfId(typeof value === 'number' ? value : null));

    const onState = (snapshot: GameSnapshot) => this.applySnapshot(snapshot);
    const onHidden = () => this.releaseKeys();
    socket.on('state', onState);
    this.game.events.on(Phaser.Core.Events.HIDDEN, onHidden);

    // destroying the game (React unmount) doesn't emit SHUTDOWN, only DESTROY
    const cleanUp = () => {
      socket.off('state', onState);
      this.game.events.off(Phaser.Core.Events.HIDDEN, onHidden);
    };
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, cleanUp);
    this.events.once(Phaser.Scenes.Events.DESTROY, cleanUp);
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
    if (this.selfId !== null) {
      this.inputSender.send(this.playing ? this.moveInput.held() : NO_KEYS);
    }
    this.followCamera.update(delta);
  }

  private applySnapshot(snapshot: GameSnapshot) {
    if (this.selfId === null) return;
    this.players.sync(snapshot.players, this.selfId);
    this.followCamera.follow(this.players.get(this.selfId) ?? this.campfire.body);
  }

  private setSelfId(selfId: number | null) {
    this.selfId = selfId;
    if (selfId !== null) return;
    this.players.clear();
    this.followCamera.follow(this.campfire.body);
  }

  // turning the keyboard manager off..
  private setPlaying(playing: boolean) {
    this.playing = playing;
    const keyboard = this.input.keyboard!;
    keyboard.manager.enabled = playing;
    keyboard.resetKeys();
  }

  // update() stops in a hidden tab, so without this the server would keep us walking
  private releaseKeys() {
    this.input.keyboard!.resetKeys();
    if (this.selfId !== null) this.inputSender.send(NO_KEYS);
  }
}

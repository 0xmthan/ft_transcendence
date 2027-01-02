import Phaser from 'phaser';
import {
  BOSS_THROW,
  DUEL,
  MAP,
  FIRE,
  HEALTH,
  SCENERY,
  SNOWBALL_MODES,
  WISP_THROW,
  getFireRadius,
  getSpeedMultiplier,
  normalizeSnowballDirection,
  snowRadius,
  type GameSnapshot,
  type HeldKeys,
  type MatchResult,
  type PlayerProjectileKind,
  type PlayerState,
  type ProjectileKind,
  type RoomMode,
  type Signal,
  type SnowballHitEvent,
} from '@ft/shared';
import { roundTripMs } from '../../realtime/latency.ts';
import { socket } from '../../realtime/socket.ts';
import { DEFAULT_CHARACTER, type CharacterConfig } from '../../character/config.ts';
import { CHARACTER_HEIGHT, CharacterSkins } from '../entities/CharacterSkins.ts';
import { Campers } from '../entities/Campers.ts';
import { MenuCharacter, SEAT } from '../entities/MenuCharacter.ts';
import { Ground, loadGround } from '../world/Ground.ts';
import { loadRocks, Rocks } from '../world/Rocks.ts';
import { loadScenery, Scenery } from '../world/Scenery.ts';
import { FIRE_LEVELS, FireArt, loadFireArt } from '../world/FireArt.ts';
import { FireGlow, loadFireGlow } from '../world/FireGlow.ts';
import { Night } from '../world/Night.ts';
import { Campfire } from '../entities/Campfire.ts';
import { Enemies } from '../entities/Enemies.ts';
import { FirePrompt } from '../entities/FirePrompt.ts';
import { Players } from '../entities/Players.ts';
import { loadResources, Resources } from '../entities/Resources.ts';
import { Snowballs, SNOWBALL_HEIGHT } from '../entities/Snowballs.ts';
import { InputSender } from '../input/InputSender.ts';
import { MoveInput, NO_KEYS } from '../input/MoveInput.ts';
import { listenForSignals } from '../input/signals.ts';
import { listenForThrows } from '../input/ThrowInput.ts';
import { DebugOverlay } from '../debug/DebugOverlay.ts';
import type { DebugWorld } from '../debug/DebugWorld.ts';
import { GameSounds } from '../sound/GameSounds.ts';
import { FollowCamera } from '../camera/FollowCamera.ts';
import { Interpolation } from '../net/Interpolation.ts';
import { Prediction } from '../net/Prediction.ts';
import { Perspective } from '../view/Perspective.ts';
import { ServerClock } from '../net/ServerClock.ts';

export const PLAYING = 'playing';
// our user id while we are in a room, null otherwise
export const SELF_ID = 'selfId';
// the other players while we are in the lobby, null otherwise
export const CAMPERS = 'campers';
// a DebugWorld while it replaces the server, null otherwise
export const DEBUG_WORLD = 'debugWorld';
export const CHARACTER = 'character';
export const CUSTOMISING = 'customising';
export const MUTED = 'muted';

export interface Customising {
  config: CharacterConfig;
  facing: number;
  size: number;
  look: number;
}

// game cam zoom.. menu is 1
const GAME_ZOOM = 1.4;
const LOBBY_ZOOM = 1.25;

// no update for this long means the connection is stuck..
// stop predicting instead of running ahead alone
const STALLED_MS = 1000;

const FIRE_POINT = { x: FIRE.x, y: FIRE.y };
// world px between the fire levels the debug world lines up
const FIRE_PREVIEW_GAP = 200;

// builds the world and wires the parts together
export class MainScene extends Phaser.Scene {
  private campfire!: Campfire;
  private resources!: Resources;
  private rocks!: Rocks;
  private scenery!: Scenery;
  private fireArt!: FireArt;
  private fireGlow!: FireGlow;
  // the debug world shows the other levels above and below the fire, without light
  private firePreviews: FireArt[] = [];
  private ground!: Ground;
  private skins!: CharacterSkins;
  private menuCharacter!: MenuCharacter;
  private character: CharacterConfig = DEFAULT_CHARACTER;
  private customising: Customising | null = null;
  private night!: Night;
  private players!: Players;
  private enemies!: Enemies;
  private firePrompt!: FirePrompt;
  private snowballs!: Snowballs;
  private moveInput!: MoveInput;
  private inputSender!: InputSender;
  private followCamera!: FollowCamera;
  private sounds!: GameSounds;
  private readonly clock = new ServerClock();
  private readonly prediction = new Prediction();
  private readonly interpolation = new Interpolation();
  private lastSnapshotAt = 0;
  private mode: RoomMode = 'coop';
  private matchStarted = false;
  private matchEnded = false;
  private duelPaused = false;
  private selfFrozenOut = false;
  private playing = false;
  // from the server, or from the debug world
  private fireLevel = 1;
  private selfId: number | null = null;
  private inLobby = false;
  private campers!: Campers;
  private debugWorld: DebugWorld | null = null;
  private debugOverlay: DebugOverlay | null = null;
  private readonly perspective = new Perspective();

  constructor() {
    super('main');
  }

  preload() {
    loadRocks(this);
    loadScenery(this);
    loadResources(this);
    loadFireArt(this);
    loadFireGlow(this);
    loadGround(this);
  }

  create() {
    this.ground = new Ground(this, this.perspective);
    this.campfire = new Campfire(this, MAP.width / 2, MAP.height / 2);
    // the drawings replace the placeholder square and its glow
    this.campfire.container.setVisible(false);
    this.fireGlow = new FireGlow(this, 1);
    this.fireArt = new FireArt(this, 1);
    this.resources = new Resources(this);
    this.rocks = new Rocks(this);
    this.scenery = new Scenery(this);
    this.scenery.show(SCENERY);
    this.skins = new CharacterSkins(this);
    this.players = new Players(this, this.skins);
    this.enemies = new Enemies(this);
    this.firePrompt = new FirePrompt(this);
    this.snowballs = new Snowballs(this);
    this.campers = new Campers(this, this.skins);
    this.menuCharacter = new MenuCharacter(this, this.skins);
    this.night = new Night(this, this.perspective);

    this.moveInput = new MoveInput(this);
    this.inputSender = new InputSender();
    listenForThrows(this, (x, y, kind) => this.throwSnowball(x, y, kind));
    this.followCamera = new FollowCamera(this, FIRE_POINT, this.perspective);

    this.sounds = new GameSounds(this);

    this.watchRegistry(MUTED, (value) => this.sound.setMute(value === true));
    this.watchRegistry(CHARACTER, (value) => this.setCharacter(value as CharacterConfig | undefined));
    this.watchRegistry(CUSTOMISING, (value) => this.setCustomising((value as Customising | null | undefined) ?? null));
    this.watchRegistry(PLAYING, (value) => this.setPlaying(value === true));
    this.watchRegistry(SELF_ID, (value) => this.setSelfId(typeof value === 'number' ? value : null));
    this.watchRegistry(CAMPERS, (value) => this.setCampers((value as PlayerState[] | null | undefined) ?? null));
    this.watchRegistry(DEBUG_WORLD, (value) => this.setDebugWorld((value as DebugWorld | null | undefined) ?? null));

    const onState = (snapshot: GameSnapshot) => this.applySnapshot(snapshot);
    const onSignal = ({ userId, signal }: { userId: number; signal: Signal }) => this.showSignal(userId, signal);
    const onHit = (event: SnowballHitEvent) => this.hitSnowball(event);
    const onEnded = (result: MatchResult) => this.playMatchEndSound(result);
    const onHidden = () => this.releaseKeys();
    const stopSignals = listenForSignals((signal) => this.sendSignal(signal));
    socket.on('state', onState);
    socket.on('player:signal', onSignal);
    socket.on('snowball:hit', onHit);
    socket.on('room:ended', onEnded);
    this.game.events.on(Phaser.Core.Events.HIDDEN, onHidden);

    // destroying the game (React unmount) doesn't emit SHUTDOWN, only DESTROY
    const cleanUp = () => {
      socket.off('state', onState);
      socket.off('player:signal', onSignal);
      stopSignals();
      socket.off('snowball:hit', onHit);
      socket.off('room:ended', onEnded);
      this.game.events.off(Phaser.Core.Events.HIDDEN, onHidden);
      this.skins.close();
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
    if (this.matchEnded === true && this.debugWorld === null) {
      this.followCamera.update(delta);
      this.night.update(0, this.fireLevel, this.players.lights);
      this.placeWorld(0);
      return;
    }
    if (this.debugWorld !== null) {
      this.updateDebugWorld(this.debugWorld, delta);
    } else if (this.selfId !== null) {
      let heldKeys = NO_KEYS;
      if (this.playing === true && this.duelPaused === false && this.selfFrozenOut === false) {
        heldKeys = this.moveInput.held();
      }
      this.applyKeys(heldKeys);
      this.placePlayers(this.selfId);
    }
    this.ground.setSnowRadius(this.targetSnowRadius());
    this.ground.update(delta);
    this.scenery.update(delta, this.ground.snowRadius);
    this.followCamera.update(delta);
    this.night.update(delta, this.fireLevel, this.players.lights);
    this.placeWorld(delta);
    if (this.debugWorld !== null) this.debugOverlay?.draw(this.debugWorld, this.perspective);
  }

  private targetSnowRadius(): number {
    if (this.selfId !== null && this.mode === 'duel') {
      if (this.fireLevel <= 0) {
        // push snow edge past the fire center so sudden death freezes the whole clearing
        return -180;
      }
      return getFireRadius(this.fireLevel);
    }
    return snowRadius(this.fireLevel);
  }

  private playMatchEndSound(result: MatchResult) {
    this.matchEnded = true;
    this.sounds.stopLoops();
    if (result.outcome === 'draw') {
      return;
    }
    if (result.winnerUserId !== undefined) {
      if (result.winnerUserId === null) {
        return;
      }
      if (result.winnerUserId === this.selfId) {
        this.sounds.end('won');
      } else {
        this.sounds.end('lost');
      }
      return;
    }
    this.sounds.end(result.outcome);
  }

  // no server, so nothing to predict or smooth; stands still while the menu is open
  private updateDebugWorld(world: DebugWorld, delta: number) {
    if (this.playing) world.step(this.moveInput.held(), delta / 1000);
    const now = performance.now();
    const snowballs = world.snowballs;
    this.fireLevel = world.fire.level;
    this.night.setNight(world.round.phase === 'night');
    this.resources.sync(world.resources);
    this.enemies.sync(world.enemies, world.round.phase);
    this.players.sync(world.players, world.selfId, this.character);
    this.firePrompt.sync(world.self, this.fireLevel, world.fire.woodPool);
    for (const { ownerUserId, vx, vy } of this.snowballs.sync(snowballs, now)) {
      this.players.get(ownerUserId)?.toss(vx, vy);
    }
    const debugHits = world.drainHits();
    let hitIndex = 0;
    while (hitIndex < debugHits.length) {
      this.hitSnowball(debugHits[hitIndex]);
      hitIndex++;
    }
    this.sounds.hear(
      { players: world.players, fire: world.fire, round: world.round, snowballs, enemies: world.enemies },
      world.selfId,
    );
    for (const { userId, x, y } of world.players) this.players.get(userId)?.setPosition(x, y);
    this.followCamera.follow(this.players.get(world.selfId) ?? FIRE_POINT);
  }

  private placeWorld(delta: number) {
    const view = this.perspective;
    this.ground.place(view);
    this.placeFireArt(view);
    this.rocks.place(view);
    this.scenery.place(view);
    this.resources.place(view);
    this.enemies.place(view, delta, this.time.now);
    this.players.place(view, delta);
    this.firePrompt.place(view, this.fireLevel, this.time.now);
    this.snowballs.place(view, performance.now());
    this.placeMenuCharacter(view, delta);
  }

  // only behind the menus.. in a match or the debug world our character is one of the players
  private placeMenuCharacter(view: Perspective, delta: number) {
    if (this.selfId !== null || this.debugWorld !== null) this.menuCharacter.hide();
    else {
      const { character, customising, campers, scale } = this;
      this.menuCharacter.update(character, campers.ownPose, customising, view, this.time.now, delta, scale);
    }
    this.campers.place(view, this.time.now);
  }

  private placeFireArt(view: Perspective) {
    const level = this.fireLevel;
    this.fireGlow.setLevel(level);
    this.fireGlow.place(view, FIRE.x, FIRE.y, this.time.now);
    this.fireArt.setLevel(level);
    this.fireArt.place(view, FIRE.x, FIRE.y);
    let i = 0;
    for (let other = 1; other <= FIRE_LEVELS; other++) {
      if (other === level) continue;
      const preview = this.firePreviews[i++];
      if (preview === undefined) continue;
      preview.setLevel(other);
      preview.place(view, FIRE.x, FIRE.y + (other - level) * FIRE_PREVIEW_GAP);
    }
  }

  // the same keys go to the server and to prediction
  private applyKeys(keys: HeldKeys) {
    const now = performance.now();
    const stalled = !socket.connected || now - this.lastSnapshotAt > STALLED_MS;
    this.prediction.update(stalled ? NO_KEYS : keys, now);
    this.inputSender.send(keys);
  }

  // our own bubble also waits for the server, so we see what the others see
  private sendSignal(signal: Signal) {
    if (this.debugWorld !== null) this.showSignal(this.debugWorld.selfId, signal);
    else if (this.selfId !== null && socket.connected) socket.emit('signal', signal);
  }

  private showSignal(userId: number, signal: Signal) {
    const player = this.players.get(userId);
    if (player === undefined) return;
    player.showSignal(signal);
    this.sounds.signal(player);
  }

  // the server decides if we can throw.. we only say which way and whether it is a snowball or a stone
  private throwSnowball(screenX: number, screenY: number, kind: PlayerProjectileKind) {
    if (this.playing === false) {
      return;
    }
    if (this.debugWorld !== null) {
      const self = this.debugWorld.self;
      const aim = this.perspective.unproject(screenX, screenY, SNOWBALL_HEIGHT);
      const direction = normalizeSnowballDirection(aim.x - self.x, aim.y - self.y);
      if (direction !== null) {
        this.debugWorld.throwProjectile(direction.x, direction.y, kind);
      }
      return;
    }
    if (this.duelPaused === true || this.selfFrozenOut === true || this.selfId === null || socket.connected === false) {
      return;
    }
    if (kind === 'stone' && this.mode !== 'coop') {
      return;
    }
    const self = this.players.get(this.selfId);
    if (self === undefined) return;
    const aim = this.perspective.unproject(screenX, screenY, SNOWBALL_HEIGHT);
    const direction = normalizeSnowballDirection(aim.x - self.x, aim.y - self.y);
    if (direction !== null) socket.emit('snowball:throw', { dirX: direction.x, dirY: direction.y, kind });
  }

  private hitSnowball(event: SnowballHitEvent) {
    if (this.selfId === null && this.debugWorld === null) return;
    const { ownerUserId, targetUserId, targetEnemyId, vx, vy } = event;
    const target = targetUserId === null ? undefined : this.players.get(targetUserId);
    target?.shove();
    if (this.selfId !== null && targetUserId === this.selfId && this.selfFrozenOut === false) {
      this.knockBackSelf(vx, vy, event.kind);
    }
    let enemyPosition: { x: number; y: number } | undefined = undefined;
    if (event.targetKind === 'enemy' && targetEnemyId !== null && targetEnemyId !== undefined) {
      enemyPosition = this.enemies.get(targetEnemyId);
      this.enemies.flashHit(targetEnemyId);
    }
    // from very close it hits before we ever saw it fly
    if (!this.snowballs.has(event.id)) this.players.get(ownerUserId)?.toss(vx, vy);
    this.snowballs.hit(event.id, target ?? enemyPosition ?? event, event.kind);
    this.sounds.hit(event);
  }

  private knockBackSelf(vx: number, vy: number, kind?: ProjectileKind) {
    const direction = normalizeSnowballDirection(vx, vy);
    let speed: number = SNOWBALL_MODES[this.mode].playerKnockbackSpeed;
    if (kind === 'frostbolt') {
      speed = BOSS_THROW.playerKnockbackSpeed;
    } else if (kind === 'frostfire') {
      speed = WISP_THROW.playerKnockbackSpeed;
    }
    if (direction !== null && speed > 0) this.prediction.knockBack(direction.x * speed, direction.y * speed);
  }

  private placePlayers(selfId: number) {
    const now = performance.now();
    for (const [userId, player] of this.players.entries()) {
      const position = userId === selfId ? this.prediction.position : this.interpolation.position(userId, now);
      if (position !== null) player.setPosition(position.x, position.y);
    }
  }

  private applySnapshot(snapshot: GameSnapshot) {
    if (this.selfId === null) return;
    const now = performance.now();
    this.lastSnapshotAt = now;
    this.clock.sync(snapshot.serverTime, now);
    const arrival = this.clock.toLocal(snapshot.serverTime);

    this.mode = snapshot.mode;
    this.fireLevel = snapshot.fire.level;
    if (snapshot.phase === 'playing') {
      this.matchEnded = false;
    }
    this.duelPaused = snapshot.mode === 'duel' && snapshot.duel !== null && snapshot.duel.pausedUntil !== null;

    const self = snapshot.players.find((state) => state.userId === this.selfId);
    this.selfFrozenOut = self !== undefined && self.health <= HEALTH.min;
    // the server had only seen the keys we sent a full round trip before this arrived
    if (self !== undefined) {
      let speedMultiplier = getSpeedMultiplier(self.body_temp);
      if (self.sprinting === true) {
        speedMultiplier = speedMultiplier * DUEL.sprintSpeedMultiplier;
      }
      this.prediction.setSpeedMultiplier(speedMultiplier);
      this.prediction.correct(self, arrival - roundTripMs(), arrival);
    }
    this.prediction.setFireLevel(this.fireLevel);
    if (this.matchStarted === false) {
      this.matchStarted = true;
      this.ground.resetSnowRadius(this.targetSnowRadius());
      this.night.resetLightRadius(this.fireLevel);
    }
    const isDark = snapshot.mode === 'duel' || snapshot.round?.phase === 'night';
    this.night.setNight(isDark);
    this.interpolation.add(snapshot.players, arrival);

    this.resources.sync(snapshot.resources);
    this.enemies.sync(snapshot.enemies, snapshot.round?.phase ?? null);
    this.players.sync(snapshot.players, this.selfId, this.character, snapshot.mode === 'duel');
    if (snapshot.mode === 'coop') {
      this.firePrompt.sync(self, this.fireLevel, snapshot.fire.woodPool);
    } else {
      this.firePrompt.hide();
    }
    const isPlaying = snapshot.phase === 'playing';
    for (const { ownerUserId, vx, vy } of this.snowballs.sync(snapshot.snowballs, arrival, isPlaying))
      this.players.get(ownerUserId)?.toss(vx, vy);
    if (isPlaying === true) {
      this.sounds.hear(snapshot, this.selfId);
    }
    this.followCamera.follow(this.players.get(this.selfId) ?? FIRE_POINT);
  }

  private setCharacter(character: CharacterConfig | undefined) {
    if (character === undefined || character === this.character) return;
    this.character = character;
    this.skins.keepOnly(character);
  }

  private setCustomising(customising: Customising | null) {
    this.customising = customising;
    this.followCamera.showCloseUp(
      customising === null
        ? null
        : { ...SEAT, height: CHARACTER_HEIGHT, size: customising.size, look: customising.look },
    );
  }

  private setSelfId(selfId: number | null) {
    this.selfId = selfId;
    if (selfId === null) this.clearWorld();
    this.resetZoom();
  }

  private setDebugWorld(world: DebugWorld | null) {
    if (world === this.debugWorld) return;
    this.debugWorld = world;
    this.debugOverlay?.destroy();
    this.debugOverlay = world === null ? null : new DebugOverlay(this);
    this.rocks.show(world?.rocks ?? []);
    this.scenery.show(world === null ? SCENERY : [...SCENERY, ...world.scenery]);
    for (const preview of this.firePreviews) preview.destroy();
    this.firePreviews = world === null ? [] : Array.from({ length: FIRE_LEVELS - 1 }, () => new FireArt(this, 1));
    this.clearWorld();
    this.resetZoom();
  }

  private setCampers(players: PlayerState[] | null) {
    if (players !== null) {
      this.campers.sync(players);
    } else if (this.inLobby) {
      this.campers.clear();
      this.skins.keepOnly(this.character);
    }
    if (this.inLobby === (players !== null)) return;
    this.inLobby = players !== null;
    this.resetZoom();
  }

  private resetZoom() {
    const inGame = this.selfId !== null || this.debugWorld !== null;
    this.followCamera.zoomTo(inGame ? GAME_ZOOM : this.inLobby ? LOBBY_ZOOM : 1);
  }

  private clearWorld() {
    this.mode = 'coop';
    this.matchStarted = false;
    this.matchEnded = false;
    this.duelPaused = false;
    this.selfFrozenOut = false;
    this.fireLevel = 1;
    this.ground.resetSnowRadius(snowRadius(1));
    this.night.reset();
    this.resources.clear();
    this.enemies.clear();
    this.players.clear();
    this.firePrompt.hide();
    this.snowballs.clear();
    this.skins.keepOnly(this.character);
    this.prediction.reset();
    this.interpolation.clear();
    this.clock.reset();
    this.sounds.reset();
    this.followCamera.follow(FIRE_POINT);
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
    if (this.selfId !== null) this.applyKeys(NO_KEYS);
  }
}

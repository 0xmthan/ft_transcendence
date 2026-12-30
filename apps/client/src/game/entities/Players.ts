import Phaser from 'phaser';
import { HEALTH, TORCH, type PlayerState } from '@ft/shared';
import { fromCharacterHash, type CharacterConfig } from '../../character/config.ts';
import type { LanternLight } from '../world/Night.ts';
import type { Perspective } from '../view/Perspective.ts';
import type { CharacterSkins } from './CharacterSkins.ts';
import { Player } from './Player.ts';

// a lit lantern gets brighter when another connected player's lit lantern is close enough
function isTorchBoosted(state: PlayerState, states: PlayerState[]): boolean {
  if (state.connected === false || state.torch?.lit !== true) return false;
  const maxDistanceSq = TORCH.boostRadius * TORCH.boostRadius;
  return states.some((other) => {
    if (other.userId === state.userId || other.connected === false || other.torch?.lit !== true) return false;
    const deltaX = other.x - state.x;
    const deltaY = other.y - state.y;
    return deltaX * deltaX + deltaY * deltaY <= maxDistanceSq;
  });
}

// the players in the room.. the scene moves them every frame
export class Players {
  private readonly scene: Phaser.Scene;
  private readonly skins: CharacterSkins;
  private readonly byId = new Map<number, Player>();

  constructor(scene: Phaser.Scene, skins: CharacterSkins) {
    this.scene = scene;
    this.skins = skins;
  }

  get(userId: number) {
    return this.byId.get(userId);
  }

  entries() {
    return this.byId.entries();
  }

  // selfLook: our own character, which is baked already
  sync(states: PlayerState[], selfId: number, selfLook: CharacterConfig, showOpponentHealth = false) {
    for (const state of states) {
      const isSelf = state.userId === selfId;
      const look = isSelf ? selfLook : fromCharacterHash(state.characterHash);
      let player = this.byId.get(state.userId);
      if (player === undefined) {
        player = new Player(this.scene, state.x, state.y, state.username, isSelf, this.skins, look);
        this.byId.set(state.userId, player);
      }
      const frozenOut = state.health <= HEALTH.min;
      player.setLook(look);
      player.setName(state.username);
      player.setConnected(state.connected && frozenOut === false);
      if (state.connected && frozenOut === false) {
        player.setTemperature(state.exhausted);
        if (state.torch !== null) this.skins.prepareLantern(look);
        const held = state.torch !== null && state.lanternOn;
        const lantern = !held ? null : state.torch?.lit ? 'lit' : 'unlit';
        player.setLantern(lantern, isTorchBoosted(state, states));
      } else if (frozenOut === true) {
        player.setTemperature(true);
        player.setLantern(null, false);
      }
      player.setHuddling(state.connected === true && frozenOut === false && state.huddling === true);
      player.setHealthBar(showOpponentHealth === true && isSelf === false, state.health);
    }

    for (const [userId, player] of this.byId) {
      if (states.some((state) => state.userId === userId)) continue;
      player.destroy();
      this.byId.delete(userId);
    }
  }

  get lights(): LanternLight[] {
    return [...this.byId.values()].map(({ x, y, lightRadius }) => ({ x, y, radius: lightRadius }));
  }

  place(view: Perspective, delta: number) {
    for (const player of this.byId.values()) player.place(view, delta);
  }

  clear() {
    for (const player of this.byId.values()) player.destroy();
    this.byId.clear();
  }
}

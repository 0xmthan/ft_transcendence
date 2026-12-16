import Phaser from 'phaser';
import type { PlayerState } from '@ft/shared';
import { Player } from './Player.ts';

// everyone in the room, drawn where the server says they are
export class Players {
  private readonly scene: Phaser.Scene;
  private readonly byId = new Map<number, Player>();

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  get(userId: number) {
    return this.byId.get(userId);
  }

  sync(states: PlayerState[], selfId: number) {
    for (const state of states) {
      let player = this.byId.get(state.userId);
      if (player === undefined) {
        player = new Player(this.scene, state.x, state.y, state.username, state.userId === selfId);
        this.byId.set(state.userId, player);
      }
      player.setPosition(state.x, state.y);
      player.setConnected(state.connected);
    }

    for (const [userId, player] of this.byId) {
      if (states.some((state) => state.userId === userId)) continue;
      player.destroy();
      this.byId.delete(userId);
    }
  }

  clear() {
    for (const player of this.byId.values()) player.destroy();
    this.byId.clear();
  }
}

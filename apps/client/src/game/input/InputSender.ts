import type { HeldKeys } from '@ft/shared';
import { socket } from '../../realtime/socket.ts';
import { NO_KEYS } from './MoveInput.ts';

// the server forgets held keys when we reconnect, so they are repeated while held
const REPEAT_MS = 250;

// tells the server which keys are held.. the server does the moving
export class InputSender {
  private seq = 0;
  private lastSent: HeldKeys = NO_KEYS;
  private lastSentAt = 0;

  send(keys: HeldKeys) {
    if (!socket.connected) return; // otherwise socket.io would queue it and send it late

    const last = this.lastSent;
    const changed =
      keys.up !== last.up ||
      keys.down !== last.down ||
      keys.left !== last.left ||
      keys.right !== last.right ||
      keys.e !== last.e ||
      keys.shift !== last.shift;
    const held = keys.up || keys.down || keys.left || keys.right || keys.e || keys.shift;
    const now = performance.now();
    if (!changed && !(held && now - this.lastSentAt >= REPEAT_MS)) return;

    socket.emit('input', { seq: this.seq, ...keys });
    this.seq += 1;
    this.lastSent = keys;
    this.lastSentAt = now;
  }
}

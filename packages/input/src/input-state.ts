import type { InputFrame } from '@faisca/core';

import type { InputMap } from './input-map';

/**
 * Keyboard state that produces one serializable frame per simulation tick.
 *
 * `pressed` is cleared by `snapshot`, so a key transition is delivered to only
 * one tick even when a frame runs several fixed steps.
 */
export class InputState {
  private readonly heldKeys = new Set<string>();
  private readonly pressedKeys = new Set<string>();

  constructor(readonly map: InputMap) {}

  press(key: string): void {
    if (this.map.actionFor(key) === undefined) {
      return;
    }

    if (!this.heldKeys.has(key)) {
      this.heldKeys.add(key);
      this.pressedKeys.add(key);
    }
  }

  release(key: string): void {
    this.heldKeys.delete(key);
  }

  releaseAll(): void {
    this.heldKeys.clear();
    this.pressedKeys.clear();
  }

  snapshot(): InputFrame {
    let held = 0;
    let pressed = 0;

    for (const key of this.heldKeys) {
      const action = this.map.actionFor(key);

      if (action !== undefined) {
        held |= this.map.actionBit(action);
      }
    }

    for (const key of this.pressedKeys) {
      const action = this.map.actionFor(key);

      if (action !== undefined) {
        pressed |= this.map.actionBit(action);
      }
    }

    this.pressedKeys.clear();
    return { held, pressed };
  }

  get heldKeyCount(): number {
    return this.heldKeys.size;
  }
}

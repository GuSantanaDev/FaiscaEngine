import type { InputFrame } from '@faisca/core';

import type { InputMap } from './input-map';
import { InputState } from './input-state';

export interface KeyboardOptions {
  /** Prevent default browser behavior for mapped, non-modifier keys. */
  readonly preventDefault?: boolean;
}

export interface KeyboardInput {
  readonly state: InputState;
  snapshot(): InputFrame;
  dispose(): void;
}

/**
 * Attaches keyboard listeners to a window or element.
 *
 * The adapter owns no simulation state beyond the key sets. Call `snapshot`
 * once per fixed step and `dispose` when the view is destroyed.
 */
export function attachKeyboard(
  target: Window | HTMLElement,
  map: InputMap,
  options: KeyboardOptions = {},
): KeyboardInput {
  const state = new InputState(map);

  const onKeyDown: EventListener = (event) => {
    const keyboardEvent = event as KeyboardEvent;

    if (map.actionFor(keyboardEvent.code) === undefined) {
      return;
    }

    state.press(keyboardEvent.code);

    if (
      options.preventDefault &&
      !keyboardEvent.ctrlKey &&
      !keyboardEvent.metaKey &&
      !keyboardEvent.altKey
    ) {
      keyboardEvent.preventDefault();
    }
  };

  const onKeyUp: EventListener = (event) => {
    state.release((event as KeyboardEvent).code);
  };

  const onBlur: EventListener = () => {
    state.releaseAll();
  };

  target.addEventListener('keydown', onKeyDown);
  target.addEventListener('keyup', onKeyUp);
  target.addEventListener('blur', onBlur);

  return {
    state,
    snapshot: () => state.snapshot(),
    dispose() {
      target.removeEventListener('keydown', onKeyDown);
      target.removeEventListener('keyup', onKeyUp);
      target.removeEventListener('blur', onBlur);
      state.releaseAll();
    },
  };
}

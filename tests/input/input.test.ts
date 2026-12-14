import { describe, expect, it } from 'vitest';

import { InputMap, InputMapError, InputState } from '@faisca/input';

describe('InputMap', () => {
  it('binds keys to actions and assigns one bit per action', () => {
    const map = new InputMap().bind('KeyW', 'up').bind('ArrowUp', 'up').bind('Space', 'jump');

    expect(map.actionCount).toBe(2);
    expect(map.bindingCount).toBe(3);
    expect(map.actionBit('up')).toBe(1);
    expect(map.actionBit('jump')).toBe(2);
    expect(map.actionFor('KeyW')).toBe('up');
    expect(map.actionFor('ArrowUp')).toBe('up');
    expect(map.actionFor('KeyQ')).toBeUndefined();
  });

  it('rejects duplicate keys and empty names', () => {
    const map = new InputMap().bind('KeyA', 'left');

    expect(() => map.bind('KeyA', 'right')).toThrow(InputMapError);
    expect(() => map.bind('', 'right')).toThrow(InputMapError);
    expect(() => map.bind('KeyB', '')).toThrow(InputMapError);
  });

  it('rejects unknown actions', () => {
    const map = new InputMap();

    try {
      map.actionBit('missing');
    } catch (error) {
      expect(error).toBeInstanceOf(InputMapError);
      expect((error as InputMapError).code).toBe('E_ACTION_UNKNOWN');
    }
  });

  it('limits the number of actions to 31 bits', () => {
    const map = new InputMap();

    for (let index = 0; index < 31; index += 1) {
      map.bind(`Key${index}`, `action${index}`);
    }

    expect(() => map.bind('Key31', 'action31')).toThrow(InputMapError);
  });
});

describe('InputState', () => {
  it('reports a key as pressed only once', () => {
    const map = new InputMap().bind('KeyW', 'up');
    const state = new InputState(map);

    state.press('KeyW');
    expect(state.snapshot()).toEqual({ held: 1, pressed: 1 });
    expect(state.snapshot()).toEqual({ held: 1, pressed: 0 });

    state.press('KeyW');
    expect(state.snapshot()).toEqual({ held: 1, pressed: 0 });

    state.release('KeyW');
    expect(state.snapshot()).toEqual({ held: 0, pressed: 0 });
  });

  it('keeps an action held while another key for it is down', () => {
    const map = new InputMap().bind('KeyW', 'up').bind('ArrowUp', 'up');
    const state = new InputState(map);

    state.press('KeyW');
    state.press('ArrowUp');
    state.release('KeyW');

    expect(state.snapshot()).toEqual({ held: 1, pressed: 1 });
    expect(state.snapshot()).toEqual({ held: 1, pressed: 0 });
  });

  it('ignores unmapped keys', () => {
    const map = new InputMap().bind('Space', 'jump');
    const state = new InputState(map);

    state.press('KeyQ');
    expect(state.heldKeyCount).toBe(0);
    expect(state.snapshot()).toEqual({ held: 0, pressed: 0 });
  });

  it('releases every key when focus is lost', () => {
    const map = new InputMap().bind('Space', 'jump');
    const state = new InputState(map);

    state.press('Space');
    state.releaseAll();

    expect(state.heldKeyCount).toBe(0);
    expect(state.snapshot()).toEqual({ held: 0, pressed: 0 });
  });
});

import { describe, expect, it } from 'vitest';

import { Game, World, type InputFrame, type Scene } from '@faisca/core';

function createScene(): { scene: Scene; events: string[]; world: World } {
  const world = new World();
  const events: string[] = [];

  return {
    world,
    events,
    scene: {
      name: 'test',
      world,
      start: () => events.push('start'),
      stop: () => events.push('stop'),
    },
  };
}

describe('Game', () => {
  it('starts, steps, pauses, resumes and stops a scene', () => {
    const game = new Game();
    const { scene, events, world } = createScene();

    game.setScene(scene);
    game.start();
    expect(game.isRunning).toBe(true);
    expect(events).toEqual(['start']);

    expect(game.update(1 / 60)).toBe(1);
    expect(world.tick).toBe(1);

    game.pause();
    expect(game.isPaused).toBe(true);
    expect(game.update(1)).toBe(0);
    expect(world.tick).toBe(1);

    game.resume();
    expect(game.update(2.5 / 60)).toBe(2);
    expect(world.tick).toBe(3);

    game.stop();
    expect(game.isRunning).toBe(false);
    expect(events).toEqual(['start', 'stop']);
  });

  it('delivers pressed input only to the first fixed step', () => {
    const game = new Game();
    const { scene, world } = createScene();
    const frames: InputFrame[] = [];

    world.addSystem('capture', ({ input }) => frames.push(input));
    game.setScene(scene);
    game.start();

    game.update(2.5 / 60, { held: 3, pressed: 2 });

    expect(frames).toEqual([
      { held: 3, pressed: 2 },
      { held: 3, pressed: 0 },
    ]);
  });

  it('requests a fresh input frame for every fixed step', () => {
    const game = new Game();
    const { scene, world } = createScene();
    const frames: InputFrame[] = [];
    let generation = 0;

    world.addSystem('capture', ({ input }) => frames.push(input));
    game.setScene(scene);
    game.start();

    game.update(2.5 / 60, () => {
      generation += 1;
      return { held: generation, pressed: generation };
    });

    expect(frames).toEqual([
      { held: 1, pressed: 1 },
      { held: 2, pressed: 2 },
    ]);
  });

  it('swaps scenes while running and stops the previous scene', () => {
    const game = new Game();
    const first = createScene();
    const second = createScene();

    game.setScene(first.scene);
    game.start();
    game.setScene(second.scene);

    expect(first.events).toEqual(['start', 'stop']);
    expect(second.events).toEqual(['start']);
    expect(game.scene).toBe(second.scene);

    game.stop();
    expect(second.events).toEqual(['start', 'stop']);
  });

  it('ignores duplicate start and stop calls', () => {
    const game = new Game();
    const { scene, events } = createScene();

    game.setScene(scene);
    game.start();
    game.start();
    game.stop();
    game.stop();

    expect(events).toEqual(['start', 'stop']);
  });
});

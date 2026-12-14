import { describe, expect, it } from 'vitest';

import { defineComponent, World, WorldError, type System } from '@faisca/core';

const Position = defineComponent<{ x: number; y: number }>('Position');
const Velocity = defineComponent<{ x: number; y: number }>('Velocity');

describe('World', () => {
  it('queues spawns until the end of the step', () => {
    const world = new World();
    const counts: number[] = [];

    world.addSystem('spawn', ({ world, tick }) => {
      if (tick === 1) {
        const entity = world.createEntity();
        world.addComponent(entity, Position, { x: 10, y: 20 });
        counts.push(world.entityCount);
      }
    });

    world.step();

    expect(counts).toEqual([0]);
    expect(world.entityCount).toBe(1);
    expect([...world.activeEntities()]).toHaveLength(1);
  });

  it('keeps a destroyed entity readable until the end of the step', () => {
    const world = new World();
    const entity = world.createEntity();
    world.addComponent(entity, Position, { x: 1, y: 2 });
    world.step();

    let activeDuringStep = 0;
    let componentDuringStep: unknown = null;

    world.addSystem('destroy', ({ world }) => {
      world.destroyEntity(entity);
    });
    world.addSystem('observe', ({ world }) => {
      activeDuringStep = [...world.activeEntities()].length;
      componentDuringStep = world.getComponent(entity, Position);
    });

    world.step();

    expect(activeDuringStep).toBe(1);
    expect(componentDuringStep).toEqual({ x: 1, y: 2 });
    expect(world.entityCount).toBe(0);
    expect(world.isAlive(entity)).toBe(false);
    expect(world.getComponent(entity, Position)).toBeUndefined();
  });

  it('never reuses entity identifiers and preserves iteration order', () => {
    const world = new World();
    const first = world.createEntity();
    const second = world.createEntity();
    world.step();

    world.destroyEntity(first);
    world.step();

    const third = world.createEntity();
    world.step();

    expect(new Set([first, second, third]).size).toBe(3);
    expect([...world.activeEntities()]).toEqual([second, third]);
  });

  it('cancels a pending spawn when it is destroyed before the flush', () => {
    const world = new World();
    const entity = world.createEntity();
    world.addComponent(entity, Position, { x: 1, y: 1 });

    world.destroyEntity(entity);
    world.step();

    expect(world.isAlive(entity)).toBe(false);
    expect(world.entityCount).toBe(0);
    expect(world.getComponent(entity, Position)).toBeUndefined();
  });

  it('runs systems in registration order with increasing ticks', () => {
    const world = new World();
    const order: string[] = [];
    const ticks: number[] = [];

    world.addSystem('first', ({ tick }) => {
      order.push('first');
      ticks.push(tick);
    });
    world.addSystem('second', ({ tick }) => {
      order.push('second');
      ticks.push(tick);
    });

    world.step();
    world.step();

    expect(order).toEqual(['first', 'second', 'first', 'second']);
    expect(ticks).toEqual([1, 1, 2, 2]);
    expect(world.tick).toBe(2);
  });

  it('passes the fixed step to systems and rejects invalid steps', () => {
    const world = new World();
    const steps: number[] = [];

    world.addSystem('capture', ({ stepSeconds }) => steps.push(stepSeconds));
    world.step(undefined, 1 / 30);
    world.step();

    expect(steps[0]).toBeCloseTo(1 / 30);
    expect(steps[1]).toBeCloseTo(1 / 60);
    expect(() => world.step(undefined, 0)).toThrow(WorldError);
    expect(() => world.step(undefined, Number.NaN)).toThrow(WorldError);
  });

  it('stores components with swap removal', () => {
    const world = new World();
    const first = world.createEntity();
    const second = world.createEntity();
    const third = world.createEntity();
    world.step();

    world.addComponent(first, Position, { x: 1, y: 0 });
    world.addComponent(second, Position, { x: 2, y: 0 });
    world.addComponent(third, Position, { x: 3, y: 0 });

    expect(world.removeComponent(second, Position)).toBe(true);

    const entities = [...world.activeEntities()];
    const positions = entities.flatMap((entity) => {
      const position = world.getComponent(entity, Position);
      return position ? [position] : [];
    });

    expect(positions).toEqual([
      { x: 1, y: 0 },
      { x: 3, y: 0 },
    ]);
  });

  it('rejects duplicate systems and operations on dead entities', () => {
    const world = new World();
    const system: System = () => {};

    world.addSystem('update', system);
    expect(() => world.addSystem('update', system)).toThrow(WorldError);

    try {
      world.addSystem('update', system);
    } catch (error) {
      expect(error).toBeInstanceOf(WorldError);
      expect((error as WorldError).code).toBe('E_SYSTEM_DUPLICATE');
    }

    const entity = world.createEntity();
    world.step();
    world.destroyEntity(entity);
    world.step();

    expect(() => world.destroyEntity(entity)).toThrow(WorldError);
  });

  it('is deterministic for the same spawn and mutation sequence', () => {
    const run = (): number[] => {
      const world = new World();
      const results: number[] = [];

      world.addSystem('move', ({ world }) => {
        for (const entity of world.activeEntities()) {
          const position = world.getComponent(entity, Position);
          const velocity = world.getComponent(entity, Velocity);

          if (position && velocity) {
            position.x += velocity.x;
            position.y += velocity.y;
            results.push(position.x, position.y);
          }
        }
      });

      for (let index = 0; index < 8; index += 1) {
        const entity = world.createEntity();
        world.addComponent(entity, Position, { x: index, y: index * 2 });
        world.addComponent(entity, Velocity, { x: 1, y: -1 });
      }

      for (let tick = 0; tick < 10; tick += 1) {
        world.step();
      }

      return results;
    };

    expect(run()).toEqual(run());
  });
});

import { describe, expect, it } from 'vitest';

import {
  defineNumericComponent,
  EntityAllocator,
  NumericComponentStore,
  World,
  type Entity,
} from '@faisca/core';

type Position = {
  x: number;
  y: number;
};

const Position = defineNumericComponent<Position>('Position', { x: 'f32', y: 'f32' });

function createEntities(count: number): Entity[] {
  const allocator = new EntityAllocator();
  return Array.from({ length: count }, () => allocator.create());
}

describe('defineNumericComponent', () => {
  it('marks the component as numeric and records field types', () => {
    expect(Position.kind).toBe('numeric');
    expect(Position.fields).toEqual({ x: 'f32', y: 'f32' });
    expect(Position.key).toBeTypeOf('symbol');
  });

  it('rejects empty names and empty field sets', () => {
    expect(() => defineNumericComponent('', { x: 'f32' })).toThrow();
    expect(() => defineNumericComponent('Empty', {})).toThrow();
  });
});

describe('NumericComponentStore', () => {
  it('stores typed columns and returns entity rows', () => {
    const [first, second] = createEntities(2) as [Entity, Entity];
    const store = new NumericComponentStore(Position);

    store.set(first, { x: 1, y: 2 });
    store.set(second, { x: 3, y: 4 });

    expect(store.size).toBe(2);
    expect(store.column('x')).toBeInstanceOf(Float32Array);
    expect(store.indexOf(first)).toBe(0);
    expect(store.indexOf(second)).toBe(1);
    expect(store.entityAt(0)).toBe(first);
    expect(store.entityAt(1)).toBe(second);
    expect(store.get(first)).toEqual({ x: 1, y: 2 });
    expect(store.has(second)).toBe(true);
  });

  it('returns a snapshot from get instead of a mutable row', () => {
    const [entity] = createEntities(1) as [Entity];
    const store = new NumericComponentStore(Position);

    store.set(entity, { x: 5, y: 6 });
    const snapshot = store.get(entity);
    snapshot!.x = 99;

    expect(store.get(entity)).toEqual({ x: 5, y: 6 });
  });

  it('overwrites every field when set is called twice', () => {
    const [entity] = createEntities(1) as [Entity];
    const store = new NumericComponentStore(Position);

    store.set(entity, { x: 1, y: 2 });
    store.set(entity, { x: 7, y: 8 });

    expect(store.size).toBe(1);
    expect(store.get(entity)).toEqual({ x: 7, y: 8 });
  });

  it('grows columns beyond the initial capacity', () => {
    const entities = createEntities(40);
    const store = new NumericComponentStore(Position, 2);

    entities.forEach((entity, index) => {
      store.set(entity, { x: index, y: index * 2 });
    });

    expect(store.size).toBe(40);
    expect(store.entityAt(39)).toBe(entities[39]);
    expect(store.get(entities[39]!)).toEqual({ x: 39, y: 78 });
  });

  it('swap-removes rows and keeps every column aligned', () => {
    const [first, second, third] = createEntities(3) as [Entity, Entity, Entity];
    const store = new NumericComponentStore(Position);

    store.set(first, { x: 1, y: 10 });
    store.set(second, { x: 2, y: 20 });
    store.set(third, { x: 3, y: 30 });

    expect(store.delete(second)).toBe(true);
    expect(store.size).toBe(2);
    expect(store.entityAt(0)).toBe(first);
    expect(store.entityAt(1)).toBe(third);
    expect(store.indexOf(second)).toBe(-1);
    expect(store.get(third)).toEqual({ x: 3, y: 30 });

    expect(store.delete(third)).toBe(true);
    expect(store.size).toBe(1);
    expect(store.delete(second)).toBe(false);
  });

  it('rejects out-of-range rows and clears storage', () => {
    const [entity] = createEntities(1) as [Entity];
    const store = new NumericComponentStore(Position);

    store.set(entity, { x: 1, y: 2 });
    expect(() => store.entityAt(1)).toThrow(RangeError);
    expect(() => store.entityAt(-1)).toThrow(RangeError);
    expect(() => store.column('missing' as 'x')).toThrow();

    store.clear();
    expect(store.size).toBe(0);
    expect(store.has(entity)).toBe(false);
    expect(store.get(entity)).toBeUndefined();
  });

  it('rejects invalid capacities', () => {
    expect(() => new NumericComponentStore(Position, 0)).toThrow(RangeError);
    expect(() => new NumericComponentStore(Position, 1.5)).toThrow(RangeError);
  });
});

describe('World numeric components', () => {
  it('uses typed-array storage through the world API', () => {
    const world = new World();
    const first = world.createEntity();
    const second = world.createEntity();

    world.addComponent(first, Position, { x: 1, y: 2 });
    world.addComponent(second, Position, { x: 3, y: 4 });
    world.step();

    const store = world.numericStore(Position);

    expect(store.size).toBe(2);
    expect(store.column('x')).toBeInstanceOf(Float32Array);
    expect(world.getComponent(first, Position)).toEqual({ x: 1, y: 2 });
    expect(world.getComponent(second, Position)).toEqual({ x: 3, y: 4 });

    world.destroyEntity(first);
    world.step();

    expect(store.size).toBe(1);
    expect(store.has(first)).toBe(false);
    expect(store.get(second)).toEqual({ x: 3, y: 4 });
  });

  it('keeps the typed store in sync with direct column writes', () => {
    const world = new World();
    const entity = world.createEntity();

    world.addComponent(entity, Position, { x: 1, y: 2 });
    world.step();

    const store = world.numericStore(Position);
    const x = store.column('x');
    x[0] = 42;

    expect(world.getComponent(entity, Position)).toEqual({ x: 42, y: 2 });
    expect(world.removeComponent(entity, Position)).toBe(true);
    expect(store.size).toBe(0);
  });
});

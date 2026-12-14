import { describe, expect, it } from 'vitest';

import { createSpriteQuad, SPRITE_INSTANCE_FLOATS, SpriteBuffer } from '@faisca/render';

describe('SpriteBuffer', () => {
  it('packs a sprite into twelve floats', () => {
    const buffer = new SpriteBuffer(2);
    const sprite = createSpriteQuad({
      x: 10,
      y: 20,
      width: 32,
      height: 16,
      u0: 0.25,
      v0: 0.5,
      u1: 0.75,
      v1: 1,
      r: 0.1,
      g: 0.2,
      b: 0.3,
      a: 0.4,
    });

    expect(buffer.push(sprite)).toBe(true);
    expect(buffer.length).toBe(1);

    const values = Array.from(buffer.data.slice(0, SPRITE_INSTANCE_FLOATS));

    expect(values.slice(0, 8)).toEqual([10, 20, 32, 16, 0.25, 0.5, 0.75, 1]);
    expect(values[8]).toBeCloseTo(0.1);
    expect(values[9]).toBeCloseTo(0.2);
    expect(values[10]).toBeCloseTo(0.3);
    expect(values[11]).toBeCloseTo(0.4);
  });

  it('copies values on push', () => {
    const buffer = new SpriteBuffer(1);
    const sprite = createSpriteQuad({ x: 1 });

    buffer.push(sprite);
    sprite.x = 999;

    expect(buffer.data[0]).toBe(1);
  });

  it('reports a full buffer and resets', () => {
    const buffer = new SpriteBuffer(1);

    expect(buffer.push(createSpriteQuad())).toBe(true);
    expect(buffer.push(createSpriteQuad())).toBe(false);
    expect(buffer.remaining).toBe(0);

    buffer.reset();
    expect(buffer.length).toBe(0);
    expect(buffer.remaining).toBe(1);
  });

  it('rejects invalid capacity', () => {
    expect(() => new SpriteBuffer(0)).toThrow(RangeError);
    expect(() => new SpriteBuffer(1.5)).toThrow(RangeError);
  });

  it('creates default sprites with overrides', () => {
    expect(createSpriteQuad()).toEqual({
      x: 0,
      y: 0,
      width: 1,
      height: 1,
      u0: 0,
      v0: 0,
      u1: 1,
      v1: 1,
      r: 1,
      g: 1,
      b: 1,
      a: 1,
    });

    expect(createSpriteQuad({ width: 64, a: 0.5 })).toMatchObject({ width: 64, a: 0.5 });
  });
});

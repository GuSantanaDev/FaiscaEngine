export const SPRITE_INSTANCE_FLOATS = 12;

export interface SpriteQuad {
  x: number;
  y: number;
  width: number;
  height: number;
  u0: number;
  v0: number;
  u1: number;
  v1: number;
  r: number;
  g: number;
  b: number;
  a: number;
}

export function createSpriteQuad(overrides: Partial<SpriteQuad> = {}): SpriteQuad {
  return {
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
    ...overrides,
  };
}

/**
 * Packed instance data for one texture batch.
 *
 * Layout per sprite: rect (x, y, width, height), UV rect (u0, v0, u1, v1),
 * tint (r, g, b, a). Values are copied on push; the source object can be reused.
 */
export class SpriteBuffer {
  readonly data: Float32Array;
  readonly capacity: number;

  private count = 0;

  constructor(capacity = 16_384) {
    if (!Number.isInteger(capacity) || capacity < 1) {
      throw new RangeError('SpriteBuffer capacity must be a positive integer.');
    }

    this.capacity = capacity;
    this.data = new Float32Array(capacity * SPRITE_INSTANCE_FLOATS);
  }

  get length(): number {
    return this.count;
  }

  get remaining(): number {
    return this.capacity - this.count;
  }

  push(sprite: SpriteQuad): boolean {
    if (this.count >= this.capacity) {
      return false;
    }

    const offset = this.count * SPRITE_INSTANCE_FLOATS;

    this.data[offset] = sprite.x;
    this.data[offset + 1] = sprite.y;
    this.data[offset + 2] = sprite.width;
    this.data[offset + 3] = sprite.height;
    this.data[offset + 4] = sprite.u0;
    this.data[offset + 5] = sprite.v0;
    this.data[offset + 6] = sprite.u1;
    this.data[offset + 7] = sprite.v1;
    this.data[offset + 8] = sprite.r;
    this.data[offset + 9] = sprite.g;
    this.data[offset + 10] = sprite.b;
    this.data[offset + 11] = sprite.a;

    this.count += 1;
    return true;
  }

  reset(): void {
    this.count = 0;
  }
}

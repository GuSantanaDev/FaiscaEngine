import { describe, expect, it } from 'vitest';

import { createRng } from '@faisca/core';

describe('createRng', () => {
  it('repeats the same sequence for the same seed', () => {
    const first = createRng(0x12345678);
    const second = createRng(0x12345678);

    const firstSequence = Array.from({ length: 32 }, () => first.nextUint32());
    const secondSequence = Array.from({ length: 32 }, () => second.nextUint32());

    expect(firstSequence).toEqual(secondSequence);
  });

  it('produces a different sequence for a different seed', () => {
    const first = createRng(1);
    const second = createRng(2);

    expect(first.nextUint32()).not.toBe(second.nextUint32());
  });

  it('keeps floats and integers in their documented ranges', () => {
    const rng = createRng(42);

    for (let index = 0; index < 1000; index += 1) {
      const value = rng.nextFloat();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);

      const integer = rng.nextInt(-3, 4);
      expect(integer).toBeGreaterThanOrEqual(-3);
      expect(integer).toBeLessThan(4);
      expect(Number.isInteger(integer)).toBe(true);
    }
  });

  it('respects probability bounds', () => {
    const rng = createRng(7);

    for (let index = 0; index < 100; index += 1) {
      expect(rng.nextBool(0)).toBe(false);
      expect(rng.nextBool(1)).toBe(true);
    }
  });

  it('rejects invalid seeds and bounds', () => {
    expect(() => createRng(-1)).toThrow(RangeError);
    expect(() => createRng(1.5)).toThrow(RangeError);

    const rng = createRng(1);
    expect(() => rng.nextInt(4, 4)).toThrow(RangeError);
    expect(() => rng.nextInt(0.5, 2)).toThrow(RangeError);
    expect(() => rng.nextBool(1.1)).toThrow(RangeError);
  });
});

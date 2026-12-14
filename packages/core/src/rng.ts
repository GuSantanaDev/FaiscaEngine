/**
 * Seeded pseudo-random number generator for simulation.
 *
 * Mulberry32 is small, fast and deterministic. The same seed produces the same
 * sequence in every JavaScript engine that implements 32-bit integer math.
 */
export interface Rng {
  readonly seed: number;
  nextUint32(): number;
  nextFloat(): number;
  nextInt(minInclusive: number, maxExclusive: number): number;
  nextBool(probability?: number): boolean;
}

export function createRng(seed: number): Rng {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) {
    throw new RangeError('RNG seed must be an integer between 0 and 0xffffffff.');
  }

  let state = seed >>> 0;

  const nextUint32 = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return (value ^ (value >>> 14)) >>> 0;
  };

  return {
    seed: seed >>> 0,
    nextUint32,
    nextFloat: () => nextUint32() / 0x100000000,
    nextInt(minInclusive, maxExclusive) {
      if (!Number.isInteger(minInclusive) || !Number.isInteger(maxExclusive)) {
        throw new RangeError('RNG integer bounds must be integers.');
      }

      if (maxExclusive <= minInclusive) {
        throw new RangeError('RNG maxExclusive must be greater than minInclusive.');
      }

      return (
        minInclusive + Math.floor((nextUint32() / 0x100000000) * (maxExclusive - minInclusive))
      );
    },
    nextBool(probability = 0.5) {
      if (!Number.isFinite(probability) || probability < 0 || probability > 1) {
        throw new RangeError('RNG probability must be between 0 and 1.');
      }

      return nextUint32() / 0x100000000 < probability;
    },
  };
}

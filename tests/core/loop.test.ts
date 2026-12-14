import { describe, expect, it } from 'vitest';

import { FixedStepLoop } from '@faisca/core';

describe('FixedStepLoop', () => {
  it('runs one 60 Hz step for one frame at 60 Hz', () => {
    const loop = new FixedStepLoop();
    const steps: number[] = [];

    expect(loop.advance(1 / 60, (_seconds, index) => steps.push(index))).toBe(1);
    expect(steps).toEqual([0]);
    expect(loop.accumulator).toBeCloseTo(0);
  });

  it('exposes an interpolation alpha without running a step', () => {
    const loop = new FixedStepLoop();

    expect(loop.advance(1 / 120, () => {})).toBe(0);
    expect(loop.alpha).toBeCloseTo(0.5);
  });

  it('runs multiple steps for a slow frame', () => {
    const loop = new FixedStepLoop();
    const steps: number[] = [];

    expect(loop.advance(2.5 / 60, (_seconds, index) => steps.push(index))).toBe(2);
    expect(steps).toEqual([0, 1]);
    expect(loop.alpha).toBeCloseTo(0.5);
  });

  it('caps long frames and drops the backlog', () => {
    const loop = new FixedStepLoop({ maxSteps: 5 });
    let steps = 0;

    expect(loop.advance(1, () => (steps += 1))).toBe(5);
    expect(steps).toBe(5);
    expect(loop.accumulator).toBe(0);
    expect(loop.alpha).toBe(0);
  });

  it('accepts a custom step', () => {
    const loop = new FixedStepLoop({ stepSeconds: 1 / 30, maxSteps: 2 });
    let steps = 0;

    expect(loop.advance(1 / 30, () => (steps += 1))).toBe(1);
    expect(steps).toBe(1);
    expect(loop.stepSeconds).toBeCloseTo(1 / 30);
  });

  it('resets the accumulator', () => {
    const loop = new FixedStepLoop();

    loop.advance(1 / 120, () => {});
    expect(loop.accumulator).toBeGreaterThan(0);

    loop.reset();
    expect(loop.accumulator).toBe(0);
    expect(loop.alpha).toBe(0);
  });

  it('rejects invalid deltas and options', () => {
    const loop = new FixedStepLoop();

    expect(() => loop.advance(-1, () => {})).toThrow(RangeError);
    expect(() => loop.advance(Number.NaN, () => {})).toThrow(RangeError);
    expect(() => loop.advance(Number.POSITIVE_INFINITY, () => {})).toThrow(RangeError);
    expect(() => new FixedStepLoop({ stepSeconds: 0 })).toThrow(RangeError);
    expect(() => new FixedStepLoop({ maxSteps: 0 })).toThrow(RangeError);
    expect(() => new FixedStepLoop({ maxSteps: 1.5 })).toThrow(RangeError);
  });
});

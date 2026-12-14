export interface FixedStepOptions {
  /** Simulation step in seconds. Defaults to 1/60. */
  readonly stepSeconds?: number;
  /** Maximum steps per advance call. Defaults to 5. */
  readonly maxSteps?: number;
}

/**
 * Fixed-step accumulator.
 *
 * The accumulator is clamped to `maxSteps` to avoid a spiral of death after a
 * long stall. Rendering can interpolate with `alpha`.
 */
export class FixedStepLoop {
  readonly stepSeconds: number;
  readonly maxSteps: number;

  private accumulatorSeconds = 0;

  constructor(options: FixedStepOptions = {}) {
    const stepSeconds = options.stepSeconds ?? 1 / 60;
    const maxSteps = options.maxSteps ?? 5;

    if (!Number.isFinite(stepSeconds) || stepSeconds <= 0) {
      throw new RangeError('stepSeconds must be a positive finite number.');
    }

    if (!Number.isInteger(maxSteps) || maxSteps < 1) {
      throw new RangeError('maxSteps must be a positive integer.');
    }

    this.stepSeconds = stepSeconds;
    this.maxSteps = maxSteps;
  }

  /**
   * Advances the accumulator and runs the fixed step callback.
   * @returns the number of steps executed.
   */
  advance(deltaSeconds: number, step: (stepSeconds: number, stepIndex: number) => void): number {
    if (!Number.isFinite(deltaSeconds) || deltaSeconds < 0) {
      throw new RangeError('deltaSeconds must be a non-negative finite number.');
    }

    this.accumulatorSeconds += Math.min(deltaSeconds, this.stepSeconds * this.maxSteps);

    let steps = 0;

    while (this.accumulatorSeconds >= this.stepSeconds && steps < this.maxSteps) {
      step(this.stepSeconds, steps);
      this.accumulatorSeconds -= this.stepSeconds;
      steps += 1;
    }

    if (this.accumulatorSeconds < 1e-9) {
      this.accumulatorSeconds = 0;
    }

    if (steps === this.maxSteps && this.accumulatorSeconds >= this.stepSeconds) {
      this.accumulatorSeconds = 0;
    }

    return steps;
  }

  /** Interpolation factor between the previous and current simulation state. */
  get alpha(): number {
    return Math.min(1, Math.max(0, this.accumulatorSeconds / this.stepSeconds));
  }

  get accumulator(): number {
    return this.accumulatorSeconds;
  }

  reset(): void {
    this.accumulatorSeconds = 0;
  }
}

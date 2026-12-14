import { EMPTY_INPUT_FRAME, type InputFrame } from './input';
import { FixedStepLoop, type FixedStepOptions } from './loop';
import type { World } from './world';

export interface Scene {
  readonly name: string;
  readonly world: World;
  start?(): void;
  stop?(): void;
}

export type InputSource = InputFrame | (() => InputFrame);

/**
 * Runs one active scene on a fixed-step loop.
 *
 * `pressed` bits are delivered to the first step of an update call when a plain
 * input frame is used. Pass a function to produce a fresh frame for every step.
 */
export class Game {
  readonly loop: FixedStepLoop;

  private currentScene: Scene | null = null;
  private running = false;
  private paused = false;

  constructor(options: FixedStepOptions = {}) {
    this.loop = new FixedStepLoop(options);
  }

  get scene(): Scene | null {
    return this.currentScene;
  }

  get isRunning(): boolean {
    return this.running;
  }

  get isPaused(): boolean {
    return this.paused;
  }

  get tick(): number {
    return this.currentScene?.world.tick ?? 0;
  }

  setScene(scene: Scene | null): void {
    if (this.currentScene === scene) {
      return;
    }

    if (this.running) {
      this.currentScene?.stop?.();
    }

    this.currentScene = scene;
    this.loop.reset();

    if (this.running) {
      this.currentScene?.start?.();
    }
  }

  start(): void {
    if (this.running) {
      return;
    }

    this.running = true;
    this.paused = false;
    this.currentScene?.start?.();
  }

  pause(): void {
    if (this.running) {
      this.paused = true;
    }
  }

  resume(): void {
    if (this.running) {
      this.paused = false;
    }
  }

  stop(): void {
    if (!this.running) {
      return;
    }

    this.running = false;
    this.paused = false;
    this.currentScene?.stop?.();
    this.loop.reset();
  }

  /** Advances the simulation. Returns the number of executed fixed steps. */
  update(deltaSeconds: number, input: InputSource = EMPTY_INPUT_FRAME): number {
    if (!this.running || this.paused) {
      return 0;
    }

    const plainFrame = typeof input === 'function' ? null : input;

    return this.loop.advance(deltaSeconds, (stepSeconds, stepIndex) => {
      const frame =
        typeof input === 'function'
          ? input()
          : stepIndex === 0
            ? plainFrame!
            : { held: plainFrame!.held, pressed: 0 };
      this.currentScene?.world.step(frame, stepSeconds);
    });
  }
}

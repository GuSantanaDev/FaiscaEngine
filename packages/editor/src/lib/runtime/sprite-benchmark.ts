import {
  createRng,
  defineNumericComponent,
  EMPTY_INPUT_FRAME,
  Game,
  isHeld,
  World,
  type InputFrame,
} from '@faisca/core';
import { attachKeyboard, InputMap, type KeyboardInput } from '@faisca/input';
import {
  Camera2D,
  createSpriteQuad,
  Renderer2D,
  type SpriteQuad,
  type Texture2D,
} from '@faisca/render';

const WARMUP_SECONDS = 2;
const MEASURE_SECONDS = 6;
const UPDATE_INTERVAL_MS = 250;

export type BenchmarkPhase = 'idle' | 'running' | 'paused' | 'measuring' | 'done';

export interface BenchmarkLiveStats {
  readonly phase: BenchmarkPhase;
  readonly fps: number;
  readonly frameMs: number;
  readonly cpuMs: number;
  readonly sprites: number;
  readonly culled: number;
  readonly drawCalls: number;
  readonly progress: number;
}

export interface BenchmarkResult {
  readonly spriteCount: number;
  readonly frames: number;
  readonly seconds: number;
  readonly averageFps: number;
  readonly frameP50Ms: number;
  readonly frameP95Ms: number;
  readonly cpuP50Ms: number;
  readonly cpuP95Ms: number;
  readonly drawCalls: number;
  readonly sprites: number;
  readonly culled: number;
}

export interface SpriteBenchmarkOptions {
  readonly spriteCount?: number;
  readonly worldWidth?: number;
  readonly worldHeight?: number;
  readonly onUpdate?: (stats: BenchmarkLiveStats) => void;
  readonly onResult?: (result: BenchmarkResult) => void;
}

type Sprite = {
  x: number;
  y: number;
  previousX: number;
  previousY: number;
  velocityX: number;
  velocityY: number;
  size: number;
  red: number;
  green: number;
  blue: number;
};

const Sprite = defineNumericComponent<Sprite>('Sprite', {
  x: 'f32',
  y: 'f32',
  previousX: 'f32',
  previousY: 'f32',
  velocityX: 'f32',
  velocityY: 'f32',
  size: 'f32',
  red: 'f32',
  green: 'f32',
  blue: 'f32',
});

const PALETTE = [
  [1, 0.62, 0.32],
  [1, 0.85, 0.45],
  [0.58, 0.9, 0.72],
  [0.45, 0.78, 1],
  [0.78, 0.62, 1],
  [1, 0.5, 0.62],
  [0.92, 0.92, 0.88],
  [0.52, 0.55, 0.6],
] as const;

const CAMERA_LIMIT_X = 400;
const CAMERA_LIMIT_Y = 225;
const CAMERA_SPEED = 360;

function percentile(sorted: readonly number[], quantile: number): number {
  if (sorted.length === 0) {
    return 0;
  }

  const index = Math.min(sorted.length - 1, Math.max(0, Math.ceil(quantile * sorted.length) - 1));
  return sorted[index] ?? 0;
}

function average(values: readonly number[]): number {
  if (values.length === 0) {
    return 0;
  }

  let total = 0;

  for (const value of values) {
    total += value;
  }

  return total / values.length;
}

/**
 * Deterministic 10,000-sprite stress scene used by the editor runtime demo.
 *
 * The scene runs on the real fixed-step loop and the WebGL2 instanced renderer.
 * All sprites share one white texture and differ by vertex tint, so the whole
 * scene is expected to cost one instanced draw call per frame.
 */
export class SpriteBenchmark {
  readonly world: World;
  readonly spriteCount: number;
  readonly worldWidth: number;
  readonly worldHeight: number;
  readonly camera = new Camera2D();

  private readonly game: Game;
  private readonly quad: SpriteQuad = createSpriteQuad();
  private readonly onUpdate: ((stats: BenchmarkLiveStats) => void) | undefined;
  private readonly onResult: ((result: BenchmarkResult) => void) | undefined;
  private readonly readInput = (): InputFrame =>
    this.keyboard ? this.keyboard.snapshot() : EMPTY_INPUT_FRAME;
  private readonly cameraBits = { left: 0, right: 0, up: 0, down: 0 };

  private renderer: Renderer2D | null = null;
  private texture: Texture2D | null = null;
  private keyboard: KeyboardInput | null = null;
  private frameHandle = 0;
  private lastTimestamp: number | null = null;
  private lastUpdate = 0;
  private lastStats = { sprites: 0, culled: 0, drawCalls: 0 };
  private recentIntervals: number[] = [];
  private recentCpuMs: number[] = [];
  private currentPhase: BenchmarkPhase = 'idle';
  private measuring = false;
  private warmupStart = 0;
  private sampleStart = 0;
  private lastSampleTimestamp = 0;
  private frameTimes: number[] = [];
  private cpuTimes: number[] = [];

  constructor(canvas: HTMLCanvasElement, options: SpriteBenchmarkOptions = {}) {
    this.spriteCount = options.spriteCount ?? 10_000;
    this.worldWidth = options.worldWidth ?? 1600;
    this.worldHeight = options.worldHeight ?? 900;
    this.onUpdate = options.onUpdate;
    this.onResult = options.onResult;

    if (!Number.isInteger(this.spriteCount) || this.spriteCount < 1) {
      throw new RangeError('spriteCount must be a positive integer.');
    }

    if (
      !Number.isFinite(this.worldWidth) ||
      !Number.isFinite(this.worldHeight) ||
      this.worldWidth <= 0 ||
      this.worldHeight <= 0
    ) {
      throw new RangeError('Benchmark world dimensions must be positive finite numbers.');
    }

    this.world = new World();
    this.createEntities();
    this.game = new Game();
    this.game.setScene({ name: 'sprite-benchmark', world: this.world });
    this.game.start();
    this.registerSystems();

    this.attach(canvas);
  }

  get phase(): BenchmarkPhase {
    return this.currentPhase;
  }

  get isRunning(): boolean {
    return this.currentPhase === 'running' || this.currentPhase === 'measuring';
  }

  get isMeasuring(): boolean {
    return this.measuring;
  }

  attachInput(canvas: HTMLElement): void {
    if (this.keyboard) {
      return;
    }

    const map = new InputMap()
      .bind('KeyA', 'left')
      .bind('ArrowLeft', 'left')
      .bind('KeyD', 'right')
      .bind('ArrowRight', 'right')
      .bind('KeyW', 'up')
      .bind('ArrowUp', 'up')
      .bind('KeyS', 'down')
      .bind('ArrowDown', 'down');

    this.keyboard = attachKeyboard(canvas, map, { preventDefault: true });
    this.cameraBits.left = map.actionBit('left');
    this.cameraBits.right = map.actionBit('right');
    this.cameraBits.up = map.actionBit('up');
    this.cameraBits.down = map.actionBit('down');
  }

  run(): void {
    if (this.frameHandle !== 0) {
      return;
    }

    this.game.resume();

    if (this.currentPhase !== 'measuring') {
      this.currentPhase = 'running';
    }

    this.lastTimestamp = null;
    this.emitUpdate(true);
    this.frameHandle = requestAnimationFrame(this.frame);
  }

  pause(): void {
    if (this.frameHandle !== 0) {
      cancelAnimationFrame(this.frameHandle);
      this.frameHandle = 0;
    }

    this.game.pause();

    if (this.measuring) {
      this.measuring = false;
      this.frameTimes.length = 0;
      this.cpuTimes.length = 0;
      this.sampleStart = 0;
    }

    if (this.currentPhase !== 'idle') {
      this.currentPhase = 'paused';
    }

    this.lastTimestamp = null;
    this.emitUpdate(true);
  }

  measure(): void {
    if (this.measuring) {
      return;
    }

    this.camera.x = 0;
    this.camera.y = 0;
    this.frameTimes = [];
    this.cpuTimes = [];
    this.recentIntervals = [];
    this.warmupStart = performance.now();
    this.sampleStart = 0;
    this.lastSampleTimestamp = 0;
    this.measuring = true;
    this.currentPhase = 'measuring';
    this.emitUpdate(true);

    if (this.frameHandle === 0) {
      this.run();
    }
  }

  resize(width: number, height: number, devicePixelRatio = 1): void {
    if (
      !Number.isFinite(width) ||
      !Number.isFinite(height) ||
      width <= 0 ||
      height <= 0 ||
      !this.renderer
    ) {
      return;
    }

    this.renderer.resize(width, height, devicePixelRatio);

    const zoom = Math.min(width / this.worldWidth, height / this.worldHeight);
    this.camera.zoom = Number.isFinite(zoom) && zoom > 0 ? zoom : 1;
    this.camera.setViewport(width, height);
  }

  /** Draws the current state once without advancing the simulation. */
  renderOnce(): void {
    if (!this.renderer) {
      return;
    }

    this.render();
    this.emitUpdate(true);
  }

  dispose(): void {
    this.pause();
    this.keyboard?.dispose();
    this.keyboard = null;
    this.game.stop();
    this.renderer?.dispose();
    this.renderer = null;
    this.texture = null;
  }

  private attach(canvas: HTMLCanvasElement): void {
    this.renderer = new Renderer2D(canvas, {
      pixelArt: true,
      clearColor: [0.03, 0.04, 0.06, 1],
      maxPixelRatio: 2,
    });
    this.texture = this.renderer.createSolidTexture(255, 255, 255, 255);
  }

  private createEntities(): void {
    const rng = createRng(0xfa15ca);
    const halfWidth = this.worldWidth / 2;
    const halfHeight = this.worldHeight / 2;
    const paletteSize = PALETTE.length;

    for (let index = 0; index < this.spriteCount; index += 1) {
      const entity = this.world.createEntity();
      const angle = rng.nextFloat() * Math.PI * 2;
      const speed = 20 + rng.nextFloat() * 120;
      const color = PALETTE[rng.nextInt(0, paletteSize)]!;
      const x = rng.nextFloat() * this.worldWidth - halfWidth;
      const y = rng.nextFloat() * this.worldHeight - halfHeight;

      this.world.addComponent(entity, Sprite, {
        x,
        y,
        previousX: x,
        previousY: y,
        velocityX: Math.cos(angle) * speed,
        velocityY: Math.sin(angle) * speed,
        size: 6 + rng.nextInt(0, 3) * 2,
        red: color[0],
        green: color[1],
        blue: color[2],
      });
    }

    this.world.step();
  }

  private registerSystems(): void {
    this.world.addSystem('integrate', ({ world, stepSeconds }) => {
      const sprites = world.numericStore(Sprite);
      const x = sprites.column('x');
      const y = sprites.column('y');
      const previousX = sprites.column('previousX');
      const previousY = sprites.column('previousY');
      const velocityX = sprites.column('velocityX');
      const velocityY = sprites.column('velocityY');
      const halfWidth = this.worldWidth / 2;
      const halfHeight = this.worldHeight / 2;
      const count = sprites.size;

      for (let index = 0; index < count; index += 1) {
        previousX[index] = x[index]!;
        previousY[index] = y[index]!;

        let nextX = x[index]! + velocityX[index]! * stepSeconds;
        let nextY = y[index]! + velocityY[index]! * stepSeconds;

        if (nextX < -halfWidth) {
          nextX += this.worldWidth;
        } else if (nextX > halfWidth) {
          nextX -= this.worldWidth;
        }

        if (nextY < -halfHeight) {
          nextY += this.worldHeight;
        } else if (nextY > halfHeight) {
          nextY -= this.worldHeight;
        }

        x[index] = nextX;
        y[index] = nextY;
      }
    });

    this.world.addSystem('camera', ({ input, stepSeconds }) => {
      if (this.measuring) {
        return;
      }

      const distance = CAMERA_SPEED * stepSeconds;

      if (isHeld(input, this.cameraBits.left)) {
        this.camera.x -= distance;
      }

      if (isHeld(input, this.cameraBits.right)) {
        this.camera.x += distance;
      }

      if (isHeld(input, this.cameraBits.up)) {
        this.camera.y -= distance;
      }

      if (isHeld(input, this.cameraBits.down)) {
        this.camera.y += distance;
      }

      this.camera.x = Math.max(-CAMERA_LIMIT_X, Math.min(CAMERA_LIMIT_X, this.camera.x));
      this.camera.y = Math.max(-CAMERA_LIMIT_Y, Math.min(CAMERA_LIMIT_Y, this.camera.y));
    });
  }

  private readonly frame = (timestamp: number): void => {
    if (!this.isRunning) {
      this.frameHandle = 0;
      return;
    }

    this.frameHandle = requestAnimationFrame(this.frame);

    const intervalMs =
      this.lastTimestamp === null ? 1000 / 60 : Math.max(timestamp - this.lastTimestamp, 0);
    const delta = intervalMs / 1000;
    this.lastTimestamp = timestamp;

    const cpuStart = performance.now();
    this.game.update(Math.min(Math.max(delta, 0), 0.25), this.readInput);
    this.render();
    const cpuMs = performance.now() - cpuStart;

    this.trackFrame(timestamp, intervalMs, cpuMs);
  };

  private render(): void {
    const renderer = this.renderer;
    const texture = this.texture;

    if (!renderer || !texture) {
      return;
    }

    const alpha = this.game.loop.alpha;
    const quad = this.quad;
    const halfSize = 0.5;
    const sprites = this.world.numericStore(Sprite);
    const x = sprites.column('x');
    const y = sprites.column('y');
    const previousX = sprites.column('previousX');
    const previousY = sprites.column('previousY');
    const size = sprites.column('size');
    const red = sprites.column('red');
    const green = sprites.column('green');
    const blue = sprites.column('blue');
    const count = sprites.size;

    renderer.begin(this.camera);

    for (let index = 0; index < count; index += 1) {
      const interpolatedX = previousX[index]! + (x[index]! - previousX[index]!) * alpha;
      const interpolatedY = previousY[index]! + (y[index]! - previousY[index]!) * alpha;
      const spriteSize = size[index]!;

      quad.x = interpolatedX - spriteSize * halfSize;
      quad.y = interpolatedY - spriteSize * halfSize;
      quad.width = spriteSize;
      quad.height = spriteSize;
      quad.u0 = 0;
      quad.v0 = 0;
      quad.u1 = 1;
      quad.v1 = 1;
      quad.r = red[index]!;
      quad.g = green[index]!;
      quad.b = blue[index]!;
      quad.a = 1;

      renderer.draw(texture, quad);
    }

    renderer.end();
    this.lastStats = renderer.stats;
  }

  private trackFrame(timestamp: number, intervalMs: number, cpuMs: number): void {
    if (this.recentIntervals.length === 60) {
      this.recentIntervals.shift();
    }

    this.recentIntervals.push(intervalMs);

    if (this.recentCpuMs.length === 15) {
      this.recentCpuMs.shift();
    }

    this.recentCpuMs.push(cpuMs);

    if (this.measuring) {
      if (this.sampleStart === 0) {
        if (timestamp - this.warmupStart >= WARMUP_SECONDS * 1000) {
          this.sampleStart = timestamp;
          this.lastSampleTimestamp = timestamp;
        }
      } else {
        this.frameTimes.push(timestamp - this.lastSampleTimestamp);
        this.cpuTimes.push(cpuMs);
        this.lastSampleTimestamp = timestamp;

        if (timestamp - this.sampleStart >= MEASURE_SECONDS * 1000) {
          this.finishMeasurement(timestamp);
        }
      }
    }

    if (timestamp - this.lastUpdate >= UPDATE_INTERVAL_MS) {
      this.lastUpdate = timestamp;
      this.emitUpdate(false);
    }
  }

  private finishMeasurement(timestamp: number): void {
    this.measuring = false;
    this.currentPhase = 'done';

    if (this.frameHandle !== 0) {
      cancelAnimationFrame(this.frameHandle);
      this.frameHandle = 0;
    }

    this.lastTimestamp = null;

    const seconds = Math.max((timestamp - this.sampleStart) / 1000, 0.001);
    const frameTimes = this.frameTimes.slice().sort((a, b) => a - b);
    const cpuTimes = this.cpuTimes.slice().sort((a, b) => a - b);

    const result: BenchmarkResult = {
      spriteCount: this.spriteCount,
      frames: this.frameTimes.length,
      seconds,
      averageFps: this.frameTimes.length / seconds,
      frameP50Ms: percentile(frameTimes, 0.5),
      frameP95Ms: percentile(frameTimes, 0.95),
      cpuP50Ms: percentile(cpuTimes, 0.5),
      cpuP95Ms: percentile(cpuTimes, 0.95),
      drawCalls: this.lastStats.drawCalls,
      sprites: this.lastStats.sprites,
      culled: this.lastStats.culled,
    };

    this.emitUpdate(true);
    this.onResult?.(result);
  }

  private emitUpdate(force: boolean): void {
    if (!this.onUpdate) {
      return;
    }

    if (!force && this.measuring && this.sampleStart === 0) {
      return;
    }

    const progress =
      this.measuring && this.sampleStart > 0
        ? Math.min(1, (performance.now() - this.sampleStart) / (MEASURE_SECONDS * 1000))
        : 0;

    const stats: BenchmarkLiveStats = {
      phase: this.currentPhase,
      fps: this.recentIntervals.length > 0 ? 1000 / average(this.recentIntervals) : 0,
      frameMs: this.recentIntervals.length > 0 ? average(this.recentIntervals.slice(-15)) : 0,
      cpuMs: this.recentCpuMs.length > 0 ? average(this.recentCpuMs) : 0,
      sprites: this.lastStats.sprites,
      culled: this.lastStats.culled,
      drawCalls: this.lastStats.drawCalls,
      progress,
    };

    this.onUpdate(stats);
  }
}

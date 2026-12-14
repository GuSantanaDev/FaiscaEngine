<script lang="ts">
  import { onMount } from 'svelte';

  import type { Locale, MessageKey } from '../i18n';
  import {
    SpriteBenchmark,
    type BenchmarkLiveStats,
    type BenchmarkResult,
  } from './sprite-benchmark';

  let { locale, m }: { locale: Locale; m: Record<MessageKey, string> } = $props();

  const spriteCounts = [1000, 5000, 10000] as const;

  let canvas = $state<HTMLCanvasElement>();
  let benchmark = $state<SpriteBenchmark | null>(null);
  let observer: ResizeObserver | null = null;
  let live = $state<BenchmarkLiveStats | null>(null);
  let result = $state<BenchmarkResult | null>(null);
  let error = $state<string | null>(null);
  let spriteCount = $state(10000);
  let ready = $state(false);

  const running = $derived(live?.phase === 'running' || live?.phase === 'measuring');
  const measuring = $derived(live?.phase === 'measuring');
  const progress = $derived(Math.round((live?.progress ?? 0) * 100));

  function number(value: number, digits = 0): string {
    return new Intl.NumberFormat(locale, {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(Number.isFinite(value) ? value : 0);
  }

  function resize(): void {
    if (!canvas || !benchmark) {
      return;
    }

    const bounds = canvas.getBoundingClientRect();

    if (bounds.width > 0 && bounds.height > 0) {
      benchmark.resize(bounds.width, bounds.height, window.devicePixelRatio);
    }
  }

  function createBenchmark(autoRun: boolean): void {
    disposeBenchmark();

    if (!canvas) {
      return;
    }

    error = null;

    try {
      const instance = new SpriteBenchmark(canvas, {
        spriteCount,
        onUpdate: (stats) => {
          live = stats;
        },
        onResult: (value) => {
          result = value;
        },
      });

      benchmark = instance;
      instance.attachInput(canvas);
      resize();
      instance.renderOnce();
      ready = true;

      observer = new ResizeObserver(() => resize());
      observer.observe(canvas);

      if (autoRun) {
        instance.run();
      }
    } catch (cause) {
      benchmark = null;
      ready = false;
      error = cause instanceof Error ? cause.message : m['benchmark.webglError'];
    }
  }

  function disposeBenchmark(): void {
    observer?.disconnect();
    observer = null;
    benchmark?.dispose();
    benchmark = null;
    ready = false;
  }

  function toggleRun(): void {
    if (!benchmark) {
      return;
    }

    if (benchmark.isRunning) {
      benchmark.pause();
    } else {
      benchmark.run();
    }
  }

  function startMeasurement(): void {
    if (!benchmark) {
      return;
    }

    result = null;
    benchmark.measure();
  }

  function handleCountChange(event: Event): void {
    const select = event.currentTarget;

    if (!(select instanceof HTMLSelectElement) || measuring) {
      return;
    }

    spriteCount = Number(select.value);
    createBenchmark(false);
    result = null;
  }

  function handleVisibilityChange(): void {
    if (document.hidden) {
      benchmark?.pause();
    }
  }

  onMount(() => {
    createBenchmark(false);

    const onWindowResize = (): void => resize();

    window.addEventListener('resize', onWindowResize);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('resize', onWindowResize);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      disposeBenchmark();
    };
  });
</script>

<section class="demo" aria-labelledby="runtime-title">
  <div class="demo-head">
    <div class="intro">
      <p class="eyebrow">{m['benchmark.eyebrow']}</p>
      <h2 id="runtime-title">{m['benchmark.title']}</h2>
      <p class="description">{m['benchmark.description']}</p>
    </div>

    <div class="controls">
      <label class="count">
        <span>{m['benchmark.spriteCount']}</span>
        <select
          data-role="sprite-count"
          value={spriteCount}
          onchange={handleCountChange}
          disabled={!ready || measuring}
        >
          {#each spriteCounts as count (count)}
            <option value={count}>{number(count)}</option>
          {/each}
        </select>
      </label>

      <button
        type="button"
        class="button secondary"
        data-action="toggle"
        onclick={toggleRun}
        disabled={!ready}
      >
        {running ? m['benchmark.pause'] : m['benchmark.run']}
      </button>

      <button
        type="button"
        class="button primary"
        data-action="measure"
        onclick={startMeasurement}
        disabled={!ready || measuring}
      >
        {measuring ? m['benchmark.measuring'] : m['benchmark.measure']}
      </button>
    </div>
  </div>

  {#if error}
    <p class="error" role="alert">
      {m['benchmark.webglError']}
      <code>{error}</code>
    </p>
  {:else}
    <div class="stage">
      <canvas
        bind:this={canvas}
        tabindex="0"
        aria-label={m['benchmark.canvasLabel']}
        aria-describedby="runtime-hint"
      >
        {m['benchmark.canvasFallback']}
      </canvas>

      {#if !running && !result}
        <p class="paused" aria-hidden="true">
          {live?.phase === 'paused' ? m['benchmark.paused'] : m['benchmark.ready']}
        </p>
      {/if}

      {#if measuring}
        <div
          class="progress"
          role="progressbar"
          aria-label={m['benchmark.measuring']}
          aria-valuemin="0"
          aria-valuemax="100"
          aria-valuenow={progress}
        >
          <span style:width={`${progress}%`}></span>
        </div>
      {/if}
    </div>

    <p id="runtime-hint" class="hint">{m['benchmark.hint']}</p>

    <p class="sr-only" aria-live="polite">
      {#if measuring}
        {m['benchmark.measuring']}
      {:else if result}
        {m['benchmark.resultReady']}
      {/if}
    </p>

    <dl class="stats" aria-label={m['benchmark.live']}>
      <div>
        <dt>{m['benchmark.fps']}</dt>
        <dd>{number(live?.fps ?? 0)}</dd>
      </div>
      <div>
        <dt>{m['benchmark.frameTime']}</dt>
        <dd>{number(live?.frameMs ?? 0, 1)} {m['benchmark.unitMs']}</dd>
      </div>
      <div>
        <dt>{m['benchmark.cpuTime']}</dt>
        <dd>{number(live?.cpuMs ?? 0, 1)} {m['benchmark.unitMs']}</dd>
      </div>
      <div>
        <dt>{m['benchmark.drawn']}</dt>
        <dd>{number(live?.sprites ?? 0)}</dd>
      </div>
      <div>
        <dt>{m['benchmark.culled']}</dt>
        <dd>{number(live?.culled ?? 0)}</dd>
      </div>
      <div>
        <dt>{m['benchmark.drawCalls']}</dt>
        <dd>{number(live?.drawCalls ?? 0)}</dd>
      </div>
    </dl>

    {#if result}
      <section
        class="result"
        aria-labelledby="runtime-result-title"
        data-role="result"
        data-sprites={result.spriteCount}
        data-frames={result.frames}
        data-seconds={result.seconds}
        data-fps={result.averageFps}
        data-frame-p50={result.frameP50Ms}
        data-frame-p95={result.frameP95Ms}
        data-cpu-p50={result.cpuP50Ms}
        data-cpu-p95={result.cpuP95Ms}
        data-draw-calls={result.drawCalls}
        data-culled={result.culled}
      >
        <h3 id="runtime-result-title">{m['benchmark.resultTitle']}</h3>
        <p class="result-summary">
          {number(result.spriteCount)}
          {m['benchmark.sprites']} · {number(result.frames)}
          {m['benchmark.frames']} · {number(result.seconds, 1)}
          {m['benchmark.unitSeconds']}
        </p>
        <dl class="stats result-stats">
          <div>
            <dt>{m['benchmark.averageFps']}</dt>
            <dd>{number(result.averageFps, 1)} {m['benchmark.fps']}</dd>
          </div>
          <div>
            <dt>{m['benchmark.framePercentiles']}</dt>
            <dd>
              {number(result.frameP50Ms, 1)} / {number(result.frameP95Ms, 1)}
              {m['benchmark.unitMs']}
            </dd>
          </div>
          <div>
            <dt>{m['benchmark.cpuPercentiles']}</dt>
            <dd>
              {number(result.cpuP50Ms, 1)} / {number(result.cpuP95Ms, 1)}
              {m['benchmark.unitMs']}
            </dd>
          </div>
          <div>
            <dt>{m['benchmark.drawCalls']}</dt>
            <dd>{number(result.drawCalls)}</dd>
          </div>
          <div>
            <dt>{m['benchmark.culled']}</dt>
            <dd>{number(result.culled)}</dd>
          </div>
        </dl>
      </section>
    {:else}
      <p class="no-result">{m['benchmark.noResult']}</p>
    {/if}

    <p class="note">{m['benchmark.measureNote']}</p>
  {/if}
</section>

<style>
  .demo {
    margin-top: 1rem;
    padding: 1.5rem;
    border: 1px solid var(--border);
    border-radius: 1.25rem;
    background: var(--surface);
  }

  .demo-head {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    justify-content: space-between;
    gap: 1rem 2rem;
    margin-bottom: 1.25rem;
  }

  .intro {
    max-width: 40rem;
  }

  .eyebrow {
    margin: 0 0 0.35rem;
    color: var(--accent);
    font-size: 0.78rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  h2 {
    margin: 0 0 0.5rem;
    font-size: clamp(1.4rem, 3vw, 1.9rem);
    letter-spacing: -0.02em;
  }

  .description {
    margin: 0;
    color: var(--muted);
    line-height: 1.6;
  }

  .controls {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    gap: 0.6rem;
  }

  .count {
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
    color: var(--muted);
    font-size: 0.82rem;
  }

  select {
    padding: 0.5rem 0.6rem;
    border: 1px solid var(--border);
    border-radius: 0.55rem;
    background: var(--surface);
    color: var(--fg);
    font: inherit;
  }

  .button {
    min-height: 2.5rem;
    padding: 0.55rem 0.95rem;
    border-radius: 0.55rem;
    font: inherit;
    font-weight: 600;
    cursor: pointer;
  }

  .button:disabled {
    cursor: not-allowed;
    opacity: 0.55;
  }

  .primary {
    border: 1px solid var(--accent);
    background: var(--accent);
    color: var(--accent-contrast);
  }

  .secondary {
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--fg);
  }

  .stage {
    position: relative;
    width: 100%;
    aspect-ratio: 16 / 9;
    max-height: 30rem;
    overflow: hidden;
    border: 1px solid var(--border);
    border-radius: 0.9rem;
    background: #05070b;
  }

  canvas {
    display: block;
    width: 100%;
    height: 100%;
    cursor: crosshair;
  }

  .paused {
    position: absolute;
    top: 50%;
    left: 50%;
    margin: 0;
    padding: 0.45rem 0.8rem;
    border: 1px solid rgb(255 255 255 / 25%);
    border-radius: 999px;
    background: rgb(5 7 11 / 72%);
    color: #f4f1e8;
    font-size: 0.85rem;
    pointer-events: none;
    transform: translate(-50%, -50%);
  }

  .progress {
    position: absolute;
    right: 0;
    bottom: 0;
    left: 0;
    height: 4px;
    background: rgb(255 255 255 / 12%);
  }

  .progress span {
    display: block;
    height: 100%;
    background: var(--accent);
    transition: width 120ms linear;
  }

  .hint,
  .note,
  .no-result {
    margin: 0.75rem 0 0;
    color: var(--muted);
    font-size: 0.84rem;
    line-height: 1.55;
  }

  .stats {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(7.5rem, 1fr));
    gap: 0.75rem;
    margin: 1rem 0 0;
  }

  .stats div {
    padding: 0.7rem 0.8rem;
    border: 1px solid var(--border);
    border-radius: 0.7rem;
    background: color-mix(in srgb, var(--surface) 70%, var(--bg));
  }

  dt {
    color: var(--muted);
    font-size: 0.72rem;
    font-weight: 600;
    letter-spacing: 0.05em;
    text-transform: uppercase;
  }

  dd {
    margin: 0.2rem 0 0;
    font-size: 1.05rem;
    font-variant-numeric: tabular-nums;
    font-weight: 600;
  }

  .result {
    margin-top: 1rem;
    padding: 1rem 1.1rem;
    border: 1px solid var(--accent-border);
    border-radius: 0.9rem;
    background: var(--accent-soft);
  }

  .result h3 {
    margin: 0;
    font-size: 1rem;
  }

  .result-summary {
    margin: 0.35rem 0 0;
    color: var(--muted);
    font-size: 0.88rem;
  }

  .result-stats {
    margin-top: 0.85rem;
  }

  .result-stats div {
    background: color-mix(in srgb, var(--surface) 55%, transparent);
  }

  .error {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem 0.75rem;
    margin: 0;
    padding: 1rem;
    border: 1px solid var(--accent-border);
    border-radius: 0.8rem;
    background: var(--accent-soft);
    color: var(--accent-strong);
  }

  .error code {
    font-size: 0.82rem;
    opacity: 0.85;
  }

  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }

  @media (max-width: 640px) {
    .demo {
      padding: 1rem;
    }

    .controls {
      width: 100%;
    }

    .button {
      flex: 1 1 auto;
    }

    .stage {
      aspect-ratio: 4 / 3;
    }
  }
</style>

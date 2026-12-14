<script lang="ts">
  import { onMount } from 'svelte';

  import { resolveSceneInstances, type ProjectDocument } from '@faisca/project';
  import { Camera2D, createSpriteQuad, Renderer2D, type Texture2D } from '@faisca/render';

  import type { MessageKey } from '../i18n';
  import Icon from '../ui/Icon.svelte';
  import { hexToRgb, hexToRgba } from './colors';

  let {
    doc,
    sceneId,
    m,
    onClose,
  }: {
    doc: ProjectDocument;
    sceneId: string;
    m: Record<MessageKey, string>;
    onClose: () => void;
  } = $props();

  let canvas = $state<HTMLCanvasElement>();
  let dialog = $state<HTMLElement>();
  let closeButton = $state<HTMLButtonElement>();
  let error = $state<string | null>(null);
  let renderer: Renderer2D | null = null;
  let texture: Texture2D | null = null;
  let observer: ResizeObserver | null = null;
  let previousFocus: HTMLElement | null = null;

  const camera = new Camera2D();
  const quad = createSpriteQuad();

  const scene = $derived(doc.scenes[sceneId] ?? null);
  const resolution = $derived(doc.project.settings.resolution);

  function draw(): void {
    const activeScene = scene;

    if (!renderer || !texture || !activeScene || !canvas) {
      return;
    }

    const bounds = canvas.getBoundingClientRect();

    if (bounds.width < 1 || bounds.height < 1) {
      return;
    }

    const [width, height] = resolution;

    renderer.resize(bounds.width, bounds.height, window.devicePixelRatio);
    camera.zoom = Math.min(bounds.width / width, bounds.height / height);
    camera.x = width / 2;
    camera.y = height / 2;
    camera.setViewport(bounds.width, bounds.height);

    renderer.begin(camera);

    const [backgroundRed, backgroundGreen, backgroundBlue] = hexToRgb(
      doc.project.settings.background,
    );

    quad.x = 0;
    quad.y = 0;
    quad.width = width;
    quad.height = height;
    quad.u0 = 0;
    quad.v0 = 0;
    quad.u1 = 1;
    quad.v1 = 1;
    quad.r = backgroundRed;
    quad.g = backgroundGreen;
    quad.b = backgroundBlue;
    quad.a = 1;
    renderer.draw(texture, quad);

    for (const item of resolveSceneInstances(doc, activeScene)) {
      if (!item.renderable) {
        continue;
      }

      const layerOpacity =
        typeof item.layer.properties.opacity === 'number' ? item.layer.properties.opacity : 1;
      const [red, green, blue] = hexToRgb(item.color);
      const [tintRed, tintGreen, tintBlue] = hexToRgb(
        typeof item.layer.properties.tint === 'string' ? item.layer.properties.tint : '#ffffff',
      );

      quad.x = item.instance.x;
      quad.y = item.instance.y;
      quad.width = item.width;
      quad.height = item.height;
      quad.r = red * tintRed;
      quad.g = green * tintGreen;
      quad.b = blue * tintBlue;
      quad.a = item.opacity * layerOpacity;
      renderer.draw(texture, quad);
    }

    renderer.end();
  }

  function handleKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
      return;
    }

    if (event.key !== 'Tab' || !dialog) {
      return;
    }

    const focusable = [
      ...dialog.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      ),
    ].filter((node) => !node.hasAttribute('disabled'));

    if (focusable.length === 0) {
      return;
    }

    const first = focusable[0]!;
    const last = focusable[focusable.length - 1]!;

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  onMount(() => {
    previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeButton?.focus();

    if (!canvas) {
      return;
    }

    try {
      renderer = new Renderer2D(canvas, {
        pixelArt: doc.project.settings.pixelArt,
        clearColor: hexToRgba(doc.project.settings.background),
        maxPixelRatio: 2,
      });
      texture = renderer.createSolidTexture(255, 255, 255, 255);
      observer = new ResizeObserver(() => draw());
      observer.observe(canvas);
      draw();
    } catch (cause) {
      error = cause instanceof Error ? cause.message : m['editor.previewError'];
    }

    return () => {
      observer?.disconnect();
      observer = null;
      renderer?.dispose();
      renderer = null;
      texture = null;
      previousFocus?.focus();
    };
  });

  $effect(() => {
    const background = doc.project.settings.background;
    const sceneResolution = doc.project.settings.resolution;

    if (scene && background && sceneResolution) {
      draw();
    }
  });
</script>

<svelte:window onkeydown={handleKeyDown} />

<div class="preview-overlay">
  <button
    type="button"
    class="backdrop"
    tabindex="-1"
    aria-label={m['editor.closePreview']}
    onclick={onClose}
  ></button>

  <div
    class="preview"
    role="dialog"
    aria-modal="true"
    aria-labelledby="preview-title"
    bind:this={dialog}
  >
    <header class="preview-head">
      <div class="preview-title-group">
        <span class="preview-mark" aria-hidden="true">
          <Icon name="preview" size={17} />
        </span>
        <div>
          <p class="preview-eyebrow">{m['editor.preview']}</p>
          <h2 id="preview-title">{m['editor.previewTitle']}</h2>
        </div>
      </div>

      <div class="preview-actions">
        <span class="preview-badge">WebGL2</span>
        <span class="preview-badge">{resolution[0]} × {resolution[1]}</span>
        <button
          type="button"
          class="close"
          bind:this={closeButton}
          data-action="close-preview"
          onclick={onClose}
        >
          <Icon name="close" size={14} />
          <span>{m['editor.closePreview']}</span>
        </button>
      </div>
    </header>

    {#if error}
      <p class="error" role="alert">
        <Icon name="warning" size={16} />
        <span>{m['editor.previewError']}</span>
        <code>{error}</code>
      </p>
    {:else}
      <div class="stage" style:aspect-ratio={`${resolution[0]} / ${resolution[1]}`}>
        <canvas bind:this={canvas} aria-label={m['editor.previewTitle']}></canvas>
        <p class="stage-label">{scene?.name ?? ''}</p>
      </div>
      <p class="note">
        <Icon name="info" size={14} />
        <span>{m['editor.previewNote']}</span>
      </p>
    {/if}
  </div>
</div>

<style>
  .preview-overlay {
    position: fixed;
    inset: 0;
    z-index: 60;
    display: grid;
    padding: 20px;
    place-items: center;
  }

  .backdrop {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    padding: 0;
    border: 0;
    background: rgb(3 5 8 / 74%);
    backdrop-filter: blur(3px);
    cursor: default;
  }

  .preview {
    position: relative;
    display: flex;
    flex-direction: column;
    width: min(1020px, calc(100vw - 40px));
    max-height: calc(100vh - 40px);
    max-height: calc(100dvh - 40px);
    overflow: auto;
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-lg);
    background: var(--surface);
    box-shadow: var(--shadow-lg);
  }

  .preview-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px 20px;
    padding: 12px 14px;
    border-bottom: 1px solid var(--border);
    background: var(--surface-2);
  }

  .preview-title-group {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .preview-mark {
    display: grid;
    width: 30px;
    height: 30px;
    place-items: center;
    border: 1px solid var(--accent-border);
    border-radius: 7px;
    background: var(--accent-soft);
    color: var(--accent);
  }

  .preview-eyebrow {
    margin: 0 0 1px;
    color: var(--muted-2);
    font-family: var(--font-mono);
    font-size: 9px;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  h2 {
    margin: 0;
    font-size: 14px;
    font-weight: 650;
    letter-spacing: -0.01em;
  }

  .preview-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }

  .preview-badge {
    padding: 2px 6px;
    border: 1px solid var(--border);
    border-radius: 4px;
    color: var(--muted-2);
    font-family: var(--font-mono);
    font-size: 9px;
  }

  .close {
    display: flex;
    align-items: center;
    gap: 6px;
    height: 28px;
    padding: 0 9px;
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    background: var(--surface);
    color: var(--fg);
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
  }

  .close:hover {
    border-color: var(--border-strong);
    background: var(--surface-3);
  }

  .stage {
    position: relative;
    width: calc(100% - 32px);
    max-width: 960px;
    margin: 16px auto 0;
    overflow: hidden;
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-sm);
    background: #05070b;
    box-shadow: 0 12px 32px rgb(0 0 0 / 35%);
  }

  canvas {
    display: block;
    width: 100%;
    height: 100%;
  }

  .stage-label {
    position: absolute;
    top: 8px;
    left: 8px;
    margin: 0;
    padding: 2px 6px;
    border: 1px solid rgb(255 255 255 / 12%);
    border-radius: 4px;
    background: rgb(5 7 11 / 68%);
    color: rgb(255 255 255 / 78%);
    font-family: var(--font-mono);
    font-size: 9px;
    pointer-events: none;
  }

  .note {
    display: flex;
    align-items: flex-start;
    gap: 7px;
    margin: 12px 16px 14px;
    color: var(--muted);
    font-size: 11px;
    line-height: 1.5;
  }

  .note :global(.ui-icon) {
    margin-top: 1px;
    color: var(--muted-2);
  }

  .error {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin: 16px;
    padding: 12px;
    border: 1px solid var(--danger);
    border-radius: var(--radius);
    background: var(--danger-soft);
    color: var(--danger);
    font-size: 12px;
  }

  .error code {
    font-family: var(--font-mono);
    font-size: 10px;
    opacity: 0.8;
  }

  @media (max-width: 640px) {
    .preview-overlay {
      padding: 0;
    }

    .preview {
      width: 100vw;
      height: 100vh;
      height: 100dvh;
      max-height: none;
      border: 0;
      border-radius: 0;
    }

    .preview-badge {
      display: none;
    }

    .stage {
      width: calc(100% - 20px);
      margin-top: 10px;
    }
  }
</style>

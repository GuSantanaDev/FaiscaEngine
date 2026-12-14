<script lang="ts">
  import EditorWorkspace from './lib/editor/EditorWorkspace.svelte';
  import { detectLocale, messages, type Locale } from './lib/i18n';
  import RuntimeDemo from './lib/runtime/RuntimeDemo.svelte';
  import Icon from './lib/ui/Icon.svelte';

  type Tab = 'editor' | 'runtime';

  const initialLocale = detectLocale([...navigator.languages, navigator.language]);
  const tabOrder: readonly Tab[] = ['editor', 'runtime'];

  let locale = $state<Locale>(initialLocale);
  let tab = $state<Tab>('editor');
  const m = $derived(messages[locale]);

  $effect(() => {
    document.documentElement.lang = locale;
    document.title = `${m['app.title']} — ${m['phase.badge']}`;
  });

  function handleLocaleChange(event: Event): void {
    const select = event.currentTarget;

    if (!(select instanceof HTMLSelectElement)) {
      return;
    }

    const value = select.value;

    if (value === 'pt-BR' || value === 'en') {
      locale = value;
    }
  }

  function selectTab(next: Tab, focus = false): void {
    tab = next;

    if (focus) {
      document.getElementById(`tab-${next}`)?.focus();
    }
  }

  function handleTabKeyDown(event: KeyboardEvent): void {
    const index = tabOrder.indexOf(tab);
    let next: Tab | null = null;

    if (event.key === 'ArrowRight') {
      next = tabOrder[(index + 1) % tabOrder.length]!;
    } else if (event.key === 'ArrowLeft') {
      next = tabOrder[(index - 1 + tabOrder.length) % tabOrder.length]!;
    } else if (event.key === 'Home') {
      next = tabOrder[0]!;
    } else if (event.key === 'End') {
      next = tabOrder[tabOrder.length - 1]!;
    }

    if (!next) {
      return;
    }

    event.preventDefault();
    selectTab(next, true);
  }
</script>

<a class="skip-link" href="#main">{m['a11y.skip']}</a>

<div class="app">
  <header class="appbar">
    <h1 class="sr-only">{m['app.title']} — {m['phase.badge']}</h1>
    <div class="brand">
      <span class="brand-mark" aria-hidden="true">
        <Icon name="spark" size={19} />
      </span>
      <span class="brand-name">{m['app.title']}</span>
      <span class="brand-phase">{m['app.phaseShort']}</span>
    </div>

    <div class="tabs" role="tablist" aria-label={m['editor.tabsLabel']}>
      <button
        id="tab-editor"
        type="button"
        role="tab"
        class="tab"
        data-action="editor-tab"
        aria-selected={tab === 'editor'}
        aria-controls="panel-editor"
        tabindex={tab === 'editor' ? 0 : -1}
        onclick={() => selectTab('editor')}
        onkeydown={handleTabKeyDown}
      >
        <Icon name="cursor" size={14} />
        <span>{m['editor.tab']}</span>
      </button>
      <button
        id="tab-runtime"
        type="button"
        role="tab"
        class="tab"
        data-action="runtime-tab"
        aria-selected={tab === 'runtime'}
        aria-controls="panel-runtime"
        tabindex={tab === 'runtime' ? 0 : -1}
        onclick={() => selectTab('runtime')}
        onkeydown={handleTabKeyDown}
      >
        <Icon name="play" size={14} />
        <span>{m['editor.runtimeTab']}</span>
      </button>
    </div>

    <div class="appbar-actions">
      <label class="language">
        <span class="language-label">{m['language.label']}</span>
        <select value={locale} onchange={handleLocaleChange} aria-label={m['language.label']}>
          <option value="pt-BR">Português (Brasil)</option>
          <option value="en">English</option>
        </select>
      </label>
    </div>
  </header>

  <main id="main" class="main">
    {#if tab === 'editor'}
      <div
        id="panel-editor"
        class="tab-panel"
        role="tabpanel"
        aria-labelledby="tab-editor"
        tabindex="0"
      >
        <EditorWorkspace {locale} {m} />
      </div>
    {:else}
      <div
        id="panel-runtime"
        class="tab-panel runtime-shell"
        role="tabpanel"
        aria-labelledby="tab-runtime"
        tabindex="0"
      >
        <div class="runtime-page">
          <div class="runtime-inner">
            <section class="runtime-hero">
              <div class="runtime-copy">
                <p class="eyebrow">{m['benchmark.eyebrow']} · {m['phase.badge']}</p>
                <h2>{m['phase.title']}</h2>
                <p class="lede">{m['phase.description']}</p>
              </div>

              <div class="runtime-badges" aria-hidden="true">
                <span>WebGL2</span>
                <span>60 Hz</span>
                <span>10k</span>
              </div>
            </section>

            <RuntimeDemo {locale} {m} />

            <div class="grid">
              <section class="card" aria-labelledby="works-title">
                <h3 id="works-title">{m['status.works']}</h3>
                <ul>
                  <li>{m['status.works.monorepo']}</li>
                  <li>{m['status.works.ci']}</li>
                  <li>{m['status.works.editor']}</li>
                  <li>{m['status.works.save']}</li>
                  <li>{m['status.works.runtime']}</li>
                  <li>{m['status.works.render']}</li>
                  <li>{m['status.works.input']}</li>
                  <li>{m['status.works.a11y']}</li>
                </ul>
              </section>

              <section class="card next" aria-labelledby="next-title">
                <h3 id="next-title">{m['status.next']}</h3>
                <p>{m['status.next.description']}</p>
                <p class="version">{m['app.version']} {__APP_VERSION__}</p>
              </section>
            </div>

            <footer class="runtime-footer">
              <p>{m['footer.license']}</p>
              <p>{m['footer.privacy']}</p>
            </footer>
          </div>
        </div>
      </div>
    {/if}
  </main>
</div>

<style>
  .app {
    display: flex;
    flex-direction: column;
    height: 100vh;
    height: 100dvh;
    min-height: 0;
  }

  .skip-link {
    position: fixed;
    top: 10px;
    left: 10px;
    z-index: 100;
    padding: 8px 12px;
    border-radius: var(--radius-sm);
    background: var(--fg-strong);
    color: var(--bg);
    font-weight: 600;
    transform: translateY(-200%);
    transition: transform 140ms ease;
  }

  .skip-link:focus {
    transform: translateY(0);
  }

  .appbar {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
    align-items: center;
    gap: 16px;
    height: 44px;
    flex: none;
    padding: 0 14px;
    border-bottom: 1px solid var(--border);
    background: linear-gradient(180deg, rgb(255 255 255 / 2.5%), transparent 70%), var(--surface);
  }

  .brand {
    display: flex;
    align-items: center;
    gap: 9px;
    min-width: 0;
  }

  .brand-mark {
    display: grid;
    width: 27px;
    height: 27px;
    flex: none;
    place-items: center;
    border: 1px solid var(--accent-border);
    border-radius: 7px;
    background:
      radial-gradient(circle at 30% 20%, rgb(255 255 255 / 22%), transparent 55%),
      linear-gradient(145deg, #ffb56c, #e05d1e);
    color: #241206;
    box-shadow:
      0 1px 0 rgb(255 255 255 / 18%) inset,
      0 4px 12px rgb(224 93 30 / 22%);
  }

  .brand-name {
    overflow: hidden;
    color: var(--fg-strong);
    font-size: 14px;
    font-weight: 700;
    letter-spacing: -0.01em;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .brand-phase {
    padding: 1px 6px;
    border: 1px solid var(--border);
    border-radius: 999px;
    color: var(--muted-2);
    font-family: var(--font-mono);
    font-size: 9px;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }

  .tabs {
    display: flex;
    gap: 2px;
    padding: 3px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--bg);
  }

  .tab {
    display: flex;
    align-items: center;
    gap: 6px;
    min-height: 27px;
    padding: 0 11px;
    border: 0;
    border-radius: 5px;
    background: transparent;
    color: var(--muted);
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
  }

  .tab:hover {
    color: var(--fg);
    background: var(--surface-3);
  }

  .tab[aria-selected='true'] {
    color: var(--fg-strong);
    background: var(--surface-4);
    box-shadow: 0 1px 0 rgb(255 255 255 / 6%) inset;
  }

  .appbar-actions {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    min-width: 0;
  }

  .language {
    display: flex;
    align-items: center;
    gap: 7px;
    color: var(--muted-2);
    font-size: 11px;
  }

  .language-label {
    letter-spacing: 0.03em;
  }

  .language select {
    height: 27px;
    padding: 0 7px;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--surface-2);
    color: var(--fg);
    font-size: 11px;
    cursor: pointer;
  }

  .language select:hover {
    border-color: var(--border-strong);
  }

  .main {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
  }

  .tab-panel {
    display: flex;
    flex: 1;
    flex-direction: column;
    height: 100%;
    min-height: 0;
    outline: none;
  }

  .runtime-shell {
    overflow: auto;
    background:
      radial-gradient(1000px 420px at 16% -8%, rgb(255 154 74 / 9%), transparent 65%),
      radial-gradient(900px 460px at 96% 0%, rgb(95 212 204 / 5%), transparent 60%), var(--bg);
  }

  .runtime-page {
    padding: 30px 32px 40px;
  }

  .runtime-inner {
    width: min(1120px, 100%);
    margin: 0 auto;
  }

  .runtime-hero {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 24px;
    padding: 8px 0 24px;
    margin-bottom: 18px;
    border-bottom: 1px solid var(--border);
  }

  .runtime-copy {
    max-width: 46rem;
  }

  .eyebrow {
    margin: 0 0 8px;
    color: var(--accent);
    font-family: var(--font-mono);
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.09em;
    text-transform: uppercase;
  }

  h2 {
    margin: 0 0 10px;
    font-size: clamp(1.75rem, 3.4vw, 2.55rem);
    font-weight: 700;
    letter-spacing: -0.035em;
    line-height: 1.08;
    text-wrap: balance;
  }

  .lede {
    margin: 0;
    color: var(--muted);
    font-size: 14px;
    line-height: 1.65;
  }

  .runtime-badges {
    display: flex;
    gap: 6px;
    flex: none;
    padding-bottom: 4px;
  }

  .runtime-badges span {
    padding: 3px 8px;
    border: 1px solid var(--border);
    border-radius: 999px;
    background: var(--surface);
    color: var(--muted);
    font-family: var(--font-mono);
    font-size: 10px;
  }

  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(18rem, 1fr));
    gap: 12px;
    padding-top: 14px;
  }

  .card {
    padding: 18px 20px;
    border: 1px solid var(--border);
    border-radius: var(--radius-lg);
    background: var(--surface);
  }

  .card h3 {
    margin: 0 0 10px;
    font-size: 13px;
    letter-spacing: 0.01em;
  }

  .card ul {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
    gap: 2px 20px;
    margin: 0;
    padding-left: 16px;
    color: var(--muted);
    font-size: 12px;
    line-height: 1.8;
  }

  .next {
    border-color: var(--accent-border);
    background: linear-gradient(135deg, rgb(255 154 74 / 7%), transparent 60%), var(--surface);
  }

  .next p {
    color: var(--muted);
    font-size: 12.5px;
    line-height: 1.65;
  }

  .version {
    margin-top: 18px;
    color: var(--muted-2);
    font-family: var(--font-mono);
    font-size: 10px;
  }

  .runtime-footer {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 6px 20px;
    margin-top: 26px;
    padding-top: 14px;
    border-top: 1px solid var(--border);
    color: var(--muted-2);
    font-size: 10.5px;
  }

  .runtime-footer p {
    margin: 0;
  }

  @media (max-width: 900px) {
    .app {
      height: auto;
      min-height: 100vh;
    }

    .appbar {
      grid-template-columns: 1fr auto;
      grid-template-rows: 44px 38px;
      height: auto;
      padding: 0 10px;
    }

    .brand {
      grid-column: 1;
      grid-row: 1;
    }

    .brand-phase {
      display: none;
    }

    .appbar-actions {
      grid-column: 2;
      grid-row: 1;
    }

    .tabs {
      grid-column: 1 / -1;
      grid-row: 2;
      justify-self: stretch;
    }

    .tab {
      flex: 1;
      justify-content: center;
    }

    .language-label {
      display: none;
    }

    .main {
      min-height: 0;
    }

    .runtime-page {
      padding: 22px 16px 32px;
    }

    .runtime-hero {
      align-items: flex-start;
      flex-direction: column;
      gap: 14px;
    }

    .runtime-badges {
      padding-bottom: 0;
    }
  }

  @media (max-width: 460px) {
    .brand-name {
      font-size: 13px;
    }

    .tab {
      padding: 0 6px;
      font-size: 11px;
    }
  }
</style>

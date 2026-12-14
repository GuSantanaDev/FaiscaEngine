<script lang="ts">
  import { detectLocale, messages, type Locale } from './lib/i18n';
  import RuntimeDemo from './lib/runtime/RuntimeDemo.svelte';

  const initialLocale = detectLocale([...navigator.languages, navigator.language]);

  let locale = $state<Locale>(initialLocale);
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
</script>

<a class="skip-link" href="#main">{m['a11y.skip']}</a>

<div class="shell">
  <header class="topbar">
    <div class="brand">
      <span class="spark" aria-hidden="true">✦</span>
      <div>
        <h1>{m['app.title']}</h1>
        <p>{m['app.tagline']}</p>
      </div>
    </div>

    <div class="topbar-actions">
      <label class="language">
        <span>{m['language.label']}</span>
        <select value={locale} onchange={handleLocaleChange}>
          <option value="pt-BR">Português (Brasil)</option>
          <option value="en">English</option>
        </select>
      </label>
    </div>
  </header>

  <main id="main" tabindex="-1">
    <section class="hero">
      <p class="badge">{m['phase.badge']}</p>
      <h2>{m['phase.title']}</h2>
      <p class="lede">{m['phase.description']}</p>
    </section>

    <RuntimeDemo {locale} {m} />

    <div class="grid">
      <section class="card" aria-labelledby="works-title">
        <h3 id="works-title">{m['status.works']}</h3>
        <ul>
          <li>{m['status.works.monorepo']}</li>
          <li>{m['status.works.ci']}</li>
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
  </main>

  <footer>
    <p>{m['footer.license']}</p>
    <p>{m['footer.privacy']}</p>
  </footer>
</div>

<style>
  .shell {
    width: min(1100px, 100% - 3rem);
    margin: 0 auto;
    padding: 1.5rem 0 2rem;
  }

  .skip-link {
    position: absolute;
    top: 1rem;
    left: 1rem;
    z-index: 10;
    padding: 0.65rem 0.9rem;
    border-radius: 0.5rem;
    background: var(--fg);
    color: var(--bg);
    transform: translateY(-200%);
    transition: transform 150ms ease;
  }

  .skip-link:focus {
    transform: translateY(0);
  }

  .topbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 1rem;
    padding-bottom: 1.25rem;
    border-bottom: 1px solid var(--border);
  }

  .brand {
    display: flex;
    align-items: center;
    gap: 0.85rem;
  }

  .spark {
    display: grid;
    width: 2.75rem;
    height: 2.75rem;
    place-items: center;
    border-radius: 0.9rem;
    background: var(--accent-soft);
    color: var(--accent);
    font-size: 1.4rem;
  }

  h1 {
    margin: 0;
    font-size: 1.4rem;
    letter-spacing: -0.02em;
  }

  .brand p {
    margin: 0.15rem 0 0;
    color: var(--muted);
    font-size: 0.9rem;
  }

  .topbar-actions {
    margin-left: auto;
  }

  .language {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    color: var(--muted);
    font-size: 0.85rem;
  }

  select {
    padding: 0.35rem 0.5rem;
    border: 1px solid var(--border);
    border-radius: 0.5rem;
    background: var(--surface);
    color: var(--fg);
    font: inherit;
  }

  .hero {
    max-width: 46rem;
    padding: 3.5rem 0 2rem;
  }

  .badge {
    display: inline-block;
    margin: 0 0 1rem;
    padding: 0.3rem 0.7rem;
    border-radius: 999px;
    background: var(--accent-soft);
    color: var(--accent-strong);
    font-size: 0.8rem;
    font-weight: 600;
    letter-spacing: 0.02em;
  }

  h2 {
    margin: 0 0 1rem;
    font-size: clamp(2rem, 5vw, 3.25rem);
    line-height: 1.05;
    letter-spacing: -0.04em;
  }

  .lede {
    margin: 0;
    color: var(--muted);
    font-size: 1.05rem;
    line-height: 1.6;
  }

  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(18rem, 1fr));
    gap: 1rem;
    padding-top: 1rem;
  }

  .card {
    padding: 1.25rem 1.35rem;
    border: 1px solid var(--border);
    border-radius: 1rem;
    background: var(--surface);
  }

  .card h3 {
    margin: 0 0 0.75rem;
    font-size: 1rem;
  }

  .card ul {
    margin: 0;
    padding-left: 1.1rem;
    color: var(--muted);
    line-height: 1.8;
  }

  .next {
    border-color: var(--accent-border);
  }

  .next p {
    color: var(--muted);
    line-height: 1.6;
  }

  .version {
    margin-top: 1.5rem;
    font-size: 0.8rem;
    font-variant-numeric: tabular-nums;
  }

  footer {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 0.5rem 1.5rem;
    margin-top: 3rem;
    padding-top: 1.25rem;
    border-top: 1px solid var(--border);
    color: var(--muted);
    font-size: 0.8rem;
  }

  footer p {
    margin: 0;
  }

  @media (max-width: 640px) {
    .shell {
      width: min(100% - 1.5rem, 1100px);
    }

    .topbar {
      align-items: flex-start;
      flex-direction: column;
    }

    .topbar-actions {
      margin-left: 0;
    }

    .hero {
      padding-top: 2.25rem;
    }
  }
</style>

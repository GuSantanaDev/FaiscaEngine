# Faísca

Faísca is an open-source 2D game engine with visual block programming, built in
public and in phases. It aims to be approachable for beginners, pleasant for
teams and honest about what it supports.

> **Status: Phase 0 complete; Phase 1 in progress.** The repository has a
> monorepo, green CI on Windows and Linux, architecture records, agent skills
> and an accessible editor shell. The runtime core is being built; it cannot
> create or run games yet. See [ROADMAP.md](ROADMAP.md).

Read this in [Português (Brasil)](README.pt-BR.md).

## Principles

- **No lock-in.** Projects are readable text files with stable IDs, friendly to
  Git. Code and blocks live side by side.
- **Local-first.** Editing works offline. No account is required.
- **Debuggable.** The runtime is designed for deterministic replay and a
  time-travel debugger, not only for pretty screenshots.
- **Accessible.** Keyboard, screen readers, high contrast and two languages
  from the start.
- **Measured.** Performance targets have reproducible benchmarks. We publish
  the real numbers, including when we miss.
- **No traps.** No watermark, no event limit, no mandatory account.

## Requirements

- Node.js 24 or newer (26 LTS recommended)
- pnpm 12

```bash
npm install -g pnpm@12
```

## Quickstart

```bash
pnpm install
pnpm dev
```

Open <http://localhost:5173>. The Phase 0 shell shows the project status and
switches between Portuguese and English.

Verify everything:

```bash
pnpm check
```

`pnpm check` runs lint, formatting, type checks, tests and the production build.

## Commands

| Command          | What it does                                 |
| ---------------- | -------------------------------------------- |
| `pnpm dev`       | Starts the editor shell in development mode  |
| `pnpm build`     | Builds every package and the editor          |
| `pnpm lint`      | Runs ESLint and checks formatting            |
| `pnpm format`    | Formats the repository with Prettier         |
| `pnpm typecheck` | Type-checks packages, tests and Svelte files |
| `pnpm test`      | Runs the Vitest suite                        |
| `pnpm check`     | Full local gate; the same checks run in CI   |

## Repository layout

```text
packages/
  core/        loop, ECS, scenes and lifecycle (no DOM)
  render/      WebGL2 renderer
  physics/     collision and optional Box2D
  audio/       Web Audio
  input/       keyboard, mouse, touch and gamepad
  blocks/      block definitions and compiler
  behaviors/   reusable behaviors
  editor/      Svelte 5 editor app
  exporters/   web, desktop and mobile export pipeline
  plugin-sdk/  public extension API
apps/desktop/  Tauri 2 shell (Phase 5)
docs/          architecture, format, metrics and ADRs
tests/         architecture and cross-package tests
```

## What works in Phase 0

- Strict TypeScript monorepo with pnpm and Turborepo.
- Package boundaries enforced by a test: `@faisca/core` has no DOM.
- Bilingual, accessible Svelte 5 shell.
- ESLint, Prettier, Vitest and `svelte-check`.
- Cross-platform CI workflow prepared for Windows and Linux (not yet executed).
- Architecture decisions, platform matrix and third-party policy.

## What does not work yet

- Game loop, ECS, renderer, input, physics, audio and blocks.
- Saving projects, previewing games and exporting.
- Desktop, Android or iOS apps.
- Performance benchmarks for sprites or runtime size.

## Documentation

- [Architecture](docs/architecture.md)
- [Project format charter](docs/format.md)
- [Metrics and benchmarks](docs/metrics.md)
- [Architecture decisions](docs/adr/)
- [Roadmap](ROADMAP.md)
- [Platform support](PLATFORMS.md)
- [Third-party licenses](THIRD_PARTY.md)

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) and [AGENTS.md](AGENTS.md). Security
reports go through [SECURITY.md](SECURITY.md).

## License

MIT. See [LICENSE](LICENSE). The Faísca name and logo are not covered by the
code license; a trademark policy will be published before 1.0.

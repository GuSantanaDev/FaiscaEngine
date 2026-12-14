# Faísca

Faísca is an open-source 2D game engine with visual block programming, built in
public and in phases. It aims to be approachable for beginners, pleasant for
teams and honest about what it supports.

> **Status: Phase 1 complete.** The runtime core runs: fixed 60 Hz loop,
> deterministic ECS with object and typed-array storage, seeded RNG, keyboard
> input, camera and a WebGL2 instanced renderer. The editor demonstrates it with
> 10,000 moving sprites and one draw call. Creating, saving and exporting games
> is still ahead; Phase 2 starts the minimal editor. See
> [ROADMAP.md](ROADMAP.md).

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

Open <http://localhost:5173>. The editor switches between Portuguese and English
and includes the Phase 1 runtime demo: run or pause the scene, move the camera
with WASD or the arrow keys, and measure a 6 s sample. No game can be created or
saved yet.

Verify everything:

```bash
pnpm check
```

`pnpm check` runs lint, formatting, type checks, tests and the production build.

## Commands

| Command              | What it does                                                                   |
| -------------------- | ------------------------------------------------------------------------------ |
| `pnpm dev`           | Starts the editor shell in development mode                                    |
| `pnpm build`         | Builds every package and the editor                                            |
| `pnpm lint`          | Runs ESLint and checks formatting                                              |
| `pnpm format`        | Formats the repository with Prettier                                           |
| `pnpm typecheck`     | Type-checks packages, tests and Svelte files                                   |
| `pnpm test`          | Runs the Vitest suite                                                          |
| `pnpm bench:sprites` | Measures the 10,000-sprite demo in Edge or Chrome; the preview must be running |
| `pnpm check`         | Full local gate; the same checks run in CI                                     |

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

## What works after Phase 1

- Strict TypeScript monorepo with pnpm and Turborepo, green CI on Windows and
  Linux with Node 24 and 26.
- Package boundaries enforced by a test: `@faisca/core` has no DOM.
- Fixed 60 Hz loop with interpolation, stable entity IDs, deferred structural
  changes, seeded RNG and deterministic state tests.
- ECS with object components and numeric components backed by f32/i32/u32
  columns; dense swap-remove storage.
- WebGL2 instanced renderer with texture batching, camera culling, high-DPI cap
  and context-loss recovery.
- Keyboard action map with held/pressed snapshots.
- 10,000 moving sprites with one draw call, measured at 60.0 fps on the named
  hardware; software-rendering results are published too.
- Bilingual, accessible Svelte 5 shell; Lighthouse accessibility and best
  practices 1.0 on the built demo.
- 68 unit, architecture and UI tests.

## What does not work yet

- Creating scenes and objects, inspector, save/open and autosave (Phase 2).
- Blocks, validation and the compiler (Phase 3).
- Physics, gameplay behaviors, audio, animation and particles (Phase 4).
- Export pipeline, exported game runtime and its 300 KB size measurement
  (Phase 5).
- Debugger, replay and game tests (Phase 6).
- Plugins, effects and pathfinding (Phase 7).
- Desktop, Android or iOS apps and installers (Phase 5/9).
- The Android 3,000-sprite target: only the methodology exists; it is not
  measured and makes no support claim.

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

# Faísca

Faísca is an open-source 2D game engine with visual block programming, built in
public and in phases. It aims to be approachable for beginners, pleasant for
teams and honest about what it supports.

> **Status: Phase 2 complete, editor expanding.** The runtime core is joined by
> an editor with object kinds, typed properties and a visual event sheet. Sprite
> editing, tile painting, gameplay execution and export are still ahead; Phase 3
> starts the block compiler. See [ROADMAP.md](ROADMAP.md).

Read this in [Português (Brasil)](README.pt-BR.md).

## Principles

- **No lock-in.** Projects are readable text files with stable IDs, friendly to
  Git. Code and blocks live side by side.
- **Local-first.** Projects are readable files stored on your machine. No
  account, no telemetry; after the page loads, editing needs no network.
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

Open <http://localhost:5173>. The editor opens on a valid default project: add
objects, drag them in the viewport, edit position, size and color in the
inspector, then use **Save file** to keep a canonical JSON copy. Switch to
**Events** to build a per-scene event sheet with variables, triggers, conditions
and actions. The project is autosaved in the browser and survives a reload. The
**Runtime demo** tab keeps the Phase 1 10,000-sprite benchmark. The event sheet
is not executed in the preview yet, and exported games do not exist yet.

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
  project/     project schema, validation, IDs and canonical JSON (no DOM)
  blocks/      block definitions and compiler
  behaviors/   reusable behaviors
  editor/      Svelte 5 editor app
  exporters/   web, desktop and mobile export pipeline
  plugin-sdk/  public extension API
apps/desktop/  Tauri 2 shell (Phase 5)
docs/          architecture, format, metrics and ADRs
tests/         architecture and cross-package tests
```

## What works after Phase 2

- Strict TypeScript monorepo with pnpm and Turborepo, green CI on Windows and
  Linux with Node 24 and 26.
- Package boundaries enforced by a test: `@faisca/core` and `@faisca/project`
  have no DOM dependency.
- Fixed 60 Hz loop with interpolation, stable entity IDs, deferred structural
  changes, seeded RNG and deterministic state tests.
- ECS with object components and numeric components backed by f32/i32/u32
  columns; dense swap-remove storage.
- WebGL2 instanced renderer with texture batching, camera culling, high-DPI cap
  and context-loss recovery.
- Keyboard action map with held/pressed snapshots.
- Project format v3: prefixed UUIDv7 IDs, canonical JSON with sorted keys and a
  final newline, validation of untrusted input, format-version gate,
  document-wide reference checks and automatic v1→v2→v3 migrations.
- Object kinds: sprite, player, text, tilemap, sound, API, control and group,
  each with a typed property catalog. Scenes and layers also have typed
  properties; logical types remain selectable without being drawn in preview.
- Visual event sheets per scene: typed variables, ordered events, triggers,
  conditions and 25 ready-made actions with validated parameters. Triggers,
  conditions and actions render as blocks; object and variable references use
  IDs, and the same undo/redo path covers every edit.
- Editor workspace: scenes, layers and object instances; SVG selection and
  dragging; inspector for project, scene, layer, type and instance; add object
  kinds/instances; duplicate/delete; keyboard nudge and delete; undo/redo; scene
  and layer visibility/locking; Scene/Events view switch.
- Local-first persistence: debounced localStorage autosave, save/import of a
  canonical `.faisca.json` file, a reload that keeps the project, and editing
  with the network disabled after the page has loaded.
- WebGL2 scene preview with the project resolution, background, opacity and
  layer tint; non-visual types are skipped.
- Bilingual (pt-BR/en) accessible interface with keyboard focus management,
  a focus-trapped preview modal and Lighthouse accessibility 1.0 in Chromium 152.
- 10,000 moving sprites with one draw call, measured at 60.0 fps on the named
  hardware; software-rendering results are published too.
- 102 unit, architecture and UI tests.

## What does not work yet

- Image, audio and font assets; renderable object types use solid colour only.
  Sprite animation editing and tile painting are not implemented.
- Event sheets are edited and validated but not executed or compiled yet; the
  preview still shows the scene without logic.
- The Git-oriented directory working copy; the editor uses one canonical JSON
  document for browser storage and import/export.
- Offline cold start and PWA installation: the editor must load from a server
  once; service-worker caching is Phase 5.
- The block compiler, script blocks and block/code side-by-side view (Phase 3).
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
- [Project format](docs/format.md)
- [Metrics and benchmarks](docs/metrics.md)
- [Phase 2 report](docs/reports/phase-2.md)
- [Object kinds report](docs/reports/object-kinds-expansion.md)
- [Event sheets report](docs/reports/event-sheets-expansion.md)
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

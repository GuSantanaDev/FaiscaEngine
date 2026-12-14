# Roadmap

Faísca is built in phases with explicit acceptance gates. There are no promised
dates; a phase is done when its gate is met and the report is published. The
master brief lives in the project history, not in this file.

## Phase 0 — Foundation (accepted 2026-12-13)

Deliver monorepo, CI, ADRs, agent skills, package boundaries, accessible editor
shell, bilingual catalogs and the local quality gate.

**Gate:** `pnpm check` passes on Windows and in the Linux/Windows CI matrix.
The editor shell opens, switches languages and has no console errors.

**Result:** green CI run
[49171747137](https://github.com/GuSantanaDev/FaiscaEngine/actions/runs/49171747137)
on Ubuntu and Windows with Node 24 and 26. Editor checked in Chromium 152.

## Phase 1 — Runtime core (accepted 2026-12-13)

Fixed-step loop, ECS with typed arrays, scenes, seeded RNG, WebGL2 batching and
instancing, camera, input and culling.

**Gate:** reproducible sprite benchmark published (10,000 desktop sprites and
the Android methodology). Same seed plus same inputs produces the same state.
**Met.**

**Result:** the editor demo runs 10,000 moving sprites with one instanced draw
call. Three clean runs on Microsoft Edge 92 / Chromium 92, AMD Radeon HD 7660D
(ANGLE D3D11), Windows 10 build 19045 measured **60.0 fps**, 361 frames per run,
frame p95 16.70–16.71 ms, CPU p50 3.1–3.5 ms, CPU p95 6.2–6.4 ms, 1 draw call
and 0 culled sprites. The GPU is blocklisted by stock Edge: the browser must be
started with `--enable-gpu --ignore-gpu-blocklist --use-angle=d3d11
--disable-gpu-driver-bug-workarounds`. The published report also records the
misses: 46.7 fps under WARP software rendering and 5.2 fps with stock Edge.
Determinism is covered by tests. The Android 3,000-sprite methodology is
documented; it is **not measured** and makes no support claim.

- [Phase 1 report](docs/reports/phase-1.md)
- [Raw benchmark](docs/reports/phase-1-hardware.json)
- [Metrics](docs/metrics.md)

## Phase 2 — Minimal editor (accepted 2026-12-14)

Scenes, layers, objects, inspector, selection, save/open, autosave and preview.
Local-first storage and a Git-friendly project format.

**Gate:** create a scene, add objects, close and reopen without data loss.
**Met.**

**Result:** the editor creates scenes, layers and solid-color object instances.
Selection, drag, keyboard nudge, duplicate/delete, undo/redo, shared-type editing,
inspector overrides, layer visibility/locking, scene tabs and a WebGL2 preview
work in pt-BR and en. The canonical document autosaves to localStorage and
survives a reload byte for byte; import and export use the same validator and
serializer. Browser runs in Edge 92/Chromium 92 and Chromium 152 passed with zero
console errors; Chromium 152 scored 1.0 in accessibility, best practices and SEO
on the Lighthouse audit. Editor cold start measured 0.62–0.89 s on the named
hardware, below the 3 s target. Offline reload and PWA installation are not
available yet; editing works with the network disabled after the app has loaded.

**Post-acceptance expansion (2026-12-14):** format v2 adds object kinds (sprite,
player, text, tilemap, sound, API, control, group) and typed properties for
scenes, layers and object types, with an automatic v1→v2 migration. Format v3
adds one visual event sheet per scene: typed variables, ordered events,
triggers, conditions and 25 ready-made actions from the pure `@faisca/blocks`
catalog, with envelope validation in the project package and semantic validation
in the blocks package. Logical types are visible as placeholders but are not
drawn in the preview. Event sheets are edited and validated but not executed
yet. Sprite animation editing and tile painting remain planned and do not claim
to work yet.

- [Phase 2 report](docs/reports/phase-2.md)
- [Object kinds and typed properties report](docs/reports/object-kinds-expansion.md)
- [Event sheet report](docs/reports/event-sheets-expansion.md)
- [ADR-0009](docs/adr/0009-phase-2-project-document.md)
- [ADR-0010](docs/adr/0010-object-kinds-and-properties.md)
- [ADR-0011](docs/adr/0011-event-sheets.md)
- [Metrics](docs/metrics.md)

## Phase 3 — Blocks and compiler

Block definitions, validation, AST, JavaScript generation with source maps,
script blocks and the block/code side-by-side view.

**Gate:** a coin-collect game made only with blocks.

## Phase 4 — Gameplay

Collision, platformer behavior, tilemap with autotile, audio, animation,
particles and camera behaviors.

**Gate:** a platformer playable from start to finish.

## Phase 5 — Export pipeline

Web/PWA, desktop and Android export builds; capability detection; asset
cooking; unsigned test builds. This phase proves the pipeline before signing.

**Gate:** the same project runs on web, desktop and Android.

## Phase 6 — Debugging and game tests

Time-travel debugger, variable/block history, input recording, replay, headless
game tests and bug-report bundles.

**Gate:** reproduce a known bug from a replay and point to the block that
changed the state.

## Phase 7 — Extensibility and effects

Plugin SDK with capabilities and sandboxing, plugin template, effects, shader
presets, timeline for cutscenes and A* pathfinding.

**Gate:** a third-party plugin installs and runs without changing the core.

## Phase 8 — AI, docs and validation

Optional local/key-own AI assistant with AST diffs and approval, versioned docs,
tutorials, template gallery and human onboarding tests.

**Gate:** five beginners create a small game; the places where they get stuck
are recorded and fixed or documented.

## Phase 9 — Signed installers and release

Windows installers (MSI/NSIS), Linux packages (deb/rpm/AppImage) and Android
APK/AAB, plus signing, checksums, auto-update policy and store prerequisites.

**Entry gate ("100% functional"):**

- Phases 0–8 accepted.
- No open P0/P1 bugs; importer and plugin security reviewed.
- Runtime under 300 KB gzip; 10,000 desktop sprites and 3,000 Android sprites;
  editor cold start under 3 s; preview under 500 ms; offline editing.
- `PLATFORMS.md` contains evidence, not promises.

**Gate:** install, launch, create/open a project, play, save, pause, resume and
uninstall on Windows, Linux and Android.

## After 1.0

Multiplayer, WebGPU backend, CRDT collaboration, Steamworks integration, plugin
marketplace, console support and 3D are deliberately out of scope for 1.0.

## Definition of done for every phase

- `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build` pass.
- Tests were written with the feature, not after it.
- Docs, ADRs, `THIRD_PARTY.md` and `PLATFORMS.md` are updated when relevant.
- Benchmarks are reproducible and the hardware is recorded.
- The phase report lists what works, what does not, what was not tested and the
  measured numbers.

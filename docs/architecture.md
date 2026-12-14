# Architecture

**Status:** Phase 0 charter. The runtime is not implemented yet. This document
records the boundaries and the intended data flow so later phases do not invent
conflicting ones.

## Goals

- A small, tree-shakeable 2D runtime that runs without the editor framework.
- An editor that stays responsive with large scenes and works offline.
- A project format that is readable, deterministic and friendly to Git.
- Blocks compile ahead of time to JavaScript; exported games do not interpret
  blocks per frame and do not use `eval`.
- Strong package boundaries so editor dependencies never leak into games.
- Deterministic simulation for replay, game tests and the time-travel debugger.

## Non-goals for 1.0

3D, console export, a paid marketplace, mandatory accounts, cloud-only editing
and multiplayer are out of scope. The roadmap records post-1.0 work.

## Package graph

```mermaid
graph TD
  editor["@faisca/editor<br/>Svelte 5 app"]
  core["@faisca/core<br/>loop · ECS · scenes"]
  render["@faisca/render<br/>WebGL2"]
  physics["@faisca/physics<br/>collision · Box2D"]
  audio["@faisca/audio<br/>Web Audio"]
  input["@faisca/input<br/>keyboard · touch · gamepad"]
  blocks["@faisca/blocks<br/>definitions · compiler"]
  behaviors["@faisca/behaviors<br/>reusable behaviors"]
  exporters["@faisca/exporters<br/>build pipeline"]
  sdk["@faisca/plugin-sdk<br/>public contracts"]

  editor --> core
  editor --> render
  editor --> physics
  editor --> audio
  editor --> input
  editor --> blocks
  editor --> behaviors
  editor --> sdk
  render --> core
  physics --> core
  audio --> core
  input --> core
  behaviors --> core
  exporters --> core
  exporters --> blocks

  project["@faisca/project<br/>Phase 2"]:::future
  runtime["@faisca/runtime<br/>facade"]:::future
  cli["@faisca/cli<br/>Phase 5"]:::future

  editor --> project
  exporters --> project
  cli --> project
  cli --> exporters
  runtime --> core
  runtime --> render
  runtime --> physics
  runtime --> audio
  runtime --> input
  runtime --> behaviors
  runtime --> sdk

  classDef future fill:#f6e3d8,stroke:#b33a12,stroke-dasharray: 4 3;
```

`project`, `runtime` and `cli` are planned and will be added by ADR when their
phase starts. Until then, they are not workspace packages.

## Boundaries

| Package      | May depend on                      | Must never depend on           |
| ------------ | ---------------------------------- | ------------------------------ |
| `core`       | nothing                            | DOM, render, editor, framework |
| `render`     | `core`                             | editor                         |
| `physics`    | `core`                             | editor, render                 |
| `audio`      | `core`                             | editor                         |
| `input`      | `core`                             | editor                         |
| `blocks`     | nothing (pure)                     | DOM, editor, runtime           |
| `behaviors`  | `core`                             | editor                         |
| `exporters`  | `core`, `blocks`, project (future) | editor                         |
| `plugin-sdk` | types only                         | implementations, editor        |
| `editor`     | runtime packages, blocks, project  | — (top of the graph)           |

The architecture test enforces the runtime-to-editor rule and the no-DOM rule
for `core`. New edges require an ADR and an update to the test.

## Runtime model

### Time

- Simulation runs at a fixed **60 Hz** step. Time is measured in integer ticks;
  seconds are derived for public APIs.
- The accumulator is clamped to a small number of steps (planned: 5) to avoid a
  spiral of death after a stall.
- Rendering interpolates between the previous and current simulation state.
- Pausing does not advance ticks. Replay records ticks, not wall-clock time.

### ECS

- Hot components use typed arrays in a structure-of-arrays layout; cold data may
  use objects.
- Entity IDs are stable and never reused. Iteration order is deterministic.
- Creating or destroying an entity queues a structural change applied at the end
  of the step, never in the middle of a system iteration.
- Systems declare which components they read and write. No hidden global state.
- Allocation in per-frame paths is forbidden; use pools and reusable buffers.

### Determinism

- Simulation uses a seeded PRNG. `Math.random` is forbidden in gameplay code.
- Same seed plus same inputs produces the same state within the same build and
  platform.
- Cross-platform bit-exact determinism is a best-effort goal. `Math` functions
  and Box2D may differ across engines; game tests record the platform and build.
- The time-travel debugger and replay format are designed from the start, not
  added as an afterthought.

### Rendering

- WebGL2 is the baseline. WebGPU is an optional later backend behind a feature
  flag and capability detection.
- Sprites are batched by texture, blend mode and scissor rectangle; instancing
  is used for repeated sprites.
- Texture atlases include padding to prevent bleeding.
- Off-screen entities are culled before drawing.
- Context loss and restoration are handled explicitly.
- Pixel-art mode uses nearest filtering and snapped positions.
- A low-quality mode is available when GPU capabilities or frame time demand it.

### Blocks and code

```text
Blockly workspace
      │
      ▼
validated AST (stable block IDs, types, source spans)
      │
      ├──────────────► TypeScript view
      ▼
JavaScript + source map
      ▼
bundler (tree shaking)
      ▼
static ESM game bundle
```

- Script blocks contain user TypeScript/JavaScript and are preserved verbatim.
- Generated JavaScript is never produced by concatenating untrusted text.
- Errors carry a block ID, a source span and a user-facing message.
- Incompatible changes require a project/block migration.

### Export

- Only modules and assets used by the game enter the bundle.
- The editor framework, Blockly and editor UI are never part of a game bundle.
- Asset cooking produces an atlas, compressed images where supported, audio
  variants and a manifest with hashes.
- The runtime size budget is enforced by CI from Phase 1 onward.
- No `eval`, no remote code by default, optional source maps in debug builds.

## Project data flow

1. The editor opens a project directory or an in-memory copy (File System Access
   API where available, with an import/export fallback).
2. The project is validated and migrated to the current format version.
3. Editing produces commands with undo/redo; autosave writes recoverable
   snapshots.
4. Preview compiles changed blocks incrementally and preserves simulation state
   where safe.
5. Export cooks assets, tree-shakes runtime modules and packages the target.
6. The debugger records input ticks and state hashes; a replay can reproduce a
   bug and point to the responsible block.

The project format is described in [format.md](format.md). The full schema is a
Phase 2 deliverable.

## Security model

- Imported projects, zip files, assets and plugins are untrusted.
- Path traversal, absolute paths, decompression bombs and oversized inputs are
  rejected at the boundary.
- Plugins run in a worker or iframe with declared capabilities.
- The editor preview uses a restrictive CSP and, later, a separate origin.
- Signing keys, store credentials and AI keys never enter the repository.
- Exported games are static code; remote code loading is opt-in and explicit.

## Phase 0 scope

Phase 0 contains the package skeletons, the accessible editor shell, the i18n
foundation and the architecture tests. No runtime, renderer, block compiler or
exporter exists yet. The next phase implements the loop, ECS, WebGL2 and input
against this charter.

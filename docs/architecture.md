# Architecture

**Status:** Phase 2 accepted (2026-12-14), with post-acceptance editor
expansion. `@faisca/core`, `@faisca/input`, `@faisca/render`,
`@faisca/project` and the `@faisca/blocks` catalog/validation are implemented.
The editor creates and saves scenes and objects, edits per-scene event sheets,
autosaves locally and previews the scene with WebGL2. The block compiler,
gameplay execution, physics, audio, plugins and export are still planned; this
document records both what exists and the constraints for later phases.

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
  project["@faisca/project<br/>model · validation · JSON"]
  blocks["@faisca/blocks<br/>definitions · compiler"]
  behaviors["@faisca/behaviors<br/>reusable behaviors"]
  exporters["@faisca/exporters<br/>build pipeline"]
  sdk["@faisca/plugin-sdk<br/>public contracts"]

  editor --> core
  editor --> render
  editor --> physics
  editor --> audio
  editor --> input
  editor --> project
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
  exporters --> project

  runtime["@faisca/runtime<br/>facade"]:::future
  cli["@faisca/cli<br/>Phase 5"]:::future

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

`runtime` and `cli` are planned and will be added by ADR when their phase
starts. Until then, they are not workspace packages. `core`, `input`, `render`
and `project` are implemented; the remaining runtime packages are still
skeletons. `project` is pure and depends on nothing in the workspace.

## Boundaries

| Package      | May depend on                     | Must never depend on           |
| ------------ | --------------------------------- | ------------------------------ |
| `core`       | nothing                           | DOM, render, editor, framework |
| `render`     | `core`                            | editor                         |
| `physics`    | `core`                            | editor, render                 |
| `audio`      | `core`                            | editor                         |
| `input`      | `core`                            | editor                         |
| `project`    | nothing (pure)                    | DOM, editor, runtime, renderer |
| `blocks`     | nothing (pure)                    | DOM, editor, runtime           |
| `behaviors`  | `core`                            | editor                         |
| `exporters`  | `core`, `blocks`, `project`       | editor                         |
| `plugin-sdk` | types only                        | implementations, editor        |
| `editor`     | runtime packages, blocks, project | — (top of the graph)           |

The architecture test enforces the runtime-to-editor rule and the no-DOM rule
for `core`. New edges require an ADR and an update to the test.

## Runtime model

### Time

- Simulation runs at a fixed **60 Hz** step. Time is measured in integer ticks;
  seconds are derived for public APIs through `stepSeconds`.
- The accumulator is clamped to **5 steps** to avoid a spiral of death after a
  stall.
- Rendering interpolates between the previous and current simulation state with
  the loop alpha.
- Pausing does not advance ticks. Replay records ticks, not wall-clock time.

### ECS

- Two storages: `defineComponent` keeps object values; `defineNumericComponent`
  keeps f32/i32/u32 structure-of-arrays columns.
- Both use dense arrays with swap-remove deletion and an entity-to-row map.
  Numeric systems read a column once and iterate by dense index; `get` returns
  an object snapshot and is not a hot-path API.
- Entity IDs are stable and never reused. Iteration order is deterministic.
- Creating or destroying an entity queues a structural change applied at the end
  of the step, never in the middle of a system iteration.
- Systems are named functions that receive `{ world, tick, stepSeconds, input }`.
  Explicit read/write declarations are planned; there is no hidden mutable
  global state.
- Per-frame allocation is avoided in the runtime demo by reusing column
  references and one sprite quad. It is a review target, not a compiler
  guarantee.

### Input

- `InputMap` binds physical key codes to named actions, capped at 31 actions.
- `InputState` exposes held and pressed snapshots per fixed step; the keyboard
  adapter attaches to a canvas and can prevent default scrolling.
- Pointer, touch, gamepad and text input are planned.

### Determinism

- Simulation uses the seeded Mulberry32 generator (`createRng`). `Math.random`
  is forbidden in gameplay code.
- Same seed plus same inputs produces the same state within the same build and
  platform.
- Cross-platform bit-exact determinism is a best-effort goal. `Math` functions
  and Box2D may differ across engines; game tests record the platform and build.
- The time-travel debugger and replay format are designed from the start, not
  added as an afterthought.

### Rendering

- WebGL2 is the baseline. WebGPU is an optional later backend behind a feature
  flag and capability detection.
- Sprites are instanced quads, batched per texture. One texture means one draw
  call per frame; blend-mode/scissor batching and atlas packing are planned.
- Texture atlases will include padding to prevent bleeding; asset cooking is a
  Phase 5 deliverable.
- Off-screen entities are culled against the camera in world units before
  instance writes.
- Context loss and restoration are handled explicitly; textures and buffers are
  recreated from their sources.
- Pixel-art mode uses nearest filtering. Position snapping and a low-quality
  mode are planned.
- The drawing buffer is capped at device pixel ratio 2 by default.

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
- The runtime size budget is enforced by CI from Phase 5, when an exported game
  bundle exists. The editor bundle is not a runtime measurement.
- No `eval`, no remote code by default, optional source maps in debug builds.

## Project data flow

1. The Phase 2 editor opens the autosaved document from localStorage, or starts
   a valid default project when no snapshot exists.
2. Imported JSON is untrusted: it is parsed, migrated to the current format and
   validated before any state is mutated.
3. Editing produces commands with undo/redo. A debounced autosave writes the
   canonical document; a `beforeunload` flush protects the last edit. Export and
   import use the same canonical serializer and validator.
4. Preview renders the current scene with the WebGL2 renderer. Block compilation
   and incremental simulation state arrive in later phases.
5. The directory working copy, asset cooking, tree-shaken exports and the CLI
   are introduced in later phases.
6. The debugger records input ticks and state hashes; a replay can reproduce a
   bug and point to the responsible block.

The Phase 2 editor is a Svelte workspace with a title bar (Editor and Runtime
tabs), command bar, project tree, layer dock, scene tabs, a ruler viewport with
selection and dragging, a tabbed inspector and a status bar. The project model,
validation, canonical JSON and structural operations live in the pure
`@faisca/project` package. Object types are created from a shared catalog
(sprite, player, text, tilemap, sound, API, control and group) and the inspector
renders typed properties for project, scene, layer, type and instance selection.
Logical types stay selectable as dashed placeholders in the scene but are not
drawn by the preview; layer opacity and tint are applied by both renderers.
The Scene/Events switch opens the event view for the active scene: typed
variables, ordered events and condition/action blocks rendered from the pure
`@faisca/blocks` catalog, with a labelled block picker, typed parameter fields
and inline warnings for empty or invalid events. Every event edit goes through
the same undo/redo command path as scene edits.
Keyboard users can select objects in the list, nudge with arrows (Shift for
10 px), delete with Delete/Backspace and undo with Ctrl/Cmd+Z. The same
operations are available from the inspector. The preview is a focus-trapped
modal that closes on Escape and restores focus. Layouts stack below 900 CSS px,
there is no horizontal overflow at 390 px, and reduced-motion preferences
disable transitions. Strings live in pt-BR and en catalogs kept in parity by a
test.

The project format is described in [format.md](format.md),
[ADR-0009](adr/0009-phase-2-project-document.md),
[ADR-0010](adr/0010-object-kinds-and-properties.md) and
[ADR-0011](adr/0011-event-sheets.md).

## Security model

- Imported projects, zip files, assets and plugins are untrusted.
- Path traversal, absolute paths, decompression bombs and oversized inputs are
  rejected at the boundary.
- Plugins run in a worker or iframe with declared capabilities.
- The editor preview uses a restrictive CSP and, later, a separate origin.
- Signing keys, store credentials and AI keys never enter the repository.
- Exported games are static code; remote code loading is opt-in and explicit.

## Phase scope

Phase 0 contains the package skeletons, the accessible editor shell, the i18n
foundation and the architecture tests. Phase 1 implements the fixed loop, the
object and typed-array ECS, scenes, seeded RNG, keyboard input, camera and the
WebGL2 instanced renderer, demonstrated by the 10,000-sprite scene. Phase 2 adds
the pure project model, canonical JSON, validation, scenes, layers, object
kinds, typed properties, inspector, undo/redo, autosave, import/export and the
WebGL2 preview. The post-acceptance expansion adds format v3 event sheets, the
pure `@faisca/blocks` catalog and validation, and the event-sheet editor. No
block compiler, gameplay system, asset pipeline or exporter exists yet.

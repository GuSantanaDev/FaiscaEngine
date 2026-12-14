# Agent instructions

Faísca is a 2D game engine with visual block programming. Phase 0 is accepted:
`pnpm check` is green locally and in GitHub Actions on Ubuntu/Windows with Node
24/26. Phase 1 (runtime core) is accepted: the fixed 60 Hz loop, deterministic
ECS with object and typed-array components, seeded RNG, input, camera and WebGL2
instanced renderer run in the editor demo at 10,000 sprites. Phase 2 (minimal
editor) is accepted. The editor now uses `@faisca/project` format v3: object
kinds (sprite, player, text, tilemap, sound, API, control and group), typed
properties for scenes, layers and types, one visual event sheet per scene with
typed variables and logic blocks from the pure `@faisca/blocks` catalog, scenes,
layers, object instances, inspector, undo/redo, canonical JSON, local autosave,
import/export, a bilingual accessible workspace and a WebGL2 preview. The block
compiler, gameplay execution, sprite editing, tile painting and export do not
exist yet; Phase 3 starts the block compiler.

## Current decisions

- Editor: Svelte 5 + Vite SPA (no SvelteKit).
- License: MIT; docs and code share the license, except third-party notices.
- Code, identifiers, comments, ADRs and skills: English.
- UI, README and user documentation: Portuguese (Brazil) and English.
- Package scope: `@faisca/*`.
- Toolchain: pnpm 12, Node 24+ (26 LTS recommended), TypeScript 6.0,
  Turborepo, Vite, Vitest, ESLint, Prettier.
- No Blockly, Tauri or Box2D dependency is installed yet. `@faisca/core`,
  `@faisca/input`, `@faisca/render`, `@faisca/project` and the
  `@faisca/blocks` catalog/validation are implemented; the other runtime
  packages are still skeletons.
- The editor is a dark, desktop-first workspace that stacks below 900 px. It
  keeps the pt-BR/en catalogs in parity and must stay keyboard and screen-reader
  accessible; the preview is a focus-trapped modal; the event sheet is a
  workspace mode with a labelled block-picker dialog.

## Commands

```bash
pnpm dev           # editor shell
pnpm build         # all packages + editor
pnpm lint          # ESLint + Prettier check
pnpm typecheck     # tsc project references + tests + svelte-check
pnpm test          # Vitest
pnpm bench:sprites # preview benchmark, see tools/README.md
pnpm check         # full local gate
```

On Windows, if PowerShell blocks `pnpm.ps1`, use `pnpm.cmd`.

## Architecture invariants

- `packages/core` has no DOM, editor or renderer dependency. Its tsconfig lib
  excludes DOM and `tests/architecture.test.ts` checks the source.
- Runtime packages never import `@faisca/editor`.
- `blocks` is pure: no DOM, no editor, no runtime rendering.
- `exporters` must not import the editor.
- `plugin-sdk` exposes types and contracts, not implementations.
- ESM only. Runtime packages declare `sideEffects: false`.
- No `eval` or `new Function` in exported games. Blocks compile ahead of time.
- Fixed-step logic/physics (60 Hz), interpolation for rendering.
- Seeded randomness only in simulation; same seed + inputs = same state.
- Structural ECS changes are deferred to the end of the step.
- The project format is text-first, deterministic, versioned and migratable.

## Skills

Project skills live in `.claude/skills/` and are discovered by OpenCode:

`engine-core`, `render-2d`, `blocks-compiler`, `behaviors-physics`,
`editor-ux`, `export-platforms`, `performance-budget`, `security-plugins`,
`project-format`, `testing-replay`.

Load the relevant skill before changing its area. Extend a skill when the
project teaches a new invariant.

## Definition of done

- `pnpm check` passes.
- Tests are written with the feature, not afterwards.
- No test is disabled to make a build pass.
- New UI strings exist in `pt-BR` and `en`.
- Keyboard and screen-reader behavior were checked for UI work.
- Architecture decisions are in `docs/adr/`.
- New dependencies are in `THIRD_PARTY.md` with a license check.
- Platform evidence is in `PLATFORMS.md`; no unsupported claim.
- Runtime changes include a reproducible benchmark and hardware notes.
- The phase report lists works / does not work / untested / numbers.

## Rules

- Do not start a later phase before the current gate passes.
- Ask before changing the architecture, adding a large dependency or breaking
  the project format.
- Do not copy code, icons, texts, examples, UI layouts or proprietary formats
  from another product. Use categories of features as reference, not assets.
- Do not commit secrets, signing keys, store credentials or AI API keys.
- Treat imported projects, plugins and assets as untrusted input.
- Keep `README`, `ROADMAP`, `PLATFORMS`, `THIRD_PARTY` and the ADRs current.
- If a target cannot be met, report the real number and ask before changing it.

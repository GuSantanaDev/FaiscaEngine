# ADR-0011: Event sheets and the block catalog

- **Status:** Accepted
- **Date:** 2026-12-14
- **Deciders:** Faísca maintainers
- **Refines:** [ADR-0005](0005-project-format.md),
  [ADR-0009](0009-phase-2-project-document.md),
  [ADR-0010](0010-object-kinds-and-properties.md)

## Context

The editor could describe objects, scenes and layers but had no gameplay logic.
The next product step is a visual event sheet: triggers, conditions and actions
made of ready-made blocks, without writing code. The representation has to be
deterministic, migratable and safe for exporters, while the format package must
remain independent from the block catalog that the editor and compiler share.

Two shapes were possible: store generated JavaScript, or store block instances as
data. Generated code would embed executable strings in project files, break
deterministic diffs and make validation harder.

## Decision

- Project format **v3** adds one `eventSheet` to every scene with `id`, `name`,
  `variables` and `events`.
- Every block instance stores a catalog `type` and a flat `params` bag of text,
  finite numbers and booleans. Object and variable parameters store IDs, never
  display names, so renaming an entity cannot silently retarget logic.
- Triggers are conditions. An event without a condition runs every simulated
  tick; an event with no actions does nothing. Both are editor warnings, not
  format errors.
- The envelope (IDs, limits, value kinds, unique names) is validated by
  `@faisca/project`. Block semantics — known type, role, parameter
  descriptors, ranges and references — are validated by the pure
  `@faisca/blocks` package. The format package does not import the catalog.
- `@faisca/blocks` owns the catalog and the default-parameter builder. Labels
  are message keys resolved by the editor; no UI string is stored in a project.
- Limits protect the editor and future runtime: 200 variables, 1,000 events,
  200 blocks per condition/action list, 32 parameters per block and 2,000
  characters per text parameter.
- Migration v2→v3 adds an empty sheet to each scene. The sheet ID reuses the
  scene UUID payload with the `evs_` prefix, so migration is pure and produces
  byte-identical canonical JSON. V1 projects chain through v2.
- Every event-sheet mutation is a command through the existing undo/redo path.
  The event view is a workspace mode next to the scene view; it is keyboard
  reachable, the block picker is a labelled modal, and all strings exist in
  pt-BR and en.

## Consequences

- Event sheets open and round-trip through the same canonical serializer as the
  rest of the project. No `eval` or generated code enters project files or
  exports.
- The runtime/compiler can consume the same block records later; this slice
  defines and edits the data but does not execute it in the preview yet.
- Adding a block is a catalog change, not a format change, because block types
  and parameters are data. Changing the sheet envelope itself requires a
  migration.
- Unknown block types imported from a future build are preserved by the format
  validator but reported by the block validator, so the editor can show an
  incomplete event instead of discarding it.
- Scripts, assets and per-object logic remain out of scope; their records and
  migrations arrive with the phases that implement them.

## Alternatives considered

- **Generated JavaScript in the project:** executable strings, unsafe imports
  and noisy diffs. Rejected; JavaScript stays a build artifact.
- **One block AST package plus format types:** would couple `@faisca/project` to
  block semantics and break the current package direction. Rejected in favour of
  envelope validation in the format package and semantic validation in
  `@faisca/blocks`.
- **Free-form block parameters:** flexible but unvalidated and hard to render in
  the inspector. Rejected.
- **Separate event-sheet files per scene now:** matches the future directory
  working copy, but adds asset-path and multi-file persistence before the editor
  needs it. Deferred.

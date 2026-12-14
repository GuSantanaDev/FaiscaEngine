# ADR-0001: Monorepo, package boundaries and naming

- **Status:** Accepted
- **Date:** 2026-12-13
- **Deciders:** Faísca maintainers

## Context

Faísca needs a runtime that can be shipped without the editor framework, an
editor that can use heavy tooling, future exporters and a CLI, and a plugin SDK
that does not leak implementation details. A single package would make it too
easy for editor dependencies to enter game bundles and would make tree shaking
unreliable.

The package manager is fixed by the brief: pnpm.

## Decision

- Use a pnpm workspace with `packages/*` and `apps/*`.
- Use Turborepo for task orchestration and local caching.
- Use the `@faisca/*` scope. Packages stay `private` until their release phase.
- Keep the dependency direction explicit:

  ```text
  core        → nothing
  render      → core
  physics     → core
  audio       → core
  input       → core
  blocks      → nothing (pure)
  behaviors   → core
  exporters   → core, blocks, project (future)
  plugin-sdk  → types only
  editor      → runtime packages, blocks, project (future)
  apps        → editor
  ```

- Runtime packages never import `@faisca/editor`. The architecture test enforces
  this and the no-DOM rule for `core`.
- All packages are ESM-only and expose a single public entry point through
  `exports`. Runtime packages declare `sideEffects: false`.
- Deep imports into `src/` are not part of the public API.
- `core` compiles with `lib: ["ES2022"]` and `types: []`; DOM types are a build
  error. A source scan additionally rejects DOM globals.
- Future packages (`project` in Phase 2, `runtime` facade in Phase 1/5, `cli` in
  Phase 5, test harness in Phase 6) are added by a new ADR and an update to the
  architecture test.

## Consequences

- Game bundles can exclude editor tooling by construction.
- Build order and task caching are explicit.
- Renaming the scope later would touch every import, package name and project
  identifier; the name is locked now.
- The architecture test must be updated deliberately when a boundary changes.
- Source-first development aliases may be used by Vite/Vitest, but published
  packages point to emitted ESM and declarations.

## Alternatives considered

- **Single package:** simpler at first, but editor dependencies would leak and
  tree shaking would be fragile.
- **npm or Yarn workspaces:** the brief mandates pnpm; pnpm also offers catalogs
  and a strict workspace layout.
- **Nx:** powerful but heavier than needed for a small monorepo.

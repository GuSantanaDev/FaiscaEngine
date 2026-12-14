---
name: engine-core
description: Use when working on the ECS, game loop, scenes, instances, lifecycle or determinism.
---

# Engine core

- `@faisca/core` imports no DOM, editor, renderer or UI framework. The package
  tsconfig excludes DOM and `tests/architecture.test.ts` checks the source.
- Logic and physics run at a fixed 60 Hz. Time is integer ticks; seconds are
  derived for public APIs.
- Clamp the accumulator to 5 steps to avoid a spiral of death. Rendering
  interpolates between the previous and current states.
- No allocation in per-frame hot paths. Use pools, reusable buffers and
  structure-of-arrays typed arrays for hot components.
- Entity IDs are stable and never reused. Iteration order is deterministic.
- Creating or destroying entities queues a structural change applied at the end
  of the step, never during system iteration.
- Systems are named functions today; explicit read/write declarations are
  planned. There is no hidden global state.
- Numeric components use `world.numericStore(type)` and cached columns. Do not
  call `getComponent` or join separate stores per entity in a hot loop: keep all
  hot fields in one component, or iterate dense rows and handle missing
  components outside the loop. A per-entity map lookup in a 10,000-sprite frame
  is measurable.
- Use the seeded PRNG for simulation. `Math.random` is forbidden in gameplay,
  physics and replay code.
- Coordinates are pixels, +Y points down and angles are radians clockwise.
  Document any exception.
- Input never reads the DOM inside core. The input package produces a snapshot
  that gameplay consumes.
- Systems must not use wall-clock time, frame deltas outside the fixed step, or
  platform-specific APIs.
- Keep the public API behind the package entry point. No deep imports from other
  packages.
- Every hot-path change needs a benchmark or an allocation check.
- Tests: same seed + same inputs = same state; step cap; deterministic system
  order; no DOM imports; entity ID stability.
- Errors should carry stable codes and useful context, not only strings.

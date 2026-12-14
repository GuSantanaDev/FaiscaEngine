# @faisca/core

Fixed-step loop, ECS, scenes, instances and lifecycle. Never imports the DOM.

**Phase:** 1.
**Status:** implemented.

- `FixedStepLoop`: 60 Hz step, accumulator clamp, `alpha` for interpolation.
- `World`: stable entity IDs, object and numeric components, deferred structural
  changes and named systems.
- `defineNumericComponent` / `NumericComponentStore`: structure-of-arrays
  storage in f32/i32/u32 typed columns.
- `Game`: one-scene façade for start, update, pause, resume and stop.
- `createRng`: seeded Mulberry32 generator.

The public API is exported from `src/index.ts`. The no-DOM rule is enforced by
`tests/architecture.test.ts`; determinism and storage are covered by the test
suite.

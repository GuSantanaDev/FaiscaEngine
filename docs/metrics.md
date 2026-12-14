# Metrics and benchmarks

Targets are commitments only when a reproducible benchmark exists. We publish
the real numbers, including misses, and never change a target silently.

## Targets

| Metric                                           | Target                        | Status                  |
| ------------------------------------------------ | ----------------------------- | ----------------------- |
| Exported game runtime, empty scene, gzip         | under 300 KB                  | Not measured; Phase 1/5 |
| Moving sprites at 60 fps, desktop                | 10,000                        | Not measured; Phase 1   |
| Moving sprites at 60 fps, mid-range Android      | 3,000                         | Not measured; Phase 1/5 |
| Editor ready, cold cache, ordinary PC            | under 3 s                     | Not measured; Phase 2   |
| New project to first walking character, beginner | under 5 min                   | Not measured; Phase 8   |
| Preview after a block change                     | under 500 ms, state preserved | Not measured; Phase 3   |
| Offline editing                                  | 100% of editing features      | Not measured; Phase 2/5 |

## Measurement protocol

Every benchmark report records:

- commit hash and build command;
- operating system, CPU, GPU, RAM and browser/runtime version;
- scenario and asset set, with a link to the fixture;
- warmup runs and measurement duration;
- p50 and p95 frame time, not only the average;
- draw calls, CPU time per frame, GPU time when available, and memory;
- whether the result is from a developer machine, dedicated hardware or a noisy
  CI runner.

Authoritative performance numbers must come from named hardware. GitHub-hosted
runners are useful for regressions and size gates, not for publishing final fps
claims.

## Phase 0 measurements

**Machine:** AMD A10-5800K (2 cores / 4 threads), 16 GB RAM, Windows 10 Pro
build 19045. Node 26.15.0, pnpm 12.29.0.

| Measurement                | Result                       | Notes                                                                     |
| -------------------------- | ---------------------------- | ------------------------------------------------------------------------- |
| Cold dependency install    | 82 s                         | First install, 172 packages, network downloads                            |
| Frozen install, warm cache | 0.5 s                        | `pnpm install --frozen-lockfile`; lockfile already satisfied              |
| Build (10 packages)        | 5.3 s cold / 2.4 s warm      | Warm run: 9 cached packages, editor rebuilt in 340 ms                     |
| Unit/architecture tests    | 0.94 s                       | 2 files, 13 tests, all passing                                            |
| Editor JS bundle           | 39.61 kB raw / 15.79 kB gzip | Vite production build                                                     |
| Editor CSS bundle          | 4.04 kB raw / 1.43 kB gzip   | Vite production build                                                     |
| Editor HTML                | 0.76 kB raw / 0.43 kB gzip   | Vite production build                                                     |
| Editor total               | 44.41 kB raw / 17.65 kB gzip | Sum of the three assets                                                   |
| `pnpm check`               | 17.6–20.3 s                  | Local warm cache; 0 errors, 0 warnings                                    |
| Editor browser check       | Passed                       | Chromium 152.0.7977.167, 1000×700, pt-BR/en, skip link, no console errors |
| Linux CI                   | Not executed                 | Workflow prepared; requires a GitHub remote                               |

Phase 0 has no game runtime, so the 300 KB, 10,000 sprite and 3,000 Android
targets are explicitly **not measured**. Do not treat the editor shell size as a
runtime size result.

## Planned benchmark scenarios

1. **Empty runtime:** one scene, no assets, one sprite; gzip artifact size.
2. **Desktop sprites:** 10,000 animated sprites in one atlas and in many
   textures; CPU and GPU frame time, draw calls.
3. **Android sprites:** 3,000 sprites on a named mid-range device; thermal state
   and battery mode recorded.
4. **Editor cold start:** fresh browser profile, empty service-worker cache,
   local project; time to interactive.
5. **Preview latency:** edit one block, measure compile + hot-swap + first frame;
   state preservation checked.
6. **Offline audit:** every editing command works with the network disabled.

## CI gates

- Bundle size: fails above the current budget from Phase 1.
- Performance: benchmark job with a documented tolerance; a regression above
  10% must be reported and justified.
- No editor-only package may appear in a game bundle; the bundle check verifies
  the module graph.
- Size and benchmark artifacts are attached to the CI run.

## Reporting

At the end of each phase: what works, what does not, what was not tested, and
the measured numbers with hardware and build. If a target is missed, say so and
ask before changing it.

# Metrics and benchmarks

Targets are commitments only when a reproducible benchmark exists. We publish
the real numbers, including misses, and never change a target silently.

## Targets

| Metric                                           | Target                        | Status                                                           |
| ------------------------------------------------ | ----------------------------- | ---------------------------------------------------------------- |
| Exported game runtime, empty scene, gzip         | under 300 KB                  | Blocked on the Phase 5 export pipeline                           |
| Moving sprites at 60 fps, desktop                | 10,000                        | Met on named hardware; software rendering misses                 |
| Moving sprites at 60 fps, mid-range Android      | 3,000                         | Methodology only; not measured, no support claim                 |
| Editor ready, cold cache, ordinary PC            | under 3 s                     | Met on named hardware: 0.62–0.89 s; Phase 2                      |
| New project to first walking character, beginner | under 5 min                   | Not measured; Phase 8                                            |
| Preview after a block change                     | under 500 ms, state preserved | Not measured; Phase 3                                            |
| Offline editing                                  | 100% of editing features      | Editing works after load offline; cold start needs PWA (Phase 5) |

The desktop target is met on the named GPU below only when Chromium is allowed
to use it. On that machine the stock browser blocklists the 2012-era driver and
falls back to SwiftShader at 5.2 fps. The 60 fps row is hardware evidence, not a
promise for every default browser configuration.

The editor bundle is **not** the game runtime. Do not compare its size with the
300 KB runtime budget. That budget needs an exported game artifact from Phase 5.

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

The sprite scenario is the Phase 1 runtime demo: 10,000 moving sprites in a
1600×900 world, one solid white texture, per-sprite vertex tint, camera culling
and one instanced draw call. Each measurement uses 2 s of warmup followed by 6 s
of sampling at the display refresh rate. CPU time covers simulation and instance
assembly on the main thread; browsers do not expose GPU time through WebGL2
without vendor extensions, so none is reported.

Reproduce with:

```bash
pnpm --filter @faisca/editor build
pnpm --filter @faisca/editor preview
pnpm bench:sprites -- --runs 3 \
  --json docs/reports/phase-1-hardware.json \
  --screenshot docs/reports/phase-1-hardware.png
```

Pause other animated tabs before measuring: a second tab running the same demo
on WARP reduced one series to about 58 fps. The published series was collected
with no other renderer active.

## Phase 2 measurements

**Date:** 2026-12-14 local time (reports generated 03:15Z).
**Build:** `pnpm --filter @faisca/editor build`.
**Machine:** AMD A10-5800K (2 cores / 4 threads), 16 GB RAM, Windows 10 Pro
build 19045, AMD Radeon HD 7660D.
**Browsers:** Microsoft Edge 92.0.902.67 (Chromium 92.0.4515.131) for acceptance;
Chromium 152.0.7977.167 in-app for the Lighthouse audit and a functional run.

| Measurement               | Result                                                                                            | Notes                                                                |
| ------------------------- | ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Cold start to interactive | 624.5 ms, 716.7 ms, 893 ms                                                                        | Fresh browser profile, local preview, measured from navigation start |
| Editor bundle             | 182.11 kB JS / 56.90 kB gzip; 41.57 kB CSS / 7.57 kB gzip; 0.84 kB HTML / 0.47 kB gzip            | Editor, not a game runtime                                           |
| Editor total              | 224.52 kB raw / 64.94 kB gzip                                                                     | Sum of the three assets                                              |
| Tests                     | 83 passed in 11 files, 3.93 s                                                                     | Vitest; includes project schema and architecture checks              |
| `pnpm check`              | 39.6 s, green                                                                                     | Lint, formatting, types, tests and production build                  |
| Autosave round trip       | 2,149 B, SHA-256 `e0a63a1e…` identical after reload                                               | 3 instances, no selection, inspector back on the project             |
| Canonical download        | 2,149 B, valid JSON, sorted keys, final newline                                                   | Same serializer used by autosave                                     |
| Offline edit after load   | Add 3→4, undo 4→3, autosave 2,075 B with 3 instances                                              | Network disabled with CDP; no service worker                         |
| Desktop layout            | 1364×700, no document overflow                                                                    | Edge 92                                                              |
| Narrow layout             | 390×844 emulated, scroll width 380, one column, stage first                                       | Edge 92                                                              |
| 200% equivalent           | 682×700 CSS viewport, scroll width 672, one column, stage first                                   | Viewport substitution, not OS zoom                                   |
| Lighthouse, Chromium 152  | Accessibility 1.0, best practices 1.0, SEO 1.0, 0 failures                                        | Empty project and stacked layout                                     |
| Accessibility tree        | 219 nodes; 236 with the modal open and one dialog named “Pré-visualização da cena”; 0 after close | Focus trap and Escape restore checked                                |
| Browser console errors    | 0                                                                                                 | Acceptance, UI, accessibility and persistence runs                   |

The cold-start number is the time until the Add object command is interactive in
a fresh profile against a warm local preview server. It is not a CDN or cold
network measurement. The 893 ms run is included as a noisy outlier.

## Editor expansion v2

**Date:** 2026-12-14 local time.
**Scope:** post-Phase 2 object kinds, typed properties, format v2 migration and
the inspector expansion. Historical Phase 2 numbers above are unchanged.

| Measurement        | Result                                                                                 | Notes                                                         |
| ------------------ | -------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Editor bundle      | 214.20 kB JS / 65.30 kB gzip; 44.14 kB CSS / 7.92 kB gzip; 0.84 kB HTML / 0.47 kB gzip | Editor, not a game runtime                                    |
| Editor total       | 259.18 kB raw / 73.69 kB gzip                                                          | Sum of the three assets                                       |
| Tests              | 90 passed in 11 files, 3.2 s                                                           | Vitest; includes the v1→v2 migration and property catalogs    |
| `pnpm check`       | 46.0 s, green                                                                          | Lint, formatting, types, tests and production build           |
| Object type picker | 8 kinds; focus stays on the trigger and Escape closes it                               | Edge 92 at 1364×700 and in-app Chromium 152                   |
| Property editing   | Player speed, opacity, sound loop/bus, API URL, tilemap size, scene and layer values   | Autosave inspected as JSON format 2; zero console errors      |
| Logical preview    | Sound instance kept as a dashed editor placeholder; preview opens without errors       | Manual CDP run; no canvas pixel claim beyond the visual check |
| Regression         | Phase 2 UI acceptance, focus trap, offline edit, 390 px and 200% checks still pass     | The old default type name assertion was updated to “Sprite”   |

## Event sheets v3

**Date:** 2026-12-14 local time.
**Scope:** post-Phase 2 format v3, block catalog/validation, event-sheet editor
and migration. Historical numbers above are unchanged.

| Measurement        | Result                                                                                         | Notes                                                           |
| ------------------ | ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Editor bundle      | 271.94 kB JS / 79.35 kB gzip; 55.72 kB CSS / 9.54 kB gzip; 0.84 kB HTML / 0.47 kB gzip         | Editor, not a game runtime                                      |
| Editor total       | 328.50 kB raw / 89.36 kB gzip                                                                  | Sum of the three assets                                         |
| Tests              | 102 passed in 12 files, 4.95 s                                                                 | Includes v1→v3/v2→v3, catalog and event-sheet validation        |
| `pnpm check`       | 53.0 s; 66.0 s cold cache, green                                                               | Lint, formatting, types, tests and production build             |
| Acceptance         | 23/23 checks; zero console errors                                                              | Edge 92 at 1364×700; picker, variables, events, undo and reload |
| Autosave document  | 3,741 B with 2 variables, 3 events and 5 blocks                                                | Inspected as format 3 JSON                                      |
| Narrow layout      | 390×844 emulated; event sheet 390 px; document scroll width 390                                | One column, project tree below the sheet                        |
| 200% equivalent    | 682×700; document scroll width 672                                                             | Viewport substitution, not OS zoom                              |
| Preview regression | Dialog opens with canvas, no error, Escape closes                                              | Scene view still works from the expanded workspace              |
| CI                 | Run [49280349463](https://github.com/GuSantanaDev/FaiscaEngine/actions/runs/49280349463) green | Ubuntu/Windows × Node 24/26, event-sheet commit `2df0672`       |

The event sheet is stored and validated but not executed in the preview. Preview
latency after a block change is still unmeasured because compilation does not
exist yet.

## Phase 1 measurements

**Date:** 2026-12-13 local time (report generated 2026-12-14T02:02Z).
**Source:** [`e2ec87f`](https://github.com/GuSantanaDev/FaiscaEngine/commit/e2ec87f156b9415db219b358d1ea5c2706d389b9).
**Build:** `pnpm --filter @faisca/editor build`; editor bundle including the
demo, not a runtime artifact.

**Machine:** AMD A10-5800K (2 cores / 4 threads), 16 GB RAM, Windows 10 Pro
build 19045. **GPU:** AMD Radeon HD 7660D, ANGLE D3D11, driver 8.17.10.1404.
**Browser:** Microsoft Edge 92.0.902.67 (Chromium 92.0.4515.131), window
1034×620, canvas 851×478, device pixel ratio 1. Edge was started with
`--enable-gpu --ignore-gpu-blocklist --use-angle=d3d11
--disable-gpu-driver-bug-workarounds`.

| Run | Sprites | Frames | FPS  | Frame p50 | Frame p95 | CPU p50 | CPU p95 | Draw calls | Culled |
| --- | ------- | ------ | ---- | --------- | --------- | ------- | ------- | ---------- | ------ |
| 1   | 10,000  | 361    | 60.0 | 16.66 ms  | 16.70 ms  | 3.5 ms  | 6.2 ms  | 1          | 0      |
| 2   | 10,000  | 361    | 60.0 | 16.67 ms  | 16.70 ms  | 3.1 ms  | 6.3 ms  | 1          | 0      |
| 3   | 10,000  | 361    | 60.0 | 16.66 ms  | 16.71 ms  | 3.2 ms  | 6.4 ms  | 1          | 0      |

Raw report: [phase-1-hardware.json](reports/phase-1-hardware.json). Screenshot:
[phase-1-hardware.png](reports/phase-1-hardware.png).

CPU time scales with the sprite count: p50 0.4 ms at 1,000 sprites and 1.6 ms at
5,000 (one 6 s run each), versus 3.1–3.5 ms at 10,000. All ran at 60.0 fps with
one draw call.

Related measurements on the same machine:

| Scenario                               | Result                                                    | Notes                                                           |
| -------------------------------------- | --------------------------------------------------------- | --------------------------------------------------------------- |
| Empty requestAnimationFrame loop       | 60.24 fps, p50/p95 16.7 ms                                | Browser ceiling, same tab                                       |
| 10,000 sprites, in-app Chromium (WARP) | 46.7 fps avg, frame p50/p95 16.7/33.4 ms, CPU 4.3/9.2 ms  | Microsoft Basic Render Driver, software rasterizer, 1 draw call |
| 10,000 sprites, stock Edge             | 5.2 fps                                                   | Driver blocklisted, SwiftShader fallback; no 60 fps claim       |
| Editor bundle, production              | 91.63 kB JS + 7.90 kB CSS + 0.76 kB HTML                  | 32.14 + 2.26 + 0.43 = 34.83 kB gzip total; editor, not runtime  |
| Unit and architecture tests            | 68 tests in 10 files, 2.75 s                              | Includes ECS determinism and typed-array storage                |
| `pnpm check`                           | 34.4 s                                                    | Local run: lint, types, tests and production build              |
| Accessibility audit of the built demo  | Lighthouse accessibility 1.0, best practices 1.0, SEO 0.8 | Chromium 152; SEO loss is a preview `robots.txt` fallback       |
| GitHub Actions CI                      | Green                                                     | Run 49176981227; Ubuntu/Windows × Node 24/26, commit `e2ec87f`  |

The WARP and SwiftShader rows are below the 60 fps target and stay published.
They show that software rasterization is not a supported performance path for
10,000 sprites. The hardware row is the only basis for the desktop claim.

### Android methodology

No Android device or Android toolchain is available in this environment, so the
3,000-sprite target has **no measured result and no support claim**.

When a device is available, run the same demo build and record:

- device model, SoC, RAM, Android version, Chrome/WebView version and screen
  resolution; target class is a 2022–2023 mid-range phone at 1080p;
- 3,000 sprites, 2 s warmup and 6 s sampling, three runs;
- battery at 50–80%, unplugged, device idle for 10 minutes, screen brightness
  fixed, no other apps, thermal state noted before and after;
- p50/p95 frame time, CPU time, draw calls and culled sprites; GPU time is not
  exposed by WebGL2, so it is not claimed;
- whether the browser used hardware WebGL or a software fallback.

Publish the raw report and update `PLATFORMS.md`. Until then, any statement that
Android runs 3,000 sprites is unsupported.

## Phase 0 measurements

Historical; collected before the runtime existed.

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
| GitHub Actions CI          | Green                        | Run 49171747137; Ubuntu/Windows × Node 24/26; 26–80 s per job             |

Phase 0 had no game runtime, so the 300 KB, 10,000 sprite and 3,000 Android
targets were explicitly **not measured**.

## Planned benchmark scenarios

1. **Empty runtime:** one scene, no assets, one sprite; gzip artifact size.
   Blocked on Phase 5.
2. **Desktop sprites:** done for one texture and one instanced draw call; many
   textures, blend modes and atlas packing still to measure.
3. **Android sprites:** methodology above; no device yet.
4. **Editor cold start:** fresh browser profile, empty service-worker cache,
   local project; time to interactive. Measured in Phase 2 at 0.62–0.89 s on the
   named hardware; repeat on each release.
5. **Preview latency:** edit one block, measure compile + hot-swap + first frame;
   state preservation checked. Phase 3.
6. **Offline audit:** every editing command works with the network disabled.
   Partial in Phase 2: editing works after load; offline cold start and PWA
   installation remain Phase 5.

## CI gates

Current CI runs lint, types, tests and the production build on Ubuntu/Windows
with Node 24/26, and uploads the editor build. Performance and size gates are
not automated yet:

- Bundle size: enforce the 300 KB gzip runtime budget when Phase 5 produces an
  exported game. The editor bundle needs its own budget once the project editor
  lands; the current demo size is recorded above.
- Performance: a benchmark job with a documented tolerance is planned. A
  regression above 10% must be reported and justified; the sprite benchmark is
  manual today.
- No editor-only package may appear in a game bundle; the export module-graph
  check is a Phase 5 deliverable.
- Size and benchmark artifacts will be attached to the CI run when those gates
  exist. The editor build artifact is uploaded today.

## Reporting

At the end of each phase: what works, what does not, what was not tested, and
the measured numbers with hardware and build. If a target is missed, say so and
ask before changing it.

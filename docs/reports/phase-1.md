# Phase 1 report — Runtime core

**Status:** accepted 2026-12-13.
**Source:** [`e2ec87f`](https://github.com/GuSantanaDev/FaiscaEngine/commit/e2ec87f156b9415db219b358d1ea5c2706d389b9).
**CI:** [run 49176981227](https://github.com/GuSantanaDev/FaiscaEngine/actions/runs/49176981227), green on Ubuntu and Windows with Node 24 and 26.
**Scope:** fixed-step loop, deterministic ECS with typed arrays, scenes, seeded
RNG, keyboard input, camera, WebGL2 instancing/batching and culling.
**Build:** `pnpm --filter @faisca/editor build`.
**Machine:** AMD A10-5800K (2 cores / 4 threads), 16 GB RAM, Windows 10 Pro
build 19045, AMD Radeon HD 7660D, Microsoft Edge 92.0.902.67 (Chromium
92.0.4515.131), viewport 1034×620, canvas 851×478, device pixel ratio 1.

## Gate checklist

| Requirement                          | Evidence                                                                                     | Result                 |
| ------------------------------------ | -------------------------------------------------------------------------------------------- | ---------------------- |
| Fixed-step loop with interpolation   | `FixedStepLoop`, 60 Hz, max 5 steps, `alpha`; loop and game tests                            | Met                    |
| ECS with typed arrays                | `defineNumericComponent`, `NumericComponentStore`, f32/i32/u32 columns, 11 tests             | Met                    |
| Scenes and lifecycle                 | `Game` scene façade, deferred spawn/destroy, deterministic tick order                        | Met                    |
| Seeded RNG                           | Mulberry32 `createRng`; reproducibility tests                                                | Met                    |
| WebGL2 batching and instancing       | Renderer2D, per-texture instanced quads; 10,000 sprites in 1 draw call                       | Met                    |
| Camera and culling                   | `Camera2D` bounds and culling; WASD/arrow movement verified in the browser                   | Met                    |
| Input snapshots                      | `InputMap`, held/pressed frames, keyboard adapter; 8 tests                                   | Met                    |
| 10,000 desktop sprites at 60 fps     | 60.0 fps in 3 runs, frame p95 16.7 ms, CPU p95 ≤ 6.4 ms; [raw report](phase-1-hardware.json) | Met                    |
| Android 3,000-sprite methodology     | Device class, thermal/battery protocol and evidence rules in [metrics](../metrics.md)        | Met                    |
| Android 3,000-sprite result          | No device or toolchain available                                                             | Not measured; no claim |
| Same seed + same inputs = same state | World determinism test, RNG tests, architecture checks                                       | Met                    |

## What works

- **Loop:** 60 Hz fixed step, accumulator clamp of 5 steps, tick counter,
  interpolation alpha, pause/resume.
- **ECS:** stable entity IDs, creation-order iteration, deferred structural
  changes, dense object stores and numeric stores with swap-remove deletion.
  Numeric columns use `Float32Array`, `Int32Array` and `Uint32Array`.
- **Scenes:** a `Game` façade binds one world/scene, starts, updates and stops
  the loop; systems receive `world`, `tick`, `stepSeconds` and `input`.
- **RNG:** seeded Mulberry32, integer and float ranges; deterministic tests.
- **Input:** action map capped at 31 actions, held/pressed snapshots, keyboard
  attachment to a canvas with optional `preventDefault`.
- **Rendering:** WebGL2 2D renderer with instanced quads, one batch per texture,
  vertex tint, pixel-art filtering, device-pixel-ratio cap, camera culling and
  explicit context-loss restoration.
- **Editor demo:** 1,000, 5,000 or 10,000 moving sprites, run/pause, camera
  movement, live stats and a 6 s measurement (2 s warmup), in Portuguese and
  English.
- **Quality:** 68 tests in 10 files, ESLint/Prettier clean, `tsc` and
  `svelte-check` with 0 errors and 0 warnings, production build green.
- **Accessibility:** Lighthouse 1.0 for accessibility and best practices on the
  built demo; keyboard focus, skip link and bilingual catalogs verified.

## What does not work yet

- No project files, scene/object editing, inspector, save/open, autosave or
  preview workflow. The demo scene is hard-coded; Phase 2 starts the editor.
- No blocks, compiler, physics, gameplay behaviors, audio, animation or
  particles.
- No export pipeline, exported game runtime, desktop/Android/iOS app or
  installer. The 300 KB runtime-size target cannot be measured yet.
- No replay, time-travel debugger or game tests.
- The renderer handles one texture per batch. Multi-texture batching, blend
  modes, scissor/layers, atlas cooking and sprite animation are not implemented.
- No Android measurement. The methodology exists; the 3,000-sprite target is
  explicitly unproven.

## Not tested

- Firefox and Safari.
- Android, iOS and any physical mobile GPU.
- GPUs other than the named Radeon HD 7660D. Stock Edge on that machine falls
  back to SwiftShader at 5.2 fps, so the hardware result requires the documented
  blocklist bypass.
- GPU frame time: WebGL2 does not expose it without vendor extensions, so only
  CPU time and presentation intervals are reported.
- Multi-texture scenes, many draw calls, blend modes and scissor changes.
- Memory growth and long-run stability; samples last 6 s after a 2 s warmup.
- Editor cold start, offline editing and preview latency (later phases).
- Tauri, Linux and macOS shells.

## Numbers

All measurements are from the same machine and build. The demo used one numeric
`Sprite` component with 10 columns, one white texture and per-vertex tint.

| Metric                      | Result                                                                               |
| --------------------------- | ------------------------------------------------------------------------------------ |
| FPS, 3 runs                 | 60.0, 60.0, 60.0 (361 frames each, 6.0 s samples)                                    |
| Frame p50 / p95             | 16.66–16.67 / 16.70–16.71 ms                                                         |
| CPU p50 / p95               | 3.1–3.5 / 6.2–6.4 ms                                                                 |
| Draw calls                  | 1 per frame                                                                          |
| Culled sprites              | 0 (camera centred on the 1600×900 world)                                             |
| Browser ceiling (empty rAF) | 60.24 fps, frame p50/p95 16.7/16.7 ms                                                |
| WARP software rendering     | 46.7 fps avg, frame p50/p95 16.7/33.4 ms, CPU p50/p95 4.3/9.2 ms                     |
| Stock Edge                  | 5.2 fps (driver blocklisted, SwiftShader fallback)                                   |
| Editor bundle               | 91.63 kB JS / 32.14 kB gzip; 7.90 kB CSS / 2.26 kB gzip; 0.76 kB HTML / 0.43 kB gzip |
| Tests                       | 68 passed in 10 files, 2.75 s                                                        |
| `pnpm check`                | 34.4 s, green                                                                        |

`60.0 fps` is the display refresh ceiling, not the renderer's maximum. The CPU
p95 below 16.7 ms is the headroom indicator. No uncapped benchmark was run.

The published series was collected with no other animated tab active. An earlier
series with a second WARP demo tab running measured about 58 fps and was
discarded as noisy.

## Reproduction

```bash
pnpm --filter @faisca/editor build
pnpm --filter @faisca/editor preview
pnpm bench:sprites -- --runs 3 \
  --json docs/reports/phase-1-hardware.json \
  --screenshot docs/reports/phase-1-hardware.png
```

- Runner: [tools/benchmark-sprites.mjs](../../tools/benchmark-sprites.mjs)
- Raw report: [phase-1-hardware.json](phase-1-hardware.json)
- Screenshot: [phase-1-hardware.png](phase-1-hardware.png)
- Protocol and Android methodology: [docs/metrics.md](../metrics.md)

## Conclusion

The Phase 1 gate is met on the named hardware, with the software-rendering
misses and the legacy-driver workaround published instead of hidden. The next
phase is the minimal editor: scenes, objects, inspector and save/open.

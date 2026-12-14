---
name: performance-budget
description: Use before finishing runtime work or adding a dependency.
---

# Performance budget

- CI fails when the exported game runtime exceeds 300 KB gzip. Until Phase 5
  produces an export, the status is blocked; never substitute the editor bundle
  for the runtime.
- Targets: 10,000 moving sprites at 60 fps on desktop; 3,000 on a named
  mid-range Android; editor cold start under 3 s; preview under 500 ms; offline
  editing.
- Benchmarks are code and fixtures in the repository. Record commit, build,
  hardware, OS, browser/runtime, scenario, warmup and duration.
- Report p50 and p95 frame time, draw calls, CPU time, GPU time when available
  and memory. Averages alone hide stutter.
- Use `pnpm bench:sprites` with the preview running. Pause other animated tabs:
  a second software-rendering tab can drop a clean 60 fps series into the 50s.
- On legacy GPUs Chromium may blocklist the driver and use SwiftShader. Publish
  both the hardware result with explicit flags and the stock result; never hide
  a software fallback behind a hardware claim.
- At 60 Hz the display caps fps at 60; a 60.0 result means the target was met,
  not that the renderer is at its limit. Use CPU p50/p95 as the headroom signal.
- Profile before optimizing. Name the hot path and the measurement that proves
  the improvement.
- A regression above 10% must be reported and justified, not hidden.
- Keep editor dependencies out of the runtime; inspect the module graph and
  bundle, not only the source imports.
- Avoid per-frame allocations and GC pauses. Prefer pools, typed arrays and
  structure-of-arrays layouts.
- Low-quality mode and GPU capability detection are planned; do not claim them.
- GitHub-hosted runners are for regressions and size gates; authoritative fps
  numbers come from named hardware.
- Measure mobile thermal and battery behavior, not only the first 10 seconds.
  Without a device, publish the methodology and no support claim.
- If a target is missed, publish the real number and ask before changing it.

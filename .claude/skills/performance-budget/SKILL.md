---
name: performance-budget
description: Use before finishing runtime work or adding a dependency.
---

# Performance budget

- CI fails when the game runtime exceeds 300 KB gzip. From Phase 1, the size
  check runs on the actual exported runtime, not the editor.
- Targets: 10,000 moving sprites at 60 fps on desktop; 3,000 on a named
  mid-range Android; editor cold start under 3 s; preview under 500 ms; offline
  editing.
- Benchmarks are code and fixtures in the repository. Record commit, build,
  hardware, OS, browser/runtime, scenario, warmup and duration.
- Report p50 and p95 frame time, draw calls, CPU time, GPU time when available
  and memory. Averages alone hide stutter.
- Profile before optimizing. Name the hot path and the measurement that proves
  the improvement.
- A regression above 10% must be reported and justified, not hidden.
- Keep editor dependencies out of the runtime; inspect the module graph and
  bundle, not only the source imports.
- Avoid per-frame allocations and GC pauses. Prefer pools, typed arrays and
  structure-of-arrays layouts.
- Add a low-quality mode and GPU capability detection for weak devices.
- GitHub-hosted runners are for regressions and size gates; authoritative fps
  numbers come from named hardware.
- Measure mobile thermal and battery behavior, not only the first 10 seconds.
- If a target is missed, publish the real number and ask before changing it.

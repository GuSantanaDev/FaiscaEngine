---
name: testing-replay
description: Use when adding game tests, replay, input recording or debugging.
---

# Testing and replay

- Record inputs per simulation tick with the seed, build and platform. Replay
  uses the same fixed step; never wall-clock time.
- Same seed plus same inputs must produce the same state within the same build
  and platform. Cross-platform bit-exactness is best-effort; record the caveat.
- Prefer state hashes for fast comparison and full snapshots for diagnosis.
- The headless runtime runs in CI without a browser window. Use it for smoke
  tests, logic assertions and performance checks.
- Screenshot diffs catch visual regressions; keep them deterministic (fixed
  viewport, fonts, animations) and review intentional updates.
- A bug-report bundle contains the project snapshot, replay, logs, build,
  hardware and a scrubbed environment. No secrets or personal paths.
- Test pyramid: unit, architecture/boundary, integration, end-to-end, replay and
  performance. Do not replace fast unit tests with slow e2e runs.
- No sleeps for synchronization; advance ticks or use fake time.
- Fuzz importers, parsers and project migrations.
- Golden files are updated intentionally and reviewed, never blindly accepted.
- A failing replay must report the tick, the entity/variable and the block or
  system that changed state.
- Benchmark tests are separate from correctness tests; CI noise must not make
  correctness flaky.

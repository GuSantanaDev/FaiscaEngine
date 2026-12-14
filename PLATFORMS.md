# Platform support

This matrix records what was actually executed. A platform is never described
as supported because it merely compiles or because a framework claims support.

Legend:

- **Tested**: built and exercised on real hardware, with date and environment.
- **Tested (below target)**: ran on real hardware or a named software renderer,
  but missed the stated performance target. The number stays published.
- **Builds, not tested**: compiles or packages, but the runtime flow was not
  exercised.
- **Planned**: not implemented yet.
- **Unsupported**: deliberately not supported.

## Editor

| Target                   | Build           | Run        | Evidence                                                                                                                                                                                                                                                                                                                                   | Status                |
| ------------------------ | --------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------- |
| Web — Chromium 92 (Edge) | Yes             | Yes        | 2026-12-14, Windows 10 build 19045, Edge 92.0.902.67/Chromium 92.0.4515.131, 1364×700 and emulated 390×844; Phase 2 acceptance, autosave reload, offline edit after load, canonical download/import; format v3 object-kind and event-sheet acceptance, 23/23 checks, zero console errors; [report](docs/reports/event-sheets-expansion.md) | Tested                |
| Web — Chromium 152       | Yes             | Yes        | 2026-12-14, same machine, in-app Chromium 152.0.7977.167; functional editor and preview run; Lighthouse accessibility 1.0, best practices 1.0, SEO 1.0, no failures                                                                                                                                                                        | Tested                |
| Web — Firefox            | Via same build  | Not tested | —                                                                                                                                                                                                                                                                                                                                          | Not tested            |
| Web — Safari             | Via same build  | Not tested | —                                                                                                                                                                                                                                                                                                                                          | Not tested            |
| Windows — Tauri 2        | Not implemented | —          | —                                                                                                                                                                                                                                                                                                                                          | Planned, Phase 5      |
| Linux — Tauri 2          | Not implemented | —          | WebKitGTK performance must be measured                                                                                                                                                                                                                                                                                                     | Planned, Phase 5      |
| macOS — Tauri 2          | Not implemented | —          | Requires macOS and Xcode                                                                                                                                                                                                                                                                                                                   | Planned, Phase 5      |
| Android — Tauri 2        | Not implemented | —          | Requires Android SDK/NDK and JDK                                                                                                                                                                                                                                                                                                           | Planned, Phase 5      |
| iOS — Tauri 2            | Not implemented | —          | Requires macOS and Xcode                                                                                                                                                                                                                                                                                                                   | Planned after Android |

## Runtime (Phase 1)

The runtime demo runs inside the editor on a real WebGL2 context. It is not an
exported game and does not test the export pipeline.

| Target                          | Build          | Run        | Evidence                                                                                                                                                                                                   | Status                |
| ------------------------------- | -------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| WebGL2 — Chromium, hardware GPU | Yes            | Yes        | 2026-12-13, Windows 10 build 19045, Edge 92/Chromium 92, AMD Radeon HD 7660D ANGLE D3D11, 10,000 sprites: 60.0 fps in 3 runs, frame p95 16.7 ms, 1 draw call; [report](docs/reports/phase-1-hardware.json) | Tested                |
| WebGL2 — Chromium, WARP         | Yes            | Yes        | Same date, Chromium 152 in-app, Microsoft Basic Render Driver: 46.7 fps avg, frame p95 33.4 ms, 1 draw call                                                                                                | Tested (below target) |
| WebGL2 — Chromium, stock Edge   | Yes            | Yes        | Same machine and date, default flags: GPU blocklisted, SwiftShader fallback, 5.2 fps                                                                                                                       | Tested (below target) |
| WebGL2 — Firefox                | Via same build | Not tested | —                                                                                                                                                                                                          | Not tested            |
| WebGL2 — Safari                 | Via same build | Not tested | —                                                                                                                                                                                                          | Not tested            |
| Android — Chrome/WebView        | Not built      | Not tested | Methodology recorded in [metrics](docs/metrics.md); 3,000 sprites not measured, no support claim                                                                                                           | Not tested            |

The 60 fps row requires bypassing Chromium's GPU blocklist on this 2012-era
driver. It is evidence for the renderer on named hardware, not a claim that the
default browser configuration reaches 60 fps on that machine.

## Export pipeline

| Target                       | Build           | Run | Evidence | Status                   |
| ---------------------------- | --------------- | --- | -------- | ------------------------ |
| Game — Web/PWA               | Not implemented | —   | —        | Planned, Phase 5         |
| Game — Windows/Linux desktop | Not implemented | —   | —        | Planned, Phase 5         |
| Game — Android               | Not implemented | —   | —        | Planned, Phase 5         |
| Game — iOS                   | Not implemented | —   | —        | Post-1.0 unless required |

## Continuous integration

| Target         | Build | Tests | Evidence                                                                                                                                          | Status |
| -------------- | ----- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| Windows        | Yes   | Yes   | CI run [49280349463](https://github.com/GuSantanaDev/FaiscaEngine/actions/runs/49280349463), 2026-12-14, event-sheet commit `2df0672`, Node 24/26 | Tested |
| Linux (Ubuntu) | Yes   | Yes   | CI run [49280349463](https://github.com/GuSantanaDev/FaiscaEngine/actions/runs/49280349463), 2026-12-14, event-sheet commit `2df0672`, Node 24/26 | Tested |

**Rule:** both CI rows stay green on every change. A local pass is recorded
separately from CI evidence. No document, README or release note may claim a
platform as supported without a green run or a documented manual run.

## Signing and distribution

Installers and store packages are Phase 9, after the "100% functional" entry
gate in [ROADMAP.md](ROADMAP.md). Signing keys and store credentials must live
in CI secret storage or an OS keychain, never in this repository.

## How to update this file

Add a row with the date, operating system, hardware, browser/runtime versions
and the exact flow that was executed. Attach a CI run link or benchmark report
when available. Remove a row only when the platform is deliberately dropped.

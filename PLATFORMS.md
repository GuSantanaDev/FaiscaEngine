# Platform support

This matrix records what was actually executed. A platform is never described
as supported because it merely compiles or because a framework claims support.

Legend:

- **Tested**: built and exercised on real hardware, with date and environment.
- **Builds, not tested**: compiles or packages, but the runtime flow was not
  exercised.
- **Planned**: not implemented yet.
- **Unsupported**: deliberately not supported.

## Editor

| Target            | Build           | Run        | Evidence                                                                                                                                                | Status                |
| ----------------- | --------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| Web — Chromium    | Yes             | Yes        | 2026-12-13, Windows 10 build 19045, Chromium 152.0.7977.167 (in-app browser), 1000×700, pt-BR and en, skip link and keyboard focus, zero console errors | Tested                |
| Web — Firefox     | Via same build  | Not tested | —                                                                                                                                                       | Not tested            |
| Web — Safari      | Via same build  | Not tested | —                                                                                                                                                       | Not tested            |
| Windows — Tauri 2 | Not implemented | —          | —                                                                                                                                                       | Planned, Phase 5      |
| Linux — Tauri 2   | Not implemented | —          | WebKitGTK performance must be measured                                                                                                                  | Planned, Phase 5      |
| macOS — Tauri 2   | Not implemented | —          | Requires macOS and Xcode                                                                                                                                | Planned, Phase 5      |
| Android — Tauri 2 | Not implemented | —          | Requires Android SDK/NDK and JDK                                                                                                                        | Planned, Phase 5      |
| iOS — Tauri 2     | Not implemented | —          | Requires macOS and Xcode                                                                                                                                | Planned after Android |

## Export pipeline

| Target                       | Build           | Run | Evidence | Status                   |
| ---------------------------- | --------------- | --- | -------- | ------------------------ |
| Game — Web/PWA               | Not implemented | —   | —        | Planned, Phase 5         |
| Game — Windows/Linux desktop | Not implemented | —   | —        | Planned, Phase 5         |
| Game — Android               | Not implemented | —   | —        | Planned, Phase 5         |
| Game — iOS                   | Not implemented | —   | —        | Post-1.0 unless required |

## Continuous integration

| Target         | Build | Tests | Evidence                                                                                                            | Status |
| -------------- | ----- | ----- | ------------------------------------------------------------------------------------------------------------------- | ------ |
| Windows        | Yes   | Yes   | CI run [49171747137](https://github.com/GuSantanaDev/FaiscaEngine/actions/runs/49171747137), 2026-12-13, Node 24/26 | Tested |
| Linux (Ubuntu) | Yes   | Yes   | CI run [49171747137](https://github.com/GuSantanaDev/FaiscaEngine/actions/runs/49171747137), 2026-12-13, Node 24/26 | Tested |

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

# ADR-0008: Platform policy and evidence

- **Status:** Accepted
- **Date:** 2026-12-13
- **Deciders:** Faísca maintainers

## Context

The brief requires Windows, Linux and Android installers, but also forbids
claiming a platform is supported without running on it. Some targets have hard
external prerequisites: Android needs the SDK/NDK and a JDK; iOS needs macOS and
Xcode; Linux Tauri uses WebKitGTK, whose performance must be measured.

## Decision

- CI runs Windows and Ubuntu from Phase 0. macOS is added when desktop/iOS
  packaging starts.
- Web is the reference runtime. Chromium is validated first; Firefox and Safari
  are required before 1.0.
- Linux desktop uses Tauri 2 + WebKitGTK. Performance is measured early in
  Phase 5. If it misses the target, an alternative is proposed with numbers, not
  silently accepted.
- Android uses Tauri 2 mobile with the Android SDK/NDK and JDK. APK is for
  sideload/test; AAB is for Play. Signing keys live in CI secret storage or an
  OS keychain.
- iOS requires macOS and Xcode and is scheduled after Android.
- `PLATFORMS.md` uses three honest states: tested, builds-but-not-tested and
  planned/unsupported. Every tested row records date, hardware and the executed
  flow.
- Unsigned export builds may appear in Phase 5 to test the pipeline. Signed
  installers belong to Phase 9, after the "100% functional" gate.
- No installer, store listing or README claims support without a green CI run or
  a documented manual run.

## Consequences

- Releases can be slower than the competition, but support claims are credible.
- The CI matrix and packaging jobs cost more minutes.
- Linux may require a performance mitigation or a documented limitation.
- Android/iOS prerequisites are shown in the export screen, not hidden.

## Alternatives considered

- **Claim support from Tauri documentation:** rejected; framework support is not
  evidence for this editor and these games.
- **Ship Linux last:** rejected; WebKitGTK is a known risk and must be measured
  before promising it.
- **Electron instead of Tauri:** larger bundles and memory use; the brief
  specifies Tauri 2.
- **Unsigned installers everywhere:** rejected for public releases; test builds
  remain unsigned and clearly labeled.

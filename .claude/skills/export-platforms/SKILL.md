---
name: export-platforms
description: Use when exporting or packaging for web, desktop, Android or iOS.
---

# Export and platforms

- Include only the modules and assets the game uses. Report raw and gzip size
  per target; fail the budget check when above the limit.
- Minimal permissions in Tauri and Android. No filesystem, network or device
  capability without a declared reason.
- Signing keys, keystores and store credentials live in CI secret storage or an
  OS keychain. Never commit them.
- Test the real flow: open, play, save, pause, background/foreground, rotate the
  screen and return offline.
- Update `PLATFORMS.md` only with executed evidence: date, hardware, OS, browser
  or device and the flow. "Compiles" is not "tested".
- Web: correct base path, MIME types, service-worker cache versioning, PWA
  manifest and offline fallback. No stale-cache trap across deployments.
- Desktop: Tauri 2 with WebView2 (Windows), WebKitGTK (Linux) and WKWebView
  (macOS). Measure WebKitGTK performance before claiming Linux support.
- Android: Tauri 2 mobile, Android SDK/NDK and JDK. APK for sideload/testing,
  AAB for Play. Test on a real device; an emulator alone is not release evidence.
- iOS requires macOS and Xcode; show this prerequisite in the export screen.
- Installers are Phase 9: MSI/NSIS on Windows, deb/rpm/AppImage on Linux,
  APK/AAB on Android. Unsigned pipeline builds in Phase 5 are labeled as such.
- Produce checksums and an SBOM for release artifacts. Source maps only in debug
  builds.
- Never add a watermark, event limit or account requirement to an export.
- No platform is "supported" because a framework supports it; only because we
  ran it.

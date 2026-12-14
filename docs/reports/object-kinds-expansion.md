# Object kinds and typed properties report

**Status:** implemented 2026-12-14 as a post-Phase 2 expansion. It does not
change the Phase 2 acceptance record; it extends it.
**Scope:** project format v2, eight object kinds, typed property catalogs for
objects, scenes and layers, the kind picker and the expanded inspector.
**Build:** `pnpm --filter @faisca/editor build`.
**Machine:** AMD A10-5800K (2 cores / 4 threads), 16 GB RAM, Windows 10 Pro build
19045, AMD Radeon HD 7660D.
**Browser:** Microsoft Edge 92.0.902.67 (Chromium 92.0.4515.131), fresh profile,
1364×700 viewport; in-app Chromium 152.0.7977.167 for the functional spot check.

## Gate checklist

| Requirement                                   | Evidence                                                                                                                  | Result     |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ---------- |
| Format v2 with automatic v1→v2                | Unit fixture migrates v1, validates v2 and re-serializes byte-identically; autosave reports version 2                     | Met        |
| Eight object kinds                            | Kind picker exposes sprite, player, text, tilemap, sound, API, control and group; all eight created in the acceptance run | Met        |
| Typed properties per kind                     | Player speed 333, sound loop true, sound bus music, API URL, tilemap width 24 persisted in canonical JSON                 | Met        |
| Scene and layer properties                    | Scene gravity 1200, layer opacity 0.8 and tint `#ffddaa` persisted after reload                                           | Met        |
| Instance overrides                            | Player instance opacity 0.5 persisted as an instance override                                                             | Met        |
| Logical types stay out of the canvas          | Sound appears as a dashed “Som” placeholder in the editor; the preview canvas opens without errors                        | Met        |
| Picker keyboard behavior                      | Focus stays on the trigger, Escape closes the picker and focus is restored                                                | Met        |
| Bilingual and accessible UI                   | New strings exist in pt-BR and en; existing focus-trap, 390 px and 200% checks still pass                                 | Met        |
| Zero console errors                           | Fresh-profile acceptance run and both regression scripts                                                                  | Met        |
| Event sheets, sprite editor, tilemap painting | Not implemented in this slice; no UI or documentation claims otherwise                                                    | Not yet    |
| Firefox and Safari                            | Not exercised; no support claim                                                                                           | Not tested |

## What works

- **Format v2:** `kind`, `opacity`, object/scene/layer `properties` and
  `overrides.opacity`. Validation rejects missing or unknown property keys,
  out-of-range numbers, invalid colours and malformed URLs. Canonical JSON keeps
  sorted keys and a final newline.
- **Migration:** a pure v1→v2 migration maps legacy objects to `sprite` with
  catalog defaults and adds scene/layer defaults. Two migrations of the same v1
  text produce identical v2 bytes.
- **Catalog:** `@faisca/project` owns kinds, defaults, ranges, enum options and
  validation; the editor owns localized labels. No presentation strings enter
  the project file.
- **Operations:** add, duplicate and remove object types; update scenes; set
  object, scene, layer and instance properties with the same undo path as other
  edits.
- **Editor:** kind picker with eight options and icons, type rows with kind
  labels and usage counts, type inspector with generic typed fields, scene and
  layer property sections, and an instance opacity override.
- **Rendering:** preview and editor placeholders skip logical kinds. Layer
  opacity and tint affect renderable instances; the player instance used in the
  run was drawn at 0.5 opacity.
- **Persistence:** autosave, reload, import and export use the same validator and
  serializer. The acceptance document survived a reload at version 2.

## What does not work yet

- The kinds are metadata and editor placeholders. Player movement, sound
  playback, HTTP requests, control mapping, grouping and tile collision do not
  simulate or execute yet.
- No event sheets, block compiler, sprite editor, automatic slicing,
  animations, palette editing or tile painting. Those remain planned.
- No image, audio or font assets; renderable types still use solid colour,
  size, opacity and layer tint.
- No gameplay physics, audio engine, exporters or playable game runtime.
- The project remains one canonical JSON document, not the directory working
  copy from ADR-0005.

## Not tested

- Firefox and Safari; the acceptance run used Edge 92 and Chromium 152.
- A real screen-reader session (NVDA, JAWS, VoiceOver). Focus and Escape were
  checked programmatically; the accessibility tree was not audited again.
- Physical mobile devices and touch editing.
- Windows forced-colors mode.
- Large projects with hundreds of types or long editing sessions.
- Pixel-level verification that logical types are absent from the WebGL canvas.
  The preview filters them in code and opens without errors, but the acceptance
  script did not read canvas pixels.

## Numbers

| Metric              | Result                                                                                 |
| ------------------- | -------------------------------------------------------------------------------------- |
| Format version      | 2, with v1 migration                                                                   |
| Object kinds        | 8 catalog kinds                                                                        |
| Acceptance checks   | 20 passed, 0 failed                                                                    |
| Acceptance autosave | 5,768 B canonical JSON after the scripted edits, reloaded at version 2                 |
| Editor bundle       | 214.20 kB JS / 65.30 kB gzip; 44.14 kB CSS / 7.92 kB gzip; 0.84 kB HTML / 0.47 kB gzip |
| Editor total        | 259.18 kB raw / 73.69 kB gzip                                                          |
| Tests               | 90 passed in 11 files                                                                  |
| `pnpm check`        | 46.0 s, green                                                                          |
| Desktop viewport    | 1364×700, no document overflow                                                         |
| Regression          | Phase 2 UI acceptance, focus trap, offline edit, 390 px and 200% checks still pass     |
| Console errors      | 0 in the expansion run and both regression scripts                                     |

## Evidence

- [Expansion acceptance JSON](editor-expansion.json)
- [Kind picker at 1364×700](editor-expansion-picker.png)
- [Types, properties and logical placeholder](editor-expansion-desktop.png)
- [Format specification](../format.md)
- [ADR-0010](../adr/0010-object-kinds-and-properties.md)

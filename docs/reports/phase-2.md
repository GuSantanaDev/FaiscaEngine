# Phase 2 report — Minimal editor

**Status:** accepted 2026-12-14.
**Source:** the Phase 2 implementation commit; the hash is recorded in
[PLATFORMS.md](../../PLATFORMS.md) after the acceptance run.
**Scope:** project format v1, scenes, layers, object instances, selection and
dragging, inspector, shared-type editing, undo/redo, autosave, file import/export
and a WebGL2 preview, wrapped in a keyboard-accessible, bilingual workspace.
**Build:** `pnpm --filter @faisca/editor build`.
**Machine:** AMD A10-5800K (2 cores / 4 threads), 16 GB RAM, Windows 10 Pro build
19045, AMD Radeon HD 7660D.
**Browsers:** Microsoft Edge 92.0.902.67 (Chromium 92.0.4515.131) for the
acceptance runs, desktop viewport 1364×700 and emulated 390×844; Chromium
152.0.7977.167 (in-app) for a functional run and the Lighthouse audit.

Two of the three cold-start runs measured 624.5 ms and 716.7 ms to interactive;
one noisy run measured 893 ms. All are below the 3 s target and stay published.

## Gate checklist

| Requirement                         | Evidence                                                                                                       | Result     |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------- | ---------- |
| Create a scene                      | Add-scene command, scene tabs, keyboard Left/Right tab switching; 2 scenes created and one deleted in the run  | Met        |
| Add objects                         | 3 objects added; selection, drag, duplicate, delete and undo exercised                                         | Met        |
| Close and reopen without data loss  | Reload restored 3 instances, project name, positions, override color and no selection; autosave byte-identical | Met        |
| Edit the inspector                  | Position, size, color and type width/color edited; instance override 77 then reset to shared 128               | Met        |
| Save and open a project file        | Canonical `.faisca.json` downloaded, re-imported and renamed; sorted keys and final newline checked            | Met        |
| Autosave                            | 2,149 B before and after reload, SHA-256 `e0a63a1e…` identical                                                 | Met        |
| Layers                              | Add layer, rename, visibility, lock and layer-targeted object creation                                         | Met        |
| Undo and redo                       | Drag undo, delete undo, keyboard nudge and command-bar history                                                 | Met        |
| WebGL2 preview                      | Static scene rendered with project resolution, background and per-instance overrides; WebGL2 context present   | Met        |
| Bilingual UI                        | pt-BR default, English switch; heading and catalog keys verified                                               | Met        |
| Keyboard and focus                  | Skip link, arrow nudge, Shift+10 px, Delete/Backspace, Ctrl/Cmd+Z; modal focus trap and focus restore          | Met        |
| Offline editing after load          | Network disabled after load: add 3→4, undo 4→3, autosave wrote 2,075 B with 3 instances                        | Met        |
| Offline cold start / PWA            | No service worker; a reload without the server is not supported yet                                            | Not yet    |
| Responsive layout                   | 390 px and 682 px (200% equivalent) stacked with no horizontal overflow; 1364 px desktop workspace             | Met        |
| Modern Chromium accessibility audit | Lighthouse accessibility 1.0, best practices 1.0, SEO 1.0, no failures                                         | Met        |
| Android / Firefox / Safari          | Not exercised; no support claim                                                                                | Not tested |

## What works

- **Project model:** format v1 with prefixed UUIDv7 IDs, embedded scenes and
  layers, object definitions, instance overrides, reference validation,
  canonical JSON and a format-version gate. The package is pure and DOM-free.
- **Workspace:** title bar with Editor and Runtime tabs, command bar, project
  tree (scenes, object types, instances), layer dock, scene document tabs,
  ruler viewport with grid/snap/zoom, tabbed inspector and status bar.
- **Editing:** add scene, layer, object and type; select, drag, nudge with arrows,
  Shift for 10 px, duplicate, delete, undo and redo. Shared-type width/color
  edits apply to instances; overrides can be reset without editing the type.
- **Layers:** visibility, locking, target layer, rename and add; locked or hidden
  layers block object creation with an explanation in the UI.
- **Persistence:** debounced localStorage autosave, `beforeunload` flush, save to
  a canonical file, import of untrusted JSON, project rename and a reload that
  preserves the document byte for byte.
- **Preview:** accessible modal with `role="dialog"`, `aria-modal`, labelled
  heading, focus trap, Escape close, focus restore and a WebGL2 canvas at the
  project resolution.
- **Accessibility and i18n:** pt-BR and en parity, skip link, visible focus,
  semantic tab/tablist structure, 24 px layer toggles, reduced-motion support,
  responsive stacking at 900 px and no horizontal overflow at 390 px or at the
  200% equivalent viewport.
- **Quality:** 83 tests in 11 files; zero Svelte warnings; zero browser console
  errors in the acceptance, UI and accessibility runs.

## What does not work yet

- No image, audio or font assets. Object definitions are solid-color rectangles.
- No block editor or compiler, physics, gameplay behaviors, audio, animation,
  particles, export pipeline, debugger, replay, plugins or installers.
- The project is one canonical JSON document, not the Git-oriented directory
  working copy from ADR-0005. The directory form remains the later target.
- No PWA or service worker: the editor must load from a server before it can be
  used offline. Autosave is a recovery store, not durable user storage.
- No multi-select, prefab workflow, copy/paste, alignment tools or z-order
  palette yet. Selection is one instance at a time.
- Edge 92 lacks `color-mix`; a few hover and selection tints fall back there.
  Chromium 152 renders the full theme.

## Not tested

- Firefox and Safari.
- Physical mobile devices, touch drag and multi-touch gestures.
- A real screen-reader session (NVDA, JAWS, VoiceOver). The accessibility tree,
  focus order, dialog semantics and keyboard flows were checked programmatically.
- Windows high-contrast/forced-colors mode and OS-level 200% browser zoom. The
  200% case was approximated with a 682 px CSS viewport.
- Large scenes (hundreds of objects), long editing sessions, memory growth and
  localStorage quota failures.
- The native file picker. Import was exercised through the file input and save
  through the browser download flow.
- GPU frame time during editing; the preview is static and has no simulation yet.

## Numbers

| Metric                      | Result                                                                                                      |
| --------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Editor ready, fresh profile | 624.5 ms, 716.7 ms and 893 ms from navigation start; app ready when Add object is interactive               |
| Editor bundle               | 182.11 kB JS / 56.90 kB gzip; 41.57 kB CSS / 7.57 kB gzip; 0.84 kB HTML / 0.47 kB gzip                      |
| Editor total                | 224.52 kB raw / 64.94 kB gzip; editor bundle, not the game runtime                                          |
| Tests                       | 83 passed in 11 files, 3.93 s                                                                               |
| `pnpm check`                | 39.6 s, green                                                                                               |
| Autosave                    | 2,149 B, SHA-256 `e0a63a1eb6f1fbb0e473cfc043d4990dfb8e1f78fac4586cbb758b9cb5ab95d9`, identical after reload |
| Downloaded project          | 2,149 B and 2,172 B in two runs; valid JSON, sorted keys, final newline                                     |
| Offline edit                | 3→4 objects, undo 4→3, autosave 2,075 B with 3 instances                                                    |
| Desktop viewport            | 1364×700, no document overflow                                                                              |
| Narrow viewport             | 390×844 emulated, scroll width 380, one workbench column, stage first                                       |
| 200% equivalent             | 682×700 CSS viewport, scroll width 672, one column, stage first                                             |
| Lighthouse, Chromium 152    | Accessibility 1.0, best practices 1.0, SEO 1.0, 0 failures                                                  |
| Accessibility tree          | 219 nodes before preview; 236 with one dialog named “Pré-visualização da cena”; 0 after close               |
| Console errors              | 0 in all browser runs                                                                                       |

## Evidence

- [Editor acceptance and persistence JSON](phase-2-persistence.json)
- [UI, type editing, download and mobile JSON](phase-2-acceptance.json)
- [Accessibility, offline and 200% zoom JSON](phase-2-browser.json)
- [Desktop editor](phase-2-editor.png)
- [Preview modal](phase-2-editor-preview.png)
- [Mobile layout](phase-2-editor-mobile.png)
- [200% equivalent viewport](phase-2-editor-zoom200.png)

The browser checks used an ad hoc Chrome DevTools Protocol script on Windows; the
JSON files are the raw results. The Vitest suite remains the CI gate.

## Reproduction

```bash
pnpm install
pnpm check
pnpm --filter @faisca/editor build
pnpm --filter @faisca/editor preview -- --port 4173
```

Open <http://localhost:4173/>, add objects, drag them, edit the inspector, reload
and confirm the document survives. Disable the network after load to repeat the
offline edit; reloading without the server is expected to fail until the PWA
work in Phase 5.

## Conclusion

The Phase 2 gate is met: a scene can be created, objects added and edited, and
the project reopens without data loss. The editor is keyboard-accessible, works
in both languages, has a verified canonical persistence path and renders the
scene with WebGL2. Offline cold start, assets, blocks, gameplay and export remain
open and are recorded instead of hidden. The next phase is the block compiler.

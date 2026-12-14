# Event sheets expansion report

- **Date:** 2026-12-14
- **Base:** Phase 2 accepted at `0ea2f4d`; object-kind slice at `8fdcbf8`.
- **Scope:** project format v3, the pure block catalog and validation, the
  per-scene event-sheet editor, migrations and acceptance evidence.
- **Not a new roadmap phase:** Phase 3 still starts the block compiler. This
  slice defines, edits and validates event data; it does not execute it.

## What works

### Project format v3

- Every scene owns one `eventSheet` with an `evs_` ID, a name, up to 200 typed
  variables and up to 1,000 ordered events.
- Variables are `number`, `text` or `boolean`, with names unique per sheet and
  an initial value that matches the type.
- Events have an `evt_` ID, an enabled flag, a comment and two lists of `blk_`
  blocks: conditions and actions, up to 200 each.
- Blocks store a catalog type and a flat parameter bag. Object and variable
  references are IDs, so renames do not retarget logic.
- Envelope validation lives in `@faisca/project`; block semantics live in the
  pure `@faisca/blocks` package. `@faisca/project` does not import `@faisca/blocks`.
- v1 projects migrate through v2 to v3; v2 projects gain one empty event sheet
  per scene. Sheet IDs are derived from scene IDs, so migration is pure and
  deterministic, and repeated migration produces byte-identical canonical JSON.
- Event-sheet IDs are unique document-wide. Variable, event and block IDs and
  variable names are unique within a sheet.

### Block catalog

- 25 blocks: 4 triggers, 6 conditions and 15 actions.
- Typed parameter descriptors cover numbers (min/max/step), text (max length),
  booleans, enums, object references and variable references.
- `createBlockParams` builds valid defaults from the current object and variable
  IDs.
- Validation reports unknown types, wrong roles, unknown or missing parameters,
  out-of-range numbers, wrong value kinds and stale references. Empty events,
  empty action lists and multiple triggers are warnings, not format errors.
- Labels and descriptions are message keys; the editor resolves them in pt-BR
  and en. No UI string enters a project file.

### Event-sheet editor

- Scene/Events workspace switch next to the active scene; the event sheet
  follows the selected scene.
- Sheet name editing, variable table (name, type, initial value, delete) and an
  empty state with a clear call to action.
- Event list with enable/disable, comment, move up/down, delete and inline
  warning/error summaries.
- Condition and action columns with an accessible block picker grouped by
  trigger, condition and action.
- Typed parameter fields: number inputs with ranges, text inputs with length
  limits, checkboxes, enum selects, and object/variable selects populated from
  the document.
- Every mutation is a command through the existing undo/redo path. Ctrl/Cmd+Z
  and Ctrl/Cmd+Y work outside editable fields.
- Removing a variable still referenced by a block is rejected with a clear
  message; the editor asks the user to change those blocks first.
- Autosave, reload, canonical export and the WebGL2 preview continue to work.
  The preview does not evaluate the sheet yet.

### Accessibility

- The view switch is a labelled group with `aria-pressed` buttons.
- The block picker is a labelled `role="dialog"` with `aria-modal="true"`,
  focuses the first option on open, loops Tab/Shift+Tab, closes on Escape and
  restores focus to the trigger.
- Event cards and blocks are focusable after creation so keyboard flow does not
  fall back to the document body.
- All buttons have names, icon-only controls have labels/titles, inputs have
  associated labels or accessible names, and status counts are text.
- Mobile layout stacks in one column at 390 px; there is no horizontal overflow.
  The 682 px viewport (200% equivalent) also has no overflow. Motion is limited
  to existing guarded transitions.

## What does not work yet

- Event sheets are not compiled or executed. The preview shows the scene, not
  the logic. The runtime cannot consume blocks yet.
- There is no script block, block-to-code view, source map or hot preview after
  a block change. Those are Phase 3.
- Blocks are not filtered by the selected object kind; all actions are offered
  and the user chooses the target object. Kind-aware suggestions are future
  work.
- Events cannot be copied, pasted or duplicated, and reordering uses buttons,
  not drag and drop. Variable reordering is not supported.
- There is no per-object logic sheet, sub-event, loop, OR group or custom block.
- Removing a scene deletes its sheet with it; there is no sheet import/export or
  cross-project merge.
- Sprite animation editing, tile painting and asset fields are still absent.

## What was not tested

- Android, iOS, Firefox and Safari. Acceptance ran on Edge 92 (Chromium 92) with
  hardware flags bypassing the local GPU blocklist.
- A manual screen-reader session with NVDA/JAWS/VoiceOver. The DOM semantics and
  focus behavior were exercised through CDP; the Phase 2 Lighthouse audit is
  not re-run by this slice.
- Native OS zoom at 200%; the 682 px viewport substitution was used.
- Large sheets at the 1,000-event and 200-block limits in the browser. Unit
  tests cover the validation limits; browser performance at those sizes is
  unmeasured.
- IME composition in text parameters and RTL locales.
- Migration of a real user project; fixtures and round-trip tests cover v1→v3
  and v2→v3.

## Measurements

**Machine:** AMD A10-5800K (2 cores / 4 threads), 16 GB RAM, Windows 10 Pro build 19045. **Browser:** Microsoft Edge 92.0.902.67 (Chromium 92.0.4515.131), local
preview, 1364×700 effective desktop viewport.

| Measurement        | Result                                                                                                                           |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| Editor bundle      | 271.94 kB JS / 79.35 kB gzip; 55.72 kB CSS / 9.54 kB gzip; 0.84 kB HTML / 0.47 kB gzip                                           |
| Editor total       | 328.50 kB raw / 89.36 kB gzip                                                                                                    |
| Tests              | 102 passed in 12 files, 4.95 s                                                                                                   |
| `pnpm check`       | 53.0 s; 66.0 s cold cache, green                                                                                                 |
| Acceptance         | 23/23 checks, zero console errors                                                                                                |
| CI                 | Run [49280349463](https://github.com/GuSantanaDev/FaiscaEngine/actions/runs/49280349463) green on Ubuntu/Windows with Node 24/26 |
| Autosave document  | 3,741 B with 2 variables, 3 events, 5 blocks                                                                                     |
| Desktop layout     | 1364×700, event view and picker usable, no document overflow                                                                     |
| Narrow layout      | 390×844 emulated, event sheet width 390, scroll width 390                                                                        |
| 200% equivalent    | 682×700, scroll width 672, event sheet visible                                                                                   |
| Persistence        | Reload restored names, types, initial values, event order and comments                                                           |
| Undo/redo          | 3 → 2 events after undo, 3 after redo                                                                                            |
| Preview regression | Dialog opens with canvas, no error, Escape closes                                                                                |

The editor bundle is not the game runtime and is not compared with the 300 KB
exported-runtime gate.

## Acceptance evidence

- [Acceptance JSON](editor-events.json)
- [Desktop event view](editor-events-desktop.png)
- [Block picker](editor-events-picker.png)
- [Warnings and populated blocks](editor-events-warnings.png)
- [Narrow layout](editor-events-mobile.png)

The acceptance script is intentionally outside the repository. It opens a fresh
browser profile, builds variables and events through the UI, inspects the
autosaved canonical document, reloads, checks undo/redo, opens the preview,
emulates 390 px and a 682 px viewport, and fails on any console error.

## Decisions recorded

- [ADR-0011: Event sheets and the block catalog](../adr/0011-event-sheets.md)
- [Format v3](../format.md)
- [Architecture](../architecture.md)

## Next

1. Compile the event-sheet records to deterministic JavaScript with source maps
   in `@faisca/blocks`/`@faisca/exporters` (Phase 3).
2. Run the sheet in the preview and add the block/code side-by-side view.
3. Then add sprite import/slicing/animations and tilemap painting, with their own
   format versions and reports.

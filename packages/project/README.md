# @faisca/project

Canonical project schema, validation, IDs, operations and migrations.

**Phase:** 2.
**Status:** implemented for the Phase 2 browser editor.

- `ProjectDocument`: project metadata, scenes, layers, object definitions and
  instance overrides.
- `createId`: prefixed UUIDv7 with an injectable clock and random source.
- `validateProject`, `parseProject` and `serializeProject`: untrusted input is
  validated before use; canonical JSON has sorted keys and a final newline.
- `addScene`, `addLayer`, `addInstance`, `remove*` and `update*` operations.
- `resolveSceneInstances`: resolves overrides and sorts by layer/instance z for
  deterministic drawing.

The package has no DOM dependency. The Phase 2 editor stores a single canonical
project file and autosaves it locally; the directory layout in
`docs/format.md` remains the intended export format.

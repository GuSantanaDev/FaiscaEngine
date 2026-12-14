# @faisca/project

Canonical project schema, validation, IDs, operations and migrations.

**Phase:** 2, expanded with format v2.
**Status:** implemented for the browser editor and ready for the CLI/exporters.

- `ProjectDocument`: project metadata, scenes, layers, object kinds, typed
  properties and instance overrides.
- `OBJECT_KINDS`, `OBJECT_KIND_INFO` and `OBJECT_PROPERTY_DESCRIPTORS`: the
  shared catalog for sprite, player, text, tilemap, sound, API, control and
  group types. Scene and layer catalogs are exported too.
- `createId`: prefixed UUIDv7 with an injectable clock and random source.
- `validateProject`, `parseProject` and `serializeProject`: untrusted input is
  validated before use; canonical JSON has sorted keys and a final newline.
- `migrateProject`: ordered v1→v2 migration that adds sprite kinds, defaults and
  property bags without mutating the input.
- `addObject`, `duplicateObject`, `removeObject`, scene/layer/instance
  operations and typed property setters.
- `resolveSceneInstances`: resolves overrides, kind renderability, opacity and
  layer data, then sorts by layer/instance z for deterministic drawing.

The package has no DOM dependency. The editor stores a single canonical project
file and autosaves it locally; the directory layout in `docs/format.md` remains
the intended working copy.

# ADR-0005: Project format charter

- **Status:** Accepted; the Phase 2 interchange file is refined by
  [ADR-0009](0009-phase-2-project-document.md)
- **Date:** 2026-12-13
- **Deciders:** Faísca maintainers

## Context

The project format is a product feature, not an implementation detail. It must
survive engine upgrades, work with Git, allow stable references and make bugs
reproducible. A single opaque file or a database would simplify the first save
but damage diffs, merge resolution and trust.

The full schema belongs to Phase 2. This ADR locks the principles.

## Decision

- A project is a directory of UTF-8 text data and asset files.
- One scene per file, one object definition per file, one logic program per
  owner per file.
- IDs are UUIDv7 with a type prefix (`prj_`, `scn_`, `obj_`, `lay_`, `cmp_`,
  `blk_`, `scr_`). IDs are generated once and never reused.
- JSON is canonical: two-space indentation, LF, final newline, sorted keys,
  explicit array order, finite numbers, no timestamps or absolute paths.
- `formatVersion` is an integer. Breaking changes require ordered migrations,
  fixtures, a backup and a dry-run.
- Blocks are data; generated JavaScript is a build artifact. User script blocks
  are text files and are never overwritten by the editor or compiler.
- Assets use relative POSIX paths and SHA-256 hashes in the manifest. Traversal,
  absolute paths and case-only collisions are rejected.
- A project newer than the editor opens read-only with a clear message.
- The editor, CLI, exporters and tests share one validation implementation.

## Consequences

- The format is readable and Git-friendly, but the serializer and migrations are
  first-class code with tests.
- Every new field needs a compatibility decision and, if breaking, a migration.
- Binary assets are allowed, but project state stays text.
- Large projects may need virtualized loading; the file-per-scene/object layout
  supports it.

## Alternatives considered

- **Single JSON file:** easy to start, terrible diffs and merge conflicts.
- **SQLite or a binary format:** fast, but not reviewable or Git-friendly.
- **YAML:** more human-friendly in places, but parsing and canonical formatting
  are more ambiguous than JSON.
- **File-per-entity with no IDs:** renames and moves break references.

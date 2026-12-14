# ADR-0009: Phase 2 project document and browser persistence

- **Status:** Accepted
- **Date:** 2026-12-13
- **Deciders:** Faísca maintainers
- **Refines:** [ADR-0005](0005-project-format.md)

## Context

Phase 2 needs a project model that can be created, validated, autosaved and
reopened entirely in a browser. There is no desktop shell, CLI or File System
Access guarantee yet, and localStorage only stores strings. ADR-0005 chose a
directory of per-scene and per-object files for Git review quality. That remains
the right working-copy target, but it cannot be implemented in Phase 2 without
also shipping a file-system permission flow, directory writing, backups and
conflict handling.

The editor still needs the guarantees that matter now: stable IDs, a versioned
schema, deterministic text, validation of untrusted files and no data loss on
reopen. A canonical single document can provide those while the scene and object
records are designed so they can be split into files later.

## Decision

- `ProjectDocument` format **v1** is the logical project model. It contains:
  - `formatVersion` at the document root, because migrations apply to the whole
    document;
  - `project` metadata and settings;
  - `scenes`, a record keyed by scene ID, with embedded layers and instances;
  - `objects`, a record keyed by object-definition ID.
- The shipped `.faisca.json` file and the localStorage autosave are the same
  canonical document. The browser editor exports and imports that file.
- IDs are prefixed UUIDv7 values. v1 uses `prj_`, `scn_`, `obj_`, `lay_` and
  `ins_`. IDs are created once and never reused.
- Canonical JSON is UTF-8, LF, two-space indentation, sorted object keys and a
  final newline. Numbers must be finite and negative zero is rejected. Arrays
  keep their explicit order; scenes and object declarations are ordered arrays
  of IDs.
- `@faisca/project` owns the schema, validation, parse/migrate, serializer and
  structural operations. It is DOM-free and has no side effects. The editor and
  later the CLI and exporters consume the same implementation.
- Project files are untrusted input. `parseProject` checks JSON syntax, format
  version and every cross-reference before the editor mutates state. A newer
  format is rejected with a clear error; a read-only open mode is deferred to
  the desktop/CLI phase.
- Only format v1 exists. Older versions are rejected until an ordered migration
  is registered and tested. Breaking schema changes increase `formatVersion`
  and add a fixture-backed migration.
- The directory layout from ADR-0005 remains the intended **working copy** for
  the CLI and desktop apps. When it lands, each scene and object record is
  written to its own canonical file; the in-memory document and IDs do not
  change. A migration from the single document to the directory form must be
  lossless and tested.
- Phase 2 has no asset manifest, logic programs or scripts yet. Those fields are
  added with compatibility decisions and, if needed, migrations rather than
  being reserved as unused JSON.

## Consequences

- A project can be created, autosaved and reopened with no server and no account.
- Export/import is a single readable file, which is easy to back up and attach
  to a bug report. Large projects produce larger diffs than the directory form;
  that tradeoff is accepted for this phase.
- localStorage is a recovery store, not durable user storage: quota errors are
  surfaced and users are expected to save a file. The editor must keep export
  working even when autosave fails.
- The canonical serializer and validator are first-class code with tests. The
  same rules can be reused per file when the directory layout arrives.
- The final on-disk layout is not promised by the Phase 2 file extension. The
  versioned schema is.

## Alternatives considered

- **Directory project now:** best final diffs, but requires permission flows,
  multiple-file atomic writes and merge handling. Deferred to the CLI/desktop
  phase.
- **SQLite or IndexedDB as the source of truth:** fast queries, but opaque,
  hard to diff and hostile to Git-based recovery.
- **No `formatVersion` until later:** cheap now and expensive after real user
  projects exist; rejected.
- **Per-file JSON plus in-memory assembly in the browser:** possible with the
  File System Access API, but not portable across the supported browsers and
  adds a second persistence path to test in Phase 2.

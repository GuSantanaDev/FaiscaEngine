# Project format charter

**Status:** charter for Phase 2. This is not the final schema. It records the
rules that the schema must follow so the format stays readable, deterministic
and friendly to Git.

## Goals

- A project is a directory of text files and assets, not a proprietary binary.
- Diffs are small and meaningful; reordering unrelated data does not rewrite
  files.
- IDs are stable across renames and moves and are never reused.
- The format is versioned and migrates automatically, with a backup and a
  dry-run option.
- The same files can be read by the editor, CLI, exporters and tests.

## Proposed layout

```text
my-game/
├─ project.json
├─ scenes/
│  └─ scn_0190f3c2-....json
├─ objects/
│  └─ obj_0190f3d1-....json
├─ logic/
│  ├─ scn_0190f3c2-....logic.json
│  └─ obj_0190f3d1-....logic.json
├─ scripts/
│  └─ scr_0190f3e0-....ts
├─ assets/
│  ├─ images/
│  ├─ audio/
│  └─ fonts/
└─ locales/
   ├─ pt-BR.json
   └─ en.json
```

The final schema may add layers, prefabs, tilemaps and animation files. The
principles below do not change.

## Identifiers

- IDs are UUIDv7 with a type prefix: `prj_`, `scn_`, `obj_`, `lay_`, `cmp_`,
  `blk_`, `scr_`, `ast_`.
- UUIDv7 is time-sortable and standard; no custom opaque identifier format.
- An ID is generated once, stored in the file and never reused.
- References use IDs, not array positions or file names.
- Renaming an object or moving a file does not change its ID.

## Canonical JSON

Every JSON file follows the same rules:

- UTF-8, LF line endings, two-space indentation, final newline.
- Object keys are sorted lexicographically by Unicode code point unless a key
  order is explicitly semantic (avoid semantic order; use arrays instead).
- Arrays preserve an explicit order. If order is not meaningful, sort by ID
  before writing.
- Numbers are finite. `NaN`, `Infinity` and negative zero are rejected.
- No timestamps, host names, absolute paths or random values in generated data.
- Relative asset paths use `/` on every platform.
- Strings are escaped by the serializer, never by string concatenation.

A canonical serializer and a round-trip test are required in Phase 2. Two saves
of the same in-memory project must produce byte-identical files.

## Project file

A minimal `project.json`:

```json
{
  "formatVersion": 0,
  "id": "prj_0190f3b0-7a5e-7c2a-9d3f-1a2b3c4d5e6f",
  "name": "My game",
  "engine": {
    "version": "0.0.0"
  },
  "settings": {
    "resolution": [1280, 720],
    "pixelArt": true,
    "defaultLocale": "pt-BR"
  },
  "scenes": ["scn_0190f3c2-..."],
  "objects": ["obj_0190f3d1-..."],
  "assets": {
    "images/player.png": {
      "hash": "sha256:...",
      "kind": "image"
    }
  }
}
```

This example is illustrative; the schema will be defined with validation and
fixtures in Phase 2.

## Scenes, objects and logic

- One scene per file, one object definition per file.
- One logic program per owner (scene or object), in its own file, so a big event
  sheet does not make the scene file unreadable.
- Instances reference object IDs and carry overrides. Two instances of the same
  object share the definition but can override properties.
- Layers, z-order and parallax are explicit fields, not implicit file order.
- Scripts are text files. The editor never overwrites a script block.
- Blocks are stored as data (a validated AST or Blockly-compatible JSON), never
  as generated JavaScript. JavaScript is a build artifact.

## Assets

- Assets live under `assets/` with relative POSIX paths.
- The manifest stores a SHA-256 hash and the asset kind.
- Absolute paths, `..` traversal and case-only collisions are rejected.
- Duplicate content may be deduplicated by hash; the manifest decides.
- Binary assets are allowed, but the project data remains text.
- Every asset needs a license/source note. The engine does not assume that an
  imported file is safe to redistribute.

## Versioning and migrations

- `formatVersion` is an integer. It increases only for breaking changes.
- Migrations are ordered, pure functions from version N to N+1.
- Each migration has a fixture project and a test.
- Before writing a migrated project, create a backup and support a dry-run that
  reports what would change.
- A project newer than the editor is opened read-only with a clear message.
- Compatibility changes (new optional fields) do not require a migration.

## Git behavior

- Stable IDs and canonical serialization keep diffs focused.
- Generated files (build output, atlases) are not committed by default.
- The editor should offer a "format project" command that rewrites canonical
  files without changing semantics.
- Merge conflicts are resolved by ID; the CLI should be able to detect and
  report conflicting edits before opening the editor.

## Open questions for Phase 2

- Exact schema for layers, prefabs, tilemaps and animations.
- Event sheet representation: one program per owner, or multiple named programs.
- How localization tables reference assets and plural forms.
- Whether large binary assets should use Git LFS by default.
- How much of Blockly's workspace JSON is stored versus a neutral block AST.

These are decisions for Phase 2 and require ADRs when they affect compatibility.

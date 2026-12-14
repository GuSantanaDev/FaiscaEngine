# Project format

**Status:** format v2 implemented by `@faisca/project`, with an automatic v1
migration. The browser editor stores a canonical single document. The directory
working copy from ADR-0005 is still the target for the CLI and desktop apps; see
[ADR-0009](adr/0009-phase-2-project-document.md) and
[ADR-0010](adr/0010-object-kinds-and-properties.md).

## Goals

- A project is text-first: readable, diffable and recoverable without the
  editor.
- Diffs are small and meaningful; reordering unrelated data does not rewrite
  files.
- IDs are stable across renames and moves and are never reused.
- The format is versioned and migrates automatically, with a backup and a
  dry-run option when migrations exist.
- The same model is read by the editor, CLI, exporters and tests.

## Current document

The shipped file is one JSON document with this shape:

```json
{
  "formatVersion": 2,
  "objects": {
    "obj_0190f3d1-7c2a-7a5e-9d3f-1a2b3c4d5e6f": {
      "color": "#ff9a62",
      "height": 96,
      "id": "obj_0190f3d1-7c2a-7a5e-9d3f-1a2b3c4d5e6f",
      "kind": "sprite",
      "name": "Sprite",
      "opacity": 1,
      "properties": {
        "blend": "normal",
        "originX": 0.5,
        "originY": 0.5,
        "pixelSnap": true
      },
      "width": 96
    }
  },
  "project": {
    "engine": { "version": "0.0.0" },
    "id": "prj_0190f3b0-7a5e-7c2a-9d3f-1a2b3c4d5e6f",
    "name": "My game",
    "objects": ["obj_0190f3d1-7c2a-7a5e-9d3f-1a2b3c4d5e6f"],
    "scenes": ["scn_0190f3c2-7a5e-7c2a-9d3f-1a2b3c4d5e6f"],
    "settings": {
      "background": "#05070b",
      "defaultLocale": "pt-BR",
      "pixelArt": true,
      "resolution": [1280, 720]
    }
  },
  "scenes": {
    "scn_0190f3c2-7a5e-7c2a-9d3f-1a2b3c4d5e6f": {
      "id": "scn_0190f3c2-7a5e-7c2a-9d3f-1a2b3c4d5e6f",
      "instances": [
        {
          "id": "ins_0190f3d5-7a5e-7c2a-9d3f-1a2b3c4d5e6f",
          "layerId": "lay_0190f3c3-7a5e-7c2a-9d3f-1a2b3c4d5e6f",
          "name": "Object 1",
          "objectId": "obj_0190f3d1-7c2a-7a5e-9d3f-1a2b3c4d5e6f",
          "overrides": { "color": "#123456", "opacity": 0.8 },
          "visible": true,
          "x": 592,
          "y": 312,
          "z": 0
        }
      ],
      "layers": [
        {
          "id": "lay_0190f3c3-7a5e-7c2a-9d3f-1a2b3c4d5e6f",
          "locked": false,
          "name": "Layer 1",
          "properties": {
            "blend": "normal",
            "opacity": 1,
            "parallaxX": 1,
            "parallaxY": 1,
            "tint": "#ffffff"
          },
          "visible": true,
          "z": 0
        }
      ],
      "name": "Scene 1",
      "properties": {
        "description": "",
        "gravityX": 0,
        "gravityY": 980
      }
    }
  }
}
```

The example is illustrative; IDs are real UUIDv7 values in generated files.

### Project metadata

- `formatVersion`: integer `2` for this schema. It lives at the document root
  because a migration applies to the whole document.
- `project.id`: `prj_` ID.
- `project.name`: non-empty string.
- `project.engine.version`: non-empty string recording the editor build that
  created the file. It is informational, not a compatibility gate.
- `project.scenes`: ordered array of `scn_` IDs. At least one scene.
- `project.objects`: ordered array of `obj_` IDs. At least one object definition.
- `project.settings.resolution`: `[width, height]` integers from 16 to 16,384.
- `project.settings.pixelArt`: boolean; nearest filtering for the preview.
- `project.settings.defaultLocale`: `pt-BR` or `en`.
- `project.settings.background`: `#rrggbb`.

### Scenes and layers

- One `scn_` record per declared scene. `id` matches the record key.
- `name`: non-empty string.
- `properties`: typed scene properties. v2 exposes `gravityX`, `gravityY` and
  `description`; values are validated against the shared catalog.
- `layers`: at least one layer, ordered back-to-front by `z`.
- A layer has a `lay_` ID, a non-empty name, `visible`, `locked`, a finite `z`
  and typed `properties`: `opacity`, `parallaxX`, `parallaxY`, `tint` and
  `blend`. The layer ID is unique in the document.
- `instances`: drawable and logical instances in this scene. An instance has an
  `ins_` ID, a non-empty name, an `objectId` declared in `project.objects`, a
  `layerId` that belongs to this scene, finite `x`, `y` and `z`, and a `visible`
  flag.
- `overrides` is optional. It may override `width`, `height`, `color` and
  `opacity`. Overridden dimensions are positive finite numbers; a color is
  `#rrggbb`; opacity is between 0 and 1. Unspecified fields come from the shared
  object definition.
- Rendering resolves overrides, filters hidden instances and hidden layers, and
  sorts by layer `z`, instance `z`, then declaration order. The sort is stable
  and deterministic. Layer opacity and tint are applied by the preview; sound,
  API, control and group definitions are logical and are not drawn.

### Object definitions

- One `obj_` record per declared object definition. `id` matches the key.
- Shared `width` and `height` are positive finite numbers; `color` is
  `#rrggbb`; `opacity` is between 0 and 1.
- `kind` is one of `sprite`, `player`, `text`, `tilemap`, `sound`, `api`,
  `control` or `group`. The kind chooses the property catalog and whether the
  type is renderable. The kind is fixed after creation; duplicate the type to
  start from another kind.
- `properties` is a typed bag. Format v2 requires exactly the catalog keys for
  the kind: no missing or unknown keys. Numbers are finite and inside the
  catalog range; colors are `#rrggbb`; URLs are empty or `http(s)`; enums use
  the catalog values. The catalog lives in `@faisca/project`.
- Instances reference definitions instead of copying them. Deleting an object
  definition that is still used is rejected, as is deleting the last type.

### Migration from v1

- v1 had no `kind`, `opacity` or property bags. The v1→v2 migration maps every
  object to `kind: "sprite"`, `opacity: 1` and the sprite property defaults;
  every scene and layer receives its catalog defaults.
- Migration is pure and runs before validation. Two migrations of the same v1
  text produce byte-identical v2 canonical JSON. A v1 fixture and the migration
  are covered by tests.
- v0 and future versions remain unsupported with a clear error.

## Identifiers

- IDs are UUIDv7 with a type prefix: `prj_`, `scn_`, `obj_`, `lay_`, `ins_`.
  Later phases add `cmp_`, `blk_`, `scr_`, `ast_` and asset IDs.
- UUIDv7 is time-sortable and standard; no custom opaque identifier format.
- The timestamp is the first 48 bits. Random bytes come from Web Crypto; tests
  inject the clock and random source.
- An ID is generated once, stored in the file and never reused.
- References use IDs, not array positions or file names.
- Renaming an object or moving a file does not change its ID.

## Canonical JSON

Every JSON file follows the same rules:

- UTF-8, LF line endings, two-space indentation, final newline.
- Object keys are sorted lexicographically by Unicode code point unless a key
  order is explicitly semantic (avoid semantic order; use arrays instead).
- Arrays preserve an explicit order. Scene and object declaration arrays keep
  creation/working order; rendering sorts explicitly.
- Numbers are finite. `NaN`, `Infinity` and negative zero are rejected.
- No timestamps, host names, absolute paths or random values in generated data.
- Relative asset paths use `/` on every platform.
- Strings are escaped by the serializer, never by string concatenation. The
  serializer emits literal UTF-8 for non-ASCII text.
- Two saves of the same in-memory project produce byte-identical files.

The package exposes `canonicalJson`, `serializeProject` and `parseProject`.
`serializeProject` validates before writing; `parseProject` validates after
migration and before the editor receives the document.

## Untrusted input

- The editor validates JSON syntax, the format version, every ID, every
  reference and every numeric range before mutating state.
- Duplicate scene, object, layer and instance IDs are rejected. All four ID
  spaces are document-wide, including layers and instances in different scenes.
- Declared scenes and objects must have records, and records must be declared.
- Missing cross-references are rejected with a path and a human-readable issue.
- A newer format is rejected with a clear message. The browser editor does not
  yet open such a project read-only; that mode belongs to the desktop/CLI phase.
- Project files, assets and plugins are always untrusted. No path, script or
  HTML from a project is executed by the editor in Phase 2.

## Directory working copy

ADR-0005 keeps the directory layout as the Git-oriented working copy. The
logical records above map to separate files later:

```text
my-game/
├─ project.json
├─ scenes/
│  └─ scn_0190f3c2-....json
├─ objects/
│  └─ obj_0190f3d1-....json
├─ logic/
├─ scripts/
├─ assets/
└─ locales/
```

The directory form must round-trip the same document without changing IDs or
semantics. It is not part of the Phase 2 acceptance gate. The single-file form
is the phase's interchange and recovery format.

## Assets, logic and scripts

- Assets live under `assets/` with relative POSIX paths.
- The manifest will store a SHA-256 hash and the asset kind.
- Absolute paths, `..` traversal and case-only collisions are rejected.
- Binary assets are allowed, but project data remains text.
- Every asset will need a license/source note. The engine does not assume that
  an imported file is safe to redistribute.
- One logic program per owner (scene or object) will live in its own file so a
  big event sheet does not make the scene file unreadable.
- Blocks are stored as data (a validated AST), never as generated JavaScript.
  JavaScript is a build artifact.
- Scripts are text files. The editor never overwrites a script block.

Assets, logic and scripts are not in schema v2. Their fields arrive with the
phases that implement them; compatibility or a migration is decided then.

## Versioning and migrations

- `formatVersion` is an integer at the document root. It increases only for
  breaking changes.
- Migrations are ordered, pure functions from version N to N+1.
- Each migration has a fixture project and a test.
- Before writing a migrated project, create a backup and support a dry-run that
  reports what would change.
- A project newer than the editor is rejected with a clear message. Read-only
  opening is a later desktop/CLI feature.
- Compatibility changes (new optional fields) do not require a migration.
- v1 is migrated to v2 by the sprite mapping above. v0 is not accepted. v2 is
  the current schema; there is no v3 yet.

## Git behavior

- Stable IDs and canonical serialization keep diffs focused.
- Generated files (build output, atlases) are not committed by default.
- The editor should offer a "format project" command that rewrites canonical
  files without changing semantics; the current serializer already produces the
  canonical form.
- Merge conflicts are resolved by ID; the CLI should detect and report
  conflicting edits before opening the editor. The single-file form makes this a
  line conflict; the directory form will isolate it per record.

## Open questions for later phases

- Exact split and migration path from the single document to the directory
  working copy.
- Asset manifest, image/audio import and hashing.
- Logic program representation: one program per owner, or multiple named
  programs.
- Localization table references and plural forms.
- Prefabs, tilemaps, animations and large binary assets.
- How much of Blockly's workspace JSON is stored versus a neutral block AST.

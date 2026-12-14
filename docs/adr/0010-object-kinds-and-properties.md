# ADR-0010: Object kinds and typed properties

- **Status:** Accepted
- **Date:** 2026-12-14
- **Deciders:** Faísca maintainers
- **Refines:** [ADR-0005](0005-project-format.md),
  [ADR-0009](0009-phase-2-project-document.md)

## Context

The Phase 2 editor could only create rectangle-like object definitions with a
name, size and colour. The product direction needs different playable roles
(sprite, player, text, tilemap, sound, API, control and group) and a property
surface for scenes, layers, object types and instances. Adding a second ad-hoc
field set to the v1 document would make validation, migrations and the inspector
diverge.

The project package must remain DOM-free and usable by the CLI and exporters.
Labels belong to the editor, but the keys, ranges, defaults and validation must
be shared so an imported project cannot contain values the runtime cannot use.

## Decision

- Project format **v2** adds:
  - `object.kind`, one of `sprite`, `player`, `text`, `tilemap`, `sound`, `api`,
    `control` or `group`;
  - `object.opacity` and `instance.overrides.opacity`;
  - a typed `properties` bag on objects, scenes and layers.
- The shared catalog in `@faisca/project` owns property keys, defaults, ranges,
  enum options and validation. The editor owns pt-BR/en labels. No UI string is
  stored in the project file.
- Property bags require exactly the catalog keys for their kind or scope.
  Unknown keys, missing keys, non-finite numbers, out-of-range values, invalid
  colours and malformed URLs are validation errors. This keeps v2 predictions
  strict; plugins or user-defined properties need a future versioned decision.
- The kind is fixed after creation. Duplicating a type keeps its kind and
  properties; deleting a type is rejected while instances use it or when it is
  the last type.
- Logical kinds (`sound`, `api`, `control`, `group`) are not drawn in the
  preview. The editor still shows them as labelled, dashed placeholders so they
  can be selected and positioned. Renderable kinds (`sprite`, `player`, `text`,
  `tilemap`) use size, colour and opacity.
- Layer opacity and tint are applied by the editor viewport and preview. Scene
  gravity and description are stored for the gameplay phases; they do not
  simulate anything in this slice.
- Migration v1→v2 maps legacy objects to sprite types with the catalog defaults
  and gives scenes and layers their defaults. It is pure, ordered and tested
  with a fixture. Canonical serialization stays byte-identical.
- The inspector becomes selection-driven: project settings, scene properties,
  active-layer properties, object-type properties and instance overrides all
  use the same typed field rendering and the same undo command path.

## Consequences

- Open projects from Phase 2 continue to open through the automatic migration;
  the editor rewrites them as v2 on the next autosave or export.
- Adding a kind or property is a schema change with a migration decision. This
  is deliberate: unknown data is rejected instead of silently ignored.
- The property catalog is the single source of truth for validation. The editor
  cannot drift from what exporters accept.
- The format grows with explicit keys, which is more verbose than custom
  free-form properties but predictable for tests and deterministic builds.
- Events, sprite animation data and tile data are still absent; they get their
  own versioned records later rather than unused placeholder fields.

## Alternatives considered

- **Free-form JSON properties:** flexible, but unvalidated and impossible to
  type in the inspector or compile safely.
- **Per-kind top-level fields:** simple for two kinds, but every new kind would
  duplicate validation and migration logic.
- **Properties only in the editor:** keeps the project small, but exporters and
  the CLI would not share validation, and imported files could carry unusable
  values.
- **Silent unknown-key preservation:** reduces migration friction, but hides
  typos and makes round-trip guarantees weaker.

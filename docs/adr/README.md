# Architecture decisions

Architecture decisions are recorded here before implementation when they change
boundaries, the runtime model, the project format or platform commitments.

| ADR                                         | Decision                                     | Status   |
| ------------------------------------------- | -------------------------------------------- | -------- |
| [0001](0001-monorepo-boundaries.md)         | Monorepo, package boundaries and naming      | Accepted |
| [0002](0002-editor-svelte-vite.md)          | Svelte 5 + Vite SPA for the editor           | Accepted |
| [0003](0003-toolchain-ci.md)                | Toolchain, versions and CI                   | Accepted |
| [0004](0004-runtime-conventions.md)         | Runtime conventions                          | Accepted |
| [0005](0005-project-format.md)              | Project format charter                       | Accepted |
| [0006](0006-i18n-accessibility.md)          | i18n and accessibility baseline              | Accepted |
| [0007](0007-license-contribution.md)        | License, contribution and third-party policy | Accepted |
| [0008](0008-platform-policy.md)             | Platform policy and evidence                 | Accepted |
| [0009](0009-phase-2-project-document.md)    | Phase 2 project document and persistence     | Accepted |
| [0010](0010-object-kinds-and-properties.md) | Object kinds and typed properties            | Accepted |
| [0011](0011-event-sheets.md)                | Event sheets and the block catalog           | Accepted |

## Adding an ADR

1. Copy [`template.md`](template.md) to the next number with a short slug.
2. Record context, decision, consequences and alternatives.
3. Link it from this index and from the relevant skill or document.
4. If it changes a previous decision, mark the old ADR as "Superseded by
   ADR-XXXX" instead of deleting it.

ADRs are immutable after acceptance except for status, links and typo fixes.

# ADR-0003: Toolchain, versions and CI

- **Status:** Accepted
- **Date:** 2026-12-13
- **Deciders:** Faísca maintainers

## Context

The first phase needs a reproducible install and a full quality gate on Windows
and Linux. The toolchain must stay compatible with Svelte, Vite, TypeScript and
the lint ecosystem, and must not surprise contributors with version drift.

The local machine runs Node 26.15.0 on Windows 10. Linux is not available
locally (no WSL/Docker), so Linux evidence must come from CI.

## Decision

- **pnpm 12.29.0**, pinned through `packageManager`; Node.js 24+ supported,
  Node 26 LTS used for development.
- **TypeScript 6.0.3**. TypeScript 7 is not pinned yet because
  `typescript-eslint` 8.75 supports `<6.1.0`.
- **Vite 8.4.2**, **Vitest 5.1.2**, **Svelte 5.61.0**,
  **`@sveltejs/vite-plugin-svelte` 7.3.3**, **ESLint 10.17.0**,
  **typescript-eslint 8.75.0**, **Prettier 3.10.2**, **Turborepo 2.11.14**.
- Shared versions live in the pnpm catalog in `pnpm-workspace.yaml`; direct
  versions are exact and the lockfile is committed.
- Packages use TypeScript project references (`tsc -b`). The build step is also
  the type check for packages. Tests are type-checked through
  `tsconfig.test.json`; the editor is checked with `svelte-check`.
- Lint is ESLint with `@eslint/js`, `typescript-eslint`,
  `eslint-plugin-svelte`, `eslint-config-prettier` and Prettier. Type-aware
  linting is a later improvement, not a Phase 0 requirement.
- CI is GitHub Actions with a matrix of Ubuntu/Windows and Node 24/26. Actions
  are pinned to current major versions and updated by Dependabot.
- Dependabot ignores TypeScript major upgrades until `typescript-eslint`
  supports them.

## Consequences

- `pnpm install --frozen-lockfile` is the only supported install in CI.
- TypeScript 7 remains blocked until the lint/parser ecosystem catches up; this
  is a deliberate, recorded trade-off.
- Linux acceptance requires a GitHub remote. Without it, the Linux row in
  `PLATFORMS.md` stays untested.
- Four CI jobs cost more minutes but cover both operating systems and both
  supported Node lines.
- Dependency upgrades are coordinated through the catalog, not scattered across
  package manifests.

## Alternatives considered

- **TypeScript 7 now:** fastest new compiler, but incompatible with the current
  `typescript-eslint`; would force dropping type-aware lint or pinning older
  tooling.
- **Biome instead of ESLint/Prettier:** faster and simpler, but Svelte support
  is still experimental; mature Svelte linting wins in Phase 0.
- **Plain pnpm recursive scripts instead of Turborepo:** workable, but loses
  task caching and the explicit graph as packages grow.
- **Nx:** more features and more configuration than this project needs.

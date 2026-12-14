# Third-party dependencies

Faísca is MIT-licensed. Every dependency is reviewed before it is added. The
policy prefers MIT, Apache-2.0, BSD, ISC and Zlib. Copyleft dependencies are
not accepted in the game runtime; weak-copyleft build tooling may be used only
if it is not distributed with the engine or games.

## Policy

- Runtime and editor-shipped dependencies: MIT, Apache-2.0, BSD, ISC, Zlib.
- Build/test-only dependencies: the same, plus MPL-2.0 and BlueOak-1.0.0 when
  they are not redistributed. Each exception is recorded below.
- GPL, AGPL, SSPL and proprietary licenses are not accepted without an explicit
  architecture decision and legal review.
- Assets and fonts need their own license record; a permissive code dependency
  does not make an asset safe to redistribute.
- `pnpm licenses list` is the source for transitive checks. The lockfile pins
  the exact graph.

## Direct dependencies (Phase 0)

| Package                        | Version | License    | Scope          | Notes                                                   |
| ------------------------------ | ------- | ---------- | -------------- | ------------------------------------------------------- |
| `svelte`                       | 5.61.0  | MIT        | Editor runtime | Bundled into the editor app, not the game runtime       |
| `@sveltejs/vite-plugin-svelte` | 7.3.3   | MIT        | Build          | Vite integration                                        |
| `vite`                         | 8.4.2   | MIT        | Build          | Editor build and dev server                             |
| `typescript`                   | 6.0.3   | Apache-2.0 | Build          | Pinned because `typescript-eslint` 8.75 supports `<6.1` |
| `vitest`                       | 5.1.2   | MIT        | Test           | Unit and architecture tests                             |
| `eslint`                       | 10.17.0 | MIT        | Build          | Lint                                                    |
| `@eslint/js`                   | 10.0.1  | MIT        | Build          | ESLint recommended config                               |
| `typescript-eslint`            | 8.75.0  | MIT        | Build          | TypeScript parser and rules                             |
| `eslint-plugin-svelte`         | 3.24.1  | MIT        | Build          | Svelte linting                                          |
| `svelte-eslint-parser`         | 1.13.0  | MIT        | Build          | Svelte parser                                           |
| `eslint-config-prettier`       | 10.2.0  | MIT        | Build          | Disables conflicting rules                              |
| `prettier`                     | 3.10.2  | MIT        | Build          | Formatting                                              |
| `prettier-plugin-svelte`       | 4.2.0   | MIT        | Build          | Svelte formatting                                       |
| `globals`                      | 17.15.0 | MIT        | Build          | ESLint globals                                          |
| `turbo`                        | 2.11.14 | MIT        | Build          | Monorepo task runner and cache                          |
| `svelte-check`                 | 4.8.0   | MIT        | Build          | Svelte type checking                                    |
| `@types/node`                  | 26.6.12 | MIT        | Build          | Node types for tests and config                         |
| `pnpm`                         | 12.29.0 | MIT        | Tool           | Installed by the developer/CI, not bundled              |
| Node.js                        | 26.x    | MIT        | Tool/runtime   | Not bundled with exported games                         |

The game runtime has no third-party dependency yet. The editor is an
application; its dependencies are not part of the exported game runtime.

## Transitive notes

- `lightningcss` (MPL-2.0) is a build-time CSS transformer pulled by the Vite
  toolchain. It is not distributed as engine source or as part of a game.
- `minimatch` (BlueOak-1.0.0) is a permissive transitive dependency of ESLint.
- ESLint brings Apache-2.0, BSD and ISC transitive packages. All are build-time.
- This table is updated when a direct dependency is added or upgraded. The
  full transitive list is checked with `pnpm licenses list`.

## Planned dependencies (not installed yet)

| Package              | Expected license                              | Phase | Decision needed                                    |
| -------------------- | --------------------------------------------- | ----- | -------------------------------------------------- |
| Blockly              | Apache-2.0                                    | 3     | Editor-only; theme and categories must be original |
| Box2D (WASM build)   | MIT (Box2D) + build glue license              | 4     | Lazy-loaded; not in the base runtime               |
| Tauri 2              | MIT or Apache-2.0                             | 5     | Desktop/mobile shell; minimal permissions          |
| Aseprite importer    | Own implementation; file format is documented | 4     | Do not bundle Aseprite                             |
| Tiled/LDtk importers | Own implementation                            | 4     | Map formats are open                               |
| UUIDv7               | Own small implementation or MIT package       | 2     | Avoid a runtime dependency if possible             |

Android SDK, JDK and Xcode are external toolchains with their own licenses. The
export screen must state the prerequisites; Faísca does not redistribute them.

## Adding a dependency

1. Check the license and transitive graph (`pnpm licenses list`).
2. Record it here with scope and reason.
3. Add it to the pnpm catalog if it is shared.
4. Ask before adding a large or runtime dependency.
5. Update the security and performance checks when relevant.

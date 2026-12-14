# ADR-0002: Svelte 5 + Vite SPA for the editor

- **Status:** Accepted
- **Date:** 2026-12-13
- **Deciders:** Faísca maintainers

## Context

The editor needs complex panels, canvas overlays, drag interactions, large
virtualized lists, keyboard navigation, screen-reader support and offline use.
It will also run inside a Tauri 2 desktop/mobile shell. The brief requires
Svelte or SolidJS and a justification in an ADR.

There is no server-rendered product, no marketing site and no multi-tenant web
backend in the editor. A single-page app is the right shape.

## Decision

- Use **Svelte 5** with runes.
- Use **Vite** as the app build tool. Do **not** use SvelteKit.
- Use `svelte-check` for Svelte type checking.
- Use ESLint 9/10 flat config with `eslint-plugin-svelte` and Prettier with
  `prettier-plugin-svelte`.
- Keep the editor under `packages/editor` as the app package; `apps/desktop`
  will wrap the same build in Phase 5.
- Do not introduce a UI component framework in Phase 0. Build the shell with
  semantic HTML and scoped CSS first.

## Why Svelte

- Large community, documentation and contributor pool relative to Solid.
- Compiler-provided accessibility warnings and a mature Svelte ESLint plugin.
- Scoped CSS, transitions and small component boilerplate fit editor panels.
- Strong Vite, PWA and Tauri integration.
- Svelte 5 runes make reactive state explicit enough for editor commands and
  inspector panels.

## Consequences

- The editor is client-only; offline support will use a service worker and
  local storage/OPFS, not server rendering.
- Svelte tooling requires `svelte-check` and a Svelte parser in ESLint; plain
  `tsc` alone does not check `.svelte` files.
- Heavy editor dependencies such as Blockly and a TypeScript language service
  must be lazy-loaded so the shell stays fast.
- Editor dependencies never enter the game runtime.

## Alternatives considered

- **SolidJS:** excellent fine-grained reactivity and TSX tooling, but a smaller
  ecosystem and contributor pool. Kept as the fallback if Svelte blocks a
  critical editor interaction.
- **React:** not in the brief and heavier for a small, performance-sensitive
  editor.
- **SvelteKit:** adds routing and server concepts the editor does not need.

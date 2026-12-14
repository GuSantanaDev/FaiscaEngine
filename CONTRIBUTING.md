# Contributing to Faísca

Thanks for helping. Faísca is built in phases; a phase is only done when its
gate passes and the report is published.

## Setup

Requirements: Node.js 24+ (26 LTS recommended) and pnpm 12.

```bash
npm install -g pnpm@12
pnpm install
pnpm dev
```

On Windows, if PowerShell blocks `pnpm.ps1`, use `pnpm.cmd`.

## Quality gate

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
# or everything:
pnpm check
```

A pull request is not ready while any of these fail. Do not disable a test to
make the build pass; fix the cause or document a real blocker.

## Phase discipline

- Do not implement a later phase inside an earlier one.
- Do not claim a platform, benchmark or feature without evidence.
- At the end of each phase, report: what works, what does not, what was not
  tested and the measured numbers.
- Keep scope out of the roadmap unless an ADR approves it.

## Architecture and dependencies

- Read `docs/adr/` before changing boundaries, the loop, the project format or
  the compiler pipeline.
- Ask before adding a large dependency, changing the architecture or breaking
  the project format.
- Every dependency must be recorded in `THIRD_PARTY.md` with its license.
- `@faisca/core` must stay free of DOM, editor and renderer imports. The
  architecture test enforces this.
- Blocks compile ahead of time to JavaScript. Do not introduce `eval` or
  `new Function` in exported games.

## Code style

- TypeScript strict, ESM, two spaces, LF, single quotes, trailing commas.
- Code, identifiers, comments and technical docs are in English.
- UI strings live in `packages/editor/src/lib/i18n/` and must exist in both
  `pt-BR` and `en`. The parity test fails if a key is missing.
- Prefer small modules and explicit public APIs. No deep imports between
  packages.
- New runtime code needs a test; new UI needs keyboard and screen-reader sanity.

## Commit and pull request

- Use Conventional Commits when practical (`feat:`, `fix:`, `docs:`, `test:`).
- Sign off your commits with the Developer Certificate of Origin:

  ```bash
  git commit -s -m "feat: add ..."
  ```

- Keep pull requests focused. Include the commands you ran and the platforms
  you actually tested.
- Update `PLATFORMS.md` when you run a platform flow.
- Update `THIRD_PARTY.md` when you add a dependency.
- Add or update an ADR when the decision is architectural.

## Pull request checklist

- [ ] Lint, typecheck, tests and build pass.
- [ ] Tests were added/updated with the change.
- [ ] Documentation and ADRs are updated when needed.
- [ ] UI strings are in both locales.
- [ ] Keyboard and focus behavior were checked.
- [ ] No secret, key or signing file was added.
- [ ] `THIRD_PARTY.md` is updated for new dependencies.
- [ ] `PLATFORMS.md` is updated for platform evidence.
- [ ] Benchmarks are included for runtime/performance changes.

## Security

Do not open a public issue for a vulnerability. Follow
[SECURITY.md](SECURITY.md).

## Code of conduct

Participation is covered by [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).

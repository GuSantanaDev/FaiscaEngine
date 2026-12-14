# ADR-0006: Internationalization and accessibility baseline

- **Status:** Accepted
- **Date:** 2026-12-13
- **Deciders:** Faísca maintainers

## Context

The brief requires Portuguese (Brazil) and English from the start and an editor
that works with keyboard and screen readers. Retrofitting either is expensive
and usually incomplete. The Phase 0 shell is the first place to establish the
pattern.

## Decision

### Internationalization

- All editor UI strings live in typed catalogs under
  `packages/editor/src/lib/i18n/`.
- `pt-BR` is the source catalog; `en` must satisfy the same key type.
- A test fails if keys differ, a message is empty or a locale map is incomplete.
- No user-facing string is hardcoded in a component or package.
- Locale detection uses the browser language list, with English as fallback.
- Plurals, dates and numbers use `Intl` where possible; a lightweight message
  helper handles interpolation.
- A pseudo-locale and translation workflow will be added before 1.0.
- Game runtime localization is a separate feature (Phase 4/8); it will reuse the
  same key/plural principles.

### Accessibility

- Semantic landmarks, headings in order and a skip link.
- Visible focus, keyboard access to every action and no keyboard traps.
- Contrast meets WCAG AA for text and UI; color is never the only signal.
- `prefers-reduced-motion` is respected.
- Layout works at 200% zoom and on small screens.
- Dialogs and panels manage focus and restore it on close.
- Editor actions have accessible names; canvas-only interactions get keyboard
  alternatives.
- Automated checks (axe or equivalent) and a manual screen-reader pass are
  required before 1.0.

## Consequences

- Every UI change adds catalog entries and a parity test run.
- Translations may lag; missing keys fail CI rather than silently falling back
  in production.
- Accessibility is part of review, not a late audit.
- Right-to-left support and full runtime localization remain future work.

## Alternatives considered

- **Hardcoded Portuguese strings:** fast, but makes English and contribution
  impossible to keep consistent.
- **A heavy i18n framework now:** unnecessary for two locales; typed catalogs and
  `Intl` cover Phase 0.
- **Accessibility after 1.0:** rejected; the editor's canvas-heavy UI is exactly
  where retrofitting is hardest.

# ADR-0007: License, contribution and third-party policy

- **Status:** Accepted
- **Date:** 2026-12-13
- **Deciders:** Faísca maintainers

## Context

Faísca is intended to be open source and adoptable without legal friction. It
also needs a sustainable contribution model and a clear policy for dependencies,
assets, fonts and platform SDKs.

## Decision

- Code and documentation are licensed under **MIT**.
- The Faísca name and logo are reserved; a trademark policy will be published
  before 1.0. The code license does not grant trademark rights.
- Contributions use the **Developer Certificate of Origin** (`git commit -s`).
  There is no CLA.
- Runtime dependencies must be MIT, Apache-2.0, BSD, ISC or Zlib.
- Build/test-only dependencies may use MPL-2.0 or BlueOak-1.0.0 when they are not
  redistributed; each exception is recorded in `THIRD_PARTY.md`.
- GPL, AGPL, SSPL and proprietary dependencies are not accepted without an
  explicit ADR and legal review.
- Assets and fonts require their own license/source record; a permissive code
  dependency does not make an asset safe.
- `THIRD_PARTY.md` is updated in the same pull request that adds a dependency.
- No signing key, store credential, token or AI API key is committed.

## Consequences

- MIT maximizes adoption and contribution, at the cost of not including an
  explicit patent grant.
- The DCO is lightweight but requires contributors to sign off commits.
- Dependency and asset review is part of the pull request checklist.
- The project can be forked; the trademark remains protected.

## Alternatives considered

- **Apache-2.0:** explicit patent grant and more notice obligations; kept as the
  alternative if patent risk becomes a priority.
- **MPL-2.0:** file-level copyleft; less attractive for an engine expecting
  commercial use and contributions.
- **CLA:** more control for a future foundation, but a barrier for contributors.
- **Proprietary or source-available:** conflicts with the open-source goal.

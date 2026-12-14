---
name: project-format
description: Use when changing project files, IDs, serialization or migrations.
---

# Project format

- A project is a directory of UTF-8 text files and assets, not a proprietary
  binary.
- One scene per file, one object definition per file, one logic program per owner
  per file.
- Format v3 embeds one `eventSheet` per scene. Limits: 200 variables, 1,000
  events, 200 blocks per condition/action list, 32 parameters per block, 2,000
  characters per text parameter. Sheet IDs derive from scene IDs during
  migration so v2→v3 is deterministic.
- IDs are UUIDv7 with a type prefix and are never reused. References use IDs, not
  array positions or file names. Event sheets use `evs_`, events `evt_`,
  variables `var_` and blocks `blk_`.
- JSON is canonical: two-space indentation, LF, final newline, sorted keys,
  explicit array order, finite numbers, no timestamps or absolute paths.
- Two saves of the same in-memory project must be byte-identical. Test the
  serializer round trip.
- Asset paths are relative POSIX paths with a SHA-256 hash in the manifest.
  Reject traversal, absolute paths and case-only collisions.
- `formatVersion` is an integer. Breaking changes require ordered migrations,
  fixtures, a backup and a dry-run.
- A project newer than the editor opens read-only with a clear message.
- Blocks are data; generated JavaScript is a build artifact. Script blocks are
  text and are never overwritten.
- Shared validation lives in one package used by editor, CLI, exporters and
  tests. Do not duplicate schema rules.
- Keep diffs small: stable IDs, sorted keys, explicit order, no timestamps.
- The editor should offer a "format project" command that rewrites canonically
  without changing semantics.
- Tests: fixtures per version, migration tests, fuzzed parser, large project,
  byte-identical round trip, Git merge by ID.
- Ask before breaking the format; never migrate silently.

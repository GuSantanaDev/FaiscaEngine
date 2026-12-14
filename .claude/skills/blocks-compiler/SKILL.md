---
name: blocks-compiler
description: Use when creating or changing blocks, event sheets, validation or the compiler.
---

# Blocks and compiler

- Pipeline: Blockly workspace JSON → own validated AST → JavaScript + source map.
- Project format v3 stores one event sheet per scene (`evs_` ID) with typed
  variables (`var_`), ordered events (`evt_`) and condition/action blocks
  (`blk_`). Object and variable parameters store IDs, never display names.
- `@faisca/project` validates the event-sheet envelope (IDs, limits, value
  kinds, unique names). `@faisca/blocks` validates block semantics (known type,
  role, parameter descriptors, ranges and references). `@faisca/blocks` must not
  import `@faisca/project`.
- The catalog currently has 25 blocks. Add labels and descriptions as message
  keys in both pt-BR and en catalogs; no UI string is stored in a project file.
- Triggers are conditions. An event without a condition runs every tick; empty
  condition/action lists and multiple triggers are editor warnings, not format
  errors.
- Every block has a stable ID, typed inputs/outputs, Portuguese and English
  text, help, an example and at least one test.
- Event order and instance selection are part of the language. Document them and
  test the semantics, including empty selections and multiple instances.
- Errors point to the block ID and source span, with a message that says what
  happened and how to fix it.
- Never concatenate user text into generated code. Use the serializer for
  literals and validate identifiers.
- Script blocks contain user code and are preserved verbatim. The block compiler
  never overwrites them.
- Generated code is static ESM. No `eval`, no `new Function`, no remote code in
  exported games.
- Generate the TypeScript view from the AST; do not maintain it with string
  replacements.
- Code generation is deterministic. The same AST produces the same output and
  source map.
- Tree shaking must remove unused blocks and runtime helpers. Measure the bundle
  impact of new helpers.
- A breaking block or project schema change requires a migration and fixtures.
- Tests: AST validation, golden code output, source-map mapping, error codes,
  event order, instance selection, migration fixtures.
- Fuzz the parser/validator with malformed block data.
- Keep `@faisca/blocks` pure: no DOM, no editor, no renderer.

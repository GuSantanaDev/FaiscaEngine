---
name: editor-ux
description: Use when creating screens, panels, shortcuts or editor workflows.
---

# Editor UX

- Every mutation is a command with undo and redo. UI code does not write state
  directly.
- Beginner first: sensible defaults, advanced options collapsed, contextual
  help, empty states and a visible next step.
- Works with mouse, keyboard and touch. Layout adapts to small screens and 200%
  zoom.
- Virtualize large lists and trees. Do not render thousands of DOM nodes.
- All UI strings live in typed catalogs with `pt-BR` and `en`; the parity test
  must pass. No hardcoded user-facing text.
- Accessibility is part of the definition of done: focus management, ARIA,
  contrast, reduced motion, screen-reader labels and keyboard alternatives for
  canvas interactions.
- Autosave and crash recovery are visible and trustworthy. Warn before leaving
  with unsaved changes.
- Use File System Access API where available, OPFS or an import/export fallback
  elsewhere. Never lose data silently.
- Preview is incremental: compile changed blocks off the main thread, swap in
  under 500 ms and preserve game state where safe.
- Heavy work (compilation, atlas packing, parsing) runs in a worker. No
  main-thread stalls during typing or dragging.
- Provide a command palette, global search and discoverable shortcuts.
- Error and empty states say what happened and the next action; never a blank
  panel.
- Editor-only dependencies never enter a game bundle.
- Test the keyboard flow and screen-reader labels for new panels.

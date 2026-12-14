# @faisca/input

Keyboard, mouse, touch and gamepad input with remapping.

**Phase:** 1.
**Status:** keyboard implemented; other devices planned.

- `InputMap`: physical key codes bound to named actions, capped at 31 actions.
- `InputState` / `InputFrame`: held and pressed snapshots consumed by fixed
  steps.
- `attachKeyboard`: DOM adapter with optional `preventDefault`; the editor demo
  uses it for camera movement.

Mouse, touch, gamepad and rebinding UI are not implemented yet.

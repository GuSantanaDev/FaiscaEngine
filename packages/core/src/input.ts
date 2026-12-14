/**
 * Input data consumed by simulation systems.
 *
 * Actions are packed into bit masks so a frame can be recorded, replayed and
 * compared without allocating strings or sets per tick.
 */
export interface InputFrame {
  /** Actions held down during this tick. */
  readonly held: number;
  /** Actions that transitioned to down since the previous tick. */
  readonly pressed: number;
}

export const EMPTY_INPUT_FRAME: InputFrame = Object.freeze({ held: 0, pressed: 0 });

export function isHeld(frame: InputFrame, actionBit: number): boolean {
  return (frame.held & actionBit) !== 0;
}

export function wasPressed(frame: InputFrame, actionBit: number): boolean {
  return (frame.pressed & actionBit) !== 0;
}

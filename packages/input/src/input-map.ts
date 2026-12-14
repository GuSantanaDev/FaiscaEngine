export class InputMapError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'InputMapError';
  }
}

const MAX_ACTIONS = 31;

/**
 * Maps physical key codes to named actions.
 *
 * Use `KeyboardEvent.code` values such as `KeyW`, `ArrowLeft` or `Space`.
 * Several keys can share one action; one key cannot map to two actions.
 */
export class InputMap {
  private readonly actions = new Map<string, number>();
  private readonly keys = new Map<string, string>();
  private nextBit = 0;

  bind(key: string, action: string): this {
    if (key.trim() === '' || action.trim() === '') {
      throw new InputMapError('E_BINDING_EMPTY', 'Key and action must not be empty.');
    }

    if (this.keys.has(key)) {
      throw new InputMapError('E_KEY_ALREADY_BOUND', `Key "${key}" is already bound.`);
    }

    let bit = this.actions.get(action);

    if (bit === undefined) {
      if (this.nextBit >= MAX_ACTIONS) {
        throw new InputMapError(
          'E_ACTION_LIMIT',
          `InputMap supports at most ${MAX_ACTIONS} actions.`,
        );
      }

      bit = 1 << this.nextBit;
      this.nextBit += 1;
      this.actions.set(action, bit);
    }

    this.keys.set(key, action);
    return this;
  }

  actionBit(action: string): number {
    const bit = this.actions.get(action);

    if (bit === undefined) {
      throw new InputMapError('E_ACTION_UNKNOWN', `Action "${action}" is not bound.`);
    }

    return bit;
  }

  actionFor(key: string): string | undefined {
    return this.keys.get(key);
  }

  get actionCount(): number {
    return this.actions.size;
  }

  get bindingCount(): number {
    return this.keys.size;
  }
}

declare const entityBrand: unique symbol;

/**
 * Stable entity identifier. IDs are never reused, even after destruction.
 */
export type Entity = number & { readonly [entityBrand]: 'Entity' };

/** Allocates monotonic entity identifiers. */
export class EntityAllocator {
  private nextId: number;

  constructor(start = 1) {
    if (!Number.isSafeInteger(start) || start < 1) {
      throw new RangeError('Entity start must be a positive safe integer.');
    }

    this.nextId = start;
  }

  create(): Entity {
    if (this.nextId > Number.MAX_SAFE_INTEGER) {
      throw new RangeError('Entity identifier space exhausted.');
    }

    const entity = this.nextId as Entity;
    this.nextId += 1;
    return entity;
  }

  get next(): number {
    return this.nextId;
  }
}

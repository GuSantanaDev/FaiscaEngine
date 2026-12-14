import type { Entity } from './entity';

/** A typed component key. Create one per component and reuse it. */
export interface ComponentType<T> {
  readonly name: string;
  readonly key: symbol;
  /** Storage strategy selected by the definition helper. */
  readonly kind: 'object' | 'numeric';
  /** Phantom type used only by TypeScript. */
  readonly __type?: T;
}

/** Common surface of object and typed-array component stores. */
export interface ComponentStoreLike<T> {
  readonly size: number;
  set(entity: Entity, value: T): void;
  get(entity: Entity): T | undefined;
  has(entity: Entity): boolean;
  delete(entity: Entity): boolean;
  clear(): void;
}

export function defineComponent<T>(name: string): ComponentType<T> {
  if (name.trim() === '') {
    throw new Error('Component name must not be empty.');
  }

  return Object.freeze({ name, key: Symbol(name), kind: 'object' as const });
}

/**
 * Dense component storage with swap-remove deletion.
 *
 * The entity and value arrays stay contiguous for iteration. The map provides
 * O(1) lookup by stable entity ID.
 */
export class ComponentStore<T> implements ComponentStoreLike<T> {
  private readonly indices = new Map<Entity, number>();
  private readonly denseEntities: Entity[] = [];
  private readonly denseValues: T[] = [];

  set(entity: Entity, value: T): void {
    const index = this.indices.get(entity);

    if (index !== undefined) {
      this.denseValues[index] = value;
      return;
    }

    this.indices.set(entity, this.denseEntities.length);
    this.denseEntities.push(entity);
    this.denseValues.push(value);
  }

  get(entity: Entity): T | undefined {
    const index = this.indices.get(entity);
    return index === undefined ? undefined : this.denseValues[index];
  }

  has(entity: Entity): boolean {
    return this.indices.has(entity);
  }

  delete(entity: Entity): boolean {
    const index = this.indices.get(entity);

    if (index === undefined) {
      return false;
    }

    const lastIndex = this.denseEntities.length - 1;

    if (index !== lastIndex) {
      const lastEntity = this.denseEntities[lastIndex]!;
      const lastValue = this.denseValues[lastIndex]!;

      this.denseEntities[index] = lastEntity;
      this.denseValues[index] = lastValue;
      this.indices.set(lastEntity, index);
    }

    this.denseEntities.pop();
    this.denseValues.pop();
    this.indices.delete(entity);
    return true;
  }

  clear(): void {
    this.indices.clear();
    this.denseEntities.length = 0;
    this.denseValues.length = 0;
  }

  get size(): number {
    return this.denseEntities.length;
  }

  entities(): readonly Entity[] {
    return this.denseEntities;
  }

  values(): readonly T[] {
    return this.denseValues;
  }

  forEach(callback: (value: T, entity: Entity) => void): void {
    for (let index = 0; index < this.denseValues.length; index += 1) {
      callback(this.denseValues[index]!, this.denseEntities[index]!);
    }
  }
}

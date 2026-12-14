import { defineComponent, type ComponentStoreLike, type ComponentType } from './component';
import type { Entity } from './entity';

export type NumericFieldType = 'f32' | 'i32' | 'u32';

export type NumericColumn = Float32Array | Int32Array | Uint32Array;

/**
 * Component definition backed by structure-of-arrays typed columns.
 *
 * Numeric components are intended for hot data such as transforms and
 * velocities. Read and write a column once per system, then iterate by index.
 */
export interface NumericComponentType<T extends Record<keyof T, number>> extends ComponentType<T> {
  readonly kind: 'numeric';
  readonly fields: Readonly<Record<keyof T & string, NumericFieldType>>;
}

export function defineNumericComponent<T extends Record<keyof T, number>>(
  name: string,
  fields: { readonly [K in keyof T & string]: NumericFieldType },
): NumericComponentType<T> {
  if (Object.keys(fields).length === 0) {
    throw new Error('Numeric components need at least one field.');
  }

  const base = defineComponent<T>(name);

  return Object.freeze({
    ...base,
    kind: 'numeric' as const,
    fields: Object.freeze({ ...fields }),
  });
}

export function isNumericComponent<T extends Record<keyof T, number>>(
  type: ComponentType<T>,
): type is NumericComponentType<T> {
  return type.kind === 'numeric';
}

const INITIAL_CAPACITY = 16;
const MAX_CAPACITY = 0x7fffffff;

function createColumn(type: NumericFieldType, capacity: number): NumericColumn {
  switch (type) {
    case 'f32':
      return new Float32Array(capacity);
    case 'i32':
      return new Int32Array(capacity);
    case 'u32':
      return new Uint32Array(capacity);
  }
}

/**
 * Structure-of-arrays store for numeric components.
 *
 * Entity IDs and every field live in typed arrays. Deletion uses swap-remove
 * and moves the last row into the removed slot, keeping all columns aligned.
 * `get` allocates an object for convenience; hot paths use `column`, `size`,
 * `entityAt` and `indexOf` instead.
 */
export class NumericComponentStore<
  T extends Record<keyof T, number>,
> implements ComponentStoreLike<T> {
  readonly type: NumericComponentType<T>;

  private readonly indices = new Map<Entity, number>();
  private readonly fieldNames: (keyof T & string)[];
  private readonly fieldTypes: NumericFieldType[];
  private readonly fieldPositions = new Map<string, number>();
  private entities: Float64Array;
  private columns: NumericColumn[];
  private capacity: number;
  private denseCount = 0;

  constructor(type: NumericComponentType<T>, initialCapacity = INITIAL_CAPACITY) {
    if (!Number.isInteger(initialCapacity) || initialCapacity < 1) {
      throw new RangeError('Numeric component capacity must be a positive integer.');
    }

    this.type = type;
    this.capacity = Math.min(initialCapacity, MAX_CAPACITY);
    this.fieldNames = Object.keys(type.fields) as (keyof T & string)[];

    if (this.fieldNames.length === 0) {
      throw new Error('Numeric components need at least one field.');
    }

    this.fieldTypes = this.fieldNames.map((name) => type.fields[name]);
    this.columns = this.fieldTypes.map((fieldType) => createColumn(fieldType, this.capacity));
    this.entities = new Float64Array(this.capacity);

    this.fieldNames.forEach((name, index) => {
      this.fieldPositions.set(name, index);
    });
  }

  get size(): number {
    return this.denseCount;
  }

  get numberOfFields(): number {
    return this.fieldNames.length;
  }

  set(entity: Entity, value: T): void {
    const existing = this.indices.get(entity);

    if (existing !== undefined) {
      this.write(existing, value);
      return;
    }

    const index = this.denseCount;
    this.ensureCapacity(index + 1);
    this.entities[index] = entity;
    this.indices.set(entity, index);
    this.denseCount += 1;
    this.write(index, value);
  }

  /** Allocates a snapshot object. Prefer `column` in per-frame systems. */
  get(entity: Entity): T | undefined {
    const index = this.indices.get(entity);
    return index === undefined ? undefined : this.read(index);
  }

  has(entity: Entity): boolean {
    return this.indices.has(entity);
  }

  delete(entity: Entity): boolean {
    const index = this.indices.get(entity);

    if (index === undefined) {
      return false;
    }

    const lastIndex = this.denseCount - 1;

    if (index !== lastIndex) {
      const movedEntity = this.entities[lastIndex] as Entity;
      this.entities[index] = movedEntity;
      this.indices.set(movedEntity, index);

      for (const column of this.columns) {
        column[index] = column[lastIndex] ?? 0;
      }
    }

    for (const column of this.columns) {
      column[lastIndex] = 0;
    }

    this.entities[lastIndex] = 0;
    this.indices.delete(entity);
    this.denseCount -= 1;
    return true;
  }

  clear(): void {
    this.indices.clear();
    this.entities.fill(0);

    for (const column of this.columns) {
      column.fill(0);
    }

    this.denseCount = 0;
  }

  /** Returns a field column. Cache the reference outside the entity loop. */
  column<K extends keyof T & string>(name: K): NumericColumn {
    const position = this.fieldPositions.get(name);

    if (position === undefined) {
      throw new Error(`Component "${this.type.name}" has no field "${name}".`);
    }

    return this.columns[position] as NumericColumn;
  }

  /** Dense row index, or -1 when the entity has no value in this store. */
  indexOf(entity: Entity): number {
    return this.indices.get(entity) ?? -1;
  }

  entityAt(index: number): Entity {
    if (!Number.isInteger(index) || index < 0 || index >= this.denseCount) {
      throw new RangeError(`Numeric component row ${index} is out of range.`);
    }

    return this.entities[index] as Entity;
  }

  private read(index: number): T {
    const value: Record<string, number> = {};

    for (let field = 0; field < this.columns.length; field += 1) {
      value[this.fieldNames[field]!] = this.columns[field]![index]!;
    }

    return value as T;
  }

  private write(index: number, value: T): void {
    for (let field = 0; field < this.columns.length; field += 1) {
      this.columns[field]![index] = value[this.fieldNames[field]!];
    }
  }

  private ensureCapacity(required: number): void {
    if (required <= this.capacity) {
      return;
    }

    let next = this.capacity;

    while (next < required) {
      next *= 2;

      if (next >= MAX_CAPACITY) {
        next = MAX_CAPACITY;
        break;
      }
    }

    if (required > MAX_CAPACITY) {
      throw new RangeError('Numeric component capacity exhausted.');
    }

    const entities = new Float64Array(next);
    entities.set(this.entities);
    this.entities = entities;

    this.columns = this.columns.map((column, field) => {
      const grown = createColumn(this.fieldTypes[field]!, next);
      grown.set(column);
      return grown;
    });

    this.capacity = next;
  }
}

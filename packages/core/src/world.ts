import { ComponentStore, type ComponentStoreLike, type ComponentType } from './component';
import { EntityAllocator, type Entity } from './entity';
import { EMPTY_INPUT_FRAME, type InputFrame } from './input';
import {
  isNumericComponent,
  NumericComponentStore,
  type NumericComponentType,
} from './numeric-store';

export class WorldError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'WorldError';
  }
}

export interface SystemContext {
  readonly world: World;
  /** Simulation tick, starting at 1 for the first step. */
  readonly tick: number;
  /** Fixed simulation step in seconds. Systems must not use wall-clock deltas. */
  readonly stepSeconds: number;
  readonly input: InputFrame;
}

export type System = (context: SystemContext) => void;

interface RegisteredSystem {
  readonly name: string;
  readonly run: System;
}

/**
 * Deterministic entity/component world.
 *
 * Creating and destroying entities is queued and applied after all systems run.
 * Iteration order follows entity creation order. Entity IDs are never reused.
 */
export class World {
  private readonly entityIds = new EntityAllocator();
  private readonly alive = new Set<Entity>();
  private readonly pendingSpawns: Entity[] = [];
  private readonly pendingSpawnSet = new Set<Entity>();
  private readonly pendingDestroySet = new Set<Entity>();
  private readonly stores = new Map<symbol, ComponentStoreLike<unknown>>();
  private readonly systems: RegisteredSystem[] = [];
  private currentTick = 0;

  get tick(): number {
    return this.currentTick;
  }

  get entityCount(): number {
    return this.alive.size;
  }

  get systemCount(): number {
    return this.systems.length;
  }

  /** Creates an entity. It becomes visible to queries after the next flush. */
  createEntity(): Entity {
    const entity = this.entityIds.create();
    this.pendingSpawns.push(entity);
    this.pendingSpawnSet.add(entity);
    return entity;
  }

  /** True for active entities and entities waiting for the end-of-step flush. */
  isAlive(entity: Entity): boolean {
    return this.alive.has(entity) || this.pendingSpawnSet.has(entity);
  }

  /** Active entities in creation order. New entities appear after the step. */
  activeEntities(): Iterable<Entity> {
    return this.alive;
  }

  addComponent<T>(entity: Entity, type: ComponentType<T>, value: T): T {
    this.assertAlive(entity);
    this.store(type).set(entity, value);
    return value;
  }

  getComponent<T>(entity: Entity, type: ComponentType<T>): T | undefined {
    return this.store(type).get(entity);
  }

  hasComponent<T>(entity: Entity, type: ComponentType<T>): boolean {
    return this.store(type).has(entity);
  }

  removeComponent<T>(entity: Entity, type: ComponentType<T>): boolean {
    return this.store(type).delete(entity);
  }

  /**
   * Returns the typed-array store for a numeric component.
   *
   * Hot systems read and write columns through this store to avoid per-entity
   * object allocation and map lookups per field.
   */
  numericStore<T extends Record<keyof T, number>>(
    type: NumericComponentType<T>,
  ): NumericComponentStore<T> {
    const store = this.store(type);

    if (!(store instanceof NumericComponentStore)) {
      throw new WorldError(
        'E_COMPONENT_KIND',
        `Component "${type.name}" is not backed by numeric columns.`,
      );
    }

    return store as NumericComponentStore<T>;
  }

  /** Queues destruction. Components remain readable until the end of the step. */
  destroyEntity(entity: Entity): void {
    this.assertAlive(entity);

    if (this.pendingSpawnSet.has(entity)) {
      this.pendingSpawnSet.delete(entity);
      const index = this.pendingSpawns.indexOf(entity);

      if (index >= 0) {
        this.pendingSpawns.splice(index, 1);
      }

      this.removeAllComponents(entity);
      return;
    }

    this.pendingDestroySet.add(entity);
  }

  addSystem(name: string, run: System): this {
    if (name.trim() === '') {
      throw new WorldError('E_SYSTEM_NAME', 'System name must not be empty.');
    }

    if (this.systems.some((system) => system.name === name)) {
      throw new WorldError('E_SYSTEM_DUPLICATE', `System "${name}" is already registered.`);
    }

    this.systems.push({ name, run });
    return this;
  }

  /** Runs systems in registration order, then applies structural changes. */
  step(input: InputFrame = EMPTY_INPUT_FRAME, stepSeconds = 1 / 60): void {
    if (!Number.isFinite(stepSeconds) || stepSeconds <= 0) {
      throw new WorldError('E_STEP_SECONDS', 'stepSeconds must be a positive finite number.');
    }

    this.currentTick += 1;
    const context = { world: this, tick: this.currentTick, stepSeconds, input };

    for (const system of this.systems) {
      system.run(context);
    }

    this.flushStructuralChanges();
  }

  private flushStructuralChanges(): void {
    for (const entity of this.pendingDestroySet) {
      if (this.alive.delete(entity)) {
        this.removeAllComponents(entity);
      }
    }

    this.pendingDestroySet.clear();

    for (const entity of this.pendingSpawns) {
      if (this.pendingSpawnSet.delete(entity)) {
        this.alive.add(entity);
      }
    }

    this.pendingSpawns.length = 0;
  }

  private removeAllComponents(entity: Entity): void {
    for (const store of this.stores.values()) {
      store.delete(entity);
    }
  }

  private store<T>(type: ComponentType<T>): ComponentStoreLike<T> {
    const existing = this.stores.get(type.key);

    if (existing) {
      return existing as ComponentStoreLike<T>;
    }

    let store: ComponentStoreLike<T>;

    if (isNumericComponent(type as unknown as ComponentType<Record<string, number>>)) {
      const numeric = new NumericComponentStore(
        type as unknown as NumericComponentType<Record<string, number>>,
      );
      store = numeric as unknown as ComponentStoreLike<T>;
    } else {
      store = new ComponentStore<T>();
    }

    this.stores.set(type.key, store as ComponentStoreLike<unknown>);
    return store;
  }

  private assertAlive(entity: Entity): void {
    if (!this.isAlive(entity)) {
      throw new WorldError('E_ENTITY_NOT_ALIVE', `Entity ${entity} is not alive.`);
    }

    if (this.pendingDestroySet.has(entity)) {
      throw new WorldError(
        'E_ENTITY_DESTROYED',
        `Entity ${entity} was already destroyed this step.`,
      );
    }
  }
}

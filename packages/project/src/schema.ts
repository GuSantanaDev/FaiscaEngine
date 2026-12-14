import { createId, isId, type IdPrefix } from './ids';
import {
  createPropertyMap,
  isObjectKind,
  LAYER_PROPERTY_DESCRIPTORS,
  OBJECT_KIND_INFO,
  OBJECT_PROPERTY_DESCRIPTORS,
  SCENE_PROPERTY_DESCRIPTORS,
  validatePropertyMap,
  type ObjectKind,
  type PropertyMap,
} from './properties';

export const PROJECT_FORMAT_VERSION = 3;
export const MIN_RESOLUTION = 16;
export const MAX_RESOLUTION = 16_384;
export const MAX_EVENT_SHEET_VARIABLES = 200;
export const MAX_EVENT_SHEET_EVENTS = 1000;
export const MAX_EVENT_BLOCKS = 200;

export type ProjectLocale = 'pt-BR' | 'en';

export interface ProjectSettings {
  resolution: [number, number];
  pixelArt: boolean;
  defaultLocale: ProjectLocale;
  background: string;
}

export interface ProjectFile {
  id: string;
  name: string;
  engine: { version: string };
  settings: ProjectSettings;
  scenes: string[];
  objects: string[];
}

export type EventValue = string | number | boolean;
export type EventVariableType = 'number' | 'text' | 'boolean';

export interface EventVariableRecord {
  id: string;
  name: string;
  type: EventVariableType;
  initial: EventValue;
}

export interface EventBlockRecord {
  id: string;
  type: string;
  params: Record<string, EventValue>;
}

export interface EventRecord {
  id: string;
  enabled: boolean;
  comment: string;
  conditions: EventBlockRecord[];
  actions: EventBlockRecord[];
}

export interface EventSheetRecord {
  id: string;
  name: string;
  variables: EventVariableRecord[];
  events: EventRecord[];
}

export interface Layer {
  id: string;
  name: string;
  visible: boolean;
  locked: boolean;
  z: number;
  properties: PropertyMap;
}

export interface InstanceOverrides {
  width?: number;
  height?: number;
  color?: string;
  opacity?: number;
}

export interface Instance {
  id: string;
  objectId: string;
  name: string;
  layerId: string;
  x: number;
  y: number;
  z: number;
  visible: boolean;
  overrides?: InstanceOverrides;
}

export interface SceneFile {
  id: string;
  name: string;
  layers: Layer[];
  instances: Instance[];
  properties: PropertyMap;
  eventSheet: EventSheetRecord;
}

export interface ObjectDefinition {
  id: string;
  name: string;
  kind: ObjectKind;
  width: number;
  height: number;
  color: string;
  opacity: number;
  properties: PropertyMap;
}

export interface ProjectDocument {
  formatVersion: typeof PROJECT_FORMAT_VERSION;
  project: ProjectFile;
  scenes: Record<string, SceneFile>;
  objects: Record<string, ObjectDefinition>;
}

export interface CreateProjectOptions {
  readonly name?: string;
  readonly engineVersion?: string;
  readonly resolution?: readonly [number, number];
  readonly locale?: ProjectLocale;
  readonly sceneName?: string;
  readonly layerName?: string;
  readonly objectName?: string;
  readonly idFactory?: (prefix: IdPrefix) => string;
}

export class ProjectError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ProjectError';
  }
}

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isPositiveNumber(value: unknown): value is number {
  return isFiniteNumber(value) && value > 0;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isColor(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
}

function isLocale(value: unknown): value is ProjectLocale {
  return value === 'pt-BR' || value === 'en';
}

function validateEventValue(value: unknown): boolean {
  if (typeof value === 'number') {
    return Number.isFinite(value);
  }

  if (typeof value === 'string') {
    return value.length <= 2000;
  }

  return typeof value === 'boolean';
}

function validateEventSheetValue(sheet: unknown, path: string, issues: string[]): void {
  const check = (condition: boolean, issuePath: string, message: string): void => {
    if (!condition) {
      issues.push(`${issuePath}: ${message}`);
    }
  };

  if (!isRecord(sheet)) {
    issues.push(`${path}: must be an object`);
    return;
  }

  check(
    typeof sheet.id === 'string' && isId(sheet.id, 'evs'),
    `${path}.id`,
    'must be an evs_ UUIDv7',
  );
  check(isNonEmptyString(sheet.name), `${path}.name`, 'must be a non-empty string');
  check(
    typeof sheet.name === 'string' && sheet.name.length <= 80,
    `${path}.name`,
    'must have at most 80 characters',
  );

  const variables = Array.isArray(sheet.variables) ? sheet.variables : [];
  const events = Array.isArray(sheet.events) ? sheet.events : [];

  check(Array.isArray(sheet.variables), `${path}.variables`, 'must be an array');
  check(Array.isArray(sheet.events), `${path}.events`, 'must be an array');
  check(
    variables.length <= MAX_EVENT_SHEET_VARIABLES,
    `${path}.variables`,
    `must have at most ${MAX_EVENT_SHEET_VARIABLES} entries`,
  );
  check(
    events.length <= MAX_EVENT_SHEET_EVENTS,
    `${path}.events`,
    `must have at most ${MAX_EVENT_SHEET_EVENTS} entries`,
  );

  const variableIds = new Set<string>();
  const variableNames = new Set<string>();

  for (const [index, variable] of variables.entries()) {
    const variablePath = `${path}.variables[${index}]`;

    if (!isRecord(variable)) {
      issues.push(`${variablePath}: must be an object`);
      continue;
    }

    check(
      typeof variable.id === 'string' && isId(variable.id, 'var'),
      `${variablePath}.id`,
      'must be a var_ UUIDv7',
    );
    check(isNonEmptyString(variable.name), `${variablePath}.name`, 'must be a non-empty string');
    check(
      typeof variable.name === 'string' && variable.name.length <= 64,
      `${variablePath}.name`,
      'must have at most 64 characters',
    );

    if (typeof variable.id === 'string') {
      check(!variableIds.has(variable.id), `${variablePath}.id`, 'must be unique');
      variableIds.add(variable.id);
    }

    if (typeof variable.name === 'string') {
      const normalized = variable.name.trim().toLocaleLowerCase();
      check(!variableNames.has(normalized), `${variablePath}.name`, 'must be unique');
      variableNames.add(normalized);
    }

    check(
      variable.type === 'number' || variable.type === 'text' || variable.type === 'boolean',
      `${variablePath}.type`,
      'must be number, text or boolean',
    );

    check(
      validateEventValue(variable.initial),
      `${variablePath}.initial`,
      'must be a finite value',
    );

    if (variable.type === 'number') {
      check(
        typeof variable.initial === 'number' && Number.isFinite(variable.initial),
        `${variablePath}.initial`,
        'must be a finite number',
      );
    } else if (variable.type === 'text') {
      check(typeof variable.initial === 'string', `${variablePath}.initial`, 'must be text');
    } else if (variable.type === 'boolean') {
      check(typeof variable.initial === 'boolean', `${variablePath}.initial`, 'must be a boolean');
    }
  }

  const eventIds = new Set<string>();
  const blockIds = new Set<string>();

  for (const [index, event] of events.entries()) {
    const eventPath = `${path}.events[${index}]`;

    if (!isRecord(event)) {
      issues.push(`${eventPath}: must be an object`);
      continue;
    }

    check(
      typeof event.id === 'string' && isId(event.id, 'evt'),
      `${eventPath}.id`,
      'must be an evt_ UUIDv7',
    );

    if (typeof event.id === 'string') {
      check(!eventIds.has(event.id), `${eventPath}.id`, 'must be unique');
      eventIds.add(event.id);
    }

    check(typeof event.enabled === 'boolean', `${eventPath}.enabled`, 'must be a boolean');
    check(
      typeof event.comment === 'string' && event.comment.length <= 500,
      `${eventPath}.comment`,
      'must be text of at most 500 characters',
    );

    for (const listName of ['conditions', 'actions'] as const) {
      const list = Array.isArray(event[listName]) ? event[listName] : [];
      check(Array.isArray(event[listName]), `${eventPath}.${listName}`, 'must be an array');
      check(
        list.length <= MAX_EVENT_BLOCKS,
        `${eventPath}.${listName}`,
        `must have at most ${MAX_EVENT_BLOCKS} entries`,
      );

      for (const [blockIndex, block] of list.entries()) {
        const blockPath = `${eventPath}.${listName}[${blockIndex}]`;

        if (!isRecord(block)) {
          issues.push(`${blockPath}: must be an object`);
          continue;
        }

        check(
          typeof block.id === 'string' && isId(block.id, 'blk'),
          `${blockPath}.id`,
          'must be a blk_ UUIDv7',
        );

        if (typeof block.id === 'string') {
          check(!blockIds.has(block.id), `${blockPath}.id`, 'must be unique');
          blockIds.add(block.id);
        }

        check(isNonEmptyString(block.type), `${blockPath}.type`, 'must be a non-empty string');
        check(
          typeof block.type === 'string' && block.type.length <= 120,
          `${blockPath}.type`,
          'must have at most 120 characters',
        );

        if (!isRecord(block.params)) {
          issues.push(`${blockPath}.params: must be an object`);
          continue;
        }

        const entries = Object.entries(block.params);
        check(entries.length <= 32, `${blockPath}.params`, 'must have at most 32 entries');

        for (const [key, paramValue] of entries) {
          check(
            key.length > 0 && key.length <= 64,
            `${blockPath}.params`,
            'keys must be 1..64 chars',
          );
          check(
            validateEventValue(paramValue),
            `${blockPath}.params.${key}`,
            'must be a finite string, number or boolean',
          );
        }
      }
    }
  }
}

/**
 * Returns human-readable validation issues. An empty array means valid.
 *
 * The input is `unknown` on purpose: files are untrusted and must be checked
 * before any code treats them as a project.
 */
export function validateProject(value: unknown): string[] {
  const issues: string[] = [];
  const check = (condition: boolean, path: string, message: string): void => {
    if (!condition) {
      issues.push(`${path}: ${message}`);
    }
  };

  if (!isRecord(value)) {
    return ['$: project must be an object'];
  }

  const project = value.project;
  const scenes = value.scenes;
  const objects = value.objects;

  check(
    value.formatVersion === PROJECT_FORMAT_VERSION,
    'formatVersion',
    `must be ${PROJECT_FORMAT_VERSION}`,
  );

  if (!isRecord(project)) {
    issues.push('project: must be an object');
  }

  if (!isRecord(scenes)) {
    issues.push('scenes: must be an object keyed by scene ID');
  }

  if (!isRecord(objects)) {
    issues.push('objects: must be an object keyed by object ID');
  }

  if (!isRecord(project)) {
    return issues;
  }

  check(
    typeof project.id === 'string' && isId(project.id, 'prj'),
    'project.id',
    'must be a prj_ UUIDv7',
  );
  check(isNonEmptyString(project.name), 'project.name', 'must be a non-empty string');

  if (!isRecord(project.engine)) {
    issues.push('project.engine: must be an object');
  } else {
    check(
      isNonEmptyString(project.engine.version),
      'project.engine.version',
      'must be a non-empty string',
    );
  }

  if (!isRecord(project.settings)) {
    issues.push('project.settings: must be an object');
  } else {
    const settings = project.settings;
    const resolution = settings.resolution;

    if (!Array.isArray(resolution) || resolution.length !== 2) {
      issues.push('project.settings.resolution: must contain width and height');
    } else {
      for (const [index, side] of resolution.entries()) {
        check(
          Number.isInteger(side) &&
            (side as number) >= MIN_RESOLUTION &&
            (side as number) <= MAX_RESOLUTION,
          `project.settings.resolution[${index}]`,
          `must be an integer between ${MIN_RESOLUTION} and ${MAX_RESOLUTION}`,
        );
      }
    }

    check(typeof settings.pixelArt === 'boolean', 'project.settings.pixelArt', 'must be a boolean');
    check(
      isLocale(settings.defaultLocale),
      'project.settings.defaultLocale',
      'must be pt-BR or en',
    );
    check(isColor(settings.background), 'project.settings.background', 'must be #rrggbb');
  }

  const declaredScenes = Array.isArray(project.scenes) ? project.scenes : [];
  const declaredObjects = Array.isArray(project.objects) ? project.objects : [];

  check(Array.isArray(project.scenes), 'project.scenes', 'must be an array');
  check(Array.isArray(project.objects), 'project.objects', 'must be an array');
  check(declaredScenes.length > 0, 'project.scenes', 'must contain at least one scene');
  check(
    declaredObjects.length > 0,
    'project.objects',
    'must contain at least one object definition',
  );

  const sceneIds = new Set<string>();
  const objectIds = new Set<string>();

  for (const [index, id] of declaredScenes.entries()) {
    if (typeof id !== 'string' || !isId(id, 'scn')) {
      issues.push(`project.scenes[${index}]: must be a scn_ UUIDv7`);
    } else if (sceneIds.has(id)) {
      issues.push(`project.scenes[${index}]: duplicate scene ID`);
    } else {
      sceneIds.add(id);
    }
  }

  for (const [index, id] of declaredObjects.entries()) {
    if (typeof id !== 'string' || !isId(id, 'obj')) {
      issues.push(`project.objects[${index}]: must be an obj_ UUIDv7`);
    } else if (objectIds.has(id)) {
      issues.push(`project.objects[${index}]: duplicate object ID`);
    } else {
      objectIds.add(id);
    }
  }

  if (isRecord(objects)) {
    for (const [key, object] of Object.entries(objects)) {
      const path = `objects.${key}`;

      check(isId(key, 'obj'), path, 'key must be an obj_ UUIDv7');
      check(objectIds.has(key), path, 'must be listed in project.objects');

      if (!isRecord(object)) {
        issues.push(`${path}: must be an object`);
        continue;
      }

      check(object.id === key, `${path}.id`, 'must match the record key');
      check(isNonEmptyString(object.name), `${path}.name`, 'must be a non-empty string');
      check(isObjectKind(object.kind), `${path}.kind`, 'must be a known object kind');
      check(isPositiveNumber(object.width), `${path}.width`, 'must be positive');
      check(isPositiveNumber(object.height), `${path}.height`, 'must be positive');
      check(isColor(object.color), `${path}.color`, 'must be #rrggbb');

      if (isFiniteNumber(object.opacity)) {
        check(
          object.opacity >= 0 && object.opacity <= 1,
          `${path}.opacity`,
          'must be between 0 and 1',
        );
      } else {
        issues.push(`${path}.opacity: must be a finite number between 0 and 1`);
      }

      if (isObjectKind(object.kind)) {
        validatePropertyMap(
          object.properties,
          OBJECT_PROPERTY_DESCRIPTORS[object.kind],
          `${path}.properties`,
          issues,
        );
      }
    }

    for (const id of declaredObjects) {
      if (typeof id === 'string' && !(id in objects)) {
        issues.push(`objects.${id}: declared object is missing`);
      }
    }
  }

  if (isRecord(scenes)) {
    const layerIds = new Set<string>();
    const instanceIds = new Set<string>();
    const eventSheetIds = new Set<string>();

    for (const [key, scene] of Object.entries(scenes)) {
      const path = `scenes.${key}`;

      check(isId(key, 'scn'), path, 'key must be a scn_ UUIDv7');
      check(sceneIds.has(key), path, 'must be listed in project.scenes');

      if (!isRecord(scene)) {
        issues.push(`${path}: must be an object`);
        continue;
      }

      check(scene.id === key, `${path}.id`, 'must match the record key');
      check(isNonEmptyString(scene.name), `${path}.name`, 'must be a non-empty string');
      validatePropertyMap(
        scene.properties,
        SCENE_PROPERTY_DESCRIPTORS,
        `${path}.properties`,
        issues,
      );
      validateEventSheetValue(scene.eventSheet, `${path}.eventSheet`, issues);

      if (isRecord(scene.eventSheet) && typeof scene.eventSheet.id === 'string') {
        const sheetId = scene.eventSheet.id;

        if (isId(sheetId, 'evs')) {
          if (eventSheetIds.has(sheetId)) {
            issues.push(`${path}.eventSheet.id: duplicate event sheet ID`);
          } else {
            eventSheetIds.add(sheetId);
          }
        }
      }

      const layers = Array.isArray(scene.layers) ? scene.layers : [];
      check(Array.isArray(scene.layers), `${path}.layers`, 'must be an array');
      check(layers.length > 0, `${path}.layers`, 'must contain at least one layer');

      const layerIdsInScene = new Set<string>();

      for (const [index, layer] of layers.entries()) {
        const layerPath = `${path}.layers[${index}]`;

        if (!isRecord(layer)) {
          issues.push(`${layerPath}: must be an object`);
          continue;
        }

        if (typeof layer.id !== 'string' || !isId(layer.id, 'lay')) {
          issues.push(`${layerPath}.id: must be a lay_ UUIDv7`);
        } else if (layerIds.has(layer.id)) {
          issues.push(`${layerPath}.id: duplicate layer ID`);
        } else {
          layerIds.add(layer.id);
          layerIdsInScene.add(layer.id);
        }

        check(isNonEmptyString(layer.name), `${layerPath}.name`, 'must be a non-empty string');
        check(typeof layer.visible === 'boolean', `${layerPath}.visible`, 'must be a boolean');
        check(typeof layer.locked === 'boolean', `${layerPath}.locked`, 'must be a boolean');
        check(isFiniteNumber(layer.z), `${layerPath}.z`, 'must be a finite number');
        validatePropertyMap(
          layer.properties,
          LAYER_PROPERTY_DESCRIPTORS,
          `${layerPath}.properties`,
          issues,
        );
      }

      const instances = Array.isArray(scene.instances) ? scene.instances : [];
      check(Array.isArray(scene.instances), `${path}.instances`, 'must be an array');

      for (const [index, instance] of instances.entries()) {
        const instancePath = `${path}.instances[${index}]`;

        if (!isRecord(instance)) {
          issues.push(`${instancePath}: must be an object`);
          continue;
        }

        if (typeof instance.id !== 'string' || !isId(instance.id, 'ins')) {
          issues.push(`${instancePath}.id: must be an ins_ UUIDv7`);
        } else if (instanceIds.has(instance.id)) {
          issues.push(`${instancePath}.id: duplicate instance ID`);
        } else {
          instanceIds.add(instance.id);
        }

        check(
          isNonEmptyString(instance.name),
          `${instancePath}.name`,
          'must be a non-empty string',
        );
        check(
          typeof instance.objectId === 'string' && objectIds.has(instance.objectId),
          `${instancePath}.objectId`,
          'must reference a declared object',
        );
        check(
          typeof instance.layerId === 'string' && layerIdsInScene.has(instance.layerId),
          `${instancePath}.layerId`,
          'must reference a layer in this scene',
        );
        check(isFiniteNumber(instance.x), `${instancePath}.x`, 'must be a finite number');
        check(isFiniteNumber(instance.y), `${instancePath}.y`, 'must be a finite number');
        check(isFiniteNumber(instance.z), `${instancePath}.z`, 'must be a finite number');
        check(
          typeof instance.visible === 'boolean',
          `${instancePath}.visible`,
          'must be a boolean',
        );

        const overrides = instance.overrides;

        if (overrides !== undefined) {
          if (!isRecord(overrides)) {
            issues.push(`${instancePath}.overrides: must be an object`);
          } else {
            if ('width' in overrides) {
              check(
                isPositiveNumber(overrides.width),
                `${instancePath}.overrides.width`,
                'must be positive',
              );
            }

            if ('height' in overrides) {
              check(
                isPositiveNumber(overrides.height),
                `${instancePath}.overrides.height`,
                'must be positive',
              );
            }

            if ('color' in overrides) {
              check(isColor(overrides.color), `${instancePath}.overrides.color`, 'must be #rrggbb');
            }

            if ('opacity' in overrides) {
              check(
                isFiniteNumber(overrides.opacity) &&
                  overrides.opacity >= 0 &&
                  overrides.opacity <= 1,
                `${instancePath}.overrides.opacity`,
                'must be between 0 and 1',
              );
            }
          }
        }
      }
    }

    for (const id of declaredScenes) {
      if (typeof id === 'string' && !(id in scenes)) {
        issues.push(`scenes.${id}: declared scene is missing`);
      }
    }
  }

  return issues;
}

export function assertValidProject(value: unknown): asserts value is ProjectDocument {
  const issues = validateProject(value);

  if (issues.length > 0) {
    throw new ProjectError(
      'E_INVALID',
      `Project validation failed: ${issues.slice(0, 8).join('; ')}${issues.length > 8 ? '; …' : ''}`,
    );
  }
}

/**
 * Creates the empty event sheet for a scene. The sheet ID reuses the scene's
 * UUIDv7 payload, so default scenes and v2 migrations are deterministic without
 * a clock or random source.
 */
export function createEventSheetForScene(sceneId: string, name = 'Events'): EventSheetRecord {
  return {
    id: `evs_${sceneId.replace(/^scn_/, '')}`,
    name,
    variables: [],
    events: [],
  };
}

function migrateV1ToV2(value: UnknownRecord): UnknownRecord {
  const objects = isRecord(value.objects) ? value.objects : {};
  const scenes = isRecord(value.scenes) ? value.scenes : {};

  const migratedObjects: UnknownRecord = {};

  for (const [id, object] of Object.entries(objects)) {
    if (!isRecord(object)) {
      migratedObjects[id] = object;
      continue;
    }

    migratedObjects[id] = {
      ...object,
      kind: 'sprite',
      opacity: 1,
      properties: createPropertyMap(OBJECT_PROPERTY_DESCRIPTORS.sprite),
    };
  }

  const migratedScenes: UnknownRecord = {};

  for (const [id, scene] of Object.entries(scenes)) {
    if (!isRecord(scene)) {
      migratedScenes[id] = scene;
      continue;
    }

    const layers = Array.isArray(scene.layers) ? scene.layers : [];

    migratedScenes[id] = {
      ...scene,
      properties: createPropertyMap(SCENE_PROPERTY_DESCRIPTORS),
      layers: layers.map((layer) => {
        if (!isRecord(layer)) {
          return layer;
        }

        return {
          ...layer,
          properties: createPropertyMap(LAYER_PROPERTY_DESCRIPTORS),
        };
      }),
    };
  }

  return {
    ...value,
    formatVersion: 2,
    objects: migratedObjects,
    scenes: migratedScenes,
  };
}

function migrateV2ToV3(value: UnknownRecord): UnknownRecord {
  const scenes = isRecord(value.scenes) ? value.scenes : {};
  const migratedScenes: UnknownRecord = {};

  for (const [id, scene] of Object.entries(scenes)) {
    if (!isRecord(scene)) {
      migratedScenes[id] = scene;
      continue;
    }

    migratedScenes[id] = {
      ...scene,
      eventSheet: createEventSheetForScene(id),
    };
  }

  return {
    ...value,
    formatVersion: 3,
    scenes: migratedScenes,
  };
}

export function migrateProject(value: unknown): unknown {
  if (!isRecord(value)) {
    throw new ProjectError('E_INVALID', 'Project must be a JSON object.');
  }

  const version = value.formatVersion;

  if (typeof version !== 'number' || !Number.isInteger(version)) {
    throw new ProjectError('E_FORMAT_UNSUPPORTED', 'Project formatVersion must be an integer.');
  }

  if (version > PROJECT_FORMAT_VERSION) {
    throw new ProjectError(
      'E_FORMAT_NEWER',
      `This project uses format ${version}; this editor supports up to ${PROJECT_FORMAT_VERSION}.`,
    );
  }

  if (version < 1) {
    throw new ProjectError(
      'E_FORMAT_UNSUPPORTED',
      `No migration is registered from format ${version} to ${PROJECT_FORMAT_VERSION}.`,
    );
  }

  let migrated: UnknownRecord = value;

  if (migrated.formatVersion === 1) {
    migrated = migrateV1ToV2(migrated);
  }

  if (migrated.formatVersion === 2) {
    migrated = migrateV2ToV3(migrated);
  }

  if (migrated.formatVersion !== PROJECT_FORMAT_VERSION) {
    throw new ProjectError(
      'E_FORMAT_UNSUPPORTED',
      `No migration is registered from format ${value.formatVersion} to ${PROJECT_FORMAT_VERSION}.`,
    );
  }

  return migrated;
}

type CanonicalValue =
  null | boolean | number | string | CanonicalValue[] | { [key: string]: CanonicalValue };

function canonicalize(value: unknown, path: string): CanonicalValue {
  if (value === null) {
    return null;
  }

  switch (typeof value) {
    case 'boolean':
    case 'string':
      return value;
    case 'number':
      if (!Number.isFinite(value)) {
        throw new ProjectError('E_CANONICAL', `${path}: ${String(value)} is not a finite number.`);
      }

      if (Object.is(value, -0)) {
        throw new ProjectError('E_CANONICAL', `${path}: negative zero is not allowed.`);
      }

      return value;
    case 'object':
      break;
    default:
      throw new ProjectError('E_CANONICAL', `${path}: ${typeof value} cannot be serialized.`);
  }

  if (Array.isArray(value)) {
    return value.map((item, index) => canonicalize(item, `${path}[${index}]`));
  }

  const prototype = Object.getPrototypeOf(value);

  if (prototype !== Object.prototype && prototype !== null) {
    throw new ProjectError('E_CANONICAL', `${path}: only plain objects can be serialized.`);
  }

  const record = value as UnknownRecord;
  const output: Record<string, CanonicalValue> = {};

  for (const key of Object.keys(record).sort()) {
    const child = record[key];

    if (child === undefined) {
      continue;
    }

    output[key] = canonicalize(child, `${path}.${key}`);
  }

  return output;
}

/**
 * Canonical JSON: sorted keys, two-space indentation, final newline.
 *
 * Round-tripping the same document must produce byte-identical text.
 */
export function canonicalJson(value: unknown): string {
  return `${JSON.stringify(canonicalize(value, '$'), null, 2)}\n`;
}

export function serializeProject(value: unknown): string {
  assertValidProject(value);
  return canonicalJson(value);
}

export function parseProject(text: string): ProjectDocument {
  let value: unknown;

  try {
    value = JSON.parse(text);
  } catch {
    throw new ProjectError('E_JSON', 'Project file is not valid JSON.');
  }

  const migrated = migrateProject(value);
  assertValidProject(migrated);
  return migrated;
}

function createDefaultScene(
  idFactory: (prefix: IdPrefix) => string,
  sceneName: string,
  layerName: string,
): SceneFile {
  const id = idFactory('scn');

  return {
    id,
    name: sceneName,
    layers: [
      {
        id: idFactory('lay'),
        name: layerName,
        visible: true,
        locked: false,
        z: 0,
        properties: createPropertyMap(LAYER_PROPERTY_DESCRIPTORS),
      },
    ],
    instances: [],
    properties: createPropertyMap(SCENE_PROPERTY_DESCRIPTORS),
    eventSheet: createEventSheetForScene(id),
  };
}

function createDefaultObject(
  idFactory: (prefix: IdPrefix) => string,
  objectName: string,
): ObjectDefinition {
  const info = OBJECT_KIND_INFO.sprite;

  return {
    id: idFactory('obj'),
    name: objectName,
    kind: 'sprite',
    width: info.width,
    height: info.height,
    color: info.color,
    opacity: 1,
    properties: createPropertyMap(OBJECT_PROPERTY_DESCRIPTORS.sprite),
  };
}

/** Creates a valid empty project with one scene, one layer and one rectangle. */
export function createProjectDocument(options: CreateProjectOptions = {}): ProjectDocument {
  const idFactory = options.idFactory ?? ((prefix: IdPrefix) => createId(prefix));
  const scene = createDefaultScene(
    idFactory,
    options.sceneName ?? 'Scene 1',
    options.layerName ?? 'Layer 1',
  );
  const object = createDefaultObject(idFactory, options.objectName ?? 'Rectangle');
  const resolution = options.resolution ?? [1280, 720];

  const document: ProjectDocument = {
    formatVersion: PROJECT_FORMAT_VERSION,
    project: {
      id: idFactory('prj'),
      name: options.name ?? 'Untitled',
      engine: { version: options.engineVersion ?? '0.0.0' },
      settings: {
        resolution: [resolution[0], resolution[1]],
        pixelArt: true,
        defaultLocale: options.locale ?? 'pt-BR',
        background: '#05070b',
      },
      scenes: [scene.id],
      objects: [object.id],
    },
    scenes: { [scene.id]: scene },
    objects: { [object.id]: object },
  };

  assertValidProject(document);
  return document;
}

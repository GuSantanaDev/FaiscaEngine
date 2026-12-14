import { createId, type IdPrefix } from './ids';
import {
  createPropertyMap,
  getPropertyDescriptor,
  isObjectKind,
  LAYER_PROPERTY_DESCRIPTORS,
  OBJECT_KIND_INFO,
  OBJECT_PROPERTY_DESCRIPTORS,
  SCENE_PROPERTY_DESCRIPTORS,
  validatePropertyValue,
  type ObjectKind,
  type PropertyDescriptor,
  type PropertyMap,
  type PropertyValue,
} from './properties';
import {
  createEventSheetForScene,
  ProjectError,
  type EventBlockRecord,
  type EventRecord,
  type EventSheetRecord,
  type EventValue,
  type EventVariableRecord,
  type EventVariableType,
  type Instance,
  type InstanceOverrides,
  type Layer,
  type ObjectDefinition,
  type ProjectDocument,
  type SceneFile,
} from './schema';

export interface AddInstanceOptions {
  readonly x: number;
  readonly y: number;
  readonly name?: string;
  readonly z?: number;
}

export interface AddObjectOptions {
  readonly name?: string;
  readonly width?: number;
  readonly height?: number;
  readonly color?: string;
  readonly opacity?: number;
}

export interface InstancePatch {
  readonly name?: string;
  readonly x?: number;
  readonly y?: number;
  readonly z?: number;
  readonly layerId?: string;
  readonly visible?: boolean;
  readonly overrides?: InstanceOverrides | null;
}

export interface ScenePatch {
  readonly name?: string;
  readonly properties?: PropertyMap;
}

export interface LayerPatch {
  readonly name?: string;
  readonly visible?: boolean;
  readonly locked?: boolean;
  readonly z?: number;
  readonly properties?: PropertyMap;
}

export interface ObjectPatch {
  readonly name?: string;
  readonly width?: number;
  readonly height?: number;
  readonly color?: string;
  readonly opacity?: number;
}

export interface ResolvedInstance {
  readonly instance: Instance;
  readonly layer: Layer;
  readonly object: ObjectDefinition;
  readonly kind: ObjectKind;
  readonly renderable: boolean;
  readonly width: number;
  readonly height: number;
  readonly color: string;
  readonly opacity: number;
}

function idFactory(): (prefix: IdPrefix) => string {
  return (prefix) => createId(prefix);
}

function propertyValue(
  descriptors: readonly PropertyDescriptor[],
  key: string,
  value: PropertyValue,
  owner: string,
): PropertyValue {
  const descriptor = getPropertyDescriptor(descriptors, key);

  if (!descriptor) {
    throw new ProjectError('E_UNKNOWN_PROPERTY', `${owner} has no property "${key}".`);
  }

  const issues: string[] = [];
  validatePropertyValue(descriptor, value, `${owner}.${key}`, issues);

  if (issues.length > 0) {
    throw new ProjectError('E_INVALID_PROPERTY', issues.join('; '));
  }

  return value;
}

function patchProperties(
  current: PropertyMap,
  descriptors: readonly PropertyDescriptor[],
  patch: PropertyMap,
  owner: string,
): PropertyMap {
  const next = { ...current };

  for (const [key, value] of Object.entries(patch)) {
    next[key] = propertyValue(descriptors, key, value, owner);
  }

  return next;
}

export function getScene(document: ProjectDocument, sceneId: string): SceneFile {
  const scene = document.scenes[sceneId];

  if (!scene) {
    throw new ProjectError('E_NOT_FOUND', `Scene "${sceneId}" does not exist.`);
  }

  return scene;
}

export function getObject(document: ProjectDocument, objectId: string): ObjectDefinition {
  const object = document.objects[objectId];

  if (!object) {
    throw new ProjectError('E_NOT_FOUND', `Object "${objectId}" does not exist.`);
  }

  return object;
}

/** Adds an object type from the kind catalog and returns it. */
export function addObject(
  document: ProjectDocument,
  kind: ObjectKind,
  options: AddObjectOptions = {},
): ObjectDefinition {
  if (!isObjectKind(kind)) {
    throw new ProjectError('E_INVALID_KIND', `Unknown object kind "${String(kind)}".`);
  }

  const info = OBJECT_KIND_INFO[kind];
  const name = options.name?.trim() || `${kind[0]!.toUpperCase()}${kind.slice(1)}`;
  const width = options.width ?? info.width;
  const height = options.height ?? info.height;
  const color = options.color ?? info.color;
  const opacity = options.opacity ?? 1;

  if (!Number.isFinite(width) || width <= 0 || !Number.isFinite(height) || height <= 0) {
    throw new ProjectError(
      'E_INVALID_SIZE',
      'Object width and height must be positive and finite.',
    );
  }

  if (!/^#[0-9a-f]{6}$/i.test(color)) {
    throw new ProjectError('E_INVALID_COLOR', 'Object color must be #rrggbb.');
  }

  if (!Number.isFinite(opacity) || opacity < 0 || opacity > 1) {
    throw new ProjectError('E_INVALID_OPACITY', 'Object opacity must be between 0 and 1.');
  }

  const object: ObjectDefinition = {
    id: idFactory()('obj'),
    name,
    kind,
    width,
    height,
    color,
    opacity,
    properties: createPropertyMap(OBJECT_PROPERTY_DESCRIPTORS[kind]),
  };

  document.objects[object.id] = object;
  document.project.objects.push(object.id);
  return object;
}

export function duplicateObject(document: ProjectDocument, objectId: string): ObjectDefinition {
  const source = getObject(document, objectId);
  const object: ObjectDefinition = {
    id: idFactory()('obj'),
    name: `${source.name} copy`,
    kind: source.kind,
    width: source.width,
    height: source.height,
    color: source.color,
    opacity: source.opacity,
    properties: { ...source.properties },
  };

  document.objects[object.id] = object;
  document.project.objects.push(object.id);
  return object;
}

export function removeObject(document: ProjectDocument, objectId: string): void {
  if (!(objectId in document.objects)) {
    throw new ProjectError('E_NOT_FOUND', `Object "${objectId}" does not exist.`);
  }

  if (document.project.objects.length <= 1) {
    throw new ProjectError('E_LAST_OBJECT', 'A project needs at least one object type.');
  }

  for (const sceneId of document.project.scenes) {
    const scene = document.scenes[sceneId];

    if (scene?.instances.some((instance) => instance.objectId === objectId)) {
      throw new ProjectError(
        'E_OBJECT_IN_USE',
        'Delete or change the instances of this object type first.',
      );
    }
  }

  document.project.objects = document.project.objects.filter((id) => id !== objectId);
  delete document.objects[objectId];
}

export function getLayer(scene: SceneFile, layerId: string): Layer {
  const layer = scene.layers.find((candidate) => candidate.id === layerId);

  if (!layer) {
    throw new ProjectError('E_NOT_FOUND', `Layer "${layerId}" does not exist in this scene.`);
  }

  return layer;
}

export function getInstance(scene: SceneFile, instanceId: string): Instance {
  const instance = scene.instances.find((candidate) => candidate.id === instanceId);

  if (!instance) {
    throw new ProjectError('E_NOT_FOUND', `Instance "${instanceId}" does not exist in this scene.`);
  }

  return instance;
}

export function updateObject(
  document: ProjectDocument,
  objectId: string,
  patch: ObjectPatch,
): ObjectDefinition {
  const object = getObject(document, objectId);

  if (patch.name !== undefined) {
    if (patch.name.trim() === '') {
      throw new ProjectError('E_INVALID_NAME', 'Object type name must not be empty.');
    }

    object.name = patch.name;
  }

  if (patch.width !== undefined) {
    if (!Number.isFinite(patch.width) || patch.width <= 0) {
      throw new ProjectError('E_INVALID_SIZE', 'Object width must be positive and finite.');
    }

    object.width = patch.width;
  }

  if (patch.height !== undefined) {
    if (!Number.isFinite(patch.height) || patch.height <= 0) {
      throw new ProjectError('E_INVALID_SIZE', 'Object height must be positive and finite.');
    }

    object.height = patch.height;
  }

  if (patch.color !== undefined) {
    if (!/^#[0-9a-f]{6}$/i.test(patch.color)) {
      throw new ProjectError('E_INVALID_COLOR', 'Object color must be #rrggbb.');
    }

    object.color = patch.color;
  }

  if (patch.opacity !== undefined) {
    if (!Number.isFinite(patch.opacity) || patch.opacity < 0 || patch.opacity > 1) {
      throw new ProjectError('E_INVALID_OPACITY', 'Object opacity must be between 0 and 1.');
    }

    object.opacity = patch.opacity;
  }

  return object;
}

export function setObjectProperty(
  document: ProjectDocument,
  objectId: string,
  key: string,
  value: PropertyValue,
): ObjectDefinition {
  const object = getObject(document, objectId);
  const next = propertyValue(OBJECT_PROPERTY_DESCRIPTORS[object.kind], key, value, 'object');
  object.properties[key] = next;
  return object;
}

export function setSceneProperty(
  document: ProjectDocument,
  sceneId: string,
  key: string,
  value: PropertyValue,
): SceneFile {
  const scene = getScene(document, sceneId);
  const next = propertyValue(SCENE_PROPERTY_DESCRIPTORS, key, value, 'scene');
  scene.properties[key] = next;
  return scene;
}

export function setLayerProperty(
  document: ProjectDocument,
  sceneId: string,
  layerId: string,
  key: string,
  value: PropertyValue,
): Layer {
  const layer = getLayer(getScene(document, sceneId), layerId);
  const next = propertyValue(LAYER_PROPERTY_DESCRIPTORS, key, value, 'layer');
  layer.properties[key] = next;
  return layer;
}

export function updateScene(
  document: ProjectDocument,
  sceneId: string,
  patch: ScenePatch,
): SceneFile {
  const scene = getScene(document, sceneId);

  if (patch.name !== undefined) {
    if (patch.name.trim() === '') {
      throw new ProjectError('E_INVALID_NAME', 'Scene name must not be empty.');
    }

    scene.name = patch.name;
  }

  if (patch.properties !== undefined) {
    scene.properties = patchProperties(
      scene.properties,
      SCENE_PROPERTY_DESCRIPTORS,
      patch.properties,
      'scene',
    );
  }

  return scene;
}

/** Adds a scene with a default layer and no instances. */
export function addScene(
  document: ProjectDocument,
  name: string,
  layerName = 'Layer 1',
): SceneFile {
  if (name.trim() === '') {
    throw new ProjectError('E_INVALID_NAME', 'Scene name must not be empty.');
  }

  const create = idFactory();
  const id = create('scn');
  const scene: SceneFile = {
    id,
    name,
    layers: [
      {
        id: create('lay'),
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

  document.project.scenes.push(scene.id);
  document.scenes[scene.id] = scene;
  return scene;
}

export function removeScene(document: ProjectDocument, sceneId: string): void {
  if (document.project.scenes.length <= 1) {
    throw new ProjectError('E_LAST_SCENE', 'A project needs at least one scene.');
  }

  if (!(sceneId in document.scenes)) {
    throw new ProjectError('E_NOT_FOUND', `Scene "${sceneId}" does not exist.`);
  }

  document.project.scenes = document.project.scenes.filter((id) => id !== sceneId);
  delete document.scenes[sceneId];
}

export function addLayer(document: ProjectDocument, sceneId: string, name: string): Layer {
  if (name.trim() === '') {
    throw new ProjectError('E_INVALID_NAME', 'Layer name must not be empty.');
  }

  const scene = getScene(document, sceneId);
  const maxZ = scene.layers.reduce((highest, layer) => Math.max(highest, layer.z), -1);
  const layer: Layer = {
    id: idFactory()('lay'),
    name,
    visible: true,
    locked: false,
    z: maxZ + 1,
    properties: createPropertyMap(LAYER_PROPERTY_DESCRIPTORS),
  };

  scene.layers.push(layer);
  return layer;
}

export function removeLayer(document: ProjectDocument, sceneId: string, layerId: string): void {
  const scene = getScene(document, sceneId);
  const index = scene.layers.findIndex((layer) => layer.id === layerId);

  if (index < 0) {
    throw new ProjectError('E_NOT_FOUND', `Layer "${layerId}" does not exist.`);
  }

  if (scene.instances.some((instance) => instance.layerId === layerId)) {
    throw new ProjectError('E_LAYER_NOT_EMPTY', 'Move or delete the objects in this layer first.');
  }

  if (scene.layers.length <= 1) {
    throw new ProjectError('E_LAST_LAYER', 'A scene needs at least one layer.');
  }

  scene.layers.splice(index, 1);
}

export function updateLayer(
  document: ProjectDocument,
  sceneId: string,
  layerId: string,
  patch: LayerPatch,
): Layer {
  const layer = getLayer(getScene(document, sceneId), layerId);

  if (patch.name !== undefined) {
    if (patch.name.trim() === '') {
      throw new ProjectError('E_INVALID_NAME', 'Layer name must not be empty.');
    }

    layer.name = patch.name;
  }

  if (patch.visible !== undefined) {
    layer.visible = patch.visible;
  }

  if (patch.locked !== undefined) {
    layer.locked = patch.locked;
  }

  if (patch.z !== undefined) {
    layer.z = patch.z;
  }

  if (patch.properties !== undefined) {
    layer.properties = patchProperties(
      layer.properties,
      LAYER_PROPERTY_DESCRIPTORS,
      patch.properties,
      'layer',
    );
  }

  return layer;
}

export function addInstance(
  document: ProjectDocument,
  sceneId: string,
  objectId: string,
  layerId: string,
  options: AddInstanceOptions,
): Instance {
  const scene = getScene(document, sceneId);

  getObject(document, objectId);
  getLayer(scene, layerId);

  if (!Number.isFinite(options.x) || !Number.isFinite(options.y)) {
    throw new ProjectError('E_INVALID_POSITION', 'Object position must be finite.');
  }

  const instance: Instance = {
    id: idFactory()('ins'),
    objectId,
    name: options.name ?? `Object ${scene.instances.length + 1}`,
    layerId,
    x: options.x,
    y: options.y,
    z: options.z ?? 0,
    visible: true,
  };

  scene.instances.push(instance);
  return instance;
}

export function removeInstance(
  document: ProjectDocument,
  sceneId: string,
  instanceId: string,
): void {
  const scene = getScene(document, sceneId);
  const index = scene.instances.findIndex((instance) => instance.id === instanceId);

  if (index < 0) {
    throw new ProjectError('E_NOT_FOUND', `Instance "${instanceId}" does not exist.`);
  }

  scene.instances.splice(index, 1);
}

export function updateInstance(
  document: ProjectDocument,
  sceneId: string,
  instanceId: string,
  patch: InstancePatch,
): Instance {
  const scene = getScene(document, sceneId);
  const instance = getInstance(scene, instanceId);

  if (patch.layerId !== undefined) {
    getLayer(scene, patch.layerId);
    instance.layerId = patch.layerId;
  }

  if (patch.name !== undefined) {
    if (patch.name.trim() === '') {
      throw new ProjectError('E_INVALID_NAME', 'Object name must not be empty.');
    }

    instance.name = patch.name;
  }

  if (patch.x !== undefined) {
    instance.x = patch.x;
  }

  if (patch.y !== undefined) {
    instance.y = patch.y;
  }

  if (patch.z !== undefined) {
    instance.z = patch.z;
  }

  if (patch.visible !== undefined) {
    instance.visible = patch.visible;
  }

  if (patch.overrides !== undefined) {
    if (patch.overrides === null) {
      delete instance.overrides;
    } else {
      instance.overrides = patch.overrides;
    }
  }

  return instance;
}

/** Resolves instance overrides against the shared object definition. */
export function resolveInstance(
  document: ProjectDocument,
  instance: Instance,
): Omit<ResolvedInstance, 'instance' | 'layer'> {
  const object = getObject(document, instance.objectId);
  const overrides = instance.overrides ?? {};

  return {
    object,
    kind: object.kind,
    renderable: OBJECT_KIND_INFO[object.kind].renderable,
    width: overrides.width ?? object.width,
    height: overrides.height ?? object.height,
    color: overrides.color ?? object.color,
    opacity: overrides.opacity ?? object.opacity,
  };
}

/**
 * Returns drawable instances sorted by layer z, instance z and creation order.
 *
 * Stable sorting is required for deterministic drawing and tests.
 */
export function resolveSceneInstances(
  document: ProjectDocument,
  scene: SceneFile,
  includeHidden = false,
): ResolvedInstance[] {
  const layers = new Map(scene.layers.map((layer) => [layer.id, layer]));
  const order = new Map(scene.instances.map((instance, index) => [instance.id, index]));
  const result: ResolvedInstance[] = [];

  for (const instance of scene.instances) {
    const layer = layers.get(instance.layerId);

    if (!layer) {
      throw new ProjectError('E_NOT_FOUND', `Layer "${instance.layerId}" does not exist.`);
    }

    if (!includeHidden && (!instance.visible || !layer.visible)) {
      continue;
    }

    result.push({
      instance,
      layer,
      ...resolveInstance(document, instance),
    });
  }

  result.sort(
    (a, b) =>
      a.layer.z - b.layer.z ||
      a.instance.z - b.instance.z ||
      (order.get(a.instance.id) ?? 0) - (order.get(b.instance.id) ?? 0),
  );

  return result;
}

/* -------------------------------------------------------------------------- */
/* Event sheet operations                                                     */
/* -------------------------------------------------------------------------- */

function assertEventText(value: unknown, path: string, maxLength: number): asserts value is string {
  if (typeof value !== 'string') {
    throw new ProjectError('E_INVALID_EVENT', `${path} must be text.`);
  }

  if (value.length > maxLength) {
    throw new ProjectError('E_INVALID_EVENT', `${path} must have at most ${maxLength} characters.`);
  }
}

function assertEventValue(value: unknown, path: string): asserts value is EventValue {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw new ProjectError('E_INVALID_EVENT', `${path} must be a finite number.`);
    }

    return;
  }

  if (typeof value === 'string') {
    if (value.length > 2000) {
      throw new ProjectError('E_INVALID_EVENT', `${path} must have at most 2000 characters.`);
    }

    return;
  }

  if (typeof value !== 'boolean') {
    throw new ProjectError('E_INVALID_EVENT', `${path} must be text, a finite number or boolean.`);
  }
}

function assertEventParams(params: Record<string, EventValue>, path: string): void {
  if (typeof params !== 'object' || params === null || Array.isArray(params)) {
    throw new ProjectError('E_INVALID_EVENT', `${path} must be an object.`);
  }

  const entries = Object.entries(params);

  if (entries.length > 32) {
    throw new ProjectError('E_INVALID_EVENT', `${path} must have at most 32 entries.`);
  }

  for (const [key, value] of entries) {
    if (key.length === 0 || key.length > 64) {
      throw new ProjectError('E_INVALID_EVENT', `${path} keys must be 1..64 characters.`);
    }

    assertEventValue(value, `${path}.${key}`);
  }
}

function variableMatches(type: EventVariableType, initial: EventValue): boolean {
  if (type === 'number') {
    return typeof initial === 'number' && Number.isFinite(initial);
  }

  if (type === 'text') {
    return typeof initial === 'string';
  }

  return typeof initial === 'boolean';
}

function isEventVariableType(value: unknown): value is EventVariableType {
  return value === 'number' || value === 'text' || value === 'boolean';
}

function defaultVariableInitial(type: EventVariableType): EventValue {
  if (type === 'number') {
    return 0;
  }

  if (type === 'text') {
    return '';
  }

  return false;
}

export function getEventSheet(document: ProjectDocument, sceneId: string): EventSheetRecord {
  return getScene(document, sceneId).eventSheet;
}

function getEvent(sheet: EventSheetRecord, eventId: string): EventRecord {
  const event = sheet.events.find((candidate) => candidate.id === eventId);

  if (!event) {
    throw new ProjectError('E_NOT_FOUND', `Event "${eventId}" does not exist.`);
  }

  return event;
}

function findBlock(
  event: EventRecord,
  blockId: string,
): { list: EventBlockRecord[]; index: number; block: EventBlockRecord } {
  for (const list of [event.conditions, event.actions]) {
    const index = list.findIndex((candidate) => candidate.id === blockId);

    if (index >= 0) {
      return { list, index, block: list[index]! };
    }
  }

  throw new ProjectError('E_NOT_FOUND', `Block "${blockId}" does not exist.`);
}

export function renameEventSheet(
  document: ProjectDocument,
  sceneId: string,
  name: string,
): EventSheetRecord {
  const sheet = getEventSheet(document, sceneId);
  assertEventText(name, 'Event sheet name', 80);

  if (name.trim() === '') {
    throw new ProjectError('E_INVALID_NAME', 'Event sheet name must not be empty.');
  }

  sheet.name = name;
  return sheet;
}

export function addEventVariable(
  document: ProjectDocument,
  sceneId: string,
  options: {
    name: string;
    type: EventVariableType;
    initial?: EventValue;
  },
): EventVariableRecord {
  const sheet = getEventSheet(document, sceneId);
  const name = options.name.trim();

  if (!isEventVariableType(options.type)) {
    throw new ProjectError('E_INVALID_EVENT', 'Variable type must be number, text or boolean.');
  }

  if (name === '' || name.length > 64) {
    throw new ProjectError('E_INVALID_EVENT', 'Variable names must have 1..64 characters.');
  }

  const normalized = name.toLocaleLowerCase();

  if (sheet.variables.some((variable) => variable.name.trim().toLocaleLowerCase() === normalized)) {
    throw new ProjectError('E_VARIABLE_EXISTS', `A variable named "${name}" already exists.`);
  }

  const initial = options.initial ?? defaultVariableInitial(options.type);

  if (!variableMatches(options.type, initial)) {
    throw new ProjectError(
      'E_INVALID_EVENT',
      'The initial value does not match the variable type.',
    );
  }

  const variable: EventVariableRecord = {
    id: idFactory()('var'),
    name,
    type: options.type,
    initial,
  };

  sheet.variables.push(variable);
  return variable;
}

export function updateEventVariable(
  document: ProjectDocument,
  sceneId: string,
  variableId: string,
  patch: { name?: string; type?: EventVariableType; initial?: EventValue },
): EventVariableRecord {
  const sheet = getEventSheet(document, sceneId);
  const variable = sheet.variables.find((candidate) => candidate.id === variableId);

  if (!variable) {
    throw new ProjectError('E_NOT_FOUND', `Variable "${variableId}" does not exist.`);
  }

  let name = variable.name;

  if (patch.name !== undefined) {
    name = patch.name.trim();

    if (name === '' || name.length > 64) {
      throw new ProjectError('E_INVALID_EVENT', 'Variable names must have 1..64 characters.');
    }

    const normalized = name.toLocaleLowerCase();

    if (
      sheet.variables.some(
        (candidate) =>
          candidate.id !== variableId && candidate.name.trim().toLocaleLowerCase() === normalized,
      )
    ) {
      throw new ProjectError('E_VARIABLE_EXISTS', `A variable named "${name}" already exists.`);
    }
  }

  const type = patch.type ?? variable.type;

  if (!isEventVariableType(type)) {
    throw new ProjectError('E_INVALID_EVENT', 'Variable type must be number, text or boolean.');
  }

  let initial = patch.initial ?? variable.initial;

  if (patch.type !== undefined && patch.initial === undefined && !variableMatches(type, initial)) {
    initial = defaultVariableInitial(type);
  }

  if (!variableMatches(type, initial)) {
    throw new ProjectError(
      'E_INVALID_EVENT',
      'The initial value does not match the variable type.',
    );
  }

  variable.name = name;
  variable.type = type;
  variable.initial = initial;
  return variable;
}

export function removeEventVariable(
  document: ProjectDocument,
  sceneId: string,
  variableId: string,
): void {
  const sheet = getEventSheet(document, sceneId);

  if (!sheet.variables.some((variable) => variable.id === variableId)) {
    throw new ProjectError('E_NOT_FOUND', `Variable "${variableId}" does not exist.`);
  }

  for (const event of sheet.events) {
    for (const block of [...event.conditions, ...event.actions]) {
      if (Object.values(block.params).includes(variableId)) {
        throw new ProjectError(
          'E_VARIABLE_IN_USE',
          'Change the blocks that use this variable before deleting it.',
        );
      }
    }
  }

  sheet.variables = sheet.variables.filter((variable) => variable.id !== variableId);
}

export function addEvent(document: ProjectDocument, sceneId: string, comment = ''): EventRecord {
  const sheet = getEventSheet(document, sceneId);

  if (sheet.events.length >= 1000) {
    throw new ProjectError('E_EVENT_LIMIT', 'An event sheet can have at most 1000 events.');
  }

  assertEventText(comment, 'Event comment', 500);

  const event: EventRecord = {
    id: idFactory()('evt'),
    enabled: true,
    comment,
    conditions: [],
    actions: [],
  };

  sheet.events.push(event);
  return event;
}

export function updateEvent(
  document: ProjectDocument,
  sceneId: string,
  eventId: string,
  patch: { enabled?: boolean; comment?: string },
): EventRecord {
  const event = getEvent(getEventSheet(document, sceneId), eventId);

  if (patch.comment !== undefined) {
    assertEventText(patch.comment, 'Event comment', 500);
  }

  if (patch.enabled !== undefined) {
    event.enabled = patch.enabled;
  }

  if (patch.comment !== undefined) {
    event.comment = patch.comment;
  }

  return event;
}

export function removeEvent(document: ProjectDocument, sceneId: string, eventId: string): void {
  const sheet = getEventSheet(document, sceneId);
  const index = sheet.events.findIndex((event) => event.id === eventId);

  if (index < 0) {
    throw new ProjectError('E_NOT_FOUND', `Event "${eventId}" does not exist.`);
  }

  sheet.events.splice(index, 1);
}

export function moveEvent(
  document: ProjectDocument,
  sceneId: string,
  eventId: string,
  direction: -1 | 1,
): void {
  const sheet = getEventSheet(document, sceneId);
  const index = sheet.events.findIndex((event) => event.id === eventId);
  const target = index + direction;

  if (index < 0) {
    throw new ProjectError('E_NOT_FOUND', `Event "${eventId}" does not exist.`);
  }

  if (target < 0 || target >= sheet.events.length) {
    return;
  }

  [sheet.events[index], sheet.events[target]] = [sheet.events[target]!, sheet.events[index]!];
}

export function addEventBlock(
  document: ProjectDocument,
  sceneId: string,
  eventId: string,
  role: 'condition' | 'action',
  type: string,
  params: Record<string, EventValue>,
): EventBlockRecord {
  const event = getEvent(getEventSheet(document, sceneId), eventId);
  const list = role === 'condition' ? event.conditions : event.actions;

  if (list.length >= 200) {
    throw new ProjectError('E_EVENT_LIMIT', 'An event can have at most 200 blocks per list.');
  }

  assertEventText(type, 'Block type', 120);

  if (type.trim() === '') {
    throw new ProjectError('E_INVALID_EVENT', 'Block type must not be empty.');
  }

  assertEventParams(params, 'Block params');

  const block: EventBlockRecord = {
    id: idFactory()('blk'),
    type,
    params: { ...params },
  };

  list.push(block);
  return block;
}

export function updateEventBlock(
  document: ProjectDocument,
  sceneId: string,
  eventId: string,
  blockId: string,
  type: string,
  params: Record<string, EventValue>,
): EventBlockRecord {
  const event = getEvent(getEventSheet(document, sceneId), eventId);
  const found = findBlock(event, blockId);

  assertEventText(type, 'Block type', 120);

  if (type.trim() === '') {
    throw new ProjectError('E_INVALID_EVENT', 'Block type must not be empty.');
  }

  assertEventParams(params, 'Block params');

  found.block.type = type;
  found.block.params = { ...params };
  return found.block;
}

export function removeEventBlock(
  document: ProjectDocument,
  sceneId: string,
  eventId: string,
  blockId: string,
): void {
  const event = getEvent(getEventSheet(document, sceneId), eventId);
  const found = findBlock(event, blockId);
  found.list.splice(found.index, 1);
}

export function moveEventBlock(
  document: ProjectDocument,
  sceneId: string,
  eventId: string,
  blockId: string,
  direction: -1 | 1,
): void {
  const event = getEvent(getEventSheet(document, sceneId), eventId);
  const found = findBlock(event, blockId);
  const target = found.index + direction;

  if (target < 0 || target >= found.list.length) {
    return;
  }

  [found.list[found.index], found.list[target]] = [found.list[target]!, found.list[found.index]!];
}

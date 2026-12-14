import { createId, type IdPrefix } from './ids';
import {
  ProjectError,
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

export interface InstancePatch {
  readonly name?: string;
  readonly x?: number;
  readonly y?: number;
  readonly z?: number;
  readonly layerId?: string;
  readonly visible?: boolean;
  readonly overrides?: InstanceOverrides | null;
}

export interface LayerPatch {
  readonly name?: string;
  readonly visible?: boolean;
  readonly locked?: boolean;
  readonly z?: number;
}

export interface ObjectPatch {
  readonly name?: string;
  readonly width?: number;
  readonly height?: number;
  readonly color?: string;
}

export interface ResolvedInstance {
  readonly instance: Instance;
  readonly layer: Layer;
  readonly object: ObjectDefinition;
  readonly width: number;
  readonly height: number;
  readonly color: string;
}

function idFactory(): (prefix: IdPrefix) => string {
  return (prefix) => createId(prefix);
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

  return object;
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
  const scene: SceneFile = {
    id: create('scn'),
    name,
    layers: [
      {
        id: create('lay'),
        name: layerName,
        visible: true,
        locked: false,
        z: 0,
      },
    ],
    instances: [],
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
    width: overrides.width ?? object.width,
    height: overrides.height ?? object.height,
    color: overrides.color ?? object.color,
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

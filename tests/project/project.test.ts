import { describe, expect, it } from 'vitest';

import {
  addInstance,
  addLayer,
  addScene,
  assertValidProject,
  canonicalJson,
  createId,
  createProjectDocument,
  getScene,
  isId,
  parseProject,
  ProjectError,
  resolveInstance,
  resolveSceneInstances,
  serializeProject,
  updateInstance,
  updateLayer,
  updateObject,
  removeInstance,
  removeLayer,
  removeScene,
  validateProject,
  type IdPrefix,
  type ProjectDocument,
} from '@faisca/project';

function fixedIds(): (prefix: IdPrefix) => string {
  let now = 1_700_000_000_000;

  return (prefix) =>
    createId(prefix, {
      now: now++,
      random: (bytes) => {
        bytes.fill(0x2a);
        return bytes;
      },
    });
}

function fixture(): ProjectDocument {
  return createProjectDocument({
    idFactory: fixedIds(),
    name: 'Test game',
    sceneName: 'Main',
    layerName: 'Ground',
    objectName: 'Crate',
  });
}

function errorCode(run: () => void): string {
  try {
    run();
    return 'none';
  } catch (error) {
    return error instanceof ProjectError ? error.code : 'other';
  }
}

describe('UUIDv7 IDs', () => {
  it('creates prefixed, time-sortable IDs', () => {
    const now = 1_700_000_000_123;
    const id = createId('scn', {
      now,
      random: (bytes) => {
        bytes.fill(0x11);
        return bytes;
      },
    });

    expect(id).toMatch(/^scn_[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(isId(id)).toBe(true);
    expect(isId(id, 'scn')).toBe(true);
    expect(isId(id, 'prj')).toBe(false);

    const timestamp = Number.parseInt(id.slice(4).replaceAll('-', '').slice(0, 12), 16);
    expect(timestamp).toBe(now);
  });

  it('is deterministic with injected time and randomness', () => {
    const options = {
      now: 1234,
      random: (bytes: Uint8Array) => {
        bytes.fill(7);
        return bytes;
      },
    };

    expect(createId('obj', options)).toBe(createId('obj', options));
  });

  it('rejects invalid timestamps and random sources', () => {
    expect(() => createId('prj', { now: -1 })).toThrow(RangeError);
    expect(() => createId('prj', { now: 2 ** 48 })).toThrow(RangeError);
    expect(() =>
      createId('prj', {
        random: (bytes) => bytes.subarray(0, 15),
      }),
    ).toThrow(RangeError);
  });
});

describe('project document', () => {
  it('creates a valid project with one scene, layer and object', () => {
    const document = fixture();
    const scene = document.scenes[document.project.scenes[0]!]!;

    expect(validateProject(document)).toEqual([]);
    expect(isId(document.project.id, 'prj')).toBe(true);
    expect(scene.name).toBe('Main');
    expect(scene.layers[0]?.name).toBe('Ground');
    expect(document.objects[document.project.objects[0]!]?.name).toBe('Crate');
    expect(scene.instances).toEqual([]);
  });

  it('rejects invalid structure and references', () => {
    const document = fixture();
    const scene = document.scenes[document.project.scenes[0]!]!;

    document.project.name = '   ';
    expect(validateProject(document).some((issue) => issue.includes('project.name'))).toBe(true);

    document.project.name = 'Test';
    scene.instances.push({
      id: createId('ins', { now: 99 }),
      objectId: createId('obj', { now: 98 }),
      name: 'Broken',
      layerId: createId('lay', { now: 97 }),
      x: 0,
      y: 0,
      z: 0,
      visible: true,
    });

    const issues = validateProject(document);
    expect(issues.some((issue) => issue.includes('objectId'))).toBe(true);
    expect(issues.some((issue) => issue.includes('layerId'))).toBe(true);
    expect(errorCode(() => assertValidProject(document))).toBe('E_INVALID');
  });

  it('rejects a newer format and invalid JSON', () => {
    expect(errorCode(() => parseProject('{}'))).toBe('E_FORMAT_UNSUPPORTED');
    expect(errorCode(() => parseProject('not json'))).toBe('E_JSON');
    expect(
      errorCode(() =>
        parseProject(JSON.stringify({ formatVersion: 2, project: {}, scenes: {}, objects: {} })),
      ),
    ).toBe('E_FORMAT_NEWER');
  });
});

describe('canonical JSON', () => {
  it('sorts keys, uses two spaces and a final newline', () => {
    expect(canonicalJson({ b: 1, a: [{ d: 2, c: 3 }] })).toBe(`{
  "a": [
    {
      "c": 3,
      "d": 2
    }
  ],
  "b": 1
}
`);
  });

  it('round-trips a project byte for byte', () => {
    const document = fixture();
    const text = serializeProject(document);
    const reparsed = parseProject(text);

    expect(text.endsWith('\n')).toBe(true);
    expect(text.indexOf('"objects"')).toBeLessThan(text.indexOf('"project"'));
    expect(reparsed).toEqual(document);
    expect(serializeProject(reparsed)).toBe(text);
  });

  it('rejects non-finite numbers and negative zero', () => {
    expect(errorCode(() => canonicalJson({ value: Number.NaN }))).toBe('E_CANONICAL');
    expect(errorCode(() => canonicalJson({ value: Number.POSITIVE_INFINITY }))).toBe('E_CANONICAL');
    expect(errorCode(() => canonicalJson({ value: -0 }))).toBe('E_CANONICAL');
  });
});

describe('project operations', () => {
  it('adds instances and resolves object defaults and overrides', () => {
    const document = fixture();
    const scene = document.scenes[document.project.scenes[0]!]!;
    const objectId = document.project.objects[0]!;
    const layerId = scene.layers[0]!.id;
    const instance = addInstance(document, scene.id, objectId, layerId, { x: 10, y: 20 });

    expect(instance.name).toBe('Object 1');
    expect(resolveInstance(document, instance)).toMatchObject({
      width: 96,
      height: 96,
      color: '#ff9a62',
    });

    updateInstance(document, scene.id, instance.id, {
      name: 'Player',
      overrides: { width: 32, color: '#112233' },
    });

    expect(resolveInstance(document, instance)).toMatchObject({
      width: 32,
      height: 96,
      color: '#112233',
    });
    expect(validateProject(document)).toEqual([]);
  });

  it('updates shared object definitions and clears instance overrides', () => {
    const document = fixture();
    const scene = document.scenes[document.project.scenes[0]!]!;
    const objectId = document.project.objects[0]!;
    const layerId = scene.layers[0]!.id;
    const instance = addInstance(document, scene.id, objectId, layerId, { x: 0, y: 0 });

    updateObject(document, objectId, {
      name: 'Crate',
      width: 128,
      height: 64,
      color: '#abcdef',
    });
    expect(resolveInstance(document, instance)).toMatchObject({
      width: 128,
      height: 64,
      color: '#abcdef',
    });

    updateInstance(document, scene.id, instance.id, {
      overrides: { width: 10, color: '#000000' },
    });
    expect(resolveInstance(document, instance)).toMatchObject({
      width: 10,
      height: 64,
      color: '#000000',
    });

    updateInstance(document, scene.id, instance.id, { overrides: null });
    expect(instance.overrides).toBeUndefined();
    expect(resolveInstance(document, instance)).toMatchObject({
      width: 128,
      height: 64,
      color: '#abcdef',
    });
    expect(errorCode(() => updateObject(document, objectId, { width: 0 }))).toBe('E_INVALID_SIZE');
    expect(errorCode(() => updateObject(document, objectId, { color: 'red' }))).toBe(
      'E_INVALID_COLOR',
    );
    expect(validateProject(document)).toEqual([]);
  });

  it('sorts by layer z, instance z and creation order', () => {
    const document = fixture();
    const scene = document.scenes[document.project.scenes[0]!]!;
    const objectId = document.project.objects[0]!;
    const ground = scene.layers[0]!;
    const front = addLayer(document, scene.id, 'Front');

    updateLayer(document, scene.id, ground.id, { z: 1 });
    updateLayer(document, scene.id, front.id, { z: 0 });

    const backObject = addInstance(document, scene.id, objectId, front.id, { x: 0, y: 0 });
    const frontObject = addInstance(document, scene.id, objectId, ground.id, { x: 0, y: 0 });
    const firstInLayer = addInstance(document, scene.id, objectId, ground.id, {
      x: 0,
      y: 0,
      z: 1,
    });

    const resolved = resolveSceneInstances(document, scene);

    expect(resolved.map((entry) => entry.instance.id)).toEqual([
      backObject.id,
      frontObject.id,
      firstInLayer.id,
    ]);
  });

  it('filters hidden instances and layers', () => {
    const document = fixture();
    const scene = document.scenes[document.project.scenes[0]!]!;
    const objectId = document.project.objects[0]!;
    const layer = scene.layers[0]!;
    const visible = addInstance(document, scene.id, objectId, layer.id, { x: 0, y: 0 });
    const hidden = addInstance(document, scene.id, objectId, layer.id, { x: 0, y: 0 });

    updateInstance(document, scene.id, hidden.id, { visible: false });
    expect(resolveSceneInstances(document, scene).map((entry) => entry.instance.id)).toEqual([
      visible.id,
    ]);

    updateLayer(document, scene.id, layer.id, { visible: false });
    expect(resolveSceneInstances(document, scene)).toEqual([]);
    expect(resolveSceneInstances(document, scene, true)).toHaveLength(2);
  });

  it('guards the last scene and a non-empty layer', () => {
    const document = fixture();
    const scene = document.scenes[document.project.scenes[0]!]!;
    const objectId = document.project.objects[0]!;
    const layerId = scene.layers[0]!.id;
    const instance = addInstance(document, scene.id, objectId, layerId, { x: 0, y: 0 });

    expect(errorCode(() => removeLayer(document, scene.id, layerId))).toBe('E_LAYER_NOT_EMPTY');
    removeInstance(document, scene.id, instance.id);
    expect(errorCode(() => removeLayer(document, scene.id, layerId))).toBe('E_LAST_LAYER');

    expect(errorCode(() => removeScene(document, scene.id))).toBe('E_LAST_SCENE');
    const second = addScene(document, 'Second', 'Layer');
    expect(document.project.scenes).toContain(second.id);
    removeScene(document, scene.id);
    expect(document.project.scenes).toEqual([second.id]);
  });

  it('reports missing references', () => {
    const document = fixture();
    const scene = document.scenes[document.project.scenes[0]!]!;

    expect(errorCode(() => getScene(document, 'scn_missing'))).toBe('E_NOT_FOUND');
    expect(
      errorCode(() =>
        updateInstance(document, scene.id, 'ins_missing', {
          x: 1,
        }),
      ),
    ).toBe('E_NOT_FOUND');
  });
});

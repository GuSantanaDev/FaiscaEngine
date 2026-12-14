<script lang="ts">
  import { onMount } from 'svelte';

  import {
    addInstance,
    addLayer,
    addObject,
    addScene,
    createProjectDocument,
    duplicateObject,
    getEventSheet,
    getObject,
    LAYER_PROPERTY_DESCRIPTORS,
    MAX_RESOLUTION,
    MIN_RESOLUTION,
    OBJECT_KINDS,
    OBJECT_KIND_INFO,
    OBJECT_PROPERTY_DESCRIPTORS,
    parseProject,
    ProjectError,
    removeInstance,
    removeLayer,
    removeObject,
    removeScene,
    resolveSceneInstances,
    SCENE_PROPERTY_DESCRIPTORS,
    serializeProject,
    setLayerProperty,
    setObjectProperty,
    setSceneProperty,
    updateInstance,
    updateLayer,
    updateObject,
    updateScene,
    type InstanceOverrides,
    type Layer,
    type ObjectKind,
    type ProjectDocument,
    type PropertyDescriptor,
    type PropertyValue,
    type ResolvedInstance,
  } from '@faisca/project';

  import type { Locale, MessageKey } from '../i18n';
  import Icon from '../ui/Icon.svelte';
  import { hexToRgb } from './colors';
  import EventSheetPanel from './EventSheetPanel.svelte';
  import PreviewPanel from './PreviewPanel.svelte';

  let { locale, m }: { locale: Locale; m: Record<MessageKey, string> } = $props();

  const AUTOSAVE_KEY = 'faisca.autosave.v1';
  const HISTORY_LIMIT = 50;
  const SNAP_SIZE = 8;
  const ZOOM_MIN = 0.25;
  const ZOOM_MAX = 4;

  type SaveState = 'idle' | 'saving' | 'saved' | 'error';
  type OverrideField = keyof InstanceOverrides;

  function createDocument(): ProjectDocument {
    return createProjectDocument({
      name: m['editor.defaultProject'],
      sceneName: m['editor.defaultScene'],
      layerName: m['editor.defaultLayer'],
      objectName: m['editor.defaultObject'],
      locale,
    });
  }

  function snapshot(): ProjectDocument {
    return $state.snapshot(doc) as ProjectDocument;
  }

  function describeError(cause: unknown): string {
    if (cause instanceof ProjectError) {
      return `${cause.code}: ${cause.message}`;
    }

    return cause instanceof Error ? cause.message : String(cause);
  }

  function clamp(value: number, minimum: number, maximum: number): number {
    return Math.max(minimum, Math.min(maximum, value));
  }

  function roundTo(value: number, step: number): number {
    return Math.round(value / step) * step;
  }

  function label(key: string): string {
    return m[key as MessageKey] ?? key;
  }

  const KIND_ICONS = {
    sprite: 'sprite',
    player: 'player',
    text: 'text',
    tilemap: 'tilemap',
    sound: 'sound',
    api: 'api',
    control: 'control',
    group: 'group',
  } as const;

  function kindIcon(kind: ObjectKind): (typeof KIND_ICONS)[ObjectKind] {
    return KIND_ICONS[kind];
  }

  function layerOpacity(item: ResolvedInstance): number {
    const value = item.layer.properties.opacity;
    return typeof value === 'number' ? value : 1;
  }

  function layerColor(item: ResolvedInstance): string {
    const tint = item.layer.properties.tint;
    const tintHex = typeof tint === 'string' ? tint : '#ffffff';
    const [red, green, blue] = hexToRgb(item.color);
    const [tintRed, tintGreen, tintBlue] = hexToRgb(tintHex);
    const channel = (value: number): number => Math.round(value * 255);

    return `rgb(${channel(red * tintRed)} ${channel(green * tintGreen)} ${channel(blue * tintBlue)})`;
  }

  const initialDocument = createDocument();
  let doc = $state<ProjectDocument>(initialDocument);
  let activeSceneId = $state(initialDocument.project.scenes[0]!);
  let activeLayerId = $state<string | null>(
    initialDocument.scenes[initialDocument.project.scenes[0]!]?.layers[0]?.id ?? null,
  );
  let selectedInstanceId = $state<string | null>(null);
  let selectedObjectTypeId = $state<string | null>(null);
  let previewOpen = $state(false);
  let workspaceView = $state<'scene' | 'events'>('scene');
  let error = $state<string | null>(null);
  let kindPickerOpen = $state(false);
  let kindTrigger = $state<HTMLButtonElement>();
  let saveState = $state<SaveState>('idle');
  let savedAt = $state<Date | null>(null);
  let mounted = $state(false);
  let revision = $state(0);
  let fileInput = $state<HTMLInputElement>();
  let viewport = $state<SVGSVGElement>();
  let viewportFrame = $state<HTMLDivElement>();
  let canvasWidth = $state(0);
  let canvasHeight = $state(0);
  let zoom = $state(1);
  let gridVisible = $state(true);
  let snapEnabled = $state(false);

  let undoStack = $state<ProjectDocument[]>([]);
  let redoStack = $state<ProjectDocument[]>([]);

  const activeScene = $derived(doc.scenes[activeSceneId] ?? doc.scenes[doc.project.scenes[0]!]!);
  const activeSheet = $derived(getEventSheet(doc, activeScene.id));
  const allItems = $derived(resolveSceneInstances(doc, activeScene, true));
  const drawItems = $derived(
    allItems.filter((item) => item.instance.visible && item.layer.visible),
  );
  const selected = $derived(
    allItems.find((item) => item.instance.id === selectedInstanceId) ?? null,
  );
  const selectedObjectType = $derived(
    selectedObjectTypeId ? (doc.objects[selectedObjectTypeId] ?? null) : null,
  );
  const selectedKindInfo = $derived(
    selectedObjectType ? OBJECT_KIND_INFO[selectedObjectType.kind] : null,
  );
  const objectPropertyDescriptors = $derived(
    selectedObjectType ? OBJECT_PROPERTY_DESCRIPTORS[selectedObjectType.kind] : [],
  );
  const activeLayer = $derived(
    activeScene.layers.find((layer) => layer.id === activeLayerId) ?? activeScene.layers[0]!,
  );
  const objectTypes = $derived(
    doc.project.objects.flatMap((objectId) => {
      const type = doc.objects[objectId];
      return type ? [type] : [];
    }),
  );
  const layersTopDown = $derived([...activeScene.layers].sort((a, b) => b.z - a.z));
  const canUndo = $derived(undoStack.length > 0);
  const canRedo = $derived(redoStack.length > 0);
  const resolution = $derived(doc.project.settings.resolution);
  const activeLayerBlocked = $derived(!activeLayer.visible || activeLayer.locked);
  const selectedTypeUsage = $derived(
    selectedObjectType ? countTypeInstances(selectedObjectType.id) : 0,
  );

  const fitScale = $derived.by(() => {
    const availableWidth = Math.max(120, canvasWidth - 100);
    const availableHeight = Math.max(90, canvasHeight - 100);
    return Math.min(availableWidth / resolution[0], availableHeight / resolution[1]);
  });
  const stageScale = $derived(Math.max(0.02, fitScale * zoom));
  const stageWidth = $derived(resolution[0] * stageScale);
  const stageHeight = $derived(resolution[1] * stageScale);
  const zoomPercent = $derived(Math.round(stageScale * 100));
  const selectionHandle = $derived(10 / stageScale);
  const selectionOffset = $derived(2 / stageScale);

  const rulerStep = $derived.by(() => {
    for (const step of [8, 16, 32, 64, 128, 256, 512, 1024, 2048]) {
      if (step * stageScale >= 54) {
        return step;
      }
    }

    return 4096;
  });
  const horizontalTicks = $derived(
    Array.from({ length: Math.floor(resolution[0] / rulerStep) + 1 }, (_, index) => {
      return index * rulerStep;
    }),
  );
  const verticalTicks = $derived(
    Array.from({ length: Math.floor(resolution[1] / rulerStep) + 1 }, (_, index) => {
      return index * rulerStep;
    }),
  );

  const saveStatus = $derived.by(() => {
    if (saveState === 'saving') {
      return m['editor.saving'];
    }

    if (saveState === 'saved' && savedAt) {
      return `${m['editor.savedAt']} ${new Intl.DateTimeFormat(locale, {
        timeStyle: 'short',
      }).format(savedAt)}`;
    }

    return m['editor.autosave'];
  });

  const inspectorTitle = $derived(
    selected
      ? m['editor.inspectorObject']
      : selectedObjectType
        ? m['editor.inspectorType']
        : m['editor.inspectorProject'],
  );

  const selectionReadout = $derived(
    selected
      ? `${Math.round(selected.instance.x)}, ${Math.round(selected.instance.y)} · ${Math.round(
          selected.width,
        )} × ${Math.round(selected.height)}`
      : '',
  );

  function countTypeInstances(objectId: string): number {
    let total = 0;

    for (const sceneId of doc.project.scenes) {
      const scene = doc.scenes[sceneId];

      if (scene) {
        total += scene.instances.filter((instance) => instance.objectId === objectId).length;
      }
    }

    return total;
  }

  function applyDocument(next: ProjectDocument): void {
    doc = next;

    if (!doc.scenes[activeSceneId]) {
      activeSceneId = doc.project.scenes[0]!;
    }

    const scene = doc.scenes[activeSceneId]!;

    if (
      selectedInstanceId &&
      !scene.instances.some((instance) => instance.id === selectedInstanceId)
    ) {
      selectedInstanceId = null;
    }

    if (selectedObjectTypeId && !doc.objects[selectedObjectTypeId]) {
      selectedObjectTypeId = null;
    }

    if (!activeLayerId || !scene.layers.some((layer) => layer.id === activeLayerId)) {
      activeLayerId = scene.layers[0]!.id;
    }

    revision += 1;
  }

  function loadDocument(next: ProjectDocument): void {
    undoStack = [];
    redoStack = [];
    selectedInstanceId = null;
    selectedObjectTypeId = null;
    kindPickerOpen = false;
    activeSceneId = next.project.scenes[0]!;
    activeLayerId = next.scenes[activeSceneId]!.layers[0]!.id;
    previewOpen = false;
    applyDocument(next);
  }

  function commit(mutate: () => void): boolean {
    const before = snapshot();

    try {
      mutate();
      undoStack.push(before);

      if (undoStack.length > HISTORY_LIMIT) {
        undoStack.shift();
      }

      redoStack = [];
      error = null;
      revision += 1;
      return true;
    } catch (cause) {
      applyDocument(before);
      error = describeError(cause);
      return false;
    }
  }

  function undo(): void {
    const previous = undoStack.pop();

    if (!previous) {
      return;
    }

    redoStack.push(snapshot());
    applyDocument(previous);
    error = null;
  }

  function redo(): void {
    const next = redoStack.pop();

    if (!next) {
      return;
    }

    undoStack.push(snapshot());
    applyDocument(next);
    error = null;
  }

  function selectScene(sceneId: string): void {
    const scene = doc.scenes[sceneId];

    if (!scene) {
      return;
    }

    activeSceneId = sceneId;
    activeLayerId = scene.layers[0]!.id;
    selectedInstanceId = null;
    selectedObjectTypeId = null;
  }

  function selectInstance(item: ResolvedInstance): void {
    selectedInstanceId = item.instance.id;
    selectedObjectTypeId = null;
    activeLayerId = item.layer.id;
  }

  function selectObjectType(objectId: string): void {
    if (!doc.objects[objectId]) {
      return;
    }

    selectedObjectTypeId = objectId;
    selectedInstanceId = null;
  }

  function selectLayer(layerId: string): void {
    activeLayerId = layerId;
    selectedInstanceId = null;
    selectedObjectTypeId = null;
  }

  function handleSceneTabKeyDown(event: KeyboardEvent): void {
    const scenes = doc.project.scenes;
    const index = scenes.indexOf(activeSceneId);
    let nextIndex: number | null = null;

    if (event.key === 'ArrowRight') {
      nextIndex = (index + 1) % scenes.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + scenes.length) % scenes.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = scenes.length - 1;
    }

    if (nextIndex === null) {
      return;
    }

    event.preventDefault();
    const nextId = scenes[nextIndex]!;
    selectScene(nextId);
    document.getElementById(`scene-tab-${nextId}`)?.focus();
  }

  function newProject(): void {
    if (!window.confirm(m['editor.newConfirm'])) {
      return;
    }

    loadDocument(createDocument());
    error = null;
    saveState = 'saved';
    savedAt = new Date();
  }

  function saveFile(): void {
    try {
      const text = serializeProject(snapshot());
      const blob = new Blob([text], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `${fileSlug(doc.project.name)}.faisca.json`;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      error = null;
      saveState = 'saved';
      savedAt = new Date();
    } catch (cause) {
      error = `${m['editor.exportError']}: ${describeError(cause)}`;
    }
  }

  function fileSlug(name: string): string {
    const slug = name
      .trim()
      .toLowerCase()
      .replaceAll(/[^a-z0-9]+/g, '-')
      .replaceAll(/^-|-$/g, '');

    return slug || 'project';
  }

  async function openFile(event: Event): Promise<void> {
    const input = event.currentTarget;

    if (!(input instanceof HTMLInputElement)) {
      return;
    }

    const file = input.files?.[0];
    input.value = '';

    if (!file) {
      return;
    }

    try {
      const loaded = parseProject(await file.text());
      loadDocument(loaded);
      error = null;
      saveState = 'saved';
      savedAt = new Date();
      localStorage.setItem(AUTOSAVE_KEY, serializeProject(loaded));
    } catch (cause) {
      error = `${m['editor.fileError']}: ${describeError(cause)}`;
    }
  }

  function addInstanceOfType(objectId: string): void {
    const layer = activeLayer;

    if (!layer.visible || layer.locked) {
      error = m['editor.layerBlocked'];
      return;
    }

    const object = getObject(doc, objectId);
    const [width, height] = resolution;
    const offset = (activeScene.instances.length % 8) * 24;

    commit(() => {
      const instance = addInstance(doc, activeScene.id, objectId, layer.id, {
        x: clamp((width - object.width) / 2 + offset, 0, Math.max(0, width - object.width)),
        y: clamp((height - object.height) / 2 + offset, 0, Math.max(0, height - object.height)),
        name: `${m['editor.objectName']} ${activeScene.instances.length + 1}`,
      });
      selectedInstanceId = instance.id;
      selectedObjectTypeId = null;
    });
  }

  function addInstanceFromSelection(): void {
    const objectId = selectedObjectTypeId ?? doc.project.objects[0];

    if (objectId) {
      addInstanceOfType(objectId);
    }
  }

  function addObjectType(kind: ObjectKind): void {
    const prefix = label(OBJECT_KIND_INFO[kind].labelKey);
    const count = objectTypes.filter((type) => type.kind === kind).length + 1;

    commit(() => {
      const object = addObject(doc, kind, { name: `${prefix} ${count}` });
      selectedObjectTypeId = object.id;
      selectedInstanceId = null;
      kindPickerOpen = false;
      kindTrigger?.focus();
    });
  }

  function toggleKindPicker(): void {
    kindPickerOpen = !kindPickerOpen;
  }

  function handleKindPickerKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      kindPickerOpen = false;
      kindTrigger?.focus();
    }
  }

  function deleteObjectTypeAction(): void {
    const type = selectedObjectType;

    if (!type) {
      return;
    }

    commit(() => {
      removeObject(doc, type.id);
      selectedObjectTypeId = null;
    });
  }

  function duplicateObjectTypeAction(): void {
    const type = selectedObjectType;

    if (!type) {
      return;
    }

    commit(() => {
      const copy = duplicateObject(doc, type.id);
      selectedObjectTypeId = copy.id;
      selectedInstanceId = null;
    });
  }

  function duplicateSelected(): void {
    const item = selected;

    if (!item) {
      return;
    }

    if (item.layer.locked) {
      error = m['editor.layerBlocked'];
      return;
    }

    commit(() => {
      const copy = addInstance(doc, activeScene.id, item.instance.objectId, item.instance.layerId, {
        x: item.instance.x + 16,
        y: item.instance.y + 16,
        z: item.instance.z,
        name: `${item.instance.name} 2`,
      });

      if (item.instance.overrides) {
        copy.overrides = { ...item.instance.overrides };
      }

      selectedInstanceId = copy.id;
      selectedObjectTypeId = null;
    });
  }

  function deleteSelected(): void {
    const item = selected;

    if (!item) {
      return;
    }

    if (item.layer.locked) {
      error = m['editor.layerBlocked'];
      return;
    }

    commit(() => {
      removeInstance(doc, activeScene.id, item.instance.id);
      selectedInstanceId = null;
    });
  }

  function addSceneAction(): void {
    commit(() => {
      const scene = addScene(
        doc,
        `${m['editor.sceneNamePattern']} ${doc.project.scenes.length + 1}`,
        `${m['editor.layerNamePattern']} 1`,
      );
      activeSceneId = scene.id;
      activeLayerId = scene.layers[0]!.id;
      selectedInstanceId = null;
      selectedObjectTypeId = null;
    });
  }

  function deleteSceneAction(sceneId: string): void {
    if (doc.project.scenes.length <= 1) {
      return;
    }

    if (!window.confirm(m['editor.deleteSceneConfirm'])) {
      return;
    }

    commit(() => {
      removeScene(doc, sceneId);

      if (!doc.scenes[activeSceneId]) {
        const nextId = doc.project.scenes[0]!;
        activeSceneId = nextId;
        activeLayerId = doc.scenes[nextId]!.layers[0]!.id;
        selectedInstanceId = null;
        selectedObjectTypeId = null;
        previewOpen = false;
      }
    });
  }

  function addLayerAction(): void {
    commit(() => {
      const layer = addLayer(
        doc,
        activeScene.id,
        `${m['editor.layerNamePattern']} ${activeScene.layers.length + 1}`,
      );
      activeLayerId = layer.id;
    });
  }

  function deleteLayerAction(layer: Layer): void {
    if (activeScene.layers.length <= 1) {
      return;
    }

    if (activeScene.instances.some((instance) => instance.layerId === layer.id)) {
      error = m['editor.deleteLayerBlocked'];
      return;
    }

    commit(() => {
      removeLayer(doc, activeScene.id, layer.id);

      if (activeLayerId === layer.id) {
        activeLayerId = activeScene.layers[0]!.id;
      }
    });
  }

  function toggleLayer(layer: Layer, key: 'visible' | 'locked'): void {
    commit(() => {
      updateLayer(
        doc,
        activeScene.id,
        layer.id,
        key === 'visible' ? { visible: !layer.visible } : { locked: !layer.locked },
      );
    });
  }

  function renameLayer(layer: Layer, event: Event): void {
    const input = event.currentTarget;

    if (!(input instanceof HTMLInputElement)) {
      return;
    }

    const value = input.value.trim();

    if (!value) {
      input.value = layer.name;
      return;
    }

    commit(() => {
      updateLayer(doc, activeScene.id, layer.id, { name: value });
    });
  }

  function renameScene(event: Event): void {
    const input = event.currentTarget;

    if (!(input instanceof HTMLInputElement)) {
      return;
    }

    const value = input.value.trim();

    if (!value) {
      input.value = activeScene.name;
      return;
    }

    commit(() => {
      updateScene(doc, activeScene.id, { name: value });
    });
  }

  function renameProject(event: Event): void {
    const input = event.currentTarget;

    if (!(input instanceof HTMLInputElement)) {
      return;
    }

    const value = input.value.trim();

    if (!value) {
      input.value = doc.project.name;
      return;
    }

    commit(() => {
      doc.project.name = value;
    });
  }

  function numberFrom(event: Event): number | null {
    const input = event.currentTarget;

    if (!(input instanceof HTMLInputElement)) {
      return null;
    }

    const value = input.valueAsNumber;
    return Number.isFinite(value) ? value : null;
  }

  function setSelectedNumber(field: 'x' | 'y' | 'z', event: Event): void {
    const item = selected;
    const value = numberFrom(event);

    if (!item || value === null) {
      return;
    }

    const [width, height] = resolution;
    const next =
      field === 'x'
        ? clamp(value, 0, Math.max(0, width - item.width))
        : field === 'y'
          ? clamp(value, 0, Math.max(0, height - item.height))
          : value;

    commit(() => {
      updateInstance(
        doc,
        activeScene.id,
        item.instance.id,
        field === 'x' ? { x: next } : field === 'y' ? { y: next } : { z: next },
      );
    });
  }

  function setSelectedName(event: Event): void {
    const item = selected;
    const input = event.currentTarget;

    if (!item || !(input instanceof HTMLInputElement)) {
      return;
    }

    const value = input.value.trim();

    if (!value) {
      input.value = item.instance.name;
      return;
    }

    commit(() => {
      updateInstance(doc, activeScene.id, item.instance.id, { name: value });
    });
  }

  function setSelectedLayer(event: Event): void {
    const item = selected;
    const select = event.currentTarget;

    if (!item || !(select instanceof HTMLSelectElement)) {
      return;
    }

    commit(() => {
      updateInstance(doc, activeScene.id, item.instance.id, { layerId: select.value });
      activeLayerId = select.value;
    });
  }

  function setSelectedVisible(event: Event): void {
    const item = selected;
    const input = event.currentTarget;

    if (!item || !(input instanceof HTMLInputElement)) {
      return;
    }

    commit(() => {
      updateInstance(doc, activeScene.id, item.instance.id, { visible: input.checked });
    });
  }

  function setOverrideNumber(field: 'width' | 'height', event: Event): void {
    const item = selected;
    const value = numberFrom(event);

    if (!item) {
      return;
    }

    if (value === null || value <= 0) {
      if (event.currentTarget instanceof HTMLInputElement) {
        event.currentTarget.value = String(item[field]);
      }
      return;
    }

    const overrides = { ...item.instance.overrides, [field]: value };
    commit(() => {
      updateInstance(doc, activeScene.id, item.instance.id, { overrides });
    });
  }

  function setOverrideColor(event: Event): void {
    const item = selected;
    const input = event.currentTarget;

    if (!item || !(input instanceof HTMLInputElement)) {
      return;
    }

    const value = input.value.toLowerCase();

    if (!/^#[0-9a-f]{6}$/.test(value)) {
      input.value = item.color;
      return;
    }

    commit(() => {
      updateInstance(doc, activeScene.id, item.instance.id, {
        overrides: { ...item.instance.overrides, color: value },
      });
    });
  }

  function setOverrideColorHex(event: Event): void {
    const item = selected;
    const input = event.currentTarget;

    if (!item || !(input instanceof HTMLInputElement)) {
      return;
    }

    const value = input.value.trim().toLowerCase();

    if (!/^#[0-9a-f]{6}$/.test(value)) {
      input.value = item.color;
      return;
    }

    commit(() => {
      updateInstance(doc, activeScene.id, item.instance.id, {
        overrides: { ...item.instance.overrides, color: value },
      });
    });
  }

  function clearOverride(field: OverrideField): void {
    const item = selected;

    if (!item?.instance.overrides) {
      return;
    }

    const overrides = { ...item.instance.overrides };
    delete overrides[field];

    commit(() => {
      updateInstance(doc, activeScene.id, item.instance.id, {
        overrides: Object.keys(overrides).length > 0 ? overrides : null,
      });
    });
  }

  function setTypeName(event: Event): void {
    const type = selectedObjectType;
    const input = event.currentTarget;

    if (!type || !(input instanceof HTMLInputElement)) {
      return;
    }

    const value = input.value.trim();

    if (!value) {
      input.value = type.name;
      return;
    }

    commit(() => {
      updateObject(doc, type.id, { name: value });
    });
  }

  function setTypeNumber(field: 'width' | 'height', event: Event): void {
    const type = selectedObjectType;
    const value = numberFrom(event);

    if (!type) {
      return;
    }

    if (value === null || value <= 0) {
      if (event.currentTarget instanceof HTMLInputElement) {
        event.currentTarget.value = String(type[field]);
      }
      return;
    }

    commit(() => {
      updateObject(doc, type.id, field === 'width' ? { width: value } : { height: value });
    });
  }

  function setTypeColor(event: Event): void {
    const type = selectedObjectType;
    const input = event.currentTarget;

    if (!type || !(input instanceof HTMLInputElement)) {
      return;
    }

    const value = input.value.toLowerCase();

    if (!/^#[0-9a-f]{6}$/.test(value)) {
      input.value = type.color;
      return;
    }

    commit(() => {
      updateObject(doc, type.id, { color: value });
    });
  }

  function setTypeColorHex(event: Event): void {
    const type = selectedObjectType;
    const input = event.currentTarget;

    if (!type || !(input instanceof HTMLInputElement)) {
      return;
    }

    const value = input.value.trim().toLowerCase();

    if (!/^#[0-9a-f]{6}$/.test(value)) {
      input.value = type.color;
      return;
    }

    commit(() => {
      updateObject(doc, type.id, { color: value });
    });
  }

  function setTypeOpacity(event: Event): void {
    const type = selectedObjectType;
    const value = numberFrom(event);

    if (!type) {
      return;
    }

    if (value === null || value < 0 || value > 1) {
      if (event.currentTarget instanceof HTMLInputElement) {
        event.currentTarget.value = String(type.opacity);
      }
      return;
    }

    commit(() => {
      updateObject(doc, type.id, { opacity: value });
    });
  }

  function setTypeProperty(key: string, value: PropertyValue): void {
    const type = selectedObjectType;

    if (!type) {
      return;
    }

    commit(() => {
      setObjectProperty(doc, type.id, key, value);
    });
  }

  function setScenePropertyValue(key: string, value: PropertyValue): void {
    commit(() => {
      setSceneProperty(doc, activeScene.id, key, value);
    });
  }

  function setLayerPropertyValue(key: string, value: PropertyValue): void {
    commit(() => {
      setLayerProperty(doc, activeScene.id, activeLayer.id, key, value);
    });
  }

  function setOverrideOpacity(value: number): void {
    const item = selected;

    if (!item) {
      return;
    }

    commit(() => {
      updateInstance(doc, activeScene.id, item.instance.id, {
        overrides: { ...item.instance.overrides, opacity: value },
      });
    });
  }

  function commitNumberProperty(
    descriptor: PropertyDescriptor,
    current: PropertyValue,
    apply: (value: PropertyValue) => void,
    event: Event,
  ): void {
    const input = event.currentTarget;

    if (descriptor.type !== 'number' || !(input instanceof HTMLInputElement)) {
      return;
    }

    const value = input.valueAsNumber;

    if (!Number.isFinite(value) || value < descriptor.min || value > descriptor.max) {
      input.value = String(current);
      return;
    }

    apply(value);
  }

  function commitTextProperty(
    descriptor: PropertyDescriptor,
    current: PropertyValue,
    apply: (value: PropertyValue) => void,
    event: Event,
  ): void {
    const input = event.currentTarget;

    if (
      (descriptor.type !== 'text' && descriptor.type !== 'url') ||
      !(input instanceof HTMLInputElement)
    ) {
      return;
    }

    const value = input.value;

    if (value.length > descriptor.maxLength) {
      input.value = String(current);
      return;
    }

    if (descriptor.type === 'url' && value !== '' && !/^https?:\/\/\S+$/i.test(value)) {
      input.value = String(current);
      return;
    }

    apply(value);
  }

  function commitColorProperty(
    current: PropertyValue,
    apply: (value: PropertyValue) => void,
    event: Event,
  ): void {
    const input = event.currentTarget;

    if (!(input instanceof HTMLInputElement)) {
      return;
    }

    const value = input.value.trim().toLowerCase();

    if (!/^#[0-9a-f]{6}$/.test(value)) {
      input.value = String(current);
      return;
    }

    apply(value);
  }

  function setResolution(event: Event): void {
    const input = event.currentTarget;

    if (!(input instanceof HTMLInputElement)) {
      return;
    }

    const width = doc.project.settings.resolution[0];
    const height = doc.project.settings.resolution[1];
    const value = input.valueAsNumber;

    if (!Number.isInteger(value) || value < MIN_RESOLUTION || value > MAX_RESOLUTION) {
      input.value = String(input.dataset.axis === 'width' ? width : height);
      return;
    }

    const next: [number, number] =
      input.dataset.axis === 'width' ? [value, height] : [width, value];

    commit(() => {
      doc.project.settings.resolution = next;
    });
  }

  function setBackground(event: Event): void {
    const input = event.currentTarget;

    if (!(input instanceof HTMLInputElement)) {
      return;
    }

    const value = input.value.toLowerCase();

    if (!/^#[0-9a-f]{6}$/.test(value)) {
      input.value = doc.project.settings.background;
      return;
    }

    commit(() => {
      doc.project.settings.background = value;
    });
  }

  function setBackgroundHex(event: Event): void {
    const input = event.currentTarget;

    if (!(input instanceof HTMLInputElement)) {
      return;
    }

    const value = input.value.trim().toLowerCase();

    if (!/^#[0-9a-f]{6}$/.test(value)) {
      input.value = doc.project.settings.background;
      return;
    }

    commit(() => {
      doc.project.settings.background = value;
    });
  }

  function setPixelArt(event: Event): void {
    const input = event.currentTarget;

    if (!(input instanceof HTMLInputElement)) {
      return;
    }

    commit(() => {
      doc.project.settings.pixelArt = input.checked;
    });
  }

  function zoomBy(factor: number): void {
    zoom = clamp(zoom * factor, ZOOM_MIN, ZOOM_MAX);
  }

  function fitView(): void {
    zoom = 1;
  }

  function handleWheel(event: WheelEvent): void {
    if (!event.ctrlKey) {
      return;
    }

    event.preventDefault();
    zoomBy(event.deltaY < 0 ? 1.12 : 1 / 1.12);
  }

  function clientToWorld(event: PointerEvent): { x: number; y: number } | null {
    const svg = viewport;

    if (!svg) {
      return null;
    }

    const point = svg.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    const matrix = svg.getScreenCTM();

    if (!matrix) {
      return null;
    }

    const local = point.matrixTransform(matrix.inverse());
    return { x: local.x, y: local.y };
  }

  function handleViewportPointerDown(event: PointerEvent): void {
    const target = event.target;

    if (!(target instanceof Element)) {
      return;
    }

    viewportFrame?.focus({ preventScroll: true });

    const node = target.closest('[data-object-id]');
    const objectId = node instanceof SVGElement ? node.dataset['objectId'] : undefined;

    if (!objectId) {
      selectedInstanceId = null;
      selectedObjectTypeId = null;
      return;
    }

    const item = allItems.find((candidate) => candidate.instance.id === objectId);

    if (item) {
      startDrag(event, item);
    }
  }

  interface DragState {
    readonly id: string;
    readonly sceneId: string;
    readonly offsetX: number;
    readonly offsetY: number;
    readonly width: number;
    readonly height: number;
    readonly snapshot: ProjectDocument;
    moved: boolean;
  }

  let drag: DragState | null = null;

  function startDrag(event: PointerEvent, item: ResolvedInstance): void {
    if (event.button !== 0) {
      return;
    }

    selectedInstanceId = item.instance.id;
    selectedObjectTypeId = null;
    activeLayerId = item.layer.id;

    if (item.layer.locked || !item.layer.visible) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    const world = clientToWorld(event);

    if (!world) {
      return;
    }

    drag = {
      id: item.instance.id,
      sceneId: activeScene.id,
      offsetX: world.x - item.instance.x,
      offsetY: world.y - item.instance.y,
      width: item.width,
      height: item.height,
      snapshot: snapshot(),
      moved: false,
    };

    window.addEventListener('pointermove', onDragMove);
    window.addEventListener('pointerup', endDrag, { once: true });
    window.addEventListener('pointercancel', endDrag, { once: true });
  }

  function onDragMove(event: PointerEvent): void {
    const current = drag;

    if (!current) {
      return;
    }

    const world = clientToWorld(event);
    const scene = doc.scenes[current.sceneId];
    const instance = scene?.instances.find((candidate) => candidate.id === current.id);

    if (!world || !instance) {
      return;
    }

    const [width, height] = resolution;
    const rawX = world.x - current.offsetX;
    const rawY = world.y - current.offsetY;
    const nextX = snapEnabled ? roundTo(rawX, SNAP_SIZE) : rawX;
    const nextY = snapEnabled ? roundTo(rawY, SNAP_SIZE) : rawY;
    const x = clamp(nextX, 0, Math.max(0, width - current.width));
    const y = clamp(nextY, 0, Math.max(0, height - current.height));

    if (x !== instance.x || y !== instance.y) {
      instance.x = x;
      instance.y = y;
      current.moved = true;
      revision += 1;
    }
  }

  function endDrag(): void {
    const current = drag;
    window.removeEventListener('pointermove', onDragMove);
    window.removeEventListener('pointerup', endDrag);
    window.removeEventListener('pointercancel', endDrag);

    if (current?.moved) {
      undoStack.push(current.snapshot);

      if (undoStack.length > HISTORY_LIMIT) {
        undoStack.shift();
      }

      redoStack = [];
      error = null;
    }

    drag = null;
  }

  function handleViewportKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      selectedInstanceId = null;
      selectedObjectTypeId = null;
      return;
    }

    const item = selected;

    if (!item || item.layer.locked) {
      return;
    }

    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      deleteSelected();
      return;
    }

    const distance = event.shiftKey ? 10 : 1;
    let dx = 0;
    let dy = 0;

    if (event.key === 'ArrowLeft') {
      dx = -distance;
    } else if (event.key === 'ArrowRight') {
      dx = distance;
    } else if (event.key === 'ArrowUp') {
      dy = -distance;
    } else if (event.key === 'ArrowDown') {
      dy = distance;
    } else {
      return;
    }

    event.preventDefault();
    const [width, height] = resolution;
    commit(() => {
      updateInstance(doc, activeScene.id, item.instance.id, {
        x: clamp(item.instance.x + dx, 0, Math.max(0, width - item.width)),
        y: clamp(item.instance.y + dy, 0, Math.max(0, height - item.height)),
      });
    });
  }

  function isEditable(target: EventTarget | null): boolean {
    return (
      target instanceof HTMLElement &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'SELECT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable)
    );
  }

  function handleGlobalKeyDown(event: KeyboardEvent): void {
    if (isEditable(event.target) || event.defaultPrevented) {
      return;
    }

    const modifier = event.ctrlKey || event.metaKey;

    if (modifier && event.key.toLowerCase() === 'z') {
      event.preventDefault();
      if (event.shiftKey) {
        redo();
      } else {
        undo();
      }
      return;
    }

    if (modifier && event.key.toLowerCase() === 'y') {
      event.preventDefault();
      redo();
      return;
    }

    if (modifier && event.key.toLowerCase() === 's') {
      event.preventDefault();
      saveFile();
      return;
    }

    if (modifier && event.key.toLowerCase() === 'd') {
      event.preventDefault();
      duplicateSelected();
      return;
    }

    if (event.key === 'Escape') {
      selectedInstanceId = null;
      selectedObjectTypeId = null;
    }
  }

  function flush(): void {
    try {
      localStorage.setItem(AUTOSAVE_KEY, serializeProject(snapshot()));
    } catch {
      // A closed tab cannot show an error; the autosave effect reports it.
    }
  }

  onMount(() => {
    try {
      const raw = localStorage.getItem(AUTOSAVE_KEY);

      if (raw) {
        loadDocument(parseProject(raw));
        saveState = 'saved';
        savedAt = new Date();
      }
    } catch (cause) {
      error = describeError(cause);
    }

    mounted = true;
    revision += 1;
    window.addEventListener('keydown', handleGlobalKeyDown);
    window.addEventListener('beforeunload', flush);

    return () => {
      window.removeEventListener('keydown', handleGlobalKeyDown);
      window.removeEventListener('beforeunload', flush);
      flush();
    };
  });

  $effect(() => {
    const scheduledRevision = revision;

    if (!mounted) {
      return;
    }

    saveState = 'saving';
    const timer = window.setTimeout(() => {
      if (scheduledRevision !== revision) {
        return;
      }

      try {
        localStorage.setItem(AUTOSAVE_KEY, serializeProject(snapshot()));
        saveState = 'saved';
        savedAt = new Date();
      } catch (cause) {
        saveState = 'error';
        error = `${m['editor.saveError']}: ${describeError(cause)}`;
      }
    }, 350);

    return () => window.clearTimeout(timer);
  });
</script>

{#snippet propertyField(
  descriptor: PropertyDescriptor,
  current: PropertyValue,
  idPrefix: string,
  apply: (value: PropertyValue) => void,
)}
  <div
    class="field"
    class:wide={descriptor.type !== 'number' && descriptor.type !== 'enum'}
    data-property={descriptor.key}
  >
    <label for={`${idPrefix}-${descriptor.key}`}>{label(descriptor.labelKey)}</label>

    {#if descriptor.type === 'number'}
      <input
        id={`${idPrefix}-${descriptor.key}`}
        type="number"
        min={descriptor.min}
        max={descriptor.max}
        step="any"
        value={current}
        onchange={(event) => commitNumberProperty(descriptor, current, apply, event)}
      />
    {:else if descriptor.type === 'boolean'}
      <label class="switch-row" for={`${idPrefix}-${descriptor.key}`}>
        <input
          id={`${idPrefix}-${descriptor.key}`}
          type="checkbox"
          checked={current === true}
          onchange={(event) => apply(event.currentTarget.checked)}
        />
        <span class="switch-track" aria-hidden="true"><span></span></span>
        <span aria-hidden="true">
          {current === true ? m['editor.booleanOn'] : m['editor.booleanOff']}
        </span>
      </label>
    {:else if descriptor.type === 'enum'}
      <select
        id={`${idPrefix}-${descriptor.key}`}
        value={String(current)}
        onchange={(event) => apply(event.currentTarget.value)}
      >
        {#each descriptor.options as option (option.value)}
          <option value={option.value}>{label(option.labelKey)}</option>
        {/each}
      </select>
    {:else if descriptor.type === 'color'}
      <div class="color-control">
        <input
          id={`${idPrefix}-${descriptor.key}`}
          type="color"
          value={String(current)}
          onchange={(event) => commitColorProperty(current, apply, event)}
        />
        <input
          class="hex-input"
          type="text"
          spellcheck="false"
          maxlength="7"
          value={String(current)}
          aria-label={m['editor.hexColor']}
          onchange={(event) => commitColorProperty(current, apply, event)}
        />
      </div>
    {:else}
      <input
        id={`${idPrefix}-${descriptor.key}`}
        type={descriptor.type === 'url' ? 'url' : 'text'}
        maxlength={descriptor.maxLength}
        spellcheck="false"
        value={String(current)}
        onchange={(event) => commitTextProperty(descriptor, current, apply, event)}
      />
    {/if}
  </div>
{/snippet}

<section class="editor" aria-labelledby="editor-title">
  <h2 id="editor-title" class="sr-only">{m['editor.title']}</h2>

  <div class="commandbar" role="toolbar" aria-label={m['editor.tabsLabel']}>
    <div class="project-identity">
      <span class="project-icon" aria-hidden="true">
        <Icon name="scene" size={16} />
      </span>
      <div class="project-meta">
        <strong title={doc.project.name}>{doc.project.name}</strong>
        <span>{activeScene.name} · {resolution[0]} × {resolution[1]}</span>
      </div>
    </div>

    <div class="command-groups">
      <div class="command-group" role="group" aria-label={m['editor.groupProject']}>
        <button
          type="button"
          class="cmd"
          data-action="new-project"
          title={m['editor.new']}
          onclick={newProject}
        >
          <Icon name="plus" size={18} />
          <span>{m['editor.newShort']}</span>
        </button>
        <button
          type="button"
          class="cmd"
          data-action="open-project"
          title={m['editor.open']}
          onclick={() => fileInput?.click()}
        >
          <Icon name="folder" size={18} />
          <span>{m['editor.openShort']}</span>
        </button>
        <input
          bind:this={fileInput}
          class="sr-only"
          type="file"
          accept=".json,.faisca.json,application/json"
          aria-label={m['editor.open']}
          onchange={openFile}
          tabindex="-1"
        />
        <button
          type="button"
          class="cmd"
          data-action="save-project"
          title={`${m['editor.save']} (Ctrl+S)`}
          aria-keyshortcuts="Control+S"
          onclick={saveFile}
        >
          <Icon name="save" size={18} />
          <span>{m['editor.saveShort']}</span>
        </button>
      </div>

      <div class="command-group" role="group" aria-label={m['editor.groupEdit']}>
        <button
          type="button"
          class="cmd"
          data-action="undo"
          title={`${m['editor.undo']} (Ctrl+Z)`}
          aria-keyshortcuts="Control+Z"
          disabled={!canUndo}
          onclick={undo}
        >
          <Icon name="undo" size={18} />
          <span>{m['editor.undo']}</span>
        </button>
        <button
          type="button"
          class="cmd"
          data-action="redo"
          title={`${m['editor.redo']} (Ctrl+Y)`}
          aria-keyshortcuts="Control+Y"
          disabled={!canRedo}
          onclick={redo}
        >
          <Icon name="redo" size={18} />
          <span>{m['editor.redo']}</span>
        </button>
      </div>

      <div class="command-group" role="group" aria-label={m['editor.groupScene']}>
        <button
          type="button"
          class="cmd primary"
          data-action="add-object"
          title={m['editor.addObject']}
          disabled={activeLayerBlocked}
          onclick={addInstanceFromSelection}
        >
          <Icon name="plus" size={18} />
          <span>{m['editor.objectShort']}</span>
        </button>
        <button
          type="button"
          class="cmd"
          data-action="add-scene-command"
          title={m['editor.addScene']}
          onclick={addSceneAction}
        >
          <Icon name="scene" size={18} />
          <span>{m['editor.sceneShort']}</span>
        </button>
        <button
          type="button"
          class="cmd"
          data-action="add-layer-command"
          title={m['editor.addLayer']}
          onclick={addLayerAction}
        >
          <Icon name="layers" size={18} />
          <span>{m['editor.layerShort']}</span>
        </button>
      </div>

      <div class="command-group" role="group" aria-label={m['editor.groupView']}>
        <button
          type="button"
          class="cmd"
          data-action="preview"
          aria-pressed={previewOpen}
          title={m['editor.preview']}
          onclick={() => (previewOpen = !previewOpen)}
        >
          <Icon name="preview" size={18} />
          <span>{m['editor.previewShort']}</span>
        </button>
      </div>
    </div>

    <div class="commandbar-tail">
      <p class="save-chip" data-state={saveState} title={saveStatus}>
        <span class="save-dot" aria-hidden="true"></span>
        <span>
          {saveState === 'saving'
            ? m['editor.saving']
            : saveState === 'error'
              ? m['editor.saveError']
              : m['editor.saved']}
        </span>
      </p>
    </div>
  </div>

  {#if error}
    <div class="notice" role="alert">
      <Icon name="warning" size={15} />
      <p>{error}</p>
      <button
        type="button"
        class="notice-close"
        aria-label={m['editor.close']}
        title={m['editor.close']}
        onclick={() => (error = null)}
      >
        <Icon name="close" size={13} />
      </button>
    </div>
  {/if}

  <div class="workbench" class:events-view={workspaceView === 'events'}>
    <aside class="left-dock" aria-label={m['editor.projectStructure']}>
      <section class="project-panel" aria-labelledby="project-panel-title">
        <div class="panel-head">
          <span class="panel-title">
            <Icon name="box" size={14} />
            <h3 id="project-panel-title">{m['editor.projectStructure']}</h3>
          </span>
          <span class="panel-count">{doc.project.scenes.length}</span>
        </div>

        <div class="panel-scroll">
          <section class="tree-section" aria-labelledby="scenes-title">
            <div class="section-head">
              <h4 id="scenes-title">{m['editor.scenes']}</h4>
              <button
                type="button"
                class="icon"
                data-action="add-scene"
                aria-label={m['editor.addScene']}
                title={m['editor.addScene']}
                onclick={addSceneAction}
              >
                <Icon name="plus" size={13} />
              </button>
            </div>

            <ul class="scene-list">
              {#each doc.project.scenes as sceneId (sceneId)}
                <li class:active={sceneId === activeSceneId} data-scene-id={sceneId}>
                  <button
                    type="button"
                    class="row-button"
                    aria-current={sceneId === activeSceneId ? 'true' : undefined}
                    onclick={() => selectScene(sceneId)}
                  >
                    <Icon name="scene" size={13} />
                    <span class="row-name">{doc.scenes[sceneId]?.name ?? sceneId}</span>
                    <span class="row-count">{doc.scenes[sceneId]?.instances.length ?? 0}</span>
                  </button>
                  <span class="row-actions">
                    <button
                      type="button"
                      class="icon danger"
                      aria-label={m['editor.deleteScene']}
                      title={m['editor.deleteScene']}
                      disabled={doc.project.scenes.length <= 1}
                      onclick={() => deleteSceneAction(sceneId)}
                    >
                      <Icon name="trash" size={12} />
                    </button>
                  </span>
                </li>
              {/each}
            </ul>
          </section>

          <section class="tree-section" aria-labelledby="types-title">
            <div class="section-head">
              <h4 id="types-title">{m['editor.objectTypes']}</h4>
              <span class="section-actions">
                <span class="section-count">{objectTypes.length}</span>
                <button
                  type="button"
                  class="icon"
                  data-action="toggle-object-kind-picker"
                  aria-label={m['editor.addObjectType']}
                  title={m['editor.addObjectType']}
                  aria-expanded={kindPickerOpen}
                  aria-controls="object-kind-picker"
                  bind:this={kindTrigger}
                  onclick={toggleKindPicker}
                  onkeydown={handleKindPickerKeyDown}
                >
                  <Icon name="plus" size={13} />
                </button>
              </span>
            </div>

            {#if kindPickerOpen}
              <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
              <div
                id="object-kind-picker"
                class="kind-picker"
                role="group"
                aria-label={m['editor.kindPickerTitle']}
                onkeydown={handleKindPickerKeyDown}
              >
                <div class="kind-picker-head">
                  <strong>{m['editor.kindPickerTitle']}</strong>
                  <button
                    type="button"
                    class="icon"
                    aria-label={m['editor.close']}
                    title={m['editor.close']}
                    onclick={() => {
                      kindPickerOpen = false;
                      kindTrigger?.focus();
                    }}
                  >
                    <Icon name="close" size={12} />
                  </button>
                </div>
                <p>{m['editor.kindPickerHint']}</p>
                <div class="kind-grid">
                  {#each OBJECT_KINDS as kind (kind)}
                    <button
                      type="button"
                      class="kind-option"
                      data-kind={kind}
                      title={label(OBJECT_KIND_INFO[kind].descriptionKey)}
                      onclick={() => addObjectType(kind)}
                    >
                      <span class="kind-icon" aria-hidden="true">
                        <Icon name={kindIcon(kind)} size={15} />
                      </span>
                      <span>{label(OBJECT_KIND_INFO[kind].labelKey)}</span>
                    </button>
                  {/each}
                </div>
              </div>
            {/if}

            <ul class="object-type-list">
              {#each objectTypes as type (type.id)}
                <li class:active={type.id === selectedObjectTypeId}>
                  <button
                    type="button"
                    class="row-button type-row"
                    aria-pressed={type.id === selectedObjectTypeId}
                    onclick={() => selectObjectType(type.id)}
                  >
                    <span class="type-mark" aria-hidden="true">
                      <Icon name={kindIcon(type.kind)} size={12} />
                    </span>
                    <span class="swatch" style:background={type.color} aria-hidden="true"></span>
                    <span class="row-name">{type.name}</span>
                    <span class="kind-label">{label(OBJECT_KIND_INFO[type.kind].labelKey)}</span>
                    <span class="row-count">{countTypeInstances(type.id)}</span>
                  </button>
                  <span class="row-actions">
                    <button
                      type="button"
                      class="icon"
                      data-action="add-instance"
                      aria-label={`${m['editor.addInstance']}: ${type.name}`}
                      title={m['editor.addInstance']}
                      disabled={activeLayerBlocked}
                      onclick={() => addInstanceOfType(type.id)}
                    >
                      <Icon name="plus" size={12} />
                    </button>
                  </span>
                </li>
              {/each}
            </ul>
          </section>

          <section class="tree-section" aria-labelledby="instances-title">
            <div class="section-head">
              <h4 id="instances-title">{m['editor.instancesInScene']}</h4>
              <span class="section-count">{allItems.length}</span>
            </div>

            {#if allItems.length === 0}
              <p class="empty-list">
                {m['editor.noObjects']}
                <span>{m['editor.noObjectsHint']}</span>
              </p>
            {:else}
              <ul class="object-list">
                {#each allItems as item (item.instance.id)}
                  <li
                    class:active={item.instance.id === selectedInstanceId}
                    data-instance-id={item.instance.id}
                  >
                    <button
                      type="button"
                      class="row-button object-row"
                      aria-pressed={item.instance.id === selectedInstanceId}
                      onclick={() => selectInstance(item)}
                    >
                      <span class="swatch" style:background={item.color} aria-hidden="true"></span>
                      <span class="row-name">{item.instance.name}</span>
                      <small>{item.layer.name}</small>
                    </button>
                    <span class="row-actions">
                      <button
                        type="button"
                        class="icon danger"
                        aria-label={`${m['editor.deleteObject']}: ${item.instance.name}`}
                        title={m['editor.deleteObject']}
                        onclick={() => {
                          selectInstance(item);
                          deleteSelected();
                        }}
                      >
                        <Icon name="trash" size={12} />
                      </button>
                    </span>
                  </li>
                {/each}
              </ul>
            {/if}
          </section>
        </div>
      </section>

      <section class="layers-panel" aria-labelledby="layers-title">
        <div class="panel-head">
          <span class="panel-title">
            <Icon name="layers" size={14} />
            <h3 id="layers-title">{m['editor.layers']}</h3>
          </span>
          <button
            type="button"
            class="icon"
            data-action="add-layer"
            aria-label={m['editor.addLayer']}
            title={m['editor.addLayer']}
            onclick={addLayerAction}
          >
            <Icon name="plus" size={13} />
          </button>
        </div>

        <ul class="layer-list">
          {#each layersTopDown as layer (layer.id)}
            <li class:active={layer.id === activeLayer.id} data-layer-id={layer.id}>
              <button
                type="button"
                class="toggle"
                aria-pressed={layer.visible}
                aria-label={`${m['editor.visible']}: ${layer.name}`}
                title={m['editor.visible']}
                onclick={() => toggleLayer(layer, 'visible')}
              >
                <Icon name={layer.visible ? 'eye' : 'eyeOff'} size={13} />
              </button>
              <button
                type="button"
                class="toggle"
                aria-pressed={layer.locked}
                aria-label={`${m['editor.locked']}: ${layer.name}`}
                title={m['editor.locked']}
                onclick={() => toggleLayer(layer, 'locked')}
              >
                <Icon name={layer.locked ? 'lock' : 'unlock'} size={13} />
              </button>
              <input
                class="layer-name"
                value={layer.name}
                aria-label={`${m['editor.layer']}: ${layer.name}`}
                onfocus={() => selectLayer(layer.id)}
                onchange={(event) => renameLayer(layer, event)}
              />
              <span class="row-actions">
                <button
                  type="button"
                  class="icon danger"
                  aria-label={m['editor.deleteLayer']}
                  title={activeScene.instances.some((instance) => instance.layerId === layer.id)
                    ? m['editor.deleteLayerBlocked']
                    : m['editor.deleteLayer']}
                  disabled={activeScene.layers.length <= 1 ||
                    activeScene.instances.some((instance) => instance.layerId === layer.id)}
                  onclick={() => deleteLayerAction(layer)}
                >
                  <Icon name="trash" size={12} />
                </button>
              </span>
            </li>
          {/each}
        </ul>
      </section>
    </aside>

    <div
      id="scene-viewport"
      class="stage-area"
      role="tabpanel"
      aria-labelledby={`scene-tab-${activeSceneId}`}
    >
      <h3 id="viewport-title" class="sr-only">{m['editor.viewportLabel']}</h3>

      <div class="document-tabs">
        <div class="scene-tabs">
          <div class="scene-tablist" role="tablist" aria-label={m['editor.openScenes']}>
            {#each doc.project.scenes as sceneId (sceneId)}
              <button
                id={`scene-tab-${sceneId}`}
                type="button"
                class="scene-tab"
                role="tab"
                aria-selected={sceneId === activeSceneId}
                aria-controls="scene-viewport"
                tabindex={sceneId === activeSceneId ? 0 : -1}
                onclick={() => selectScene(sceneId)}
                onkeydown={handleSceneTabKeyDown}
              >
                <Icon name="scene" size={12} />
                <span>{doc.scenes[sceneId]?.name ?? sceneId}</span>
              </button>
            {/each}
          </div>
          <button
            type="button"
            class="tab-add"
            data-action="add-scene-tab"
            aria-label={m['editor.addScene']}
            title={m['editor.addScene']}
            onclick={addSceneAction}
          >
            <Icon name="plus" size={13} />
          </button>
        </div>

        <div class="stage-context">
          <Icon name="layers" size={12} />
          <span>{activeLayer.name}</span>
        </div>

        <div class="view-switch" role="group" aria-label={m['editor.viewSwitch']}>
          <button
            type="button"
            class="view-tab"
            aria-pressed={workspaceView === 'scene'}
            data-view="scene"
            onclick={() => (workspaceView = 'scene')}
          >
            <Icon name="scene" size={12} />
            <span>{m['editor.sceneView']}</span>
          </button>
          <button
            type="button"
            class="view-tab"
            aria-pressed={workspaceView === 'events'}
            data-view="events"
            onclick={() => (workspaceView = 'events')}
          >
            <Icon name="events" size={12} />
            <span>{m['editor.eventsView']}</span>
          </button>
        </div>
      </div>

      {#if workspaceView === 'events'}
        <EventSheetPanel {doc} sceneId={activeSceneId} {m} onCommit={commit} />
      {:else}
        <div class="viewport-toolbar" role="toolbar" aria-label={m['editor.viewportTools']}>
          <div class="tool-group">
            <button
              type="button"
              class="tool active"
              aria-pressed="true"
              title={m['editor.selectTool']}
              onclick={() => viewportFrame?.focus({ preventScroll: true })}
            >
              <Icon name="cursor" size={14} />
              <span>{m['editor.selectTool']}</span>
            </button>
            <span class="tool-sep" aria-hidden="true"></span>
            <button
              type="button"
              class="tool"
              aria-pressed={gridVisible}
              title={m['editor.grid']}
              onclick={() => (gridVisible = !gridVisible)}
            >
              <Icon name="grid" size={14} />
              <span class="sr-only">{m['editor.grid']}</span>
            </button>
            <button
              type="button"
              class="tool"
              aria-pressed={snapEnabled}
              title={m['editor.snap']}
              onclick={() => (snapEnabled = !snapEnabled)}
            >
              <Icon name="snap" size={14} />
              <span class="sr-only">{m['editor.snap']}</span>
            </button>
          </div>

          <div class="tool-group">
            <button
              type="button"
              class="tool"
              aria-label={m['editor.zoomOut']}
              title={m['editor.zoomOut']}
              onclick={() => zoomBy(1 / 1.15)}
            >
              <Icon name="zoomOut" size={14} />
            </button>
            <button
              type="button"
              class="tool zoom-readout"
              aria-label={`${zoomPercent}% — ${m['editor.zoomFit']}`}
              title={m['editor.zoomFit']}
              onclick={fitView}
            >
              {zoomPercent}%
            </button>
            <button
              type="button"
              class="tool"
              aria-label={m['editor.zoomIn']}
              title={m['editor.zoomIn']}
              onclick={() => zoomBy(1.15)}
            >
              <Icon name="zoomIn" size={14} />
            </button>
            <button
              type="button"
              class="tool"
              aria-label={m['editor.zoomFit']}
              title={m['editor.zoomFit']}
              onclick={fitView}
            >
              <Icon name="fit" size={14} />
            </button>
          </div>
        </div>

        <div class="canvas-area" bind:clientWidth={canvasWidth} bind:clientHeight={canvasHeight}>
          <div class="canvas-surface">
            <div
              class="stage-shell"
              style:width={`${stageWidth + 20}px`}
              style:height={`${stageHeight + 20}px`}
            >
              <div class="ruler-corner" aria-hidden="true"></div>

              <div
                class="ruler ruler-horizontal"
                style:width={`${stageWidth}px`}
                aria-hidden="true"
              >
                {#each horizontalTicks as tick (tick)}
                  <span class="ruler-tick" style:left={`${tick * stageScale}px`}>
                    <span>{tick}</span>
                  </span>
                {/each}
              </div>

              <div
                class="ruler ruler-vertical"
                style:height={`${stageHeight}px`}
                aria-hidden="true"
              >
                {#each verticalTicks as tick (tick)}
                  <span class="ruler-tick ruler-tick-v" style:top={`${tick * stageScale}px`}>
                    <span>{tick}</span>
                  </span>
                {/each}
              </div>

              <div
                class="stage-frame"
                style:width={`${stageWidth}px`}
                style:height={`${stageHeight}px`}
              >
                <!--
                The viewport is a custom drawing surface with documented keyboard support:
                arrows nudge, Shift+arrows nudge 10 px, Delete removes and Escape clears.
                The object list and inspector provide the same operations as native controls.
              -->
                <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
                <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
                <div
                  bind:this={viewportFrame}
                  class="viewport-frame"
                  role="application"
                  tabindex="0"
                  aria-labelledby="viewport-title"
                  aria-describedby="viewport-hint"
                  onkeydown={handleViewportKeyDown}
                  onpointerdown={handleViewportPointerDown}
                  onwheel={handleWheel}
                >
                  <svg
                    bind:this={viewport}
                    class="viewport"
                    viewBox={`0 0 ${resolution[0]} ${resolution[1]}`}
                  >
                    <defs>
                      <pattern
                        id="faisca-grid-minor"
                        width="16"
                        height="16"
                        patternUnits="userSpaceOnUse"
                      >
                        <path
                          d="M 16 0 L 0 0 0 16"
                          fill="none"
                          stroke="rgb(255 255 255 / 4.5%)"
                          stroke-width="1"
                        ></path>
                      </pattern>
                      <pattern
                        id="faisca-grid-major"
                        width="64"
                        height="64"
                        patternUnits="userSpaceOnUse"
                      >
                        <path
                          d="M 64 0 L 0 0 0 64"
                          fill="none"
                          stroke="rgb(255 255 255 / 9%)"
                          stroke-width="1"
                        ></path>
                      </pattern>
                    </defs>

                    <rect
                      x="0"
                      y="0"
                      width={resolution[0]}
                      height={resolution[1]}
                      fill={doc.project.settings.background}
                    ></rect>

                    {#if gridVisible}
                      <rect
                        x="0"
                        y="0"
                        width={resolution[0]}
                        height={resolution[1]}
                        fill="url(#faisca-grid-minor)"
                        pointer-events="none"
                      ></rect>
                      <rect
                        x="0"
                        y="0"
                        width={resolution[0]}
                        height={resolution[1]}
                        fill="url(#faisca-grid-major)"
                        pointer-events="none"
                      ></rect>
                    {/if}

                    {#each drawItems as item (item.instance.id)}
                      <g
                        class="object"
                        class:locked={item.layer.locked}
                        class:nonvisual={!item.renderable}
                        data-object-id={item.instance.id}
                      >
                        <rect
                          class="object-body"
                          x={item.instance.x}
                          y={item.instance.y}
                          width={item.width}
                          height={item.height}
                          fill={layerColor(item)}
                          fill-opacity={(item.renderable ? item.opacity : 0.14) *
                            layerOpacity(item)}
                        ></rect>
                        <title>
                          {item.instance.name} · {label(OBJECT_KIND_INFO[item.kind].labelKey)}
                        </title>

                        {#if !item.renderable}
                          <text
                            class="logic-label"
                            x={item.instance.x + 6}
                            y={item.instance.y + 16}
                          >
                            {label(OBJECT_KIND_INFO[item.kind].labelKey)}
                          </text>
                        {/if}
                        {#if item.instance.id === selectedInstanceId}
                          <rect
                            class="selection-outline"
                            x={item.instance.x - selectionOffset}
                            y={item.instance.y - selectionOffset}
                            width={item.width + selectionOffset * 2}
                            height={item.height + selectionOffset * 2}
                          ></rect>
                          <rect
                            class="selection-handle"
                            x={item.instance.x - selectionHandle / 2}
                            y={item.instance.y - selectionHandle / 2}
                            width={selectionHandle}
                            height={selectionHandle}
                          ></rect>
                          <rect
                            class="selection-handle"
                            x={item.instance.x + item.width - selectionHandle / 2}
                            y={item.instance.y - selectionHandle / 2}
                            width={selectionHandle}
                            height={selectionHandle}
                          ></rect>
                          <rect
                            class="selection-handle"
                            x={item.instance.x - selectionHandle / 2}
                            y={item.instance.y + item.height - selectionHandle / 2}
                            width={selectionHandle}
                            height={selectionHandle}
                          ></rect>
                          <rect
                            class="selection-handle"
                            x={item.instance.x + item.width - selectionHandle / 2}
                            y={item.instance.y + item.height - selectionHandle / 2}
                            width={selectionHandle}
                            height={selectionHandle}
                          ></rect>
                        {/if}
                      </g>
                    {/each}
                  </svg>
                </div>

                {#if allItems.length === 0}
                  <div class="stage-empty">
                    <span class="empty-mark" aria-hidden="true">
                      <Icon name="plus" size={17} />
                    </span>
                    <strong>{m['editor.emptySceneTitle']}</strong>
                    <p>{m['editor.emptySceneBody']}</p>
                    <button
                      type="button"
                      class="empty-action"
                      data-action="empty-add-object"
                      disabled={activeLayerBlocked}
                      title={activeLayerBlocked ? m['editor.layerBlocked'] : m['editor.addObject']}
                      onclick={addInstanceFromSelection}
                    >
                      <Icon name="plus" size={13} />
                      <span>{m['editor.emptySceneAction']}</span>
                    </button>
                  </div>
                {/if}
              </div>
            </div>
          </div>

          <div class="canvas-hud" aria-hidden="true">
            <span>{activeLayer.name}</span>
            <span>{resolution[0]} × {resolution[1]}</span>
          </div>
        </div>

        <p id="viewport-hint" class="sr-only">{m['editor.viewportHint']}</p>
      {/if}
    </div>

    {#if workspaceView === 'scene'}
      <aside class="inspector" aria-labelledby="inspector-title">
        <div class="inspector-head">
          <div>
            <p class="inspector-eyebrow">{m['editor.properties']}</p>
            <h3 id="inspector-title">{inspectorTitle}</h3>
          </div>
          <span class="inspector-badge">
            {#if selected}
              {m['editor.instance']}
            {:else if selectedObjectType}
              {m['editor.sharedType']}
            {:else}
              {m['editor.format']} {doc.formatVersion}
            {/if}
          </span>
        </div>

        <div class="inspector-scroll">
          {#if selected}
            <div class="identity">
              <span class="identity-swatch" style:background={selected.color} aria-hidden="true"
              ></span>
              <div>
                <strong title={selected.instance.name}>{selected.instance.name}</strong>
                <span>
                  {selected.object.name} · {label(OBJECT_KIND_INFO[selected.kind].labelKey)} · {selected
                    .layer.name}
                </span>
              </div>
            </div>

            <section class="inspector-section" aria-labelledby="instance-section-title">
              <h4 id="instance-section-title">{m['editor.instance']}</h4>
              <div class="field-grid">
                <div class="field wide">
                  <label for="instance-name">{m['editor.name']}</label>
                  <input
                    id="instance-name"
                    type="text"
                    data-field="name"
                    value={selected.instance.name}
                    onchange={setSelectedName}
                  />
                </div>
                <div class="field wide">
                  <label for="instance-layer">{m['editor.layer']}</label>
                  <select
                    id="instance-layer"
                    data-field="layer"
                    value={selected.instance.layerId}
                    onchange={setSelectedLayer}
                  >
                    {#each activeScene.layers as layer (layer.id)}
                      <option value={layer.id}>{layer.name}</option>
                    {/each}
                  </select>
                </div>
                <div class="field wide">
                  <label class="switch-row" for="instance-visible">
                    <input
                      id="instance-visible"
                      type="checkbox"
                      data-field="visible"
                      checked={selected.instance.visible}
                      onchange={setSelectedVisible}
                    />
                    <span class="switch-track" aria-hidden="true"><span></span></span>
                    <span>{m['editor.visible']}</span>
                  </label>
                </div>
              </div>
            </section>

            <section class="inspector-section" aria-labelledby="transform-section-title">
              <h4 id="transform-section-title">{m['editor.transform']}</h4>
              <div class="field-grid">
                <div class="field">
                  <label for="instance-x">{m['editor.x']}</label>
                  <input
                    id="instance-x"
                    type="number"
                    step="1"
                    data-field="x"
                    value={selected.instance.x}
                    onchange={(event) => setSelectedNumber('x', event)}
                  />
                </div>
                <div class="field">
                  <label for="instance-y">{m['editor.y']}</label>
                  <input
                    id="instance-y"
                    type="number"
                    step="1"
                    data-field="y"
                    value={selected.instance.y}
                    onchange={(event) => setSelectedNumber('y', event)}
                  />
                </div>
                <div class="field">
                  <label for="instance-width">{m['editor.width']}</label>
                  <div class="control">
                    <input
                      id="instance-width"
                      type="number"
                      min="1"
                      step="1"
                      data-field="width"
                      value={selected.width}
                      onchange={(event) => setOverrideNumber('width', event)}
                    />
                    {#if selected.instance.overrides?.width !== undefined}
                      <button
                        type="button"
                        class="field-reset"
                        aria-label={m['editor.useDefault']}
                        title={m['editor.useDefault']}
                        onclick={() => clearOverride('width')}
                      >
                        <Icon name="undo" size={12} />
                      </button>
                    {/if}
                  </div>
                </div>
                <div class="field">
                  <label for="instance-height">{m['editor.height']}</label>
                  <div class="control">
                    <input
                      id="instance-height"
                      type="number"
                      min="1"
                      step="1"
                      data-field="height"
                      value={selected.height}
                      onchange={(event) => setOverrideNumber('height', event)}
                    />
                    {#if selected.instance.overrides?.height !== undefined}
                      <button
                        type="button"
                        class="field-reset"
                        aria-label={m['editor.useDefault']}
                        title={m['editor.useDefault']}
                        onclick={() => clearOverride('height')}
                      >
                        <Icon name="undo" size={12} />
                      </button>
                    {/if}
                  </div>
                </div>
                <div class="field">
                  <label for="instance-z">{m['editor.z']}</label>
                  <input
                    id="instance-z"
                    type="number"
                    step="1"
                    data-field="z"
                    value={selected.instance.z}
                    onchange={(event) => setSelectedNumber('z', event)}
                  />
                </div>
              </div>
            </section>

            <section class="inspector-section" aria-labelledby="appearance-section-title">
              <h4 id="appearance-section-title">{m['editor.appearance']}</h4>
              <div class="field-grid">
                <div class="field wide">
                  <label for="instance-color">{m['editor.color']}</label>
                  <div class="color-control">
                    <input
                      id="instance-color"
                      type="color"
                      data-field="color"
                      value={selected.color}
                      onchange={setOverrideColor}
                    />
                    <input
                      class="hex-input"
                      type="text"
                      spellcheck="false"
                      maxlength="7"
                      data-field="color-hex"
                      value={selected.color}
                      aria-label={m['editor.hexColor']}
                      onchange={setOverrideColorHex}
                    />
                    {#if selected.instance.overrides?.color !== undefined}
                      <button
                        type="button"
                        class="field-reset"
                        aria-label={m['editor.useDefault']}
                        title={m['editor.useDefault']}
                        onclick={() => clearOverride('color')}
                      >
                        <Icon name="undo" size={12} />
                      </button>
                    {/if}
                  </div>
                </div>
                <div class="field">
                  <label for="instance-opacity">{m['property.opacity']}</label>
                  <div class="control">
                    <input
                      id="instance-opacity"
                      type="number"
                      min="0"
                      max="1"
                      step="0.05"
                      data-field="opacity"
                      value={selected.opacity}
                      onchange={(event) => {
                        const value = numberFrom(event);

                        if (value === null || value < 0 || value > 1) {
                          if (event.currentTarget instanceof HTMLInputElement) {
                            event.currentTarget.value = String(selected.opacity);
                          }
                          return;
                        }

                        setOverrideOpacity(value);
                      }}
                    />
                    {#if selected.instance.overrides?.opacity !== undefined}
                      <button
                        type="button"
                        class="field-reset"
                        aria-label={m['editor.useDefault']}
                        title={m['editor.useDefault']}
                        onclick={() => clearOverride('opacity')}
                      >
                        <Icon name="undo" size={12} />
                      </button>
                    {/if}
                  </div>
                </div>
              </div>
            </section>

            <section class="inspector-section" aria-labelledby="shared-type-section-title">
              <h4 id="shared-type-section-title">{m['editor.sharedType']}</h4>
              <div class="type-link">
                <span
                  class="identity-swatch"
                  style:background={selected.object.color}
                  aria-hidden="true"
                ></span>
                <div class="type-link-copy">
                  <strong>{selected.object.name}</strong>
                  <span>{selected.object.width} × {selected.object.height}</span>
                </div>
                <button
                  type="button"
                  class="link-button"
                  onclick={() => selectObjectType(selected.object.id)}
                >
                  {m['editor.editType']}
                  <Icon name="chevronRight" size={11} />
                </button>
              </div>
              <p class="note">{m['editor.sharedObject']}</p>
            </section>

            <div class="inspector-actions">
              <button
                type="button"
                class="action-button"
                data-action="duplicate"
                onclick={duplicateSelected}
              >
                <Icon name="copy" size={13} />
                <span>{m['editor.duplicate']}</span>
              </button>
              <button
                type="button"
                class="action-button danger"
                data-action="delete-object"
                onclick={deleteSelected}
              >
                <Icon name="trash" size={13} />
                <span>{m['editor.deleteObject']}</span>
              </button>
            </div>
          {:else if selectedObjectType}
            <div class="identity">
              <span class="identity-swatch type-swatch" style:background={selectedObjectType.color}>
                <Icon name={kindIcon(selectedObjectType.kind)} size={16} />
              </span>
              <div>
                <strong>{selectedObjectType.name}</strong>
                <span>
                  {selectedKindInfo ? label(selectedKindInfo.labelKey) : ''} · {selectedTypeUsage}
                  {selectedTypeUsage === 1 ? m['editor.typeUsageOne'] : m['editor.typeUsage']}
                </span>
              </div>
            </div>

            <section class="inspector-section" aria-labelledby="type-section-title">
              <h4 id="type-section-title">{m['editor.sharedType']}</h4>
              <div class="field-grid">
                <div class="field wide">
                  <label for="type-name">{m['editor.name']}</label>
                  <input
                    id="type-name"
                    type="text"
                    data-field="type-name"
                    value={selectedObjectType.name}
                    onchange={setTypeName}
                  />
                </div>
                <div class="field wide">
                  <span class="field-label">{m['editor.objectKind']}</span>
                  <p class="kind-readout" data-field="type-kind">
                    <Icon name={kindIcon(selectedObjectType.kind)} size={14} />
                    <span>
                      {selectedKindInfo
                        ? label(selectedKindInfo.labelKey)
                        : selectedObjectType.kind}
                    </span>
                  </p>
                </div>
                <div class="field">
                  <label for="type-width">{m['editor.width']}</label>
                  <input
                    id="type-width"
                    type="number"
                    min="1"
                    step="1"
                    data-field="type-width"
                    value={selectedObjectType.width}
                    onchange={(event) => setTypeNumber('width', event)}
                  />
                </div>
                <div class="field">
                  <label for="type-height">{m['editor.height']}</label>
                  <input
                    id="type-height"
                    type="number"
                    min="1"
                    step="1"
                    data-field="type-height"
                    value={selectedObjectType.height}
                    onchange={(event) => setTypeNumber('height', event)}
                  />
                </div>
                <div class="field">
                  <label for="type-opacity">{m['property.opacity']}</label>
                  <input
                    id="type-opacity"
                    type="number"
                    min="0"
                    max="1"
                    step="0.05"
                    data-field="type-opacity"
                    value={selectedObjectType.opacity}
                    onchange={setTypeOpacity}
                  />
                </div>
                <div class="field wide">
                  <label for="type-color">{m['editor.color']}</label>
                  <div class="color-control">
                    <input
                      id="type-color"
                      type="color"
                      data-field="type-color"
                      value={selectedObjectType.color}
                      onchange={setTypeColor}
                    />
                    <input
                      class="hex-input"
                      type="text"
                      spellcheck="false"
                      maxlength="7"
                      data-field="type-color-hex"
                      value={selectedObjectType.color}
                      aria-label={m['editor.hexColor']}
                      onchange={setTypeColorHex}
                    />
                  </div>
                </div>
              </div>
              <p class="note">{m['editor.kindFixed']}</p>
            </section>

            <section class="inspector-section" aria-labelledby="type-properties-title">
              <h4 id="type-properties-title">{m['editor.typeProperties']}</h4>
              <div class="field-grid">
                {#each objectPropertyDescriptors as descriptor (descriptor.key)}
                  {@render propertyField(
                    descriptor,
                    selectedObjectType.properties[descriptor.key] ??
                      (descriptor.type === 'number' ? 0 : ''),
                    'type',
                    (value) => setTypeProperty(descriptor.key, value),
                  )}
                {/each}
              </div>
              <p class="note">
                {selectedKindInfo ? label(selectedKindInfo.descriptionKey) : ''}
                {#if selectedKindInfo && !selectedKindInfo.renderable}
                  <span class="note-extra">{m['editor.visualOnly']}</span>
                {/if}
              </p>
            </section>

            <div class="inspector-actions">
              <button
                type="button"
                class="action-button accent"
                data-action="inspector-add-instance"
                disabled={activeLayerBlocked}
                title={activeLayerBlocked ? m['editor.layerBlocked'] : m['editor.addInstance']}
                onclick={() => addInstanceOfType(selectedObjectType.id)}
              >
                <Icon name="plus" size={13} />
                <span>{m['editor.addInstance']}</span>
              </button>
              <button
                type="button"
                class="action-button"
                data-action="duplicate-type"
                onclick={duplicateObjectTypeAction}
              >
                <Icon name="copy" size={13} />
                <span>{m['editor.duplicateType']}</span>
              </button>
              <button
                type="button"
                class="action-button danger"
                data-action="delete-type"
                disabled={selectedTypeUsage > 0}
                title={selectedTypeUsage > 0 ? m['editor.deleteTypeInUse'] : m['editor.deleteType']}
                onclick={deleteObjectTypeAction}
              >
                <Icon name="trash" size={13} />
                <span>{m['editor.deleteType']}</span>
              </button>
            </div>
          {:else}
            <div class="identity">
              <span
                class="identity-swatch"
                style:background={doc.project.settings.background}
                aria-hidden="true"
              ></span>
              <div>
                <strong>{doc.project.name}</strong>
                <span>{activeScene.name}</span>
              </div>
            </div>

            <section class="inspector-section" aria-labelledby="project-section-title">
              <h4 id="project-section-title">{m['editor.projectSettings']}</h4>
              <div class="field-grid">
                <div class="field wide">
                  <label for="project-name">{m['editor.projectName']}</label>
                  <input
                    id="project-name"
                    type="text"
                    data-field="project-name"
                    value={doc.project.name}
                    onchange={renameProject}
                  />
                </div>
              </div>
            </section>

            <section class="inspector-section" aria-labelledby="presentation-section-title">
              <h4 id="presentation-section-title">{m['editor.presentation']}</h4>
              <div class="field-grid">
                <div class="field">
                  <label for="resolution-width">{m['editor.width']}</label>
                  <input
                    id="resolution-width"
                    type="number"
                    min={MIN_RESOLUTION}
                    max={MAX_RESOLUTION}
                    step="1"
                    data-axis="width"
                    data-field="resolution-width"
                    value={resolution[0]}
                    onchange={setResolution}
                  />
                </div>
                <div class="field">
                  <label for="resolution-height">{m['editor.height']}</label>
                  <input
                    id="resolution-height"
                    type="number"
                    min={MIN_RESOLUTION}
                    max={MAX_RESOLUTION}
                    step="1"
                    data-axis="height"
                    data-field="resolution-height"
                    value={resolution[1]}
                    onchange={setResolution}
                  />
                </div>
                <div class="field wide">
                  <label for="project-background">{m['editor.background']}</label>
                  <div class="color-control">
                    <input
                      id="project-background"
                      type="color"
                      data-field="background"
                      value={doc.project.settings.background}
                      onchange={setBackground}
                    />
                    <input
                      class="hex-input"
                      type="text"
                      spellcheck="false"
                      maxlength="7"
                      data-field="background-hex"
                      value={doc.project.settings.background}
                      aria-label={m['editor.hexColor']}
                      onchange={setBackgroundHex}
                    />
                  </div>
                </div>
                <div class="field wide">
                  <label class="switch-row" for="pixel-art">
                    <input
                      id="pixel-art"
                      type="checkbox"
                      data-field="pixel-art"
                      checked={doc.project.settings.pixelArt}
                      onchange={setPixelArt}
                    />
                    <span class="switch-track" aria-hidden="true"><span></span></span>
                    <span>{m['editor.pixelArt']}</span>
                  </label>
                </div>
              </div>
              <p class="note">{m['editor.autosaveNote']}</p>
            </section>

            <section class="inspector-section" aria-labelledby="scene-properties-title">
              <h4 id="scene-properties-title">{m['editor.sceneProperties']}</h4>
              <div class="field-grid">
                <div class="field wide">
                  <label for="scene-name">{m['editor.sceneName']}</label>
                  <input
                    id="scene-name"
                    type="text"
                    data-field="scene-name"
                    value={activeScene.name}
                    onchange={renameScene}
                  />
                </div>
                {#each SCENE_PROPERTY_DESCRIPTORS as descriptor (descriptor.key)}
                  {@render propertyField(
                    descriptor,
                    activeScene.properties[descriptor.key] ??
                      (descriptor.type === 'number' ? 0 : ''),
                    'scene',
                    (value) => setScenePropertyValue(descriptor.key, value),
                  )}
                {/each}
              </div>
            </section>

            <section class="inspector-section" aria-labelledby="layer-properties-title">
              <h4 id="layer-properties-title">{m['editor.layerProperties']}</h4>
              <p class="section-note">{m['editor.activeLayerHint']}</p>
              <div class="field-grid">
                {#each LAYER_PROPERTY_DESCRIPTORS as descriptor (descriptor.key)}
                  {@render propertyField(
                    descriptor,
                    activeLayer.properties[descriptor.key] ??
                      (descriptor.type === 'number' ? 0 : ''),
                    'layer',
                    (value) => setLayerPropertyValue(descriptor.key, value),
                  )}
                {/each}
              </div>
            </section>
          {/if}
        </div>
      </aside>
    {/if}
  </div>

  <footer class="statusbar">
    <div class="status-left">
      <span class="status-save" data-state={saveState} aria-live="polite" title={saveStatus}>
        <span class="status-dot" aria-hidden="true"></span>
        <span>{saveStatus}</span>
      </span>
      <span class="status-sep" aria-hidden="true"></span>
      <span>{m['editor.format']} {doc.formatVersion}</span>
      <span class="status-muted">{m['editor.statusEncoding']}</span>
    </div>

    <p class="status-center">
      {#if workspaceView === 'events'}
        {activeSheet.events.length}
        {m['events.eventCount']} · {activeSheet.variables.length}
        {m['events.variables']}
      {:else if selected}
        {selectionReadout}
      {:else}
        {m['editor.viewportHint']}
      {/if}
    </p>

    <div class="status-right">
      <span>{allItems.length} {m['editor.statusObjects']}</span>
      <span>{resolution[0]} × {resolution[1]}</span>
      <span class="status-zoom">{zoomPercent}%</span>
      <span class="status-offline">{m['editor.statusOffline']}</span>
    </div>
  </footer>

  {#if previewOpen}
    <PreviewPanel {doc} sceneId={activeSceneId} {m} onClose={() => (previewOpen = false)} />
  {/if}
</section>

<style>
  .editor {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
    background: var(--bg);
  }

  .commandbar {
    display: flex;
    align-items: stretch;
    flex: none;
    height: 58px;
    padding: 0 10px;
    border-bottom: 1px solid var(--border);
    background: var(--surface);
    box-shadow: var(--shadow-panel);
  }

  .project-identity {
    display: flex;
    align-items: center;
    gap: 9px;
    width: 224px;
    min-width: 180px;
    padding-right: 12px;
    border-right: 1px solid var(--border);
  }

  .project-icon {
    display: grid;
    width: 30px;
    height: 30px;
    flex: none;
    place-items: center;
    border: 1px solid var(--border);
    border-radius: 7px;
    background: var(--surface-2);
    color: var(--accent);
  }

  .project-meta {
    display: grid;
    min-width: 0;
  }

  .project-meta strong {
    overflow: hidden;
    color: var(--fg-strong);
    font-size: 11.5px;
    font-weight: 650;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .project-meta span {
    overflow: hidden;
    color: var(--muted-2);
    font-family: var(--font-mono);
    font-size: 9px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .command-groups {
    display: flex;
    flex: 1;
    align-items: stretch;
    min-width: 0;
    overflow-x: auto;
    overflow-y: hidden;
  }

  .command-group {
    display: flex;
    flex: none;
    align-items: center;
    gap: 1px;
    padding: 0 7px;
    border-right: 1px solid var(--border);
  }

  .command-group:last-child {
    border-right: 0;
  }

  .cmd {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    width: 51px;
    height: 43px;
    padding: 2px;
    border: 1px solid transparent;
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--muted);
    font-size: 9.5px;
    font-weight: 550;
    line-height: 1.1;
    white-space: nowrap;
    cursor: pointer;
  }

  .cmd:hover:not(:disabled) {
    border-color: var(--border);
    background: var(--surface-3);
    color: var(--fg);
  }

  .cmd:active:not(:disabled) {
    background: var(--surface-4);
  }

  .cmd:disabled {
    opacity: 0.32;
    cursor: not-allowed;
  }

  .cmd.primary {
    border-color: #ffb877;
    background: linear-gradient(180deg, #ffad64, #ef8a39);
    color: #241407;
    box-shadow:
      0 1px 0 rgb(255 255 255 / 28%) inset,
      0 4px 12px rgb(239 138 57 / 18%);
  }

  .cmd.primary:hover:not(:disabled) {
    border-color: #ffd0a1;
    background: linear-gradient(180deg, #ffb977, #f39445);
    color: #180d04;
  }

  .commandbar-tail {
    display: flex;
    flex: none;
    align-items: center;
    padding-left: 12px;
  }

  .save-chip {
    display: flex;
    align-items: center;
    gap: 5px;
    margin: 0;
    color: var(--muted-2);
    font-size: 9.5px;
    white-space: nowrap;
  }

  .save-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--success);
  }

  .save-chip[data-state='saving'] .save-dot {
    background: var(--warning);
    animation: pulse 1s ease-in-out infinite;
  }

  .save-chip[data-state='error'] .save-dot {
    background: var(--danger);
  }

  .save-chip[data-state='idle'] .save-dot {
    background: var(--muted-2);
  }

  .notice {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    flex: none;
    margin: 6px 8px 0;
    padding: 7px 9px;
    border: 1px solid var(--danger);
    border-radius: var(--radius-sm);
    background: var(--danger-soft);
    color: var(--danger);
    font-size: 11px;
  }

  .notice p {
    flex: 1;
    margin: 0;
    overflow-wrap: anywhere;
  }

  .notice-close {
    display: grid;
    width: 20px;
    height: 20px;
    flex: none;
    place-items: center;
    padding: 0;
    border: 0;
    border-radius: 4px;
    background: transparent;
    color: inherit;
    cursor: pointer;
  }

  .notice-close:hover {
    background: rgb(255 255 255 / 8%);
  }

  .workbench {
    display: grid;
    grid-template-columns: 258px minmax(0, 1fr) 292px;
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }

  .workbench.events-view {
    grid-template-columns: 258px minmax(0, 1fr);
  }

  .left-dock {
    display: flex;
    flex-direction: column;
    min-height: 0;
    border-right: 1px solid var(--border);
    background: var(--surface);
  }

  .project-panel {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
  }

  .layers-panel {
    display: flex;
    flex: none;
    flex-direction: column;
    max-height: 218px;
    border-top: 1px solid var(--border);
    background: var(--surface-2);
  }

  .panel-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex: none;
    height: 34px;
    padding: 0 7px 0 10px;
    border-bottom: 1px solid var(--border);
  }

  .panel-title {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
    color: var(--muted-2);
  }

  .panel-title h3 {
    margin: 0;
    color: var(--muted);
    font-size: 9.5px;
    font-weight: 650;
    letter-spacing: 0.075em;
    text-transform: uppercase;
  }

  .panel-count {
    padding: 1px 5px;
    border: 1px solid var(--border);
    border-radius: 999px;
    color: var(--muted-2);
    font-family: var(--font-mono);
    font-size: 8.5px;
  }

  .panel-scroll {
    flex: 1;
    min-height: 0;
    padding: 6px 6px 12px;
    overflow: auto;
  }

  .tree-section + .tree-section {
    margin-top: 9px;
    padding-top: 8px;
    border-top: 1px solid var(--border);
  }

  .section-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 22px;
    padding: 0 2px 3px 5px;
  }

  .section-head h4 {
    margin: 0;
    color: var(--muted-2);
    font-size: 9px;
    font-weight: 650;
    letter-spacing: 0.07em;
    text-transform: uppercase;
  }

  .section-count {
    color: var(--muted-2);
    font-family: var(--font-mono);
    font-size: 8.5px;
  }

  .section-actions {
    display: flex;
    align-items: center;
    gap: 2px;
  }

  .kind-picker {
    margin: 2px 2px 7px;
    padding: 8px;
    border: 1px solid var(--accent-border);
    border-radius: 7px;
    background: linear-gradient(180deg, var(--accent-soft), transparent 64%), var(--surface-2);
  }

  .kind-picker-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .kind-picker-head strong {
    font-size: 10.5px;
    font-weight: 650;
  }

  .kind-picker p {
    margin: 4px 0 7px;
    color: var(--muted-2);
    font-size: 9.5px;
    line-height: 1.45;
  }

  .kind-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 3px;
  }

  .kind-option {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
    height: 29px;
    padding: 0 6px;
    border: 1px solid var(--border);
    border-radius: 5px;
    background: var(--surface);
    color: var(--fg);
    font-size: 10px;
    text-align: left;
    cursor: pointer;
  }

  .kind-option:hover {
    border-color: var(--border-strong);
    background: var(--surface-3);
  }

  .kind-option:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 1px;
  }

  .kind-option > span:last-child {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .kind-icon,
  .type-mark {
    display: grid;
    flex: none;
    place-items: center;
    color: var(--muted-2);
  }

  .type-mark {
    width: 18px;
    height: 18px;
    border: 1px solid var(--border);
    border-radius: 4px;
    background: var(--surface-2);
  }

  .kind-label {
    flex: none;
    max-width: 62px;
    overflow: hidden;
    color: var(--muted-2);
    font-size: 8.5px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  ul {
    display: grid;
    gap: 1px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .scene-list li,
  .object-type-list li,
  .object-list li {
    display: flex;
    align-items: center;
    min-width: 0;
    border: 1px solid transparent;
    border-radius: 5px;
  }

  .scene-list li:hover,
  .object-type-list li:hover,
  .object-list li:hover {
    background: var(--surface-2);
  }

  .scene-list li.active,
  .object-type-list li.active,
  .object-list li.active {
    border-color: var(--accent-border);
    background: var(--accent-soft);
  }

  .row-button {
    display: flex;
    align-items: center;
    gap: 6px;
    flex: 1;
    min-width: 0;
    height: 27px;
    padding: 0 5px;
    overflow: hidden;
    border: 0;
    border-radius: 4px;
    background: transparent;
    color: var(--fg);
    font-size: 11px;
    text-align: left;
    cursor: pointer;
  }

  .row-button :global(.ui-icon) {
    color: var(--muted-2);
  }

  .row-button:hover,
  .row-button[aria-pressed='true'] {
    color: var(--fg-strong);
  }

  .scene-list li.active .row-button,
  .object-list li.active .row-button {
    color: var(--accent-strong);
  }

  .scene-list li.active .row-button :global(.ui-icon),
  .object-list li.active .row-button :global(.ui-icon) {
    color: var(--accent);
  }

  .row-name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .row-count {
    flex: none;
    color: var(--muted-2);
    font-family: var(--font-mono);
    font-size: 8.5px;
  }

  .object-row small {
    flex: none;
    max-width: 68px;
    overflow: hidden;
    color: var(--muted-2);
    font-size: 8.5px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .swatch {
    width: 11px;
    height: 11px;
    flex: none;
    border: 1px solid rgb(0 0 0 / 36%);
    border-radius: 3px;
    box-shadow: 0 0 0 1px rgb(255 255 255 / 8%) inset;
  }

  .row-actions {
    display: flex;
    align-items: center;
    flex: none;
    padding-right: 2px;
    opacity: 0;
  }

  .scene-list li:hover .row-actions,
  .scene-list li:focus-within .row-actions,
  .object-type-list li:hover .row-actions,
  .object-type-list li:focus-within .row-actions,
  .object-list li:hover .row-actions,
  .object-list li:focus-within .row-actions,
  .layer-list li:hover .row-actions,
  .layer-list li:focus-within .row-actions {
    opacity: 1;
  }

  .icon {
    display: grid;
    width: 22px;
    height: 22px;
    flex: none;
    place-items: center;
    padding: 0;
    border: 1px solid transparent;
    border-radius: 4px;
    background: transparent;
    color: var(--muted-2);
    cursor: pointer;
  }

  .icon:hover:not(:disabled) {
    border-color: var(--border);
    background: var(--surface-3);
    color: var(--fg);
  }

  .icon.danger:hover:not(:disabled) {
    border-color: color-mix(in srgb, var(--danger) 35%, transparent);
    background: var(--danger-soft);
    color: var(--danger);
  }

  .icon:disabled {
    opacity: 0.28;
    cursor: not-allowed;
  }

  .empty-list {
    display: grid;
    gap: 2px;
    margin: 0;
    padding: 7px 7px 8px;
    color: var(--muted);
    font-size: 10.5px;
    line-height: 1.45;
  }

  .empty-list span {
    color: var(--muted-2);
    font-size: 9.5px;
  }

  .layer-list {
    flex: 1;
    min-height: 0;
    padding: 5px 6px 8px;
    overflow: auto;
  }

  .layer-list li {
    display: flex;
    align-items: center;
    gap: 1px;
    height: 27px;
    padding: 0 2px 0 3px;
    border: 1px solid transparent;
    border-radius: 5px;
  }

  .layer-list li:hover {
    background: var(--surface-3);
  }

  .layer-list li.active {
    border-color: var(--border-strong);
    background: var(--surface-3);
  }

  .toggle {
    display: grid;
    width: 24px;
    height: 24px;
    flex: none;
    place-items: center;
    padding: 0;
    border: 1px solid transparent;
    border-radius: 4px;
    background: transparent;
    color: var(--muted-2);
    cursor: pointer;
  }

  .toggle:hover {
    background: var(--surface-4);
    color: var(--fg);
  }

  .toggle[aria-pressed='true'] {
    color: var(--accent-strong);
  }

  .layer-name {
    flex: 1;
    min-width: 0;
    height: 21px;
    padding: 0 4px;
    border: 1px solid transparent;
    border-radius: 4px;
    background: transparent;
    color: var(--fg);
    font-size: 10.5px;
  }

  .layer-name:hover {
    background: rgb(255 255 255 / 3%);
  }

  .layer-name:focus {
    border-color: var(--border-strong);
    outline: none;
    background: var(--bg);
  }

  .stage-area {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
  }

  .document-tabs {
    display: flex;
    align-items: stretch;
    flex: none;
    height: 35px;
    border-bottom: 1px solid var(--border);
    background: var(--surface);
  }

  .scene-tabs {
    display: flex;
    align-items: stretch;
    flex: 1;
    min-width: 0;
    overflow-x: auto;
    scrollbar-width: none;
  }

  .scene-tabs::-webkit-scrollbar {
    display: none;
  }

  .scene-tablist {
    display: flex;
    align-items: stretch;
    flex: none;
  }

  .scene-tab {
    display: flex;
    align-items: center;
    gap: 6px;
    max-width: 210px;
    padding: 0 12px;
    border: 0;
    border-right: 1px solid var(--border);
    border-bottom: 2px solid transparent;
    background: transparent;
    color: var(--muted);
    font-size: 10.5px;
    cursor: pointer;
  }

  .scene-tab:hover {
    background: var(--surface-2);
    color: var(--fg);
  }

  .scene-tab[aria-selected='true'] {
    border-bottom-color: var(--accent);
    background: var(--bg);
    color: var(--fg-strong);
  }

  .scene-tab :global(.ui-icon) {
    color: var(--muted-2);
  }

  .scene-tab[aria-selected='true'] :global(.ui-icon) {
    color: var(--accent);
  }

  .scene-tab span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .tab-add {
    display: grid;
    width: 34px;
    flex: none;
    place-items: center;
    padding: 0;
    border: 0;
    border-right: 1px solid var(--border);
    background: transparent;
    color: var(--muted-2);
    cursor: pointer;
  }

  .tab-add:hover {
    background: var(--surface-2);
    color: var(--fg);
  }

  .stage-context {
    display: flex;
    align-items: center;
    gap: 5px;
    flex: none;
    max-width: 180px;
    padding: 0 10px;
    color: var(--muted-2);
    font-size: 9.5px;
    white-space: nowrap;
  }

  .stage-context span {
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .view-switch {
    display: flex;
    flex: none;
    gap: 2px;
    align-items: center;
    padding: 0 6px;
    border-left: 1px solid var(--border);
  }

  .view-tab {
    display: inline-flex;
    gap: 5px;
    align-items: center;
    height: 25px;
    padding: 0 9px;
    border: 1px solid transparent;
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--muted-2);
    font: inherit;
    font-size: 0.7rem;
    cursor: pointer;
  }

  .view-tab:hover {
    background: var(--surface-2);
    color: var(--fg);
  }

  .view-tab[aria-pressed='true'] {
    border-color: var(--accent-border);
    background: var(--accent-soft);
    color: var(--accent-strong);
  }

  .view-tab:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 1px;
  }

  .viewport-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex: none;
    gap: 8px;
    height: 34px;
    padding: 0 8px;
    border-bottom: 1px solid var(--border);
    background: var(--surface-2);
  }

  .tool-group {
    display: flex;
    align-items: center;
    gap: 1px;
  }

  .tool {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    min-width: 26px;
    height: 25px;
    padding: 0 6px;
    border: 1px solid transparent;
    border-radius: 4px;
    background: transparent;
    color: var(--muted);
    font-size: 10px;
    cursor: pointer;
  }

  .tool:hover {
    background: var(--surface-4);
    color: var(--fg);
  }

  .tool[aria-pressed='true'],
  .tool.active {
    border-color: var(--accent-border);
    background: var(--accent-soft);
    color: var(--accent-strong);
  }

  .tool-sep {
    width: 1px;
    height: 15px;
    margin: 0 3px;
    background: var(--border);
  }

  .zoom-readout {
    min-width: 47px;
    font-family: var(--font-mono);
    font-size: 9px;
    font-variant-numeric: tabular-nums;
  }

  .canvas-area {
    position: relative;
    flex: 1;
    min-height: 0;
    overflow: auto;
    background-color: #0b0e13;
    background-image: radial-gradient(rgb(255 255 255 / 3.2%) 1px, transparent 1px);
    background-size: 16px 16px;
  }

  .canvas-surface {
    display: flex;
    width: max-content;
    min-width: 100%;
    min-height: 100%;
    padding: 38px;
  }

  .stage-shell {
    display: grid;
    grid-template-columns: 20px auto;
    grid-template-rows: 20px auto;
    flex: none;
    margin: auto;
  }

  .ruler-corner {
    border: 1px solid var(--border);
    border-right: 0;
    border-bottom: 0;
    background: var(--surface-2);
  }

  .ruler {
    position: relative;
    overflow: hidden;
    background: var(--surface-2);
    color: var(--muted-2);
    font-family: var(--font-mono);
    font-size: 7.5px;
    line-height: 1;
  }

  .ruler-horizontal {
    border: 1px solid var(--border);
    border-bottom: 0;
  }

  .ruler-vertical {
    border: 1px solid var(--border);
    border-left: 0;
    border-top: 0;
  }

  .ruler-tick {
    position: absolute;
    top: 0;
    bottom: 0;
    padding-left: 3px;
    border-left: 1px solid var(--border-strong);
    line-height: 18px;
    white-space: nowrap;
  }

  .ruler-tick-v {
    right: 0;
    left: 0;
    width: 100%;
    height: auto;
    padding-top: 2px;
    padding-left: 0;
    border-top: 1px solid var(--border-strong);
    border-left: 0;
    writing-mode: vertical-rl;
  }

  .ruler-tick-v span {
    display: inline-block;
  }

  .stage-frame {
    position: relative;
    overflow: hidden;
    border: 1px solid var(--border-strong);
    background: #000;
    box-shadow:
      0 0 0 1px rgb(0 0 0 / 45%),
      0 18px 56px rgb(0 0 0 / 52%);
  }

  .viewport-frame {
    position: absolute;
    inset: 0;
    outline: none;
  }

  .viewport-frame:focus-visible {
    z-index: 3;
    outline: 2px solid var(--focus);
    outline-offset: -2px;
  }

  .viewport {
    display: block;
    width: 100%;
    height: 100%;
    touch-action: none;
    user-select: none;
  }

  .object {
    cursor: grab;
  }

  .object:active {
    cursor: grabbing;
  }

  .object.locked {
    cursor: default;
  }

  .object-body {
    stroke: rgb(0 0 0 / 32%);
    stroke-width: 1;
    vector-effect: non-scaling-stroke;
  }

  .object.nonvisual .object-body {
    stroke: color-mix(in srgb, var(--accent) 65%, transparent);
    stroke-dasharray: 4 3;
    stroke-width: 1.25;
  }

  .logic-label {
    fill: var(--accent-strong);
    font-family: var(--font-mono);
    font-size: 11px;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    pointer-events: none;
    user-select: none;
  }

  .selection-outline {
    fill: none;
    stroke: var(--accent);
    stroke-width: 1.5;
    vector-effect: non-scaling-stroke;
    pointer-events: none;
  }

  .selection-handle {
    fill: var(--surface);
    stroke: var(--accent);
    stroke-width: 1.25;
    vector-effect: non-scaling-stroke;
    pointer-events: none;
  }

  .stage-empty {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 20px;
    color: var(--muted);
    text-align: center;
    pointer-events: none;
  }

  .stage-empty > * {
    pointer-events: auto;
  }

  .empty-mark {
    display: grid;
    width: 38px;
    height: 38px;
    margin-bottom: 2px;
    place-items: center;
    border: 1px dashed var(--border-strong);
    border-radius: 10px;
    background: rgb(10 12 16 / 72%);
    color: var(--accent);
  }

  .stage-empty strong {
    color: var(--fg);
    font-size: 13.5px;
    font-weight: 650;
  }

  .stage-empty p {
    max-width: 250px;
    margin: 0;
    color: var(--muted-2);
    font-size: 10.5px;
    line-height: 1.5;
  }

  .empty-action {
    display: flex;
    align-items: center;
    gap: 5px;
    height: 29px;
    margin-top: 4px;
    padding: 0 10px;
    border: 1px solid var(--accent-border);
    border-radius: 5px;
    background: var(--accent-soft);
    color: var(--accent-strong);
    font-size: 10.5px;
    font-weight: 600;
    cursor: pointer;
  }

  .empty-action:hover:not(:disabled) {
    border-color: var(--accent);
    background: color-mix(in srgb, var(--accent-soft) 75%, var(--accent) 25%);
  }

  .empty-action:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .canvas-hud {
    position: absolute;
    right: 10px;
    bottom: 8px;
    display: flex;
    gap: 4px;
    pointer-events: none;
  }

  .canvas-hud span {
    padding: 2px 6px;
    border: 1px solid rgb(255 255 255 / 8%);
    border-radius: 4px;
    background: rgb(10 12 16 / 80%);
    color: var(--muted-2);
    font-family: var(--font-mono);
    font-size: 8.5px;
  }

  .inspector {
    display: flex;
    flex-direction: column;
    min-height: 0;
    border-left: 1px solid var(--border);
    background: var(--surface);
  }

  .inspector-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex: none;
    min-height: 44px;
    gap: 8px;
    padding: 7px 11px;
    border-bottom: 1px solid var(--border);
    background: var(--surface-2);
  }

  .inspector-eyebrow {
    margin: 0 0 1px;
    color: var(--muted-2);
    font-family: var(--font-mono);
    font-size: 8px;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .inspector-head h3 {
    margin: 0;
    font-size: 12px;
    font-weight: 650;
    letter-spacing: -0.01em;
  }

  .inspector-badge {
    flex: none;
    padding: 2px 5px;
    border: 1px solid var(--border);
    border-radius: 4px;
    color: var(--muted-2);
    font-family: var(--font-mono);
    font-size: 8px;
    white-space: nowrap;
  }

  .inspector-scroll {
    flex: 1;
    min-height: 0;
    padding: 10px 11px 18px;
    overflow: auto;
  }

  .identity {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 4px;
    padding: 8px;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface-2);
  }

  .identity-swatch {
    width: 25px;
    height: 25px;
    flex: none;
    border: 1px solid rgb(0 0 0 / 38%);
    border-radius: 5px;
    box-shadow: 0 1px 0 rgb(255 255 255 / 14%) inset;
  }

  .type-swatch {
    display: grid;
    place-items: center;
    color: rgb(5 7 11 / 72%);
  }

  .identity div {
    display: grid;
    min-width: 0;
  }

  .identity strong {
    overflow: hidden;
    color: var(--fg-strong);
    font-size: 11px;
    font-weight: 650;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .identity span {
    overflow: hidden;
    color: var(--muted-2);
    font-size: 9px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .inspector-section {
    padding: 10px 0;
    border-top: 1px solid var(--border);
  }

  .inspector-section:first-of-type {
    border-top: 0;
  }

  .inspector-section h4 {
    margin: 0 0 7px;
    color: var(--muted-2);
    font-size: 8.5px;
    font-weight: 650;
    letter-spacing: 0.075em;
    text-transform: uppercase;
  }

  .field-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 7px;
  }

  .field {
    display: grid;
    gap: 3px;
    min-width: 0;
  }

  .field.wide {
    grid-column: 1 / -1;
  }

  .field label {
    color: var(--muted-2);
    font-size: 9px;
  }

  .field-label {
    color: var(--muted-2);
    font-size: 9px;
  }

  .kind-readout {
    display: flex;
    align-items: center;
    gap: 6px;
    height: 26px;
    margin: 0;
    padding: 0 6px;
    border: 1px solid var(--border);
    border-radius: 4px;
    background: var(--surface-2);
    color: var(--fg);
    font-size: 10.5px;
  }

  .kind-readout :global(.ui-icon) {
    color: var(--accent);
  }

  .section-note {
    margin: -2px 0 8px;
    color: var(--muted-2);
    font-size: 9.5px;
    line-height: 1.45;
  }

  .note-extra {
    display: block;
    margin-top: 4px;
    color: var(--accent-strong);
  }

  .field input:not([type='checkbox']),
  .field select {
    width: 100%;
    height: 26px;
    min-width: 0;
    padding: 0 6px;
    border: 1px solid var(--border);
    border-radius: 4px;
    background: var(--bg);
    color: var(--fg);
    font-size: 10.5px;
    font-variant-numeric: tabular-nums;
  }

  .field input:hover,
  .field select:hover {
    border-color: var(--border-strong);
  }

  .field input:focus-visible,
  .field select:focus-visible {
    border-color: var(--accent-border);
    outline: 1px solid var(--focus);
    outline-offset: 0;
  }

  .field input[type='color'] {
    padding: 2px;
    cursor: pointer;
  }

  .control {
    display: flex;
    align-items: center;
    gap: 3px;
    min-width: 0;
  }

  .control input {
    flex: 1;
  }

  .field-reset {
    display: grid;
    width: 26px;
    height: 26px;
    flex: none;
    place-items: center;
    padding: 0;
    border: 1px solid var(--border);
    border-radius: 4px;
    background: var(--surface-2);
    color: var(--muted-2);
    cursor: pointer;
  }

  .field-reset:hover {
    border-color: var(--accent-border);
    color: var(--accent-strong);
  }

  .color-control {
    display: flex;
    align-items: center;
    gap: 4px;
    min-width: 0;
  }

  .color-control input[type='color'] {
    width: 34px;
    flex: none;
  }

  .hex-input {
    flex: 1;
    font-family: var(--font-mono);
    text-transform: lowercase;
  }

  .switch-row {
    display: flex;
    align-items: center;
    gap: 7px;
    min-height: 26px;
    color: var(--fg);
    font-size: 10.5px;
    cursor: pointer;
  }

  .switch-row input {
    position: absolute;
    width: 1px;
    height: 1px;
    opacity: 0;
  }

  .switch-track {
    display: flex;
    align-items: center;
    width: 27px;
    height: 15px;
    flex: none;
    padding: 2px;
    border-radius: 999px;
    background: var(--surface-4);
    transition: background 120ms ease;
  }

  .switch-track span {
    display: block;
    width: 11px;
    height: 11px;
    border-radius: 50%;
    background: var(--muted);
    transition:
      transform 120ms ease,
      background 120ms ease;
  }

  .switch-row input:checked + .switch-track {
    background: var(--accent);
  }

  .switch-row input:checked + .switch-track span {
    background: var(--accent-contrast);
    transform: translateX(12px);
  }

  .switch-row input:focus-visible + .switch-track {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }

  .type-link {
    display: flex;
    align-items: center;
    gap: 7px;
    min-width: 0;
    padding: 6px;
    border: 1px solid var(--border);
    border-radius: 5px;
    background: var(--surface-2);
  }

  .type-link-copy {
    display: grid;
    min-width: 0;
    flex: 1;
  }

  .type-link-copy strong {
    overflow: hidden;
    font-size: 10.5px;
    font-weight: 600;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .type-link-copy span {
    color: var(--muted-2);
    font-family: var(--font-mono);
    font-size: 8.5px;
  }

  .link-button {
    display: flex;
    align-items: center;
    gap: 1px;
    flex: none;
    padding: 2px 3px;
    border: 0;
    background: transparent;
    color: var(--accent);
    font-size: 9px;
    cursor: pointer;
  }

  .link-button:hover {
    color: var(--accent-strong);
  }

  .note {
    margin: 7px 0 0;
    color: var(--muted-2);
    font-size: 9px;
    line-height: 1.5;
  }

  .inspector-actions {
    display: flex;
    gap: 5px;
    padding-top: 10px;
    border-top: 1px solid var(--border);
  }

  .action-button {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    flex: 1;
    height: 28px;
    padding: 0 7px;
    border: 1px solid var(--border);
    border-radius: 5px;
    background: var(--surface-2);
    color: var(--fg);
    font-size: 9.5px;
    font-weight: 600;
    cursor: pointer;
  }

  .action-button:hover:not(:disabled) {
    border-color: var(--border-strong);
    background: var(--surface-3);
  }

  .action-button.danger {
    color: var(--danger);
  }

  .action-button.danger:hover:not(:disabled) {
    border-color: var(--danger);
    background: var(--danger-soft);
  }

  .action-button.accent {
    border-color: var(--accent-border);
    background: var(--accent-soft);
    color: var(--accent-strong);
  }

  .action-button.accent:hover:not(:disabled) {
    border-color: var(--accent);
  }

  .action-button:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .statusbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex: none;
    gap: 10px;
    height: 27px;
    padding: 0 10px;
    border-top: 1px solid var(--border);
    background: var(--surface);
    color: var(--muted-2);
    font-size: 9px;
    font-variant-numeric: tabular-nums;
  }

  .status-left,
  .status-right {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  .status-save {
    display: flex;
    align-items: center;
    gap: 5px;
    min-width: 0;
    color: var(--muted);
  }

  .status-save > span:last-child {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .status-dot {
    width: 6px;
    height: 6px;
    flex: none;
    border-radius: 50%;
    background: var(--success);
  }

  .status-save[data-state='saving'] .status-dot {
    background: var(--warning);
    animation: pulse 1s ease-in-out infinite;
  }

  .status-save[data-state='error'] .status-dot {
    background: var(--danger);
  }

  .status-save[data-state='idle'] .status-dot {
    background: var(--muted-2);
  }

  .status-sep {
    width: 1px;
    height: 12px;
    background: var(--border);
  }

  .status-muted {
    color: var(--muted-2);
  }

  .status-center {
    flex: 1;
    margin: 0;
    overflow: hidden;
    color: var(--muted-2);
    text-align: center;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .status-right span {
    white-space: nowrap;
  }

  .status-zoom {
    color: var(--muted);
    font-family: var(--font-mono);
  }

  .status-offline {
    color: var(--muted-2);
  }

  @keyframes pulse {
    0%,
    100% {
      opacity: 1;
    }

    50% {
      opacity: 0.35;
    }
  }

  @media (pointer: coarse) {
    .row-actions {
      opacity: 1;
    }
  }

  @media (max-width: 1280px) {
    .workbench {
      grid-template-columns: 232px minmax(0, 1fr) 272px;
    }

    .project-identity {
      width: 196px;
    }

    .cmd {
      width: 47px;
    }

    .status-offline {
      display: none;
    }
  }

  @media (max-width: 1100px) {
    .workbench {
      grid-template-columns: 214px minmax(0, 1fr) 260px;
    }

    .project-identity {
      display: none;
    }

    .status-center {
      display: none;
    }
  }

  @media (max-width: 900px) {
    .editor {
      height: auto;
      min-height: calc(100vh - 82px);
    }

    .commandbar {
      flex-wrap: wrap;
      height: auto;
      padding: 4px 6px;
    }

    .project-identity {
      display: flex;
      width: 100%;
      min-width: 0;
      padding: 2px 4px 6px;
      border-right: 0;
      border-bottom: 1px solid var(--border);
    }

    .command-groups {
      width: 100%;
      height: auto;
      flex: none;
      flex-wrap: wrap;
      overflow: visible;
    }

    .command-group {
      padding: 0 4px;
    }

    .commandbar-tail {
      display: none;
    }

    .workbench {
      grid-template-columns: 1fr;
      grid-template-rows: auto auto auto;
      overflow: visible;
    }

    .workbench.events-view {
      grid-template-columns: 1fr;
    }

    .stage-area {
      order: 1;
      min-height: 460px;
    }

    .left-dock {
      order: 2;
      border-top: 1px solid var(--border);
      border-right: 0;
    }

    .project-panel {
      max-height: 340px;
    }

    .layers-panel {
      max-height: 230px;
    }

    .inspector {
      order: 3;
      border-top: 1px solid var(--border);
      border-left: 0;
    }

    .inspector-scroll {
      max-height: 430px;
    }

    .canvas-area {
      min-height: 360px;
    }

    .stage-context {
      display: none;
    }

    .statusbar {
      position: sticky;
      bottom: 0;
      z-index: 5;
    }

    .status-center {
      display: none;
    }
  }

  @media (max-width: 640px) {
    .stage-area {
      min-height: 410px;
    }

    .canvas-area {
      min-height: 310px;
    }

    .canvas-surface {
      padding: 24px;
    }

    .cmd {
      width: 45px;
    }

    .cmd span {
      font-size: 9px;
    }

    .status-muted,
    .status-right span:nth-child(2) {
      display: none;
    }

    .statusbar {
      font-size: 8.5px;
    }
  }
</style>

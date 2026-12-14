/**
 * Typed property catalogs for project entities.
 *
 * The schema owns the keys, defaults and ranges. The editor owns the labels so
 * this package stays free of presentation strings and DOM access.
 */

export const OBJECT_KINDS = [
  'sprite',
  'player',
  'text',
  'tilemap',
  'sound',
  'api',
  'control',
  'group',
] as const;

export type ObjectKind = (typeof OBJECT_KINDS)[number];

export type PropertyValue = string | number | boolean;
export type PropertyMap = Record<string, PropertyValue>;

interface PropertyDescriptorBase {
  readonly key: string;
  readonly labelKey: string;
}

export interface NumberPropertyDescriptor extends PropertyDescriptorBase {
  readonly type: 'number';
  readonly default: number;
  readonly min: number;
  readonly max: number;
  readonly step: number;
}

export interface BooleanPropertyDescriptor extends PropertyDescriptorBase {
  readonly type: 'boolean';
  readonly default: boolean;
}

export interface TextPropertyDescriptor extends PropertyDescriptorBase {
  readonly type: 'text';
  readonly default: string;
  readonly maxLength: number;
}

export interface UrlPropertyDescriptor extends PropertyDescriptorBase {
  readonly type: 'url';
  readonly default: string;
  readonly maxLength: number;
}

export interface ColorPropertyDescriptor extends PropertyDescriptorBase {
  readonly type: 'color';
  readonly default: string;
}

export interface EnumOption {
  readonly value: string;
  readonly labelKey: string;
}

export interface EnumPropertyDescriptor extends PropertyDescriptorBase {
  readonly type: 'enum';
  readonly default: string;
  readonly options: readonly EnumOption[];
}

export type PropertyDescriptor =
  | NumberPropertyDescriptor
  | BooleanPropertyDescriptor
  | TextPropertyDescriptor
  | UrlPropertyDescriptor
  | ColorPropertyDescriptor
  | EnumPropertyDescriptor;

export interface ObjectKindInfo {
  readonly kind: ObjectKind;
  readonly labelKey: string;
  readonly descriptionKey: string;
  readonly width: number;
  readonly height: number;
  readonly color: string;
  readonly renderable: boolean;
}

const COLOR_PATTERN = /^#[0-9a-f]{6}$/i;
const URL_PATTERN = /^https?:\/\/\S+$/i;

function number(
  key: string,
  labelKey: string,
  defaultValue: number,
  min: number,
  max: number,
  step = 1,
): NumberPropertyDescriptor {
  return { key, labelKey, type: 'number', default: defaultValue, min, max, step };
}

function boolean(key: string, labelKey: string, defaultValue: boolean): BooleanPropertyDescriptor {
  return { key, labelKey, type: 'boolean', default: defaultValue };
}

function text(
  key: string,
  labelKey: string,
  defaultValue: string,
  maxLength = 120,
): TextPropertyDescriptor {
  return { key, labelKey, type: 'text', default: defaultValue, maxLength };
}

function url(key: string, labelKey: string, defaultValue = ''): UrlPropertyDescriptor {
  return { key, labelKey, type: 'url', default: defaultValue, maxLength: 2048 };
}

function color(key: string, labelKey: string, defaultValue: string): ColorPropertyDescriptor {
  return { key, labelKey, type: 'color', default: defaultValue };
}

function enumeration(
  key: string,
  labelKey: string,
  defaultValue: string,
  options: readonly EnumOption[],
): EnumPropertyDescriptor {
  return { key, labelKey, type: 'enum', default: defaultValue, options };
}

const blendOptions: readonly EnumOption[] = [
  { value: 'normal', labelKey: 'property.blend.normal' },
  { value: 'additive', labelKey: 'property.blend.additive' },
  { value: 'multiply', labelKey: 'property.blend.multiply' },
];

const alignOptions: readonly EnumOption[] = [
  { value: 'left', labelKey: 'property.align.left' },
  { value: 'center', labelKey: 'property.align.center' },
  { value: 'right', labelKey: 'property.align.right' },
];

const weightOptions: readonly EnumOption[] = [
  { value: 'normal', labelKey: 'property.weight.normal' },
  { value: 'bold', labelKey: 'property.weight.bold' },
];

const methodOptions: readonly EnumOption[] = [
  { value: 'GET', labelKey: 'property.method.get' },
  { value: 'POST', labelKey: 'property.method.post' },
  { value: 'PUT', labelKey: 'property.method.put' },
  { value: 'DELETE', labelKey: 'property.method.delete' },
];

const formatOptions: readonly EnumOption[] = [
  { value: 'json', labelKey: 'property.format.json' },
  { value: 'text', labelKey: 'property.format.text' },
];

const busOptions: readonly EnumOption[] = [
  { value: 'sfx', labelKey: 'property.bus.sfx' },
  { value: 'music', labelKey: 'property.bus.music' },
  { value: 'voice', labelKey: 'property.bus.voice' },
];

const keyOptions: readonly EnumOption[] = [
  { value: 'ArrowLeft', labelKey: 'property.key.arrowLeft' },
  { value: 'ArrowRight', labelKey: 'property.key.arrowRight' },
  { value: 'ArrowUp', labelKey: 'property.key.arrowUp' },
  { value: 'ArrowDown', labelKey: 'property.key.arrowDown' },
  { value: 'Space', labelKey: 'property.key.space' },
  { value: 'Enter', labelKey: 'property.key.enter' },
  { value: 'ShiftLeft', labelKey: 'property.key.shift' },
  { value: 'KeyA', labelKey: 'property.key.a' },
  { value: 'KeyD', labelKey: 'property.key.d' },
  { value: 'KeyW', labelKey: 'property.key.w' },
  { value: 'KeyS', labelKey: 'property.key.s' },
  { value: 'KeyE', labelKey: 'property.key.e' },
  { value: 'KeyQ', labelKey: 'property.key.q' },
];

const controlModeOptions: readonly EnumOption[] = [
  { value: 'keyboard', labelKey: 'property.controlMode.keyboard' },
  { value: 'gamepad', labelKey: 'property.controlMode.gamepad' },
  { value: 'both', labelKey: 'property.controlMode.both' },
];

const groupModeOptions: readonly EnumOption[] = [
  { value: 'all', labelKey: 'property.groupMode.all' },
  { value: 'first', labelKey: 'property.groupMode.first' },
  { value: 'random', labelKey: 'property.groupMode.random' },
];

export const OBJECT_KIND_INFO: Readonly<Record<ObjectKind, ObjectKindInfo>> = {
  sprite: {
    kind: 'sprite',
    labelKey: 'kind.sprite',
    descriptionKey: 'kind.sprite.description',
    width: 96,
    height: 96,
    color: '#ff9a62',
    renderable: true,
  },
  player: {
    kind: 'player',
    labelKey: 'kind.player',
    descriptionKey: 'kind.player.description',
    width: 48,
    height: 64,
    color: '#62d6ff',
    renderable: true,
  },
  text: {
    kind: 'text',
    labelKey: 'kind.text',
    descriptionKey: 'kind.text.description',
    width: 240,
    height: 48,
    color: '#f4f1e8',
    renderable: true,
  },
  tilemap: {
    kind: 'tilemap',
    labelKey: 'kind.tilemap',
    descriptionKey: 'kind.tilemap.description',
    width: 320,
    height: 256,
    color: '#7fd4a3',
    renderable: true,
  },
  sound: {
    kind: 'sound',
    labelKey: 'kind.sound',
    descriptionKey: 'kind.sound.description',
    width: 48,
    height: 48,
    color: '#c792ea',
    renderable: false,
  },
  api: {
    kind: 'api',
    labelKey: 'kind.api',
    descriptionKey: 'kind.api.description',
    width: 48,
    height: 48,
    color: '#ffd166',
    renderable: false,
  },
  control: {
    kind: 'control',
    labelKey: 'kind.control',
    descriptionKey: 'kind.control.description',
    width: 48,
    height: 48,
    color: '#9db4ff',
    renderable: false,
  },
  group: {
    kind: 'group',
    labelKey: 'kind.group',
    descriptionKey: 'kind.group.description',
    width: 96,
    height: 96,
    color: '#a8b3c7',
    renderable: false,
  },
};

export const OBJECT_PROPERTY_DESCRIPTORS: Readonly<
  Record<ObjectKind, readonly PropertyDescriptor[]>
> = {
  sprite: [
    enumeration('blend', 'property.blend', 'normal', blendOptions),
    number('originX', 'property.originX', 0.5, 0, 1, 0.05),
    number('originY', 'property.originY', 0.5, 0, 1, 0.05),
    boolean('pixelSnap', 'property.pixelSnap', true),
  ],
  player: [
    number('speed', 'property.speed', 240, 0, 2000, 10),
    number('acceleration', 'property.acceleration', 1800, 0, 10_000, 50),
    number('jumpStrength', 'property.jumpStrength', 520, 0, 3000, 10),
    number('gravityScale', 'property.gravityScale', 1, 0, 10, 0.1),
    number('maxHealth', 'property.maxHealth', 3, 1, 999),
    number('invulnerability', 'property.invulnerability', 1, 0, 60, 0.1),
  ],
  text: [
    text('text', 'property.text', 'Text', 500),
    number('fontSize', 'property.fontSize', 32, 8, 512),
    enumeration('align', 'property.align', 'left', alignOptions),
    enumeration('weight', 'property.weight', 'normal', weightOptions),
  ],
  tilemap: [
    number('tileWidth', 'property.tileWidth', 32, 1, 1024),
    number('tileHeight', 'property.tileHeight', 32, 1, 1024),
    number('columns', 'property.columns', 10, 1, 1024),
    number('rows', 'property.rows', 8, 1, 1024),
    boolean('collision', 'property.collision', true),
  ],
  sound: [
    number('volume', 'property.volume', 1, 0, 1, 0.05),
    boolean('loop', 'property.loop', false),
    boolean('autoplay', 'property.autoplay', false),
    boolean('preload', 'property.preload', true),
    enumeration('bus', 'property.bus', 'sfx', busOptions),
  ],
  api: [
    url('url', 'property.url'),
    enumeration('method', 'property.method', 'GET', methodOptions),
    enumeration('format', 'property.format', 'json', formatOptions),
    number('timeout', 'property.timeout', 10_000, 0, 60_000, 500),
    boolean('withCredentials', 'property.withCredentials', false),
  ],
  control: [
    text('action', 'property.action', 'move', 64),
    enumeration('mode', 'property.controlMode', 'keyboard', controlModeOptions),
    enumeration('primaryKey', 'property.primaryKey', 'ArrowRight', keyOptions),
    enumeration('secondaryKey', 'property.secondaryKey', 'KeyD', keyOptions),
    number('deadzone', 'property.deadzone', 0.2, 0, 1, 0.05),
  ],
  group: [
    boolean('enabled', 'property.enabled', true),
    enumeration('pickMode', 'property.pickMode', 'all', groupModeOptions),
    number('maxInstances', 'property.maxInstances', 0, 0, 999),
  ],
};

export const SCENE_PROPERTY_DESCRIPTORS: readonly PropertyDescriptor[] = [
  number('gravityX', 'property.gravityX', 0, -5000, 5000, 0.1),
  number('gravityY', 'property.gravityY', 980, -5000, 5000, 0.1),
  text('description', 'property.description', '', 500),
];

export const LAYER_PROPERTY_DESCRIPTORS: readonly PropertyDescriptor[] = [
  number('opacity', 'property.opacity', 1, 0, 1, 0.05),
  number('parallaxX', 'property.parallaxX', 1, 0, 4, 0.05),
  number('parallaxY', 'property.parallaxY', 1, 0, 4, 0.05),
  color('tint', 'property.tint', '#ffffff'),
  enumeration('blend', 'property.blend', 'normal', blendOptions),
];

export function isObjectKind(value: unknown): value is ObjectKind {
  return typeof value === 'string' && (OBJECT_KINDS as readonly string[]).includes(value);
}

export function isRenderableKind(kind: ObjectKind): boolean {
  return OBJECT_KIND_INFO[kind].renderable;
}

export function createPropertyMap(descriptors: readonly PropertyDescriptor[]): PropertyMap {
  const map: PropertyMap = {};

  for (const descriptor of descriptors) {
    map[descriptor.key] = descriptor.default;
  }

  return map;
}

function descriptorByKey(
  descriptors: readonly PropertyDescriptor[],
  key: string,
): PropertyDescriptor | undefined {
  return descriptors.find((descriptor) => descriptor.key === key);
}

/**
 * Validates one property value against its descriptor without mutating input.
 * The caller supplies the full path for a useful issue.
 */
export function validatePropertyValue(
  descriptor: PropertyDescriptor,
  value: unknown,
  path: string,
  issues: string[],
): boolean {
  const check = (condition: boolean, message: string): boolean => {
    if (!condition) {
      issues.push(`${path}: ${message}`);
      return false;
    }

    return true;
  };

  switch (descriptor.type) {
    case 'number':
      return check(
        typeof value === 'number' &&
          Number.isFinite(value) &&
          value >= descriptor.min &&
          value <= descriptor.max,
        `must be a finite number between ${descriptor.min} and ${descriptor.max}`,
      );
    case 'boolean':
      return check(typeof value === 'boolean', 'must be a boolean');
    case 'text':
      return check(
        typeof value === 'string' && value.length <= descriptor.maxLength,
        `must be a string of at most ${descriptor.maxLength} characters`,
      );
    case 'url':
      return check(
        typeof value === 'string' &&
          value.length <= descriptor.maxLength &&
          (value === '' || URL_PATTERN.test(value)),
        'must be empty or an http(s) URL',
      );
    case 'color':
      return check(typeof value === 'string' && COLOR_PATTERN.test(value), 'must be #rrggbb');
    case 'enum':
      return check(
        typeof value === 'string' && descriptor.options.some((option) => option.value === value),
        `must be one of ${descriptor.options.map((option) => option.value).join(', ')}`,
      );
  }
}

/**
 * Requires the exact catalog keys: no missing and no unknown properties.
 * This keeps format v2 predictable and makes migration boundaries explicit.
 */
export function validatePropertyMap(
  value: unknown,
  descriptors: readonly PropertyDescriptor[],
  path: string,
  issues: string[],
): void {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    issues.push(`${path}: must be an object`);
    return;
  }

  const record = value as Record<string, unknown>;

  for (const key of Object.keys(record)) {
    if (!descriptorByKey(descriptors, key)) {
      issues.push(`${path}.${key}: unknown property`);
    }
  }

  for (const descriptor of descriptors) {
    if (!(descriptor.key in record)) {
      issues.push(`${path}.${descriptor.key}: required property is missing`);
      continue;
    }

    validatePropertyValue(descriptor, record[descriptor.key], `${path}.${descriptor.key}`, issues);
  }
}

/**
 * Throws on a value that does not fit the descriptor. Used by operations before
 * mutating so an invalid value never reaches the document.
 */
export function assertPropertyValue(
  descriptor: PropertyDescriptor,
  value: unknown,
  path: string,
): void {
  const issues: string[] = [];
  validatePropertyValue(descriptor, value, path, issues);

  if (issues.length > 0) {
    throw new Error(issues.join('; '));
  }
}

export function getPropertyDescriptor(
  descriptors: readonly PropertyDescriptor[],
  key: string,
): PropertyDescriptor | undefined {
  return descriptorByKey(descriptors, key);
}

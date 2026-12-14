import type {
  BlockDefinition,
  BlockParamDescriptor,
  BlockParamOption,
  BlockParams,
  BlockValidationContext,
  EventVariable,
  LogicBlock,
} from './types';

const COMPARE_OPTIONS: readonly BlockParamOption[] = [
  { value: 'eq', labelKey: 'block.operator.eq' },
  { value: 'neq', labelKey: 'block.operator.neq' },
  { value: 'lt', labelKey: 'block.operator.lt' },
  { value: 'lte', labelKey: 'block.operator.lte' },
  { value: 'gt', labelKey: 'block.operator.gt' },
  { value: 'gte', labelKey: 'block.operator.gte' },
];

export const KEY_OPTIONS: readonly BlockParamOption[] = [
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

function number(
  key: string,
  labelKey: string,
  defaultValue: number,
  min: number,
  max: number,
  step = 1,
): BlockParamDescriptor {
  return { key, labelKey, type: 'number', default: defaultValue, min, max, step };
}

function text(
  key: string,
  labelKey: string,
  defaultValue: string,
  maxLength = 200,
): BlockParamDescriptor {
  return { key, labelKey, type: 'text', default: defaultValue, maxLength };
}

function boolean(key: string, labelKey: string, defaultValue: boolean): BlockParamDescriptor {
  return { key, labelKey, type: 'boolean', default: defaultValue };
}

function enumeration(
  key: string,
  labelKey: string,
  defaultValue: string,
  options: readonly BlockParamOption[],
): BlockParamDescriptor {
  return { key, labelKey, type: 'enum', default: defaultValue, options };
}

function object(key: string, labelKey: string): BlockParamDescriptor {
  return { key, labelKey, type: 'object', default: '' };
}

function variable(key: string, labelKey: string): BlockParamDescriptor {
  return { key, labelKey, type: 'variable', default: '' };
}

function definition(
  type: string,
  role: 'condition' | 'action',
  trigger: boolean,
  labelKey: string,
  descriptionKey: string,
  params: readonly BlockParamDescriptor[] = [],
): BlockDefinition {
  return { type, role, trigger, labelKey, descriptionKey, params };
}

export const BLOCK_DEFINITIONS: readonly BlockDefinition[] = [
  definition(
    'trigger.start',
    'condition',
    true,
    'block.trigger.start',
    'block.trigger.start.description',
  ),
  definition(
    'trigger.tick',
    'condition',
    true,
    'block.trigger.tick',
    'block.trigger.tick.description',
  ),
  definition(
    'trigger.key',
    'condition',
    true,
    'block.trigger.key',
    'block.trigger.key.description',
    [enumeration('key', 'block.param.key', 'Space', KEY_OPTIONS)],
  ),
  definition(
    'trigger.timer',
    'condition',
    true,
    'block.trigger.timer',
    'block.trigger.timer.description',
    [number('seconds', 'block.param.seconds', 1, 0.1, 3600, 0.1)],
  ),
  definition(
    'condition.compareVariable',
    'condition',
    false,
    'block.condition.compareVariable',
    'block.condition.compareVariable.description',
    [
      variable('variable', 'block.param.variable'),
      enumeration('operator', 'block.param.operator', 'eq', COMPARE_OPTIONS),
      text('value', 'block.param.value', '0', 120),
    ],
  ),
  definition(
    'condition.objectCount',
    'condition',
    false,
    'block.condition.objectCount',
    'block.condition.objectCount.description',
    [
      object('object', 'block.param.object'),
      enumeration('operator', 'block.param.operator', 'gt', COMPARE_OPTIONS),
      number('count', 'block.param.count', 0, 0, 100_000),
    ],
  ),
  definition(
    'condition.randomChance',
    'condition',
    false,
    'block.condition.randomChance',
    'block.condition.randomChance.description',
    [number('percent', 'block.param.percent', 50, 0, 100)],
  ),
  definition(
    'condition.visible',
    'condition',
    false,
    'block.condition.visible',
    'block.condition.visible.description',
    [object('object', 'block.param.object')],
  ),
  definition(
    'condition.overlapping',
    'condition',
    false,
    'block.condition.overlapping',
    'block.condition.overlapping.description',
    [object('object', 'block.param.object'), object('target', 'block.param.target')],
  ),
  definition(
    'condition.keyDown',
    'condition',
    false,
    'block.condition.keyDown',
    'block.condition.keyDown.description',
    [enumeration('key', 'block.param.key', 'ArrowRight', KEY_OPTIONS)],
  ),
  definition(
    'action.setVariable',
    'action',
    false,
    'block.action.setVariable',
    'block.action.setVariable.description',
    [variable('variable', 'block.param.variable'), text('value', 'block.param.value', '0', 120)],
  ),
  definition(
    'action.addVariable',
    'action',
    false,
    'block.action.addVariable',
    'block.action.addVariable.description',
    [
      variable('variable', 'block.param.variable'),
      number('amount', 'block.param.amount', 1, -1_000_000, 1_000_000, 0.1),
    ],
  ),
  definition(
    'action.spawn',
    'action',
    false,
    'block.action.spawn',
    'block.action.spawn.description',
    [
      object('object', 'block.param.object'),
      number('x', 'block.param.x', 0, -1_000_000, 1_000_000),
      number('y', 'block.param.y', 0, -1_000_000, 1_000_000),
    ],
  ),
  definition(
    'action.spawnRandom',
    'action',
    false,
    'block.action.spawnRandom',
    'block.action.spawnRandom.description',
    [
      object('object', 'block.param.object'),
      number('minX', 'block.param.minX', 0, -1_000_000, 1_000_000),
      number('maxX', 'block.param.maxX', 1280, -1_000_000, 1_000_000),
      number('minY', 'block.param.minY', 0, -1_000_000, 1_000_000),
      number('maxY', 'block.param.maxY', 720, -1_000_000, 1_000_000),
    ],
  ),
  definition(
    'action.destroy',
    'action',
    false,
    'block.action.destroy',
    'block.action.destroy.description',
    [object('object', 'block.param.object')],
  ),
  definition(
    'action.setPosition',
    'action',
    false,
    'block.action.setPosition',
    'block.action.setPosition.description',
    [
      object('object', 'block.param.object'),
      number('x', 'block.param.x', 0, -1_000_000, 1_000_000),
      number('y', 'block.param.y', 0, -1_000_000, 1_000_000),
    ],
  ),
  definition(
    'action.moveBy',
    'action',
    false,
    'block.action.moveBy',
    'block.action.moveBy.description',
    [
      object('object', 'block.param.object'),
      number('dx', 'block.param.dx', 0, -10_000, 10_000),
      number('dy', 'block.param.dy', 0, -10_000, 10_000),
    ],
  ),
  definition(
    'action.moveToward',
    'action',
    false,
    'block.action.moveToward',
    'block.action.moveToward.description',
    [
      object('object', 'block.param.object'),
      object('target', 'block.param.target'),
      number('speed', 'block.param.speed', 120, 0, 10_000, 1),
    ],
  ),
  definition(
    'action.clampToViewport',
    'action',
    false,
    'block.action.clampToViewport',
    'block.action.clampToViewport.description',
    [object('object', 'block.param.object'), number('margin', 'block.param.margin', 0, 0, 10_000)],
  ),
  definition(
    'action.setOpacity',
    'action',
    false,
    'block.action.setOpacity',
    'block.action.setOpacity.description',
    [
      object('object', 'block.param.object'),
      number('opacity', 'block.param.opacity', 1, 0, 1, 0.05),
    ],
  ),
  definition(
    'action.setVisible',
    'action',
    false,
    'block.action.setVisible',
    'block.action.setVisible.description',
    [object('object', 'block.param.object'), boolean('visible', 'block.param.visible', true)],
  ),
  definition(
    'action.setText',
    'action',
    false,
    'block.action.setText',
    'block.action.setText.description',
    [object('object', 'block.param.object'), text('value', 'block.param.value', '', 500)],
  ),
  definition(
    'action.playSound',
    'action',
    false,
    'block.action.playSound',
    'block.action.playSound.description',
    [object('object', 'block.param.object')],
  ),
  definition(
    'action.requestApi',
    'action',
    false,
    'block.action.requestApi',
    'block.action.requestApi.description',
    [object('object', 'block.param.object')],
  ),
  definition('action.log', 'action', false, 'block.action.log', 'block.action.log.description', [
    text('message', 'block.param.message', 'Olá!', 500),
  ]),
];

export const BLOCK_CATALOG: ReadonlyMap<string, BlockDefinition> = new Map(
  BLOCK_DEFINITIONS.map((block) => [block.type, block]),
);

export function getBlockDefinition(type: string): BlockDefinition | undefined {
  return BLOCK_CATALOG.get(type);
}

/**
 * Builds a valid params bag for a new block. Object and variable parameters use
 * the first available reference so the block is immediately usable.
 */
export function createBlockParams(
  definition: BlockDefinition,
  context: BlockValidationContext,
): BlockParams {
  const params: BlockParams = {};

  for (const descriptor of definition.params) {
    if (descriptor.type === 'object') {
      params[descriptor.key] = context.objectIds[0] ?? '';
    } else if (descriptor.type === 'variable') {
      params[descriptor.key] = context.variableIds[0] ?? '';
    } else {
      params[descriptor.key] = descriptor.default;
    }
  }

  return params;
}

/** Returns true when a variable's declared type matches its initial value. */
export function variableValueMatches(variable: EventVariable): boolean {
  switch (variable.type) {
    case 'number':
      return typeof variable.initial === 'number' && Number.isFinite(variable.initial);
    case 'text':
      return typeof variable.initial === 'string';
    case 'boolean':
      return typeof variable.initial === 'boolean';
  }
}

/** Type guard for blocks stored in imported data. */
export function isLogicBlock(value: unknown): value is LogicBlock {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }

  const block = value as Record<string, unknown>;
  return (
    typeof block.id === 'string' &&
    typeof block.type === 'string' &&
    typeof block.params === 'object' &&
    block.params !== null &&
    !Array.isArray(block.params)
  );
}

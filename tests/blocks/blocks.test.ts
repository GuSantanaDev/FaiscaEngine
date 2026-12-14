import { describe, expect, it } from 'vitest';

import {
  BLOCK_CATALOG,
  BLOCK_DEFINITIONS,
  createBlockParams,
  getBlockDefinition,
  KEY_OPTIONS,
  validateEventSheet,
  type BlockValidationContext,
  type EventSheet,
  type LogicBlock,
} from '@faisca/blocks';

const OBJECT_ID = 'obj_0190f3d1-7c2a-7a5e-9d3f-1a2b3c4d5e6f';
const VARIABLE_ID = 'var_0190f3d2-7c2a-7a5e-9d3f-1a2b3c4d5e6f';

const context: BlockValidationContext = {
  objectIds: [OBJECT_ID],
  variableIds: [VARIABLE_ID],
};

function block(id: string, type: string, params: Record<string, string | number | boolean>) {
  return { id, type, params } satisfies LogicBlock;
}

function sheet(overrides: Partial<EventSheet> = {}): EventSheet {
  return {
    id: 'evs_0190f3d3-7c2a-7a5e-9d3f-1a2b3c4d5e6f',
    name: 'Events',
    variables: [
      {
        id: VARIABLE_ID,
        name: 'Score',
        type: 'number',
        initial: 0,
      },
    ],
    events: [
      {
        id: 'evt_0190f3d4-7c2a-7a5e-9d3f-1a2b3c4d5e6f',
        enabled: true,
        comment: '',
        conditions: [
          block('blk_0190f3d5-7c2a-7a5e-9d3f-1a2b3c4d5e6f', 'trigger.start', {}),
          block('blk_0190f3d6-7c2a-7a5e-9d3f-1a2b3c4d5e6f', 'condition.compareVariable', {
            variable: VARIABLE_ID,
            operator: 'gte',
            value: '10',
          }),
        ],
        actions: [
          block('blk_0190f3d7-7c2a-7a5e-9d3f-1a2b3c4d5e6f', 'action.spawn', {
            object: OBJECT_ID,
            x: 100,
            y: 200,
          }),
        ],
      },
    ],
    ...overrides,
  };
}

describe('block catalog', () => {
  it('has unique types, descriptions and typed parameters', () => {
    const types = BLOCK_DEFINITIONS.map((definition) => definition.type);

    expect(new Set(types).size).toBe(types.length);
    expect(BLOCK_CATALOG.size).toBe(types.length);
    expect(types).toContain('trigger.start');
    expect(types).toContain('action.spawnRandom');
    expect(types).toContain('action.moveToward');

    for (const definition of BLOCK_DEFINITIONS) {
      expect(definition.labelKey.startsWith('block.')).toBe(true);
      expect(definition.descriptionKey.startsWith('block.')).toBe(true);

      for (const descriptor of definition.params) {
        expect(descriptor.labelKey.startsWith('block.')).toBe(true);

        if (descriptor.type === 'enum') {
          expect(descriptor.options?.length).toBeGreaterThan(0);
        }

        if (descriptor.type === 'number') {
          expect(descriptor.min).toBeTypeOf('number');
          expect(descriptor.max).toBeTypeOf('number');
          expect(descriptor.min! <= descriptor.max!).toBe(true);
        }
      }
    }

    expect(KEY_OPTIONS.map((option) => option.value)).toContain('Space');
  });

  it('builds default params with the first object and variable references', () => {
    const spawn = getBlockDefinition('action.spawn');
    const compare = getBlockDefinition('condition.compareVariable');

    expect(spawn && createBlockParams(spawn, context)).toMatchObject({
      object: OBJECT_ID,
      x: 0,
      y: 0,
    });
    expect(compare && createBlockParams(compare, context)).toMatchObject({
      variable: VARIABLE_ID,
      operator: 'eq',
      value: '0',
    });
  });
});

describe('event sheet validation', () => {
  it('accepts a valid sheet and catalog references', () => {
    const issues = validateEventSheet(sheet(), context);

    expect(issues.filter((issue) => issue.severity === 'error')).toEqual([]);
    expect(issues).toEqual([]);
  });

  it('reports unknown types, roles, parameters and references', () => {
    const invalid = sheet({
      events: [
        {
          id: 'evt_0190f3d8-7c2a-7a5e-9d3f-1a2b3c4d5e6f',
          enabled: true,
          comment: '',
          conditions: [
            block('blk_0190f3d9-7c2a-7a5e-9d3f-1a2b3c4d5e6f', 'trigger.missing', {}),
            block('blk_0190f3da-7c2a-7a5e-9d3f-1a2b3c4d5e6f', 'action.log', {
              message: 42,
            }),
            block('blk_0190f3db-7c2a-7a5e-9d3f-1a2b3c4d5e6f', 'condition.objectCount', {
              object: 'obj_0190f3dc-7c2a-7a5e-9d3f-1a2b3c4d5e6f',
              operator: 'gt',
              count: 1,
            }),
          ],
          actions: [
            block('blk_0190f3dd-7c2a-7a5e-9d3f-1a2b3c4d5e6f', 'action.setOpacity', {
              object: OBJECT_ID,
              opacity: 2,
            }),
            block('blk_0190f3de-7c2a-7a5e-9d3f-1a2b3c4d5e6f', 'action.setOpacity', {
              object: OBJECT_ID,
            }),
            block('blk_0190f3df-7c2a-7a5e-9d3f-1a2b3c4d5e6f', 'action.setOpacity', {
              object: 'not-an-object',
              opacity: 0.5,
              extra: true,
            }),
          ],
        },
      ],
    });

    const codes = validateEventSheet(invalid, context).map((issue) => issue.code);

    expect(codes).toContain('E_BLOCK_UNKNOWN');
    expect(codes).toContain('E_BLOCK_ROLE');
    expect(codes).toContain('E_BLOCK_TEXT');
    expect(codes).toContain('E_BLOCK_OBJECT');
    expect(codes).toContain('E_BLOCK_RANGE');
    expect(codes).toContain('E_BLOCK_PARAM_MISSING');
    expect(codes).toContain('E_BLOCK_PARAM_UNKNOWN');
  });

  it('reports duplicate ids and names plus empty events', () => {
    const duplicate = sheet();
    const event = duplicate.events[0]!;
    const duplicateBlock = {
      ...event.actions[0]!,
      type: 'action.log',
      params: { message: 'again' },
    };

    const invalid = sheet({
      variables: [
        { id: VARIABLE_ID, name: 'Score', type: 'number', initial: 0 },
        { id: VARIABLE_ID, name: 'score', type: 'number', initial: 1 },
      ],
      events: [
        event,
        {
          id: event.id,
          enabled: true,
          comment: '',
          conditions: [],
          actions: [duplicateBlock],
        },
      ],
    });

    const issues = validateEventSheet(invalid, context);
    const codes = issues.map((issue) => issue.code);

    expect(codes).toContain('E_VARIABLE_ID');
    expect(codes).toContain('E_VARIABLE_NAME');
    expect(codes).toContain('E_EVENT_ID');
    expect(codes).toContain('W_NO_CONDITION');
  });

  it('warns about multiple triggers and missing actions', () => {
    const invalid = sheet({
      events: [
        {
          id: 'evt_0190f3e0-7c2a-7a5e-9d3f-1a2b3c4d5e6f',
          enabled: true,
          comment: '',
          conditions: [
            block('blk_0190f3e1-7c2a-7a5e-9d3f-1a2b3c4d5e6f', 'trigger.start', {}),
            block('blk_0190f3e2-7c2a-7a5e-9d3f-1a2b3c4d5e6f', 'trigger.tick', {}),
          ],
          actions: [],
        },
      ],
    });

    const issues = validateEventSheet(invalid, context);

    expect(issues.some((issue) => issue.code === 'W_MULTIPLE_TRIGGERS')).toBe(true);
    expect(issues.some((issue) => issue.code === 'W_NO_ACTION')).toBe(true);
  });

  it('tolerates malformed sheets, variables, events and blocks', () => {
    const malformedSheet = validateEventSheet(null as unknown as EventSheet, context);
    expect(malformedSheet).toEqual([
      expect.objectContaining({ code: 'E_SHEET_SHAPE', severity: 'error' }),
    ]);

    const invalid = sheet({
      variables: [null, { id: 7, name: null, type: 'wat', initial: {} }] as never,
      events: [
        null,
        {
          id: 42,
          enabled: 'yes',
          comment: 3,
          conditions: [null],
          actions: [],
        },
        {
          id: 'evt_0190f3e3-7c2a-7a5e-9d3f-1a2b3c4d5e6f',
          enabled: true,
          comment: '',
          conditions: [],
          actions: 'nope',
        },
      ] as never,
    });

    const codes = validateEventSheet(invalid, context).map((issue) => issue.code);

    expect(codes).toContain('E_VARIABLE_SHAPE');
    expect(codes).toContain('E_VARIABLE_ID');
    expect(codes).toContain('E_VARIABLE_TYPE');
    expect(codes).toContain('E_EVENT_SHAPE');
    expect(codes).toContain('E_EVENT_ID');
    expect(codes).toContain('E_EVENT_LISTS');
    expect(codes).toContain('E_BLOCK_SHAPE');
  });
});

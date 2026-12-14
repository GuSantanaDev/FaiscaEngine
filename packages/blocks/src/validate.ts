import { getBlockDefinition, isLogicBlock, variableValueMatches } from './catalog';
import type {
  BlockIssue,
  BlockParamDescriptor,
  BlockValidationContext,
  EventDefinition,
  EventSheet,
  EventVariable,
  LogicBlock,
} from './types';

function issue(
  severity: 'error' | 'warning',
  code: string,
  message: string,
  ids: { eventId?: string; blockId?: string } = {},
): BlockIssue {
  return { severity, code, message, ...ids };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validateValue(
  descriptor: BlockParamDescriptor,
  value: unknown,
  context: BlockValidationContext,
  issueSink: BlockIssue[],
  ids: { eventId: string; blockId: string },
): void {
  const path = descriptor.key;

  switch (descriptor.type) {
    case 'number':
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        issueSink.push(issue('error', 'E_BLOCK_NUMBER', `${path}: must be a finite number.`, ids));
        return;
      }
      if (descriptor.min !== undefined && value < descriptor.min) {
        issueSink.push(
          issue('error', 'E_BLOCK_RANGE', `${path}: must be at least ${descriptor.min}.`, ids),
        );
      }
      if (descriptor.max !== undefined && value > descriptor.max) {
        issueSink.push(
          issue('error', 'E_BLOCK_RANGE', `${path}: must be at most ${descriptor.max}.`, ids),
        );
      }
      return;
    case 'text':
      if (typeof value !== 'string') {
        issueSink.push(issue('error', 'E_BLOCK_TEXT', `${path}: must be text.`, ids));
        return;
      }
      if (descriptor.maxLength !== undefined && value.length > descriptor.maxLength) {
        issueSink.push(
          issue(
            'error',
            'E_BLOCK_TEXT',
            `${path}: must have at most ${descriptor.maxLength} characters.`,
            ids,
          ),
        );
      }
      return;
    case 'boolean':
      if (typeof value !== 'boolean') {
        issueSink.push(issue('error', 'E_BLOCK_BOOLEAN', `${path}: must be a boolean.`, ids));
      }
      return;
    case 'enum':
      if (
        typeof value !== 'string' ||
        !descriptor.options?.some((option) => option.value === value)
      ) {
        issueSink.push(issue('error', 'E_BLOCK_ENUM', `${path}: must be a known option.`, ids));
      }
      return;
    case 'object':
      if (typeof value !== 'string' || !context.objectIds.includes(value)) {
        issueSink.push(
          issue('error', 'E_BLOCK_OBJECT', `${path}: must reference an object type.`, ids),
        );
      }
      return;
    case 'variable':
      if (typeof value !== 'string' || !context.variableIds.includes(value)) {
        issueSink.push(
          issue('error', 'E_BLOCK_VARIABLE', `${path}: must reference an event variable.`, ids),
        );
      }
      return;
  }
}

function validateBlock(
  block: LogicBlock,
  listRole: 'condition' | 'action',
  context: BlockValidationContext,
  issues: BlockIssue[],
  eventId: string,
  seenBlockIds: Set<string>,
): boolean {
  if (!isLogicBlock(block)) {
    issues.push(
      issue('error', 'E_BLOCK_SHAPE', 'A block must have an id, a type and params.', {
        eventId,
      }),
    );
    return false;
  }

  if (seenBlockIds.has(block.id)) {
    issues.push(
      issue('error', 'E_BLOCK_ID', `Duplicate block id "${block.id}".`, {
        eventId,
        blockId: block.id,
      }),
    );
    return false;
  }

  seenBlockIds.add(block.id);

  const definition = getBlockDefinition(block.type);

  if (!definition) {
    issues.push(
      issue('error', 'E_BLOCK_UNKNOWN', `Unknown block type "${block.type}".`, {
        eventId,
        blockId: block.id,
      }),
    );
    return false;
  }

  if (
    (listRole === 'condition' && definition.role !== 'condition') ||
    (listRole === 'action' && definition.role !== 'action')
  ) {
    issues.push(
      issue('error', 'E_BLOCK_ROLE', `"${block.type}" is in the wrong list.`, {
        eventId,
        blockId: block.id,
      }),
    );
  }

  if (!isRecord(block.params)) {
    issues.push(
      issue('error', 'E_BLOCK_PARAMS', 'Block parameters must be an object.', {
        eventId,
        blockId: block.id,
      }),
    );
    return false;
  }

  const expected = new Set(definition.params.map((descriptor) => descriptor.key));

  for (const key of Object.keys(block.params)) {
    if (!expected.has(key)) {
      issues.push(
        issue('error', 'E_BLOCK_PARAM_UNKNOWN', `Unknown parameter "${key}".`, {
          eventId,
          blockId: block.id,
        }),
      );
    }
  }

  for (const descriptor of definition.params) {
    if (!(descriptor.key in block.params)) {
      issues.push(
        issue('error', 'E_BLOCK_PARAM_MISSING', `Missing parameter "${descriptor.key}".`, {
          eventId,
          blockId: block.id,
        }),
      );
      continue;
    }

    validateValue(descriptor, block.params[descriptor.key], context, issues, {
      eventId,
      blockId: block.id,
    });
  }

  return definition.trigger;
}

function validateVariable(variable: EventVariable, issues: BlockIssue[]): void {
  if (typeof variable.id !== 'string' || !variable.id.startsWith('var_')) {
    issues.push(issue('error', 'E_VARIABLE_ID', 'Event variable ids must start with "var_".'));
  }

  if (typeof variable.name !== 'string' || variable.name.trim() === '') {
    issues.push(issue('error', 'E_VARIABLE_NAME', 'Event variable names must not be empty.'));
  }

  if (variable.type !== 'number' && variable.type !== 'text' && variable.type !== 'boolean') {
    issues.push(issue('error', 'E_VARIABLE_TYPE', 'Unknown event variable type.'));
    return;
  }

  if (!variableValueMatches(variable)) {
    issues.push(
      issue(
        'error',
        'E_VARIABLE_INITIAL',
        `The initial value of "${variable.name}" does not match its type.`,
      ),
    );
  }
}

function validateEvent(
  event: EventDefinition,
  context: BlockValidationContext,
  issues: BlockIssue[],
  seenEventIds: Set<string>,
  seenBlockIds: Set<string>,
): void {
  if (typeof event.id !== 'string' || !event.id.startsWith('evt_')) {
    issues.push(issue('error', 'E_EVENT_ID', 'Event ids must start with "evt_".'));
  } else if (seenEventIds.has(event.id)) {
    issues.push(issue('error', 'E_EVENT_ID', `Duplicate event id "${event.id}".`));
  } else {
    seenEventIds.add(event.id);
  }

  if (typeof event.enabled !== 'boolean') {
    issues.push(issue('error', 'E_EVENT_ENABLED', 'Event enabled must be a boolean.'));
  }

  if (typeof event.comment !== 'string') {
    issues.push(issue('error', 'E_EVENT_COMMENT', 'Event comment must be text.'));
  }

  const conditions = Array.isArray(event.conditions) ? event.conditions : [];
  const actions = Array.isArray(event.actions) ? event.actions : [];

  if (!Array.isArray(event.conditions) || !Array.isArray(event.actions)) {
    issues.push(issue('error', 'E_EVENT_LISTS', 'Event conditions and actions must be arrays.'));
    return;
  }

  let triggers = 0;

  for (const block of conditions) {
    const isTrigger = validateBlock(block, 'condition', context, issues, event.id, seenBlockIds);

    if (isTrigger) {
      triggers += 1;
    }
  }

  for (const block of actions) {
    validateBlock(block, 'action', context, issues, event.id, seenBlockIds);
  }

  if (triggers > 1) {
    issues.push(
      issue('warning', 'W_MULTIPLE_TRIGGERS', 'This event has more than one trigger.', {
        eventId: event.id,
      }),
    );
  }

  if (conditions.length === 0) {
    issues.push(
      issue('warning', 'W_NO_CONDITION', 'This event has no condition or trigger.', {
        eventId: event.id,
      }),
    );
  }

  if (actions.length === 0) {
    issues.push(
      issue('warning', 'W_NO_ACTION', 'This event has no action.', { eventId: event.id }),
    );
  }
}

/**
 * Validates block structure, parameter values and references. It does not
 * validate the file envelope (IDs and names of the sheet itself); the project
 * package owns that.
 */
export function validateEventSheet(
  sheet: EventSheet,
  context: BlockValidationContext,
): BlockIssue[] {
  const issues: BlockIssue[] = [];

  if (!isRecord(sheet)) {
    issues.push(issue('error', 'E_SHEET_SHAPE', 'An event sheet must be an object.'));
    return issues;
  }

  if (typeof sheet.id !== 'string' || !sheet.id.startsWith('evs_')) {
    issues.push(issue('error', 'E_SHEET_ID', 'Event sheet ids must start with "evs_".'));
  }

  if (typeof sheet.name !== 'string' || sheet.name.trim() === '') {
    issues.push(issue('error', 'E_SHEET_NAME', 'Event sheet names must not be empty.'));
  }

  if (!Array.isArray(sheet.variables) || !Array.isArray(sheet.events)) {
    issues.push(
      issue('error', 'E_SHEET_LISTS', 'Event sheet variables and events must be arrays.'),
    );
    return issues;
  }

  const variableIds = new Set<string>();
  const variableNames = new Set<string>();

  for (const variable of sheet.variables) {
    if (typeof variable !== 'object' || variable === null || Array.isArray(variable)) {
      issues.push(issue('error', 'E_VARIABLE_SHAPE', 'Event variables must be objects.'));
      continue;
    }

    validateVariable(variable, issues);

    if (variableIds.has(variable.id)) {
      issues.push(issue('error', 'E_VARIABLE_ID', `Duplicate variable id "${variable.id}".`));
    }

    variableIds.add(variable.id);

    const normalized =
      typeof variable.name === 'string' ? variable.name.trim().toLocaleLowerCase() : '';

    if (variableNames.has(normalized)) {
      issues.push(issue('error', 'E_VARIABLE_NAME', `Duplicate variable name "${variable.name}".`));
    }

    variableNames.add(normalized);
  }

  const seenEventIds = new Set<string>();
  const seenBlockIds = new Set<string>();
  const effectiveContext: BlockValidationContext = {
    objectIds: context.objectIds,
    variableIds: [...variableIds],
  };

  for (const event of sheet.events) {
    if (typeof event !== 'object' || event === null || Array.isArray(event)) {
      issues.push(issue('error', 'E_EVENT_SHAPE', 'Events must be objects.'));
      continue;
    }

    validateEvent(event, effectiveContext, issues, seenEventIds, seenBlockIds);
  }

  return issues;
}

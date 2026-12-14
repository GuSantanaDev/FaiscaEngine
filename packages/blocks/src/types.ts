/**
 * Structural types for event sheets and logic blocks.
 *
 * These types are shared in shape with the project format but this package has no
 * dependency on `@faisca/project`: the project validates the file envelope and
 * this package validates the block language and its references.
 */

export type BlockValue = string | number | boolean;

export type BlockParams = Record<string, BlockValue>;

export type EventVariableType = 'number' | 'text' | 'boolean';

export interface EventVariable {
  readonly id: string;
  readonly name: string;
  readonly type: EventVariableType;
  readonly initial: BlockValue;
}

export interface LogicBlock {
  readonly id: string;
  readonly type: string;
  readonly params: BlockParams;
}

export interface EventDefinition {
  readonly id: string;
  readonly enabled: boolean;
  readonly comment: string;
  readonly conditions: readonly LogicBlock[];
  readonly actions: readonly LogicBlock[];
}

export interface EventSheet {
  readonly id: string;
  readonly name: string;
  readonly variables: readonly EventVariable[];
  readonly events: readonly EventDefinition[];
}

export interface BlockValidationContext {
  readonly objectIds: readonly string[];
  readonly variableIds: readonly string[];
}

export type BlockRole = 'condition' | 'action';

export type BlockParamType = 'number' | 'text' | 'boolean' | 'enum' | 'object' | 'variable';

export interface BlockParamOption {
  readonly value: string;
  readonly labelKey: string;
}

export interface BlockParamDescriptor {
  readonly key: string;
  readonly labelKey: string;
  readonly type: BlockParamType;
  readonly default: BlockValue;
  readonly min?: number;
  readonly max?: number;
  readonly step?: number;
  readonly maxLength?: number;
  readonly options?: readonly BlockParamOption[];
}

export interface BlockDefinition {
  readonly type: string;
  readonly role: BlockRole;
  /** A trigger starts an event. Triggers are stored in `conditions`. */
  readonly trigger: boolean;
  readonly labelKey: string;
  readonly descriptionKey: string;
  readonly params: readonly BlockParamDescriptor[];
}

export interface BlockIssue {
  readonly severity: 'error' | 'warning';
  readonly code: string;
  readonly eventId?: string;
  readonly blockId?: string;
  readonly message: string;
}

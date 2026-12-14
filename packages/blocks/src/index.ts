/**
 * Blocks language: catalog, typed parameters, validation and the project-facing
 * event sheet shape.
 *
 * The package is pure: no DOM, editor, renderer or project dependency.
 */

export {
  BLOCK_CATALOG,
  BLOCK_DEFINITIONS,
  createBlockParams,
  getBlockDefinition,
  isLogicBlock,
  KEY_OPTIONS,
  variableValueMatches,
} from './catalog';
export { validateEventSheet } from './validate';
export type {
  BlockDefinition,
  BlockIssue,
  BlockParamDescriptor,
  BlockParamOption,
  BlockParamType,
  BlockParams,
  BlockRole,
  BlockValidationContext,
  BlockValue,
  EventDefinition,
  EventSheet,
  EventVariable,
  EventVariableType,
  LogicBlock,
} from './types';

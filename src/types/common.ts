import { z } from 'zod';

// ============================================================================
// Phase definitions
// ============================================================================

/**
 * Development phase vocabulary.
 *
 * The declaration order is the phase order: an earlier option is an earlier
 * phase. `REQ`, `HLD`, `LLD` and `OPS` are the phases a phase gate runs against.
 */
// @implements COMMON-102
export const PhaseSchema = z.enum(['REQ', 'HLD', 'LLD', 'IMPL', 'OPS', 'CI']);
// @implements COMMON-102
export type Phase = z.infer<typeof PhaseSchema>;

/**
 * Position of a phase in the phase order.
 * A lower index is an earlier phase, so `getPhaseIndex(a) <= getPhaseIndex(b)`
 * reads "a is at or before b".
 */
// @implements COMMON-102
export function getPhaseIndex(phase: Phase): number {
  return PhaseSchema.options.indexOf(phase);
}

// @implements COMMON-114
export const PrioritySchema = z.enum(['must', 'should', 'could', 'wont']);
// @implements COMPATIBILITY-010, COMMON-114
export type Priority = z.infer<typeof PrioritySchema>;

// ============================================================================
// ID types (using simple string types for now)
// ============================================================================

// ID types - all are strings with semantic meaning
// @implements COMMON-101
export type RequirementId = string;
// @implements COMMON-101
export type ComponentId = string;
// @implements COMMON-101
export type BoundaryId = string;
// @implements COMMON-101
export type LayerId = string;
// @implements COMMON-101
export type EntityId = string;
// @implements COMMON-101
export type RelationId = string;
// @implements COMMON-101
export type RuleId = string;
// @implements COMMON-101
export type ScreenId = string;
// @implements COMMON-101
export type TransitionId = string;
// @implements COMMON-101
export type FormId = string;
// @implements COMMON-101
export type UIComponentId = string;
// @implements COMMON-101
export type ProcessFlowId = string;
// @implements COMMON-101
export type UseCaseId = string;
// @implements COMMON-101
export type ActorId = string;
// @implements COMMON-101
export type DTORequirementId = string;
// @implements COMMON-101
export type EventRequirementId = string;
// @implements COMMON-101
export type APIRefId = string;
// @implements COMMON-101
export type TableRefId = string;
// @implements COMMON-101
export type IaCRefId = string;
// @implements COMMON-101
export type BatchRefId = string;
// @implements COMMON-101
export type ErrorCaseId = string;
// @implements COMMON-101
export type TermId = string;
// @implements COMMON-101
export type StateId = string;

// ID creation helpers (no-op for now, but preserves API for future branding)
// @implements COMMON-101
export const createRequirementId = (id: string): RequirementId => id;
// @implements COMMON-101
export const createComponentId = (id: string): ComponentId => id;
// @implements COMMON-101
export const createBoundaryId = (id: string): BoundaryId => id;
// @implements COMMON-101
export const createLayerId = (id: string): LayerId => id;
// @implements COMMON-101
export const createEntityId = (id: string): EntityId => id;
// @implements COMMON-101
export const createRelationId = (id: string): RelationId => id;
// @implements COMMON-101
export const createRuleId = (id: string): RuleId => id;
// @implements COMMON-101
export const createScreenId = (id: string): ScreenId => id;
// @implements COMMON-101
export const createTransitionId = (id: string): TransitionId => id;
// @implements COMMON-101
export const createFormId = (id: string): FormId => id;
// @implements COMMON-101
export const createUIComponentId = (id: string): UIComponentId => id;
// @implements COMMON-101
export const createProcessFlowId = (id: string): ProcessFlowId => id;
// @implements COMMON-101
export const createUseCaseId = (id: string): UseCaseId => id;
// @implements COMMON-101
export const createActorId = (id: string): ActorId => id;
// @implements COMMON-101
export const createDTORequirementId = (id: string): DTORequirementId => id;
// @implements COMMON-101
export const createEventRequirementId = (id: string): EventRequirementId => id;
// @implements COMMON-101
export const createAPIRefId = (id: string): APIRefId => id;
// @implements COMMON-101
export const createTableRefId = (id: string): TableRefId => id;
// @implements COMMON-101
export const createIaCRefId = (id: string): IaCRefId => id;
// @implements COMMON-101
export const createBatchRefId = (id: string): BatchRefId => id;
// @implements COMMON-101
export const createErrorCaseId = (id: string): ErrorCaseId => id;
// @implements COMMON-101
export const createTermId = (id: string): TermId => id;
// @implements COMMON-101
export const createStateId = (id: string): StateId => id;

// ============================================================================
// ID Pattern definitions
// ============================================================================

// @implements COMMON-101
export const ID_PATTERNS = {
  requirement: /^REQ-[A-Z]+-\d{6}-[A-Z0-9]{4}$/,
  component: /^COMP-[A-Z]+-[A-Z0-9-]+$/,
  boundary: /^BND-[A-Z]+-[A-Z0-9-]+$/,
  layer: /^LAYER-[A-Z]+$/,
  entity: /^ENT-[A-Z]+-?[A-Z0-9-]*$/,
  relation: /^REL-[A-Z]+-[A-Z0-9-]+$/,
  rule: /^RULE-[A-Z0-9-]+$/,
  screen: /^SCR-[A-Z]+-?[A-Z0-9-]*$/,
  transition: /^TRANS-[A-Z0-9-]+$/,
  form: /^FORM-[A-Z0-9-]+$/,
  uiComponent: /^UI-[A-Z0-9-]+$/,
  processFlow: /^FLOW-[A-Z]+-[A-Z0-9-]+$/,
  useCase: /^UC-[A-Z]+-\d{3}$/,
  actor: /^ACTOR-[A-Z]+$/,
  dtoRequirement: /^DTO-REQ-[A-Z0-9-]+$/,
  eventRequirement: /^EVT-REQ-[A-Z0-9-]+$/,
  apiRef: /^API-[A-Z0-9-]+$/,
  tableRef: /^TBL-[A-Z0-9-]+$/,
  iacRef: /^IAC-[A-Z0-9-]+$/,
  batchRef: /^BATCH-[A-Z0-9-]+$/,
  errorCase: /^ERR-[A-Z]+-\d{3}$/,
  term: /^TERM-[A-Z0-9-]+$/,
} as const;

// ============================================================================
// Concretization Slot (TBD management)
// ============================================================================

// @implements COMMON-102
export const ConcretizationSlotSchema = z.object({
  field: z.string(),
  mustDecideBy: PhaseSchema,
  value: z.union([z.string(), z.null()]).optional(),
  description: z.string().optional(),
});

// @implements COMMON-102
export type ConcretizationSlot = z.infer<typeof ConcretizationSlotSchema>;

/**
 * Concretization slot field to add to model schemas.
 * Usage: `schema.extend({ concretizationSlots: ConcretizationSlotsFieldSchema })`
 */
// @implements COMMON-102
export const ConcretizationSlotsFieldSchema = z.array(ConcretizationSlotSchema).optional();

/**
 * Whether a slot still holds a TBD.
 * A slot is resolved once it carries a decided value; a missing, null, blank or
 * literal `TBD` value all mean the decision has not been made yet.
 */
// @implements COMMON-102
export function isSlotUnresolved(slot: ConcretizationSlot): boolean {
  const value = slot.value;
  if (value === undefined || value === null) return true;
  const trimmed = value.trim();
  return trimmed === '' || trimmed.toUpperCase() === 'TBD';
}

// ============================================================================
// Link types
// ============================================================================

// @implements COMMON-114
export interface Link {
  type: 'requirement' | 'component' | 'entity' | 'screen' | 'usecase' | 'external';
  id: string;
  label?: string;
}

// @implements COMPATIBILITY-010, COMMON-114
export const LinkSchema = z.object({
  type: z.enum(['requirement', 'component', 'entity', 'screen', 'usecase', 'external']),
  id: z.string(),
  label: z.string().optional(),
});

// ============================================================================
// Validation result types
// ============================================================================

// @implements COMMON-114
export type Severity = 'error' | 'warning' | 'info';

// @implements COMMON-114
export interface ValidationError {
  severity: Severity;
  code: string;
  message: string;
  path?: string;
  id?: string;
  suggestions?: string[];
}

// @implements COMPATIBILITY-010, COMMON-114
export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
  warnings: ValidationError[];
}

// ============================================================================
// Generic model registry (Type definition)
// Note: Implementation is in utils/model-loader.ts
// ============================================================================

// @implements COMPATIBILITY-010, COMMON-114
export interface ModelRegistrySchema {
  requirements: Map<RequirementId, unknown>;
  components: Map<ComponentId, unknown>;
  boundaries: Map<BoundaryId, unknown>;
  layers: Map<LayerId, unknown>;
  entities: Map<EntityId, unknown>;
  relations: Map<RelationId, unknown>;
  rules: Map<RuleId, unknown>;
  screens: Map<ScreenId, unknown>;
  transitions: Map<TransitionId, unknown>;
  forms: Map<FormId, unknown>;
  uiComponents: Map<UIComponentId, unknown>;
  processFlows: Map<ProcessFlowId, unknown>;
  useCases: Map<UseCaseId, unknown>;
  actors: Map<ActorId, unknown>;
  dtoRequirements: Map<DTORequirementId, unknown>;
  eventRequirements: Map<EventRequirementId, unknown>;
  apiRefs: Map<APIRefId, unknown>;
  tableRefs: Map<TableRefId, unknown>;
  iacRefs: Map<IaCRefId, unknown>;
  batchRefs: Map<BatchRefId, unknown>;
  errorCases: Map<ErrorCaseId, unknown>;
  terms: Map<TermId, unknown>;
}

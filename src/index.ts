// Types (prioritize definitions from meta-model.ts)
export * from './types/index.js';

// Core (Model Registry) - export excluding duplicates
export {
  Model,
  defineSpecs,
  mergeSpecs,
  loadYamlSpecs,
  loadYamlDir,
  buildRegistryFromConfig,
  getSpecsFromConfig,
  findModelTypeFromConfig,
  traverseReferenceGraph,
  // Re-exported from relation.ts
  RELATION_TYPES,
  RelationSchema,
  RelationsFieldSchema,
} from './core/model.js';

export type {
  ModelLevel,
  Relation,
  LintRule,
  LintResult,
  Exporter,
  ExternalChecker,
  CheckResult,
  CoverageResult,
  CoverageChecker,
  Renderer,
  RenderContext,
  SpecEntry,
  SpecModule,
  MergedDesign,
  ReferenceGraph,
  ReferenceGraphEdge,
  ReferenceGraphNode,
  ReferenceDirection,
  ReachedSpec,
  LookupKeyConfig,
  DeepValidationConfig,
  DeepValidationRule,
  ExternalConstraint,
  OpenAPIValidationMapping,
  DDLValidationMapping,
} from './core/model.js';

// The types of meta-model.ts whose names LintRule and CheckResult above take; the functions of the model registry use them
export type { LintRule as MetaModelLintRule, CheckResult as MetaModelCheckResult } from './types/meta-model.js';

// The field ssot of the speckeeper config
export type { SsotSettings } from './core/ssot-specs.js';

// Relation utilities
export {
  inferModelIdFromSpecId,
  getLevelIndex,
} from './core/relation.js';

// The checks of relations as functions
export {
  RELATION_CONSTRAINTS,
  validateRelationLevel,
  detectCycles,
} from './core/relation-checks.js';
export type { RelationValidationError } from './core/relation-checks.js';

export * from './core/model-registry.js';
export * from './core/config-api.js';

// Review (per-target LLM judgments)
export * from './review/index.js';

// Utils
export * from './utils/index.js';

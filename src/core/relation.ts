/**
 * Definition of model relations
 */
import { z } from 'zod';

// ============================================================================
// Model Levels
// ============================================================================

/**
 * Model abstraction level
 * 
 * - L0: Business + Domain Analysis (Why / Problem space)
 *       Desired outcomes/value, business flows, actors, terminology, business rules
 * - L1: Requirements (What)
 *       Functional/non-functional requirements, constraints, acceptance criteria
 * - L2: Design (How / Direction)
 *       Architecture, component breakdown, domain model, key sequences
 * - L3: Detailed Design/Implementation (How to build / Concrete artifacts)
 *       Screen/API/DB definitions, external SSOT references
 */
export type ModelLevel = 'L0' | 'L1' | 'L2' | 'L3';

/**
 * Get numeric index of level
 */
export function getLevelIndex(level: ModelLevel): number {
  return ['L0', 'L1', 'L2', 'L3'].indexOf(level);
}

// ============================================================================
// Relation Types
// ============================================================================

/**
 * Relation types
 */
export const RELATION_TYPES = [
  'dependsOn',
  'uses',
  'includes',
  'implements',
  'refines',
  'verifies',
  'verifiedBy',
  'satisfies',
  'traces',
  'relatedTo',
] as const;

export type RelationType = typeof RELATION_TYPES[number];

/**
 * Relation schema
 */
export const RelationSchema = z.object({
  /** Relation type */
  type: z.enum(RELATION_TYPES),
  /** Target ID */
  target: z.string(),
  /** Description (optional) */
  description: z.string().optional(),
});

/**
 * Relation field to add to model schemas
 * Usage: schema.extend({ relations: RelationsFieldSchema })
 */
export const RelationsFieldSchema = z.array(RelationSchema).optional();

export type Relation = z.infer<typeof RelationSchema>;

/**
 * Infer model ID from spec ID (prefix-based)
 */
export function inferModelIdFromSpecId(specId: string): string | undefined {
  const prefixMap: Record<string, string> = {
    'REQ': 'requirement',
    'CR': 'constraint',
    'UC': 'usecase',
    'ACTOR': 'actor',
    'TERM': 'term',
    'COMP': 'component',
    'ENT': 'entity',
    'FLOW': 'process-flow',
    'LAYER': 'layer',
    'BND': 'boundary',
    'SCR': 'screen',
    'API': 'api-ref',
    'TBL': 'table-ref',
    'IAC': 'iac-ref',
    'BATCH': 'batch-ref',
  };
  
  for (const [prefix, modelId] of Object.entries(prefixMap)) {
    if (specId.startsWith(prefix + '-')) {
      return modelId;
    }
  }
  
  return undefined;
}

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
// @implements COMMON-104, IMPACT-701
export type ModelLevel = 'L0' | 'L1' | 'L2' | 'L3';

/**
 * Get numeric index of level
 */
// @implements COMMON-104, IMPACT-701
export function getLevelIndex(level: ModelLevel): number {
  return ['L0', 'L1', 'L2', 'L3'].indexOf(level);
}

// ============================================================================
// Relation Types
// ============================================================================

/**
 * Relation types
 */
// @implements IMPACT-701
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

// @implements IMPACT-701
export type RelationType = typeof RELATION_TYPES[number];

/**
 * Relation schema
 */
// @implements IMPACT-701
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
// @implements IMPACT-701
export const RelationsFieldSchema = z.array(RelationSchema).optional();

// @implements IMPACT-701
export type Relation = z.infer<typeof RelationSchema>;

/** The direction in which a change propagates along each relation type */
// @implements IMPACT-701, IMPACT-704
export const PROPAGATION: Record<RelationType, 'forward' | 'backward' | 'both'> = {
  implements: 'forward',
  satisfies: 'backward',
  refines: 'backward',
  verifies: 'backward',
  dependsOn: 'backward',
  uses: 'backward',
  includes: 'backward',
  traces: 'both',
  verifiedBy: 'backward',
  relatedTo: 'both',
};

/**
 * Infer model ID from spec ID (prefix-based)
 */
// @implements COMMON-101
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

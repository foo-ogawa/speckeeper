/**
 * Core DSL — Edge-typed relation schemas
 *
 * Specialized relation schemas for `implements` and `verifiedBy` edges.
 * These carry additional properties beyond the generic RelationSchema.
 */
import { z } from 'zod';

/** A relation to an external artifact that implements the spec: its target, the type of the target and the path of its source. */
// @implements IMPACT-703
export const ImplementsRelationSchema = z.object({
  target: z.string(),
  targetType: z.string(),
  sourcePath: z.string().optional(),
  description: z.string().optional(),
});

// @implements IMPACT-703
export type ImplementsRelation = z.infer<typeof ImplementsRelationSchema>;

/** A relation to test code that verifies the spec: its target, the path of the test and the test framework. */
// @implements IMPACT-703
export const VerifiedByRelationSchema = z.object({
  target: z.string(),
  testPath: z.string().optional(),
  framework: z.string().optional(),
  description: z.string().optional(),
});

// @implements IMPACT-703
export type VerifiedByRelation = z.infer<typeof VerifiedByRelationSchema>;

/**
 * The model that scaffold writes for the class `requirement`, with the fields that the project added to its schema.
 */
import { z } from 'zod';
import { Model, RelationSchema } from 'speckeeper';
import type { LintRule, ModelLevel } from 'speckeeper';
import { arrayMinLength, requireField } from 'speckeeper/dsl';

// #region schema
// design/_models/requirement.ts
export const RequirementSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  description: z.string(),
  // Fields added to the generated schema
  type: z.enum(['functional', 'non-functional']),
  priority: z.enum(['must', 'should', 'could']),
  acceptanceCriteria: z.array(z.object({
    id: z.string(),
    description: z.string(),
    verificationMethod: z.enum(['test', 'review', 'demo', 'inspection']),
  })),
  relations: z.array(RelationSchema).optional(),
});
// #endregion

export type Requirement = z.input<typeof RequirementSchema>;

class RequirementModel extends Model<typeof RequirementSchema> {
  readonly id = 'requirement';
  readonly name = 'Requirement';
  readonly idPrefix = 'FR';
  readonly schema = RequirementSchema;
  readonly description = 'Functional Requirements';
  protected modelLevel: ModelLevel = 'L1';

  protected lintRules: LintRule<Requirement>[] = [
    requireField<Requirement>('description'),
    arrayMinLength<Requirement>('acceptanceCriteria', 1),
  ];
}

export { RequirementModel };

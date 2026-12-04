/**
 * Requirement Model Definition
 */
import { z } from 'zod';
import { Model, RelationSchema } from '../../../../../src/core/model.ts';
import type { ModelLevel } from '../../../../../src/core/model.ts';

export const AcceptanceCriteriaSchema = z.object({
  id: z.string(),
  description: z.string(),
  verificationMethod: z.enum(['test', 'review', 'demo', 'inspection']).optional(),
});

export const RequirementSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  description: z.string(),
  type: z.enum(['functional', 'non-functional', 'constraint']),
  priority: z.enum(['must', 'should', 'could']),
  acceptanceCriteria: z.array(AcceptanceCriteriaSchema).min(1),
  relations: z.array(RelationSchema).optional(),
});

export type Requirement = z.input<typeof RequirementSchema>;

class RequirementModelBase extends Model<typeof RequirementSchema> {
  readonly id: string = 'requirement';
  readonly name: string = 'Requirement';
  readonly idPrefix: string = 'REQ';
  readonly schema = RequirementSchema;
  readonly description: string = 'Defines requirements';
  protected modelLevel: ModelLevel = 'L1';
}

class FunctionalRequirementModel extends RequirementModelBase {
  readonly id = 'functional-requirement';
  readonly name = 'Functional Requirement';
  readonly idPrefix = 'FR';
  readonly description = 'Defines functional requirements';
}

class NonFunctionalRequirementModel extends RequirementModelBase {
  readonly id = 'nonfunctional-requirement';
  readonly name = 'Non-Functional Requirement';
  readonly idPrefix = 'NFR';
  readonly description = 'Defines non-functional requirements (quality attributes)';
}

export { FunctionalRequirementModel, NonFunctionalRequirementModel };

/** Registry keys of every requirement model that carries acceptanceCriteria */
export const REQUIREMENT_MODEL_IDS = [
  FunctionalRequirementModel.instance.id,
  NonFunctionalRequirementModel.instance.id,
] as const;

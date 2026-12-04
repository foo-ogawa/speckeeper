/**
 * UseCase Model Definition
 */
import { z } from 'zod';
import { Model, RelationSchema } from '../../../../../src/core/model.ts';
import type { ModelLevel } from '../../../../../src/core/model.ts';

export const UseCaseSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  description: z.string(),
  actor: z.string(),
  relations: z.array(RelationSchema).optional(),
});

export type UseCase = z.input<typeof UseCaseSchema>;

class UseCaseModel extends Model<typeof UseCaseSchema> {
  readonly id = 'usecase';
  readonly name = 'UseCase';
  readonly idPrefix = 'UC';
  readonly schema = UseCaseSchema;
  readonly description = 'Defines use cases (business flows)';
  protected modelLevel: ModelLevel = 'L0';
}

export { UseCaseModel };

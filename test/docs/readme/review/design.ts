import { z } from 'zod';
import { defineSpecs, mergeSpecs, Model } from 'speckeeper';
import { baseSpecSchema } from 'speckeeper/dsl';

const RequirementSchema = baseSpecSchema.extend({ acceptanceCriteria: z.array(z.object({ id: z.string(), description: z.string() })) });

class RequirementModel extends Model<typeof RequirementSchema> {
  readonly id = 'requirement';
  readonly name = 'Requirement';
  readonly idPrefix = 'REQ';
  readonly schema = RequirementSchema;
}

export default mergeSpecs(defineSpecs([
  RequirementModel.instance,
  [{ id: 'REQ-012', name: 'Export', description: 'A user exports reports', acceptanceCriteria: [{ id: 'REQ-012-01', description: 'Reports export quickly' }] }],
]));

import { z } from 'zod';
import { defineSpecs, Model } from 'speckeeper';
import type { LookupKeyConfig } from 'speckeeper';
import { baseSpecSchema } from 'speckeeper/dsl';

const ResourceSchema = baseSpecSchema.extend({ logicalId: z.string().min(1) });

type Resource = z.input<typeof ResourceSchema>;

class ResourceModel extends Model<typeof ResourceSchema> {
  readonly id = 'resource';
  readonly name = 'Resource';
  readonly idPrefix = 'INFRA';
  readonly schema = ResourceSchema;
  // #region lookup-keys
  // design/resource.ts, in class ResourceModel extends Model<typeof ResourceSchema>
  protected lookupKeys: LookupKeyConfig<Resource> = {
    cloudformation: (spec) => spec.logicalId,
  };
  // #endregion
}

export default defineSpecs([
  ResourceModel.instance,
  [
    { id: 'INFRA-001', name: 'Order queue', description: 'Holds the orders to process', logicalId: 'OrderQueue' },
    { id: 'INFRA-002', name: 'Order worker', description: 'Processes the orders', logicalId: 'OrderWorker' },
  ],
]);

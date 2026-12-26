import { z } from 'zod';
import { Model } from 'speckeeper';
import type { DeepValidationConfig, LookupKeyConfig, ModelLevel } from 'speckeeper';
import { baseSpecSchema } from 'speckeeper/dsl';

const EntitySchema = baseSpecSchema.extend({
  tableName: z.string(),
  schemaName: z.string().optional(),
  apiPath: z.string(),
  httpMethod: z.string(),
  columns: z.array(z.object({ name: z.string(), type: z.string() })),
  fields: z.array(z.object({ name: z.string(), type: z.string() })),
});

export type Entity = z.input<typeof EntitySchema>;

export class EntityModel extends Model<typeof EntitySchema> {
  readonly id = 'entity';
  readonly name = 'Entity';
  readonly idPrefix = 'ENT';
  readonly schema = EntitySchema;
  protected modelLevel: ModelLevel = 'L2';

  // #region lookup-keys
  // design/_models/entity.ts, in class EntityModel extends Model<typeof EntitySchema>
  protected lookupKeys: LookupKeyConfig<Entity> = {
    ddl: (spec) => spec.tableName,
    openapi: (spec) => spec.schemaName ?? spec.id,
  };
  // #endregion

  // #region deep-validation
  // design/_models/entity.ts, in class EntityModel extends Model<typeof EntitySchema>
  protected deepValidation: DeepValidationConfig<Entity> = {
    ddl: {
      mapper: (spec) => ({
        tableName: spec.tableName,
        columns: spec.columns.map((c) => ({ name: c.name, type: c.type })),
        checkTypes: true,
      }),
    },
    openapi: {
      mapper: (spec) => ({
        path: spec.apiPath,
        method: spec.httpMethod,
        responseProperties: spec.fields.map((f) => ({ name: f.name, type: f.type })),
      }),
    },
  };
  // #endregion
}

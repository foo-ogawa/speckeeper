import { z } from 'zod';
import { defineSpecs, mergeSpecs, Model } from 'speckeeper';
import type { ModelLevel } from 'speckeeper';
import { baseSpecSchema } from 'speckeeper/dsl';
import { EntityModel, type Entity } from './_models/entity';

const SpecSchema = baseSpecSchema.extend({ acceptanceCriteria: z.array(z.object({ id: z.string(), description: z.string() })).optional() });

class UseCaseModel extends Model<typeof SpecSchema> {
  readonly id = 'usecase';
  readonly name = 'UseCase';
  readonly idPrefix = 'UC';
  readonly schema = SpecSchema;
  protected modelLevel: ModelLevel = 'L0';
}

class RequirementModel extends Model<typeof SpecSchema> {
  readonly id = 'requirement';
  readonly name = 'Requirement';
  readonly idPrefix = 'FR';
  readonly schema = SpecSchema;
  protected modelLevel: ModelLevel = 'L1';
}

const entities: Entity[] = [
  {
    id: 'user',
    name: 'User',
    description: 'A person who signs in',
    tableName: 'users',
    schemaName: 'User',
    apiPath: '/users/{id}',
    httpMethod: 'GET',
    columns: [{ name: 'id', type: 'INT' }, { name: 'email', type: 'VARCHAR(100)' }],
    fields: [{ name: 'id', type: 'integer' }, { name: 'email', type: 'string' }],
    relations: [{ type: 'implements', target: 'FR-001' }],
  },
];

export default mergeSpecs(
  defineSpecs([UseCaseModel.instance, [{ id: 'UC-001', name: 'Sign in', description: 'A user signs in to the service' }]]),
  defineSpecs([
    RequirementModel.instance,
    [
      {
        id: 'FR-001',
        name: 'User Authentication',
        description: 'Users can authenticate using email and password',
        acceptanceCriteria: [{ id: 'FR-001-01', description: 'Valid credentials grant access' }],
        relations: [{ type: 'satisfies', target: 'UC-001' }],
      },
    ],
  ]),
  defineSpecs([EntityModel.instance, entities]),
);

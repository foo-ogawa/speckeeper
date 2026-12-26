import { defineSpecs, mergeSpecs } from 'speckeeper';
import { ApiModel, RequirementModel, TableModel } from './models.ts';
import usecases from './usecases.ts';

const criterion = (id: string) => ({ id: `${id}-01`, description: `The behaviour of ${id} is observable`, verificationMethod: 'test' as const });

const requirement = (id: string, name: string, relations: { type: 'satisfies' | 'dependsOn'; target: string }[] = []) => ({
  id,
  name,
  description: `Description of ${id}`,
  priority: 'must' as const,
  rationale: `Rationale of ${id}`,
  acceptanceCriteria: [criterion(id)],
  relations,
});

export default mergeSpecs(
  usecases,
  defineSpecs(
    [
      RequirementModel,
      [
        requirement('REQ-001', 'Export reports', [{ type: 'satisfies', target: 'UC-001' }]),
        { ...requirement('REQ-002', 'Import data', [{ type: 'dependsOn', target: 'REQ-001' }, { type: 'satisfies', target: 'UC-999' }]), priority: 'could' as const, rationale: '' },
        requirement('REQ-003', ''),
        requirement('REQ-004', 'Cycle one', [{ type: 'dependsOn', target: 'REQ-005' }]),
        requirement('REQ-005', 'Cycle two', [{ type: 'dependsOn', target: 'REQ-004' }]),
      ],
    ],
    [
      ApiModel,
      [
        { id: 'API-001', operationId: 'listOrders', method: 'get', path: '/orders', parameters: ['limit', 'cursor'] },
        { id: 'API-002', operationId: 'deleteOrder', method: 'delete', path: '/orders/{id}', parameters: [] },
      ],
    ],
    [
      TableModel,
      [
        {
          id: 'TBL-001',
          tableName: 'orders',
          columns: ['id', 'total', 'currency'],
          concretizationSlots: [{ field: 'retention', mustDecideBy: 'HLD' as const, value: 'TBD' }],
        },
      ],
    ],
  ),
);

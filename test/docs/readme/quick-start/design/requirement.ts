// #region specs
// design/requirement.ts
import { defineSpecs } from 'speckeeper';
import type { Requirement } from './_models/requirement';
import { RequirementModel } from './_models/requirement';

const requirements: Requirement[] = [
  {
    id: 'FR-001',
    name: 'User Authentication',
    type: 'functional',
    description: 'Users can authenticate using email and password',
    priority: 'must',
    acceptanceCriteria: [
      { id: 'FR-001-01', description: 'Valid credentials grant access', verificationMethod: 'test' },
      { id: 'FR-001-02', description: 'Invalid credentials show error', verificationMethod: 'test' },
    ],
    relations: [{ type: 'refines', target: 'UC-001' }],
  },
];

export default defineSpecs(
  [RequirementModel.instance, requirements],
);
// #endregion

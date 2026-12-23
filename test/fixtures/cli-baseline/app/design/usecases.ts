import { defineSpecs } from 'speckeeper';
import { UseCaseModel } from './models.ts';

export default defineSpecs([
  UseCaseModel,
  [
    { id: 'UC-001', name: 'Manage reports', actor: 'User' },
    { id: 'UC-002', name: 'Manage data', actor: '' },
    { id: 'UC-002', name: 'Manage data again', actor: 'User' },
  ],
]);

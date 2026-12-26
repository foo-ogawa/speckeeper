// #region specs
// design/usecase.ts
import { defineSpecs } from 'speckeeper';
import type { Usecase } from './_models/usecase';
import { UsecaseModel } from './_models/usecase';

const usecases: Usecase[] = [
  { id: 'UC-001', name: 'Sign in', description: 'A user signs in to the service' },
];

export default defineSpecs(
  [UsecaseModel.instance, usecases],
);
// #endregion

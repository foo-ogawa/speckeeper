/**
 * Model registration: every model the project uses, instantiated once (use XXXModel.instance).
 */
import { FunctionalRequirementModel, NonFunctionalRequirementModel } from './requirement.ts';
import { UseCaseModel } from './usecase.ts';
import { CLICommandModel } from './cli-command.ts';
import { TestRefModel } from './test-ref.ts';

// #region all-models
export const allModels = [
  FunctionalRequirementModel.instance,
  NonFunctionalRequirementModel.instance,
  UseCaseModel.instance,
  CLICommandModel.instance,
  TestRefModel.instance,
];
// #endregion

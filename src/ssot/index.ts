/**
 * speckeeper/ssot: the engine that reads the DSL of SSOT Contracts (Contracts, Instances, ssot.config.yaml) at run time and validates,
 * generates, resolves and traces the impact of it — the functions the commands `speckeeper ssot <command>` call.
 *
 * The sources (`directorySource`, `memorySource`) and `ResolveError` come from the same entry as the engine: the engine keeps the state of
 * a source with it and recognizes its errors by their class, so a source or an error of another copy of the engine does not work with it.
 */
export {
  checkValue,
  directorySource,
  generate,
  helperOperations,
  impact,
  loadInstances,
  memorySource,
  originOf,
  ResolveError,
  resolveInstance,
  validate,
} from 'ssot-contracts';
export type {
  CheckedViolation,
  CheckResult,
  CheckViolation,
  Config,
  EntryKind,
  GenerateOptions,
  GenerateReport,
  ImpactOptions,
  ImpactReport,
  InstanceDocument,
  MemorySource,
  Mount,
  Origin,
  PrecompiledTemplates,
  ResolvedInstanceFile,
  RuntimeOptions,
  Severity,
  SourceOptions,
  SpecSource,
  ValidateOptions,
  ValidateReport,
} from 'ssot-contracts';

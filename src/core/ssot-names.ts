/**
 * The names of the SSOT that the loading of the Instances (`ssot-specs.ts`) and the checks that it runs (`ssot-inventory.ts`, `ssot-coverage.ts`,
 * `ssot-rules.ts`) share: the IDs of the Contracts, the IDs of the Instances and the paths. It imports none of them, so that they import each other in
 * one direction only.
 */
import { relative, resolve, sep } from 'node:path';
import type { SsotSettings, SsotSpecs } from './ssot-specs.js';

// @implements TRACE-6, TRACE-19
export const REQUIREMENT_CONTRACTS: ReadonlySet<string> = new Set([
  'speckeeper.functional-requirement',
  'speckeeper.nonfunctional-requirement',
  'speckeeper.constraint',
]);
// @implements TRACE-6, TRACE-19
export const DESIGN_CONTRACT = 'speckeeper.design-item';
// @implements TRACE-6, TRACE-19
export const DECISION_CONTRACT = 'speckeeper.decision';

// @implements TYPE-6
export const RELATION_TYPES = ['implements', 'satisfies', 'refines', 'verifies', 'verifiedBy', 'dependsOn', 'uses', 'includes', 'traces', 'relatedTo'] as const;
/** The fields of an Instance that hold its relations: `<type>Targets` of each type, and `relationNotes` */
// @implements TYPE-6
export const RELATION_FIELDS: ReadonlySet<string> = new Set([...RELATION_TYPES.map((type) => `${type}Targets`), 'relationNotes']);

/** The folder of ssot.config.yaml */
// @implements TRACE-1
export function ssotRootOf(rootDir: string, settings: SsotSettings): string {
  return resolve(rootDir, settings.root ?? '.');
}

/** A path relative to the folder of the speckeeper config, with `/` as the separator */
// @implements PORTABILITY-003
export function projectPath(rootDir: string, path: string): string {
  return relative(rootDir, path).split(sep).join('/');
}

/** The IDs an annotation or a test result may name */
// @implements TRACE-5
export function idsOf(specs: SsotSpecs): string[] {
  return [...specs.ids, ...specs.criteria.keys()];
}

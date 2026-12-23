/**
 * The requirements written as SSOT Instances (ssot.config.yaml), for `check` and `impact`: read them when the config has `ssot`, and compare
 * them with the annotations of the sources and with the test results.
 */
import { resolve } from 'node:path';
import { globSync } from '../utils/glob.js';
import { parseTestResults } from './dsl/test-verification.js';
import type { GlobalScanResult } from './global-scanner.js';
import type { Relation, SpecEntry } from './model.js';

export interface SsotSettings {
  /** The folder of ssot.config.yaml, relative to the folder of the speckeeper config (default: that folder) */
  root?: string;
  /** Test result files (JUnit XML, or the JSON of Vitest and Jest): paths or globs relative to the folder of the speckeeper config */
  results?: string[];
}

export interface SsotRequirement {
  id: string;
  /** IDs of the acceptance criteria; a match on one counts for the requirement */
  criteria: string[];
}

export interface SsotSpecs {
  /** IDs of all Instances */
  ids: string[];
  requirements: SsotRequirement[];
  /** The Instances as spec entries, for the reference graph */
  entries: SpecEntry[];
}

export interface SsotIssue {
  severity: 'error' | 'warning';
  message: string;
  specId?: string;
}

const REQUIREMENT_CONTRACTS = new Set([
  'speckeeper.functional-requirement',
  'speckeeper.nonfunctional-requirement',
  'speckeeper.constraint',
]);
const RELATION_TYPES = ['implements', 'satisfies', 'refines', 'verifies', 'verifiedBy', 'dependsOn', 'uses', 'includes', 'traces', 'relatedTo'] as const;

export async function loadSsotSpecs(rootDir: string, settings: SsotSettings): Promise<SsotSpecs> {
  const { directorySource, loadInstances } = await import('ssot-contracts');
  const instances = loadInstances(directorySource(resolve(rootDir, settings.root ?? '.')));
  const specs: SsotSpecs = { ids: [], requirements: [], entries: [] };
  const byModel = new Map<string, unknown[]>();

  for (const instance of instances) {
    const value = instance.value as Record<string, unknown> | null;
    const id = value?.['id'];
    if (typeof id !== 'string') continue;
    specs.ids.push(id);

    const relations: Relation[] = RELATION_TYPES.flatMap((type) =>
      ((value![`${type}Targets`] as string[] | undefined) ?? []).map((target) => ({ type, target })),
    );
    const model = instance.contract.id.replace(/^speckeeper\./, '');
    const data = byModel.get(model) ?? [];
    data.push({ id, relations });
    byModel.set(model, data);

    if (REQUIREMENT_CONTRACTS.has(instance.contract.id)) {
      const criteria = (value!['acceptanceCriteria'] as { id: string }[] | undefined) ?? [];
      specs.requirements.push({ id, criteria: criteria.map((c) => c.id) });
    }
  }

  specs.entries = [...byModel].map(([id, data]) => ({ model: { id, register: () => {} }, data }));
  return specs;
}

/** The IDs an annotation or a test result may name */
export function idsOf(specs: SsotSpecs): string[] {
  return [...specs.ids, ...specs.requirements.flatMap((r) => r.criteria)];
}

/**
 * Compare the requirements with the matches of the scan and with the test results. `unknown` are the IDs that annotations name and no spec has.
 */
export function checkSsotSpecs(
  specs: SsotSpecs,
  matches: GlobalScanResult,
  unknown: { id: string; location: string }[],
  rootDir: string,
  settings: SsotSettings,
): { issues: SsotIssue[]; summary: string } {
  const issues: SsotIssue[] = unknown.map(({ id, location }) => ({
    severity: 'error' as const,
    message: `Annotation names the unknown ID "${id}" (${location})`,
    specId: id,
  }));
  const { passed, failed } = readResults(specs, rootDir, settings.results ?? [], issues);

  let implemented = 0;
  let tested = 0;
  let notImplemented = 0;
  let notTested = 0;
  let failing = 0;
  for (const requirement of specs.requirements) {
    const ids = [requirement.id, ...requirement.criteria];
    const relations = new Set(ids.flatMap((id) => matches.get(id) ?? []).map((m) => m.relation));
    if (relations.has('implements')) implemented++;
    else {
      notImplemented++;
      issues.push({ severity: 'warning', message: 'No implementation names the requirement', specId: requirement.id });
    }
    if (relations.has('verifiedBy')) tested++;
    else {
      notTested++;
      issues.push({ severity: 'warning', message: 'No test names the requirement', specId: requirement.id });
    }
    if (ids.some((id) => failed.has(id))) {
      failing++;
      issues.push({ severity: 'error', message: 'A test of the requirement failed or was skipped', specId: requirement.id });
    } else if ((settings.results ?? []).length > 0 && !ids.some((id) => passed.has(id))) {
      issues.push({ severity: 'warning', message: 'No test result names the requirement', specId: requirement.id });
    }
  }

  const discrepancies = unknown.length + notImplemented + notTested + failing;
  const summary =
    `Requirements: ${specs.requirements.length}, implemented: ${implemented}, tested: ${tested}, discrepancies: ${discrepancies} ` +
    `(unknown IDs ${unknown.length}, not implemented ${notImplemented}, not tested ${notTested}, failing ${failing}; a requirement can count twice)`;
  return { issues, summary };
}

function readResults(specs: SsotSpecs, rootDir: string, patterns: string[], issues: SsotIssue[]): { passed: Set<string>; failed: Set<string> } {
  const passed = new Set<string>();
  const failed = new Set<string>();
  const ids = specs.requirements.flatMap((r) => [r.id, ...r.criteria]);
  for (const pattern of patterns) {
    const files = globSync(pattern, { cwd: rootDir });
    if (files.length === 0) issues.push({ severity: 'error', message: `No test result file matches: ${pattern}` });
    for (const file of files) {
      const results = parseTestResults(resolve(rootDir, file), ids);
      if (!results.found) issues.push({ severity: 'error', message: `Test result file not readable: ${file}` });
      for (const id of results.passed) passed.add(id);
      for (const id of results.failed) failed.add(id);
    }
  }
  return { passed, failed };
}

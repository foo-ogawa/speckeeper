/**
 * The output of `check --format json`: the same issues as the text, in the order of the text, and what the check counted. The form is `CheckReport` of
 * cli-contract.yaml.
 */
import { statSync } from 'node:fs';
import { resolve } from 'node:path';
import { readWorkingTree } from '../core/result-target.js';
import type { SsotReport } from '../core/ssot-report.js';
import type { CheckReport } from '../generated/types.js';
import type { VerificationReport } from '../review/verification.js';
import { VERSION } from '../utils/version.js';
import type { CheckIssue, CheckResult } from './check.js';
import type { SpecLocation } from './spec-files.js';

/** The coverage of the specs of the models, with `--coverage` */
// @implements CHECK-609
export type CoverageReport = NonNullable<CheckReport['coverage']>;

/** `definition` gives the places where a spec is written, for an issue that names no place itself */
// @implements CHECK-609
export function checkReport(
  run: { type: string; success: boolean; results: CheckResult[]; coverage?: CoverageReport; ssot?: SsotReport; verification?: VerificationReport },
  rootDir: string,
  definition: (specId: string | undefined) => SpecLocation[],
): CheckReport {
  const placesIn = placeReader(rootDir);
  const issues = run.results.flatMap(({ type, issues }) =>
    issues.map(({ code, severity, message, specId, field }) => {
      const named = placesIn(message);
      return { type, severity, code, specId, field, message, locations: named.length > 0 ? named : definition(specId) };
    }),
  );
  const { head, changes } = readWorkingTree(rootDir, []);
  const count = (severity: CheckIssue['severity']): number => issues.filter((issue) => issue.severity === severity).length;
  const { type, success, coverage, ssot, verification } = run;
  return {
    tool: { name: 'speckeeper', version: VERSION },
    commit: head ?? null,
    uncommittedChanges: head === undefined ? null : changes.length,
    type,
    success,
    errors: count('error'),
    warnings: count('warning'),
    issues,
    ...(coverage === undefined ? {} : { coverage }),
    ...(ssot === undefined ? {} : { ssot }),
    ...(verification === undefined ? {} : { verification: { level: verification.level, unsigned: verification.unsigned, requirements: verification.requirements, removed: verification.removed, readFirst: verification.readFirst, unseen: verification.unseen } }),
  };
}

/** A place in a message: `<path>:<line>`, or a path alone in parentheses */
// @implements CHECK-609
const PLACE_END = /:(\d+)(?![\d:])|\)/g;

/**
 * The places that a message names, each once. The path begins at the nearest `(` or space from which it is a file of the project, so a path may hold
 * both, and a text that is no file is no place.
 */
// @implements CHECK-609
function placeReader(rootDir: string): (message: string) => SpecLocation[] {
  const files = new Map<string, boolean>();
  const isFile = (path: string): boolean => {
    if (!files.has(path)) files.set(path, path !== '' && statSync(resolve(rootDir, path), { throwIfNoEntry: false })?.isFile() === true);
    return files.get(path)!;
  };
  return (message) => {
    const found = new Map<string, SpecLocation>();
    let after = 0;
    for (const { index, 0: end, 1: line } of message.matchAll(PLACE_END)) {
      for (let start = index - 1; start >= after; start--) {
        const opens = message[start] === '(';
        if (!opens && (line === undefined || message[start] !== ' ')) continue;
        const file = message.slice(start + 1, index);
        if (!isFile(file)) continue;
        found.set(`${file}:${line}`, { file, ...(line === undefined ? {} : { line: Number(line) }) });
        after = index + end.length;
        break;
      }
    }
    return [...found.values()];
  };
}

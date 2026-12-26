/**
 * Check Command
 *
 * Global scan across configured sources, then optional deep validation per model.
 */

import chalk from 'chalk';
import { join } from 'node:path';
import { readFileSync, existsSync } from 'node:fs';
import { parse as parseYaml } from 'yaml';
import { loadConfig } from '../utils/config-loader.js';
import { getSpecsFromConfig, buildRegistryFromConfig, type SpecEntry, type CoverageResult } from '../core/model.js';
import { requirePaths, runGlobalScan, runDeepValidation, findUnknownAnnotationIds, type LookupKeyMap } from '../core/global-scanner.js';
import { idsOf, projectPath } from '../core/ssot-names.js';
import { loadSsotSpecs, checkSsotSpecs } from '../core/ssot-specs.js';
import { checkSsotInventory, takesInventory } from '../core/ssot-inventory.js';
import type { SsotIssueCode } from '../core/ssot-issues.js';
import { coveragePercentOf } from '../core/dsl/checkers.js';
import type { SourceConfig } from '../core/config-api.js';
import type { CheckReport } from '../generated/types.js';
import { withStdoutOnStderr } from '../utils/stdout.js';
import { checkReport, type CoverageReport } from './check-report.js';
import { resolveReviewSetup, type ReviewModel } from '../review/checks.js';
import { checkConformance, currentSignatures, evidenceDir } from '../review/conformance-check.js';
import { VERIFICATION_CHECK } from '../review/evidence-packets.js';
import { checkRoles } from '../review/roles.js';
import { PremiseError, readStates, stateValue } from '../review/state.js';
import { noticeNoSpecs } from './no-specs-notice.js';
import { formatLocations, specLocator, withSsotFiles } from './spec-files.js';

// ============================================================================
// Types
// ============================================================================

// @implements CHECK-602
export interface CheckCommandOptions {
  config?: string;
  /** Warnings fail the run as errors do */
  strict?: boolean;
  verbose?: boolean;
  coverage?: boolean;
  /** `text` (the default) or `json` (`CheckReport`) */
  format?: string;
}

// @implements CHECK-602
export interface CheckIssue {
  /** The kind of a failure of `ssot` (`SSOT_ISSUES`), written before the message; the other issues have none */
  code?: SsotIssueCode;
  severity: 'error' | 'warning';
  message: string;
  specId?: string;
  field?: string;
}

// @implements CHECK-602
export interface CheckResult {
  type: string;
  success: boolean;
  issues: CheckIssue[];
}

// ============================================================================
// Check Command
// ============================================================================

// @implements CHECK-602, CHECK-604, CHECK-607, CHECK-608, CHECK-1003, TRACE-1, TRACE-17, TRACE-22, CHECK-609
export async function checkCommand(
  type: string | undefined,
  options: CheckCommandOptions
): Promise<void> {
  if (options.format !== 'json') return void (await runCheck(type, options));
  const report = await withStdoutOnStderr(() => runCheck(type, options));
  if (report !== undefined) console.log(JSON.stringify(report, null, 2));
}

/** Runs the check: writes its text, or gives the report of the JSON (none when the check could not run, which stderr tells) */
// @implements CHECK-602, CHECK-604, CHECK-607, CHECK-608, CHECK-1003, TRACE-1, TRACE-17, TRACE-22, CHECK-609
async function runCheck(type: string | undefined, options: CheckCommandOptions): Promise<CheckReport | undefined> {
  const json = options.format === 'json';
  // The JSON is the only thing on stdout: the head of the run goes to stderr, as that of lint, and what the JSON holds is not printed as text
  const head = json ? console.error : console.log;
  const print = json ? (): void => {} : console.log;
  head(chalk.blue('speckeeper check'));
  head('');

  const config = await loadConfig(options.config);
  const checkType = type ?? 'all';

  head(chalk.gray(`  Design: ${config.designDir || 'design'}/`));
  head(chalk.gray(`  Type:   ${checkType}`));
  head('');

  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const models = (config.models || []) as any[];
    const specs = config.specs;
    const sources: SourceConfig[] = config.sources ?? [];

    if (options.verbose) {
      head(chalk.gray(`  Registered models: ${models.map((m: { id: string }) => m.id).join(', ')}`));
      head(chalk.gray(`  Sources: ${sources.length} configured`));
    }

    noticeNoSpecs(models, specs);

    const results: CheckResult[] = [];
    const transitiveRelations = config.coverage?.transitiveRelations ?? [];
    const threshold = config.coverage?.threshold ?? 80;
    let transitiveCoverageData: TransitiveCoverageResult | undefined;

    // Collect all spec IDs and build lookup key map
    const allSpecIds: string[] = [];
    const specIdToModel = new Map<string, { modelId: string; spec: unknown }>();
    const lookupKeyMap: LookupKeyMap = new Map();
    for (const model of models) {
      const modelSpecs = getSpecsFromConfig(specs, model.id);
      const modelLookupKeys = model.getLookupKeys?.();
      for (const spec of modelSpecs) {
        const specId = (spec as { id: string }).id;
        allSpecIds.push(specId);
        specIdToModel.set(specId, { modelId: model.id, spec });

        if (modelLookupKeys) {
          const overrides: Record<string, string> = {};
          for (const [sourceType, mapper] of Object.entries(modelLookupKeys)) {
            if (typeof mapper === 'function') {
              overrides[sourceType] = mapper(spec);
            }
          }
          if (Object.keys(overrides).length > 0) {
            lookupKeyMap.set(specId, overrides);
          }
        }
      }
    }

    // The type names the sources to scan; one that no configured source has would check nothing
    const filteredSources = checkType === 'all'
      ? sources
      : sources.filter(s => s.type === checkType);
    if (checkType !== 'all' && filteredSources.length === 0) {
      results.push({
        type: checkType,
        success: false,
        issues: [{
          severity: 'error',
          message: `No source of type "${checkType}" is configured, so nothing would be checked (configured: ${[...new Set(sources.map(s => s.type))].join(', ') || 'none'})`,
        }],
      });
    }

    // Requirements written as SSOT Instances (`ssot` of the config) are scanned with the specs of the models
    const ssot = config.ssot === undefined ? undefined : await loadSsotSpecs(config.rootDir, config.ssot);
    const scanIds = ssot === undefined ? allSpecIds : [...new Set([...allSpecIds, ...idsOf(ssot)])];
    const unknown = new Map<string, { id: string; location: string }>();
    let collectUnknown: Parameters<typeof runGlobalScan>[4];
    if (ssot !== undefined) {
      const known = new Set(scanIds);
      for (const { spec } of specIdToModel.values()) {
        for (const criterion of (spec as { acceptanceCriteria?: { id: string }[] }).acceptanceCriteria ?? []) known.add(criterion.id);
      }
      collectUnknown = (content, filePath, source) => {
        if (source.type !== 'annotation' || source.scanner || source.contentPatterns?.length || typeof content !== 'string') return;
        for (const found of findUnknownAnnotationIds(content, known, filePath)) unknown.set(`${found.id} ${found.location}`, found);
      };
    }

    // Run global scan (with lookup key overrides); without sources it matches nothing
    requirePaths(sources, filteredSources);
    const { matches, diagnostics: scanDiagnostics } = runGlobalScan(
      filteredSources, scanIds, config.rootDir,
      lookupKeyMap.size > 0 ? lookupKeyMap : undefined,
      collectUnknown,
    );

    for (const sd of scanDiagnostics) {
      results.push({
        type: sd.sourceType,
        success: sd.severity !== 'error',
        issues: [{
          severity: sd.severity,
          message: sd.message,
        }],
      });
    }

    // For each spec, check matches + deep validation
    for (const [specId, entry] of specIdToModel) {
      const specMatches = matches.get(specId);

      // Run deep validation if model has rules and there are matches
      if (specMatches && specMatches.length > 0) {
        const model = models.find((m: { id: string }) => m.id === entry.modelId);
        const deepValidation = model?.getDeepValidation?.();
        if (deepValidation) {
          const deepResult = runDeepValidation(specId, specMatches, deepValidation, entry.spec);
          if (deepResult.errors.length > 0 || deepResult.warnings.length > 0) {
            results.push({
              type: entry.modelId,
              success: deepResult.success,
              issues: [
                ...deepResult.errors.map((e: { message: string; specId?: string; field?: string }) => ({
                  severity: 'error' as const, message: e.message, specId: e.specId, field: e.field,
                })),
                ...deepResult.warnings.map((w: { message: string; specId?: string; field?: string }) => ({
                  severity: 'warning' as const, message: w.message, specId: w.specId, field: w.field,
                })),
              ],
            });
          }
        }
      }
    }

    // Compute transitive coverage if configured
    // The coverage counts the specs of the models only: a scanner may return other IDs, and the scan holds the IDs of the SSOT Instances
    const directlyCovered = new Set([...matches.keys()].filter((id) => specIdToModel.has(id)));
    let coveredSet = directlyCovered;

    if (transitiveRelations.length > 0) {
      const allSpecsWithRelations = allSpecIds.map(id => {
        const entry = specIdToModel.get(id);
        const spec = entry?.spec as { id: string; relations?: Array<{ type: string; target: string }> } | undefined;
        return { id, relations: spec?.relations };
      });
      transitiveCoverageData = computeTransitiveCoverage(directlyCovered, allSpecsWithRelations, transitiveRelations);
      coveredSet = transitiveCoverageData.coveredSet;
    }

    // Report unmatched specs (excluding transitively covered); without sources there is nowhere to find them
    if (sources.length > 0) {
      for (const specId of allSpecIds) {
        if (!coveredSet.has(specId)) {
          const entry = specIdToModel.get(specId);
          results.push({
            type: entry?.modelId ?? 'unknown',
            success: true,
            issues: [{
              severity: 'warning',
              message: `Spec ID "${specId}" not found in any configured source`,
              specId,
            }],
          });
        }
      }
    }

    // Run per-model externalChecker for models that still define one (legacy support)
    runLegacyChecks(models, specs, config.rootDir, results);

    // with the setting, the ID of the check of the verification is taken, as in the commands of the review
    const reviewDir = config.ssot?.verification !== undefined ? resolveReviewSetup(config.review ?? {}, models as ReviewModel[], config.rootDir, [VERIFICATION_CHECK])!.dir : undefined;
    const evidence = reviewDir === undefined ? undefined : projectPath(config.rootDir, evidenceDir(reviewDir));
    // The inventory of the sources (fragments, files, generated, vendored of `ssot`) only when the settings ask for it
    const inventory = ssot !== undefined && takesInventory(config.ssot!) ? await checkSsotInventory(ssot, config.rootDir, config.ssot!, config.configFile, evidence) : undefined;
    const states = ssot === undefined || reviewDir === undefined ? undefined : await readStates(ssot, inventory, { rootDir: config.rootDir, settings: config.ssot!, reviewDir: projectPath(config.rootDir, reviewDir) });
    const testStates = states === undefined ? undefined : new Map([...states.states].map(([id, state]) => [id, stateValue(state, 'test')]));
    const ssotResult = ssot === undefined ? undefined : checkSsotSpecs(ssot, matches, [...unknown.values()], config.rootDir, config.ssot!, inventory, testStates);
    const verification = states === undefined ? undefined : await checkConformance(ssot!, inventory, states, { rootDir: config.rootDir, configFile: config.configFile, reviewDir: reviewDir!, settings: config.ssot!, tested: ssotResult!.tested, markedDocuments: ssotResult!.markedDocuments });
    const signed = verification?.requirements.filter(({ state }) => state !== undefined).map((judged) => ({
      id: judged.id, level: judged.rule.level, signatures: currentSignatures(judged), audited: !judged.conformance.lacks.some((lack) => lack === 'audit' || lack === 'impact' || lack === 'returned'),
    }));
    const roles = ssot === undefined ? undefined : checkRoles(ssot, signed);
    const ssotIssues = [...(ssotResult?.issues ?? []), ...(verification?.issues ?? []), ...(roles?.issues ?? [])];
    if (ssotIssues.length > 0) results.push({ type: 'ssot', success: !ssotIssues.some((issue) => issue.severity === 'error'), issues: ssotIssues });

    if (!json) outputCheckResults(results, specLocator(specs, config.rootDir));
    if (verification !== undefined) print(chalk.gray(`  ${verification.head}`));
    if (ssotResult !== undefined) print(chalk.gray(`  ${ssotResult.summary}`));
    if (verification !== undefined) print(chalk.gray(`  ${verification.summary}`));
    if (roles !== undefined) print(chalk.gray(`  ${roles.summary}`));
    if (options.verbose && ssotResult !== undefined && ssotResult.details.length > 0) print(chalk.gray(`  ${ssotResult.details.join('\n  ')}`));
    if (options.verbose && verification !== undefined && verification.details.length > 0) print(chalk.gray(`  ${verification.details.join('\n  ')}`));
    if (options.verbose && inventory !== undefined && inventory.unchecked.length > 0) print(chalk.gray(`  Not checked (no known source type):\n${inventory.unchecked.map((path) => `    ${path}`).join('\n')}`));

    // The JSON has the issues that the text has, and for each coverage that decides the exit code one that says so, in place of the items (which `coverage` lists)
    const reported = [...results];
    let coverageReport: CoverageReport | undefined;
    if (options.coverage) {
      print('');
      print(chalk.blue('  Coverage checks...'));
      const coverageResults = runAllCoverageChecks(models, specs);
      coverageReport = {
        threshold,
        models: coverageResults.map(({ modelId, targetModel, result }) => ({
          model: modelId, target: targetModel, total: result.total, covered: result.covered, percent: result.coveragePercent,
          uncovered: result.uncoveredItems.map((item) => item.id),
        })),
      };

      if (coverageResults.length > 0) {
        if (!json) outputAllCoverageResults(coverageResults);

        for (const check of coverageResults) {
          reported.push(...coverageIssue(check, threshold, options.strict === true));
          if (check.result.uncoveredItems.length > 0) {
            results.push({
              type: `coverage-${check.modelId}`,
              success: check.result.coveragePercent >= threshold,
              issues: check.result.uncoveredItems.slice(0, 10).map(item => ({
                severity: 'warning' as const,
                message: `[${check.modelName}→${check.targetModel}] '${item.id}'${item.sourceId ? ` (${item.sourceId})` : ''} not covered`,
                specId: item.id,
              })),
            });
          }
        }
      }

      const percents = coverageResults.map(c => c.result.coveragePercent);
      let transitiveFailure: string | undefined;

      // Transitive coverage report
      if (transitiveCoverageData && transitiveRelations.length > 0) {
        const total = allSpecIds.length;
        const directCount = transitiveCoverageData.directCount;
        const transitiveCount = transitiveCoverageData.transitiveCount;
        const covered = directCount + transitiveCount;
        const uncovered = total - covered;
        const coveragePercent = coveragePercentOf(covered, total);
        const uncoveredIds = allSpecIds.filter(id => !transitiveCoverageData!.coveredSet.has(id));
        percents.push(coveragePercent);
        coverageReport.transitive = { relations: transitiveRelations, total, direct: directCount, transitive: transitiveCount, percent: coveragePercent, uncovered: uncoveredIds };
        if (coveragePercent < threshold) {
          transitiveFailure = `Transitive coverage ${displayPercent(coveragePercent)} is below the ${threshold}% threshold (${covered}/${total})`;
          results.push({ type: 'coverage-transitive', success: false, issues: [{ severity: 'error', message: transitiveFailure }] });
          reported.push(results[results.length - 1]!);
        }

        print('');
        print(chalk.blue(`  Transitive coverage (via ${transitiveRelations.join(', ')})`));
        print(chalk.gray(`  ─────────────────────────────────────`));
        print(chalk.gray(`  Total:     ${total}`));
        print(chalk.green(`  Covered:   ${covered}  (${directCount} direct + ${transitiveCount} transitive)`));
        print(chalk.yellow(`  Uncovered: ${uncovered}`));
        const color = coveragePercent >= threshold ? chalk.green :
                      coveragePercent >= 50 ? chalk.yellow : chalk.red;
        print(color(`  Coverage:  ${displayPercent(coveragePercent)}`));

        if (uncovered > 0) {
          const display = uncoveredIds.slice(0, 10);
          print('');
          print(chalk.yellow('  Uncovered items:'));
          for (const id of display) {
            const entry = specIdToModel.get(id);
            print(chalk.yellow(`    - ${id} (${entry?.modelId ?? 'unknown'})`));
          }
          if (uncoveredIds.length > 10) {
            print(chalk.yellow(`    ... and ${uncoveredIds.length - 10} more`));
          }
        }
      }

      print('');
      print(chalk.gray('  ─────────────────────────────────────'));
      if (transitiveFailure) {
        print(chalk.red(`  ✗ ${transitiveFailure}`));
      }
      const failedCount = percents.filter(p => p < threshold).length;
      if (percents.length === 0) {
        print(chalk.gray('  No coverage checker found'));
      } else if (failedCount === 0) {
        print(chalk.green(`  ✓ All coverage checks passed (≥${threshold}%)`));
      } else {
        print(chalk.red(`  ✗ ${failedCount} coverage check(s) below ${threshold}%`));
      }
    }

    const hasErrors = results.some(r => !r.success);
    const hasWarnings = results.some(r => r.issues.some(issue => issue.severity === 'warning'));
    const failed = hasErrors || (options.strict === true && hasWarnings);
    if (failed) process.exitCode = 1;
    if (json) {
      const run = { type: checkType, success: !failed, results: reported, coverage: coverageReport, ssot: ssotResult?.report(), verification: verification?.json };
      return checkReport(run, config.rootDir, specLocator(ssot === undefined ? specs : withSsotFiles(specs, ssot, config.rootDir), config.rootDir));
    }

  } catch (error) {
    console.error(chalk.red('Check failed:'), error instanceof PremiseError ? error.message : error);
    process.exitCode = 1;
  }
  return undefined;
}

/**
 * The issue of a coverage checker in the JSON: an error when it is below the threshold, and with `--strict`, where an item that is not covered fails the run, a warning
 * when it is not
 */
// @implements CHECK-609
function coverageIssue({ modelId, modelName, targetModel, result }: CoverageCheckResult, threshold: number, strict: boolean): CheckResult[] {
  const { total, uncoveredItems, coveragePercent } = result;
  const below = uncoveredItems.length > 0 && coveragePercent < threshold;
  if (!below && !(strict && uncoveredItems.length > 0)) return [];
  const message = `[${modelName}→${targetModel}] ${uncoveredItems.length} of ${total} not covered: ${displayPercent(coveragePercent)}${below ? `, below the ${threshold}% threshold` : ''}`;
  return [{ type: `coverage-${modelId}`, success: !below, issues: [{ severity: below ? 'error' : 'warning', message }] }];
}

// ============================================================================
// Transitive Coverage
// ============================================================================

// @implements CHECK-607
export interface TransitiveCoverageResult {
  coveredSet: Set<string>;
  directCount: number;
  transitiveCount: number;
}

/**
 * Compute transitive coverage via fixed-point iteration.
 * A spec is transitively covered if ALL specs that relate to it
 * (via a transitive relation type) are themselves covered.
 */
// @implements CHECK-607
export function computeTransitiveCoverage(
  directlyCovered: Set<string>,
  allSpecs: Array<{ id: string; relations?: Array<{ type: string; target: string }> }>,
  transitiveRelations: string[],
): TransitiveCoverageResult {
  if (transitiveRelations.length === 0) {
    return { coveredSet: new Set(directlyCovered), directCount: directlyCovered.size, transitiveCount: 0 };
  }

  // Build reverse relation map: targetId -> sourceIds[]
  const reverseRelations = new Map<string, string[]>();
  for (const spec of allSpecs) {
    if (!spec.relations) continue;
    for (const rel of spec.relations) {
      if (!transitiveRelations.includes(rel.type)) continue;
      const existing = reverseRelations.get(rel.target) ?? [];
      existing.push(spec.id);
      reverseRelations.set(rel.target, existing);
    }
  }

  const coveredSet = new Set(directlyCovered);
  let changed = true;
  while (changed) {
    changed = false;
    for (const [targetId, sourceIds] of reverseRelations) {
      if (coveredSet.has(targetId)) continue;
      if (sourceIds.length > 0 && sourceIds.every(id => coveredSet.has(id))) {
        coveredSet.add(targetId);
        changed = true;
      }
    }
  }

  return {
    coveredSet,
    directCount: directlyCovered.size,
    transitiveCount: coveredSet.size - directlyCovered.size,
  };
}

// ============================================================================
// Legacy per-model checker (used when sources not configured)
// ============================================================================

// @implements CHECK-603, CHECK-1017
function loadExternalData(filePath: string): unknown {
  const content = readFileSync(filePath, 'utf-8');

  if (filePath.endsWith('.yaml') || filePath.endsWith('.yml')) {
    return parseYaml(content);
  }

  if (filePath.endsWith('.json')) {
    return JSON.parse(content);
  }

  return content;
}

// @implements CHECK-603, CHECK-1017
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function runLegacyChecks(models: any[], specs: SpecEntry[] | undefined, rootDir: string, results: CheckResult[]): void {
  for (const model of models) {
    const modelSpecs = getSpecsFromConfig(specs, model.id);
    if (modelSpecs.length === 0) continue;

    for (const spec of modelSpecs) {
      const sourcePath = model.getExternalSourcePath?.(spec);
      if (!sourcePath) continue;

      const fullPath = join(rootDir, sourcePath);
      if (!existsSync(fullPath)) {
        results.push({
          type: model.id,
          success: false,
          issues: [{
            severity: 'error',
            message: `External source not found: ${sourcePath}`,
            specId: (spec as { id: string }).id,
          }],
        });
        continue;
      }

      const externalData = loadExternalData(fullPath);
      const checkResult = model.check(spec, externalData);

      if (!checkResult.success || checkResult.errors.length > 0 || checkResult.warnings.length > 0) {
        results.push({
          type: model.id,
          success: checkResult.success,
          issues: [
            ...checkResult.errors.map((e: { message: string; specId?: string; field?: string }) => ({ severity: 'error' as const, message: e.message, specId: e.specId, field: e.field })),
            ...checkResult.warnings.map((w: { message: string; specId?: string; field?: string }) => ({ severity: 'warning' as const, message: w.message, specId: w.specId, field: w.field })),
          ],
        });
      }
    }
  }
}

/** An error also states the file of its spec, and the field when its message does not name it */
// @implements CHECK-602, TRANSPARENCY-007, TRACE-24
function outputCheckResults(results: CheckResult[], locate: ReturnType<typeof specLocator>): void {
  console.log('');
  
  if (results.length === 0) {
    console.log(chalk.green('  ✓ All checks passed'));
    return;
  }
  
  let totalErrors = 0;
  let totalWarnings = 0;
  
  for (const result of results) {
    for (const issue of result.issues) {
      const icon = issue.severity === 'error' ? '✗' : '⚠';
      const color = issue.severity === 'error' ? chalk.red : chalk.yellow;
      
      if (issue.severity === 'error') totalErrors++;
      else totalWarnings++;
      
      const prefix = issue.specId ? `[${issue.specId}] ` : '';
      console.log(color(`  ${icon} ${prefix}${issue.code === undefined ? '' : `${issue.code} `}${issue.message}`));
      if (issue.severity !== 'error') continue;
      if (issue.field && !issue.message.includes(issue.field)) console.log(chalk.gray(`    Field: ${issue.field}`));
      const locations = locate(issue.specId);
      if (locations.length > 0) console.log(chalk.gray(`    File: ${formatLocations(locations)}`));
    }
  }
  
  console.log('');
  console.log(chalk.gray(`  Summary: ${totalErrors} errors, ${totalWarnings} warnings`));
}

// ============================================================================
// Coverage Check
// ============================================================================

// @implements CHECK-604
interface CoverageCheckResult {
  modelId: string;
  modelName: string;
  description: string;
  targetModel: string;
  result: CoverageResult;
}

// @implements CHECK-604
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function runAllCoverageChecks(models: any[], specs: SpecEntry[] | undefined): CoverageCheckResult[] {
  const results: CoverageCheckResult[] = [];
  const registry = buildRegistryFromConfig(specs);
  // A registered model without specs is a target with nothing to cover
  for (const model of models) {
    registry[model.id] ??= new Map();
  }

  for (const model of models) {
    const checker = model.getCoverageChecker();
    if (checker) {
      const modelSpecs = getSpecsFromConfig(specs, model.id);
      const result = model.checkCoverage(modelSpecs, registry);
      
      if (result) {
        results.push({
          modelId: model.id,
          modelName: model.name,
          description: checker.description,
          targetModel: checker.targetModel,
          result,
        });
      }
    }
  }
  
  return results;
}

/** A coverage rate as shown: cut off, so that a rate below 100 never reads as 100 */
// @implements CHECK-607
function displayPercent(percent: number): string {
  return `${Math.floor(percent)}%`;
}

// @implements CHECK-604
function outputAllCoverageResults(checks: CoverageCheckResult[]): void {
  for (const check of checks) {
    console.log('');
    console.log(chalk.blue(`  Coverage: ${check.modelName} → ${check.targetModel}`));
    console.log(chalk.gray(`  ${check.description}`));
    console.log(chalk.gray(`  ─────────────────────────────────────`));
    console.log(chalk.gray(`  Total:     ${check.result.total}`));
    console.log(chalk.green(`  Covered:   ${check.result.covered}`));
    console.log(chalk.yellow(`  Uncovered: ${check.result.uncovered}`));
    
    const color = check.result.coveragePercent >= 80 ? chalk.green : 
                  check.result.coveragePercent >= 50 ? chalk.yellow : chalk.red;
    console.log(color(`  Coverage:  ${displayPercent(check.result.coveragePercent)}`));
    
    if (check.result.uncoveredItems.length > 0 && check.result.uncoveredItems.length <= 10) {
      console.log('');
      console.log(chalk.yellow('  Uncovered items:'));
      for (const item of check.result.uncoveredItems) {
        const desc = item.description ? `: ${item.description.substring(0, 40)}` : '';
        const source = item.sourceId ? ` (${item.sourceId})` : '';
        console.log(chalk.yellow(`    - ${item.id}${source}${desc}`));
      }
    } else if (check.result.uncoveredItems.length > 10) {
      console.log('');
      console.log(chalk.yellow(`  (${check.result.uncoveredItems.length} uncovered items - showing first 5)`));
      for (const item of check.result.uncoveredItems.slice(0, 5)) {
        const desc = item.description ? `: ${item.description.substring(0, 40)}` : '';
        console.log(chalk.yellow(`    - ${item.id}${desc}`));
      }
    }
  }
}

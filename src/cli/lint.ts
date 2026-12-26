/**
 * Lint Command
 * 
 * Execute design consistency checks using model class lintRules
 */

import chalk from 'chalk';
import { VERIFICATION_CHECK } from '../review/evidence-packets.js';
import { withStdoutOnStderr } from '../utils/stdout.js';
import { loadConfig } from '../utils/config-loader.js';
import { getSpecsFromConfig, validateSpec, type SpecEntry } from '../core/model.js';
import { parsePhase, runDesignLint } from '../core/design-lint.js';
import { resolveReviewSetup, type ReviewSetup } from '../review/checks.js';
import { loadReviewRegistry } from '../review/registry.js';
import type { ReviewRegistry } from '../review/types.js';
import type { Phase } from '../types/common.js';
import { noticeNoSpecs } from './no-specs-notice.js';
import { formatLocations, specLocator, type SpecLocation } from './spec-files.js';

// ============================================================================
// Types
// ============================================================================

// @implements LINT-400, LINT-403, COMMON-102
export interface LintCommandOptions {
  config?: string;
  /** Phase the phase gate runs against; rejected when it is not a known phase */
  phase?: string;
  /** Warnings fail the run as errors do, and info results are reported */
  strict?: boolean;
  format?: string;
}

// @implements LINT-402
export type LintSeverity = 'error' | 'warning' | 'info';

// @implements LINT-402, TRANSPARENCY-007
export interface LintIssue {
  rule: string;
  severity: LintSeverity;
  message: string;
  specId?: string;
  modelType?: string;
  /** Where the spec is written; only for a spec that a YAML / JSON file holds */
  locations?: SpecLocation[];
}

// @implements LINT-400
export interface LintResult {
  issues: LintIssue[];
  errors: number;
  warnings: number;
  infos: number;
}

// ============================================================================
// Lint Command
// ============================================================================

// @implements LINT-400
export async function lintCommand(options: LintCommandOptions): Promise<void> {
  console.error(chalk.blue('speckeeper lint'));
  console.error('');
  
  // With --format json, what the code of the project writes (its config, its models) is not in the document
  const own = options.format === 'json' ? withStdoutOnStderr : <T>(work: () => Promise<T>): Promise<T> => work();
  const config = await own(() => loadConfig(options.config));

  console.error(chalk.gray(`  Design: ${config.designDir || 'design'}/`));

  let gatePhase: Phase | undefined;
  try {
    gatePhase = resolveGatePhase(options.phase, config.lint?.phaseGate?.currentPhase);
  } catch (error) {
    console.error(chalk.red('Lint failed:'), error instanceof Error ? error.message : error);
    process.exitCode = 1;
    return;
  }

  if (gatePhase) {
    console.error(chalk.gray(`  Phase:  ${gatePhase}`));
  }
  console.error('');

  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const models = (config.models || []) as any[];
    const specs = config.specs;

    console.error(chalk.gray(`  Loaded: ${models.length} models`));
    noticeNoSpecs(models, specs);
    console.error('');

    console.error(chalk.blue('  Running lint checks...'));
    const result = await own(async () => {
      const review = resolveReviewSetup(config.review, models, config.rootDir, config.ssot?.verification !== undefined ? [VERIFICATION_CHECK] : []) ?? undefined;
      // The review gate reads the registry that the review command judges with (the SSOT Instances and fragments with `ssot`)
      const reviewRegistry = review === undefined ? undefined : await loadReviewRegistry(config);
      return runModelLint(models, specs, { ...options, gatePhase, review, reviewRegistry });
    });
    const locate = specLocator(specs, config.rootDir);
    for (const issue of result.issues) {
      const locations = locate(issue.specId);
      if (locations.length > 0) issue.locations = locations;
    }

    console.error('');
    outputLintResults(result, options);
    
    if (result.errors > 0 || (options.strict && result.warnings > 0)) {
      process.exitCode = 1;
    }
    
  } catch (error) {
    console.error(chalk.red('Lint failed:'), error);
    process.exitCode = 1;
  }
}

// ============================================================================
// Lint Runner
// ============================================================================

/**
 * Phase the gate runs against: the command option wins over the project's
 * configured phase. An unknown name throws rather than running a gate that can
 * never match.
 */
// @implements COMMON-102
function resolveGatePhase(optionPhase: string | undefined, configPhase: Phase | undefined): Phase | undefined {
  if (optionPhase !== undefined) return parsePhase(optionPhase, '--phase');
  if (configPhase !== undefined) return parsePhase(configPhase, 'lint.phaseGate.currentPhase');
  return undefined;
}

/** Options a lint run needs on top of the resolved gate phase and review setup */
// @implements LINT-400, REVIEW-1209
type LintRunOptions = LintCommandOptions & { gatePhase?: Phase; review?: ReviewSetup; reviewRegistry?: ReviewRegistry };

// @implements LINT-400, LINT-401, LINT-402, LINT-405
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function runModelLint(models: any[], specs: SpecEntry[] | undefined, options: LintRunOptions): Promise<LintResult> {
  const issues: LintIssue[] = [];

  for (const model of models) {
    const modelSpecs = getSpecsFromConfig(specs, model.id);

    if (modelSpecs.length === 0) continue;

    // The lint rules only see specs the schema accepts. A spec with _sourceFile
    // was validated when its file was loaded.
    const accepted = modelSpecs.filter((spec, index) => {
      if ((spec as { _sourceFile?: string })?._sourceFile !== undefined) return true;
      const validation = validateSpec(model, spec, index);
      if (validation.success) return true;
      for (const message of validation.issues) {
        issues.push({ rule: 'schema', severity: 'error', message, specId: validation.specId, modelType: model.name });
      }
      return false;
    });

    const lintResults = model.lintAll(accepted);

    for (const result of lintResults) {
      issues.push({
        rule: result.ruleId,
        severity: result.severity,
        message: result.message,
        specId: result.specId,
        modelType: model.name,
      });
    }
  }

  for (const result of await runDesignLint(specs, { phase: options.gatePhase, review: options.review, reviewRegistry: options.reviewRegistry, models })) {
    issues.push({
      rule: result.ruleId,
      severity: result.severity,
      message: result.message,
      specId: result.specId,
    });
  }

  const errors = issues.filter(i => i.severity === 'error').length;
  const warnings = issues.filter(i => i.severity === 'warning').length;
  const infos = issues.filter(i => i.severity === 'info').length;
  
  if (!options.strict) {
    return {
      issues: issues.filter(i => i.severity !== 'info'),
      errors,
      warnings,
      infos,
    };
  }
  
  return { issues, errors, warnings, infos };
}

// ============================================================================
// Output
// ============================================================================

// @implements LINT-403, TRANSPARENCY-007
function outputLintResults(result: LintResult, options: LintCommandOptions): void {
  if (options.format === 'json') {
    console.log(JSON.stringify(result, null, 2));
    return;
  }
  
  if (options.format === 'github') {
    for (const issue of result.issues) {
      const level = issue.severity === 'error' ? 'error' : issue.severity === 'warning' ? 'warning' : 'notice';
      const data = `${issue.message} [${issue.rule}]${issue.specId ? ` (${issue.specId})` : ''}`;
      console.log(`::${level}::${escapeWorkflowData(data)}`);
    }
    return;
  }
  
  if (result.issues.length === 0) {
    console.log(chalk.green('  ✓ No issues found'));
    return;
  }
  
  for (const issue of result.issues) {
    const icon = issue.severity === 'error' ? '✗' : issue.severity === 'warning' ? '⚠' : 'ℹ';
    const color = issue.severity === 'error' ? chalk.red : issue.severity === 'warning' ? chalk.yellow : chalk.blue;
    
    const prefix = issue.specId ? `[${issue.specId}] ` : '';
    console.log(color(`  ${icon} ${prefix}${issue.message}`));
    console.log(chalk.gray(`    Rule: ${issue.rule}`));
    if (issue.locations) console.log(chalk.gray(`    File: ${formatLocations(issue.locations)}`));
  }
  
  console.log('');
  console.log(chalk.gray(`  Summary: ${result.errors} errors, ${result.warnings} warnings, ${result.infos} infos`));
}

/** The message of a GitHub Actions workflow command, on one line */
// @implements LINT-403
function escapeWorkflowData(data: string): string {
  return data.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
}

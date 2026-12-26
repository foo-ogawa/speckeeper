import chalk from 'chalk';
import { getSpecsFromConfig, type SpecEntry } from '../core/model.js';

/**
 * Tell on stderr that models are registered but none of them has a spec, so the
 * run verifies no spec. It is not a finding: neither the warning count nor the
 * exit code changes.
 */
// @implements LINT-404
export function noticeNoSpecs(models: Array<{ id: string }>, specs: SpecEntry[] | undefined): void {
  if (models.length === 0 || models.some(model => getSpecsFromConfig(specs, model.id).length > 0)) return;
  console.error(chalk.yellow(`  No spec is loaded for any of the registered models (${models.map(m => m.id).join(', ')})`));
}

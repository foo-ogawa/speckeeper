/**
 * Build Command
 * 
 * Generate documents and schemas using model class exporters
 */

import chalk from 'chalk';
import { join, relative, resolve } from 'node:path';
import { loadConfig } from '../utils/config-loader.js';
import { batchWriteFiles } from '../utils/file-writer.js';
import {
  planBuildOutputs,
  type BuildableModel,
  type ExporterOutputRoots,
} from '../core/model.js';

// ============================================================================
// Build Command Options
// ============================================================================

// @implements BUILD-300
export interface BuildCommandOptions {
  config?: string;
  /** Base directory the docs and specs trees are written under */
  output?: string;
  verbose?: boolean;
}

// ============================================================================
// Build Command
// ============================================================================

// @implements BUILD-300, SCOPE-003
export async function buildCommand(options: BuildCommandOptions): Promise<void> {
  console.log(chalk.blue('speckeeper build'));
  console.log('');
  
  const config = await loadConfig(options.config);
  // Relative to the working directory, as --output is given
  const base = options.output ?? relative(process.cwd(), config.rootDir);
  const roots: ExporterOutputRoots = {
    docs: join(resolve(base), config.docsDir),
    specs: join(resolve(base), config.specsDir),
  };
  
  console.log(chalk.gray(`  Design:  ${config.designDir || 'design'}/`));
  console.log(chalk.gray(`  Docs:    ${join(base, config.docsDir)}/`));
  console.log(chalk.gray(`  Specs:   ${join(base, config.specsDir)}/`));
  console.log('');
  
  try {
    const models = (config.models ?? []) as BuildableModel[];
    const specs = config.specs;


    if (models.length === 0) {
      console.log(chalk.yellow('  No models registered. Add models to speckeeper.config.ts.'));
      return;
    }

    console.log(chalk.blue(`  Processing ${models.length} model types...`));

    const { files, models: modelOutputs } = planBuildOutputs(models, specs, roots);

    for (const modelOutput of modelOutputs) {
      if (modelOutput.skipped === null) {
        console.log(chalk.green(`    ✓ ${modelOutput.name}`));
      } else if (options.verbose) {
        const reason = modelOutput.skipped === 'no-exporters' ? 'no exporters defined' : 'no specs found';
        console.log(chalk.gray(`    ${modelOutput.name}: ${reason}`));
      }
    }

    if (files.length > 0) {
      console.log('');
      console.log(chalk.blue(`  Writing ${files.length} files...`));
      
      const result = await batchWriteFiles(files);
      
      console.log('');
      console.log(chalk.green(`  ✓ Build complete`));
      console.log(chalk.gray(`    Created: ${result.created}`));
      console.log(chalk.gray(`    Updated: ${result.updated}`));
      console.log(chalk.gray(`    Unchanged: ${result.unchanged}`));
    } else {
      console.log(chalk.yellow('  No files to generate.'));
    }
    
  } catch (error) {
    console.error(chalk.red('Build failed:'), error);
    process.exitCode = 1;
  }
}

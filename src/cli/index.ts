#!/usr/bin/env node

import { register as registerLoaderHooks } from 'node:module';
import { register as registerTypeScript } from 'tsx/esm/api';

/**
 * Lets the commands load the TypeScript of the project — speckeeper.config.ts and the design modules it imports — through the loader of Node.
 * The commands of SSOT Contracts (`ssot <command>`) do not load modules of the project: ssot-contracts reads its files itself, so they run
 * without the loader hooks that would otherwise see every module they load.
 */
// @implements CONFIG-4
function registerProjectTypeScript(): void {
  registerTypeScript();

  // Project TypeScript sources are ES modules. Their module format would otherwise be taken from
  // the consumer's nearest package.json "type" field, and under CommonJS the
  // documented `import { defineConfig } from 'speckeeper'` cannot resolve.
  // Registered after tsx so the format is handed down to tsx's own hooks.
  registerLoaderHooks(
    'data:text/javascript,' + encodeURIComponent(`
const isProjectTypeScript = (rawUrl) => {
  if (!rawUrl.startsWith('file:')) return false;
  const url = rawUrl.replace(/%5C/gi, '/').replace(/\\\\/g, '/');
  if (url.includes('/node_modules/') || url.includes('/dist/')) return false;
  if (/\\.d\\.[cm]?ts(\\?|$)/.test(url)) return false;
  return /\\.[cm]?tsx?(\\?|$)/.test(url);
};

export async function load(url, context, nextLoad) {
  return isProjectTypeScript(url)
    ? nextLoad(url, { ...context, format: 'module' })
    : nextLoad(url, context);
}
`),
    import.meta.url,
  );
}

import chalk from 'chalk';
import { createProgram, type CommandHandlers } from '../generated/program.js';
import { buildCommand } from './build.js';
import { lintCommand } from './lint.js';
import { driftCommand } from './drift.js';
import { checkCommand } from './check.js';
import { newCommand } from './new.js';
import { impactCommand } from './impact.js';
import { insightsCommand } from './insights.js';
import { runInit } from './init.js';
import { runConvert } from './convert.js';
import { scaffoldCommand } from './scaffold.js';
import { commandAuditRequirements } from './audit-requirements.js';
import { commandProposeTraceLinks } from './propose-trace-links.js';
import { commandExplainImpact } from './explain-impact-result.js';
import { commandProposeAcceptanceCriteria } from './propose-acceptance-criteria.js';
import { reviewCommand, reviewIngestCommand, reviewRebaselineCommand } from './review.js';
import { endInvalidArguments } from './usage-error.js';
import { resolvedDsl } from '../generated/dsl/index.js';
import { VERSION } from '../utils/version.js';

/** The handler of a command that may load modules of the project: the loader is registered when the command runs. */
// @implements CONFIG-4
function withProjectTypeScript<A extends unknown[], R>(handler: (...args: A) => R): (...args: A) => R {
  return (...args) => {
    registerProjectTypeScript();
    return handler(...args);
  };
}

// @implements TESTABILITY-014, CONFIG-4, LLM-1107, SSOT-1300
const handlers: CommandHandlers = {
  init: withProjectTypeScript(async (opts) => {
    await runInit(opts);
  }),
  build: withProjectTypeScript(async (opts) => {
    await buildCommand(opts);
  }),
  lint: withProjectTypeScript(async (opts) => {
    await lintCommand(opts);
  }),
  drift: withProjectTypeScript(async (opts) => {
    await driftCommand(opts);
  }),
  check: withProjectTypeScript(async (type, opts) => {
    await checkCommand(type, opts);
  }),
  new: withProjectTypeScript(async (type, opts) => {
    await newCommand(type, opts);
  }),
  impact: withProjectTypeScript(async (id, opts) => {
    await impactCommand(id, opts);
  }),
  insights: withProjectTypeScript(async (opts) => {
    await insightsCommand(opts);
  }),
  scaffold: withProjectTypeScript(async (opts) => {
    await scaffoldCommand(opts);
  }),
  convert: withProjectTypeScript(async (file, opts) => {
    await runConvert(file, opts);
  }),
  auditRequirements: withProjectTypeScript((opts) => commandAuditRequirements(opts)),
  proposeTraceLinks: withProjectTypeScript((opts) => commandProposeTraceLinks(opts)),
  explainImpact: withProjectTypeScript((opts) => commandExplainImpact(opts)),
  proposeAcceptanceCriteria: withProjectTypeScript((specIds, opts) => commandProposeAcceptanceCriteria(specIds, opts)),
  review: withProjectTypeScript(async (opts) => {
    const exitCode = await reviewCommand(opts);
    process.exitCode = exitCode;
  }),
  reviewIngest: withProjectTypeScript(async (dir, opts) => {
    const exitCode = await reviewIngestCommand(dir, opts);
    process.exitCode = exitCode;
  }),
  reviewRebaseline: withProjectTypeScript(async (opts) => {
    const exitCode = await reviewRebaselineCommand(opts);
    process.exitCode = exitCode;
  }),
  agents: async (opts) => {
    const YAML = await import('yaml');
    const format = opts.format ?? 'yaml';
    try {
      if (format === 'json') {
        console.log(JSON.stringify(resolvedDsl, null, 2));
      } else {
        console.log(YAML.stringify(resolvedDsl, { lineWidth: 120 }));
      }
    } catch (err) {
      console.error(`Failed to output DSL: ${(err as Error).message}`);
      process.exitCode = 1;
    }
  },
  // The commands of SSOT Contracts load ssot-contracts only when one of them runs.
  ssotResolve: async (opts) => (await import('../ssot/commands.js')).ssotResolve(opts),
  ssotValidate: async (opts) => (await import('../ssot/commands.js')).ssotValidate(opts),
  ssotGenerate: async (opts) => (await import('../ssot/commands.js')).ssotGenerate(opts),
  ssotImpact: async (opts) => (await import('../ssot/commands.js')).ssotImpact(opts),
};

// @implements TESTABILITY-014, COMMON-113
createProgram(handlers, VERSION, { onUsageError: endInvalidArguments })
  .parse()
  .catch((error: unknown) => {
    console.error(chalk.red(error instanceof Error ? error.message : String(error)));
    process.exitCode = (error as { exitCode?: number }).exitCode ?? 1;
  });

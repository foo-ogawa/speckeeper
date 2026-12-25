import chalk from "chalk";
import { buildProposeTraceLinksContext } from "../agents/context-builder.js";
import {
  runAgentTask,
  computeExitCode,
  formatResult,
  writeOutput,
  EXIT_RUNTIME_MISSING,
  EXIT_ADAPTER_ERROR,
} from "../agents/index.js";
import type { AuditConfig, AuditOptions } from "../agents/index.js";

// @implements LLM-1101
export interface CommandProposeTraceLinksOptions {
  config?: string;
  adapter?: string;
  model?: string;
  showPrompt?: boolean;
  failOn?: string;
  output?: string;
  reportFormat?: string;
  logFile?: string;
}

// @implements LLM-1101
export async function commandProposeTraceLinks(
  opts: CommandProposeTraceLinksOptions,
): Promise<void | string> {
  const context = await buildProposeTraceLinksContext(opts.config);

  if (opts.showPrompt) {
    return context;
  }

  const auditConfig: AuditConfig = {
    adapter: opts.adapter,
    model: opts.model,
  };

  const auditOpts: AuditOptions = {
    failOn: opts.failOn,
    logFile: opts.logFile,
  };

  try {
    const result = await runAgentTask(
      context,
      "propose-trace-links",
      auditConfig,
      auditOpts,
    );

    const content = formatResult(result, opts.reportFormat ?? "json");
    await writeOutput(content, opts.output);

    const exitCode = computeExitCode(result, auditOpts);
    process.exitCode = exitCode;
  } catch (err: unknown) {
    const exitCode = (err as { exitCode?: number }).exitCode;
    if (exitCode === EXIT_RUNTIME_MISSING) {
      console.error(chalk.red((err as Error).message));
      process.exitCode = EXIT_RUNTIME_MISSING;
      return;
    }
    if (exitCode === EXIT_ADAPTER_ERROR) {
      console.error(chalk.red((err as Error).message));
      process.exitCode = EXIT_ADAPTER_ERROR;
      return;
    }
    throw err;
  }
}

/**
 * The commands `speckeeper ssot resolve|validate|generate|impact|compile-behaviors` (cli-contract.yaml `ssot.*`).
 *
 * Each command calls the function of the same name of the ssot-contracts library on the source of `--root` and ends as the command of the
 * same name of the ssot-contracts CLI does: a resolution or input error is exit code 2 with the JSON of the errors on stderr, `validate`
 * is 0 or 1 by `valid`, `generate` is 1 when a file drifts, and the result is JSON (two-space indentation and a final newline) on stdout.
 * ssot-contracts is loaded only when one of these commands runs (a dynamic import), so the other commands of the CLI do not load it.
 */
import type { CommandHandlers } from '../generated/program.js';

/** The options of each command as the generated program hands them over. */
type SsotResolveOptions = Parameters<CommandHandlers['ssotResolve']>[0];
type SsotValidateOptions = Parameters<CommandHandlers['ssotValidate']>[0];
type SsotGenerateOptions = Parameters<CommandHandlers['ssotGenerate']>[0];
type SsotImpactOptions = Parameters<CommandHandlers['ssotImpact']>[0];

type Engine = typeof import('ssot-contracts');

/** What a command ends with: an exit code and the JSON body of the stream the contract assigns to it. */
interface CliResult {
  exitCode: number;
  stdout?: unknown;
  stderr?: unknown;
}

/** The directory of the Contracts and Instances: `--root`, the current directory when it is not given. */
const rootOf = (options: { root?: string }): string => options.root ?? '.';

/** An invocation outside what the contract declares for the command (the usage error of the contract: exit code 2). */
const usage = (message: string): CliResult => ({ exitCode: 2, stderr: { errors: [{ code: 'usage', message }] } });

/** Runs a command on the engine, with an input or resolution error of the engine as exit code 2. */
async function guarded(run: (engine: Engine) => CliResult | Promise<CliResult>): Promise<CliResult> {
  const engine = await import('ssot-contracts');
  try {
    return await run(engine);
  } catch (error) {
    if (error instanceof engine.ResolveError) return { exitCode: 2, stderr: { errors: error.errors } };
    throw error;
  }
}

/** Writes the JSON of each stream of the result and sets the exit code of the process. */
function report(result: CliResult): void {
  if (result.stdout !== undefined) process.stdout.write(`${JSON.stringify(result.stdout, null, 2)}\n`);
  if (result.stderr !== undefined) process.stderr.write(`${JSON.stringify(result.stderr, null, 2)}\n`);
  process.exitCode = result.exitCode;
}

export async function ssotResolve(options: SsotResolveOptions): Promise<void> {
  const { contract, instance } = options;
  if (contract === undefined && instance === undefined) return report(usage('one of --contract and --instance is required'));
  if (contract !== undefined && instance !== undefined) return report(usage('--contract and --instance cannot be given together'));
  report(
    await guarded((engine) => {
      const source = engine.directorySource(rootOf(options));
      return {
        exitCode: 0,
        stdout: contract !== undefined ? engine.resolve(source, { contract }) : engine.resolveInstance(source, { instance: instance as string }),
      };
    }),
  );
}

export async function ssotValidate(options: SsotValidateOptions): Promise<void> {
  report(
    await guarded(async (engine) => {
      const { source, runtime } = await engine.loadRuntimeInputs(rootOf(options));
      const result = await engine.validate(source, options, runtime);
      return { exitCode: result.valid ? 0 : 1, stdout: result };
    }),
  );
}

export async function ssotGenerate(options: SsotGenerateOptions): Promise<void> {
  report(
    await guarded(async (engine) => {
      const { source, runtime } = await engine.loadRuntimeInputs(rootOf(options));
      const result = await engine.generate(source, options, runtime);
      return { exitCode: result.files.some((file) => file.status === 'drift') ? 1 : 0, stdout: result };
    }),
  );
}

export async function ssotImpact(options: SsotImpactOptions): Promise<void> {
  const { target } = options;
  if (target === undefined) return report(usage("required option '--target <ref>' not specified"));
  report(await guarded((engine) => ({ exitCode: 0, stdout: engine.impact(engine.directorySource(rootOf(options)), { ...options, target }) })));
}

export async function ssotCompileBehaviors(options: Parameters<CommandHandlers['ssotCompileBehaviors']>[0]): Promise<void> {
  report(await guarded(async (engine) => {
    // The CLI declaration checks the language enum before dispatch.
    type Lang = Parameters<Engine['compileBehaviors']>[1]['lang'];
    const result = await engine.compileBehaviors(engine.directorySource(rootOf(options)), {
      ...options,
      lang: options.lang as Lang,
    });
    return { exitCode: result.files.some(file => file.status === 'drift') ? 1 : 0, stdout: result };
  }));
}

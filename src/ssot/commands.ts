/**
 * The commands `speckeeper ssot resolve|validate|generate|impact` (cli-contract.yaml `ssot.*`).
 *
 * Each command calls the function of the same name of the ssot-contracts library on the source of `--root` and ends as the command of the
 * same name of the ssot-contracts CLI does: a resolution or input error is exit code 2 with the JSON of the errors on stderr, `validate`
 * is 0 or 1 by `valid`, `generate` is 1 when a file drifts, and the result is JSON (two-space indentation and a final newline) on stdout.
 * ssot-contracts is loaded only when one of these commands runs (a dynamic import), so the other commands of the CLI do not load it.
 */
import type { CommandHandlers } from '../generated/program.js';

/** The options of each command as the generated program hands them over. */
// @implements SSOT-1300
type SsotResolveOptions = Parameters<CommandHandlers['ssotResolve']>[0];
// @implements SSOT-1300
type SsotValidateOptions = Parameters<CommandHandlers['ssotValidate']>[0];
// @implements SSOT-1300
type SsotGenerateOptions = Parameters<CommandHandlers['ssotGenerate']>[0];
// @implements SSOT-1300
type SsotImpactOptions = Parameters<CommandHandlers['ssotImpact']>[0];

// @implements SSOT-1300
type Engine = typeof import('ssot-contracts');

/** What a command ends with: an exit code and the JSON body of the stream the contract assigns to it. */
// @implements SSOT-1300
interface CliResult {
  exitCode: number;
  stdout?: unknown;
  stderr?: unknown;
}

/** The directory of the Contracts and Instances: `--root`, the current directory when it is not given. */
// @implements SSOT-1300
const rootOf = (options: { root?: string }): string => options.root ?? '.';

/** Runs a command on the engine, with an input or resolution error of the engine as exit code 2. */
// @implements SSOT-1300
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
// @implements SSOT-1300
function report(result: CliResult): void {
  if (result.stdout !== undefined) process.stdout.write(`${JSON.stringify(result.stdout, null, 2)}\n`);
  if (result.stderr !== undefined) process.stderr.write(`${JSON.stringify(result.stderr, null, 2)}\n`);
  process.exitCode = result.exitCode;
}

// @implements SSOT-1300
export async function ssotResolve(options: SsotResolveOptions): Promise<void> {
  const { contract, instance } = options;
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

// @implements SSOT-1300
export async function ssotValidate(options: SsotValidateOptions): Promise<void> {
  report(
    await guarded(async (engine) => {
      const { source, runtime } = await engine.loadRuntimeInputs(rootOf(options));
      const result = await engine.validate(source, options, runtime);
      return { exitCode: result.valid ? 0 : 1, stdout: result };
    }),
  );
}

// @implements SSOT-1300
export async function ssotGenerate(options: SsotGenerateOptions): Promise<void> {
  report(
    await guarded(async (engine) => {
      const { source, runtime } = await engine.loadRuntimeInputs(rootOf(options));
      const result = await engine.generate(source, options, runtime);
      return { exitCode: result.files.some((file) => file.status === 'drift') ? 1 : 0, stdout: result };
    }),
  );
}

// @implements SSOT-1300
export async function ssotImpact(options: SsotImpactOptions): Promise<void> {
  report(await guarded((engine) => ({ exitCode: 0, stdout: engine.impact(engine.directorySource(rootOf(options)), options) })));
}

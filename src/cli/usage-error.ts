/**
 * How an invocation the generated program rejects ends (its `onUsageError`): what the contract declares for invalid arguments.
 */
import { CONTRACT_JSON_STR } from '../generated/contract.js';
import type { UsageCommand, UsageError } from '../generated/program.js';

/** The codes of an invocation that leaves out or combines what the contract constrains (required options, `constraints`). */
const CONSTRAINT_ERRORS = ['commander.missingMandatoryOptionValue', 'commander.conflictingOption'];

/** The part of the contract that says which options of a command are repeated. */
interface DeclaredCommands {
  command_sets: Record<string, { commands: Record<string, { options?: { name: string; aliases?: string[]; repeatable?: boolean }[] }> }>;
}

/**
 * How to write an option that is repeated, for an argument too many after one (`--check a b`): it takes one value each time. A line for
 * each such option of the command that the invocation gives; only the names of options are written, never the values. The command is
 * known by the last part of its ID, so `impact` also reads the options of `ssot impact`, which `impact` rejects before this.
 */
function repeatedOptionHints(commandName: string, argv: readonly string[]): string {
  const contract = JSON.parse(CONTRACT_JSON_STR) as DeclaredCommands;
  return Object.values(contract.command_sets)
    .flatMap(set => Object.entries(set.commands))
    .filter(([id]) => id.split('.').at(-1) === commandName)
    .flatMap(([, command]) => command.options ?? [])
    .filter(option => option.repeatable && argv.some(arg =>
      arg === `--${option.name}` || arg.startsWith(`--${option.name}=`) || option.aliases?.some(alias => arg.startsWith(`-${alias}`))))
    .map(option => `\n--${option.name} takes one value each time; repeat it for more values: --${option.name} <value> --${option.name} <value>`)
    .join('');
}

/**
 * Writes the error and returns the exit code. In this contract exit 2 is the input-error exit wherever a command declares it; a command
 * that declares none ends with the program's own exit. The commands that declare exit 2 and constrain their options (`ssot resolve`,
 * `ssot impact`) write such an error as the JSON their contract declares. The built-in `extract`, which the contract does not declare,
 * ends with exit 2 when it is given no command ID.
 */
export function endInvalidArguments(error: UsageError, command: UsageCommand): number {
  const declared = command.exitCodes.includes(2);
  const constraint = CONSTRAINT_ERRORS.includes(error.code);
  const hints = error.code === 'commander.excessArguments' ? repeatedOptionHints(command.name(), process.argv) : '';
  const message = declared && constraint ? JSON.stringify({ errors: [{ code: 'usage', message: error.message }] }, null, 2) : error.message;
  process.stderr.write(`${message}${hints}\n`);
  return declared || (constraint && command.name() === 'extract') ? 2 : error.exitCode;
}

/**
 * How an invocation the generated program rejects ends (its `onUsageError`): what the contract declares for invalid arguments.
 */
import type { UsageCommand, UsageError } from '../generated/program.js';

/** The codes of an invocation that leaves out or combines what the contract constrains (required options, `constraints`). */
// @implements COMMON-113
const CONSTRAINT_ERRORS = ['commander.missingMandatoryOptionValue', 'commander.conflictingOption'];

/**
 * Writes the error and returns the exit code. In this contract exit 2 is the input-error exit wherever a command declares it; a command
 * that declares none ends with the program's own exit. The commands that declare exit 2 and constrain their options (`ssot resolve`,
 * `ssot impact`) write such an error as the JSON their contract declares. The built-in `extract`, which the contract does not declare,
 * writes a JSON of its own and ends with exit 2 when it is given no command ID.
 */
// @implements COMMON-113
export function endInvalidArguments(error: UsageError, command: UsageCommand): number {
  const declared = command.exitCodes.includes(2);
  const constraint = CONSTRAINT_ERRORS.includes(error.code);
  if (constraint && command.name() === 'extract') {
    process.stderr.write(JSON.stringify({ code: 'INVALID_ARGS', message: 'Specify command IDs or use --all' }) + '\n');
    return 2;
  }
  const message = declared && constraint ? JSON.stringify({ errors: [{ code: 'usage', message: error.message }] }, null, 2) : error.message;
  process.stderr.write(`${message}\n`);
  return declared ? 2 : error.exitCode;
}

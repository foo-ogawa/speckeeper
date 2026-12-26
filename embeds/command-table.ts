/**
 * Command embeds
 *
 * The commands of the CLI in a document, from their specifications (the Instances of `speckeeper.cli-command`, ssot/instances/cli-command.yaml):
 * `command_table` writes the usage and the description of each named command, `command_exit_codes` the exit codes of one command.
 */

import { defineEmbed } from 'embedoc';
import { directorySource, loadInstances } from 'ssot-contracts';

// @implements DOCS-11
interface Command {
  id: string;
  name: string;
  description: string;
  parameters: { kind: string; name: string; required?: boolean }[];
  exitCodes: { code: number; description: string }[];
}

// @implements DOCS-11
let commands: Map<string, Command> | undefined;

/** The command `id`, or an error that names the document of the marker; the Instances are read once per build */
// @implements DOCS-11
function commandOf(id: string | undefined, embed: string, document: string): Command {
  commands ??= new Map(
    loadInstances(directorySource(process.cwd()))
      .filter((instance) => instance.contract.id === 'speckeeper.cli-command')
      .map((instance) => instance.value as Command)
      .map((command) => [command.id, command]),
  );
  const command = commands.get(id ?? '');
  if (command === undefined) throw new Error(`${embed} in ${document}: no command has the ID ${id}`);
  return command;
}

/** The command line without its options: `speckeeper review ingest <dir>` */
// @implements DOCS-11
function usageOf({ name, parameters }: Command): string {
  const args = parameters.filter((p) => p.kind === 'argument').map((p) => (p.required ? `<${p.name}>` : `[${p.name}]`));
  return ['speckeeper', ...name.split('.'), ...args].join(' ');
}

/** `<!--@embedoc:command_table ids="CMD-LINT,CMD-CHECK"-->`: one row for each command, in the order of `ids` */
// @implements DOCS-11
export const commandTable = defineEmbed({
  async render(ctx) {
    const ids = (ctx.params['ids'] ?? '').split(',').map((id) => id.trim());
    const rows = ids.map((id) => commandOf(id, 'command_table', ctx.filePath)).map((command) => [`\`${usageOf(command)}\``, command.description]);
    return { content: ctx.markdown.table(['Command', 'Description'], rows) };
  },
});

/** `<!--@embedoc:command_exit_codes id="CMD-REVIEW"-->`: one row for each exit code of the command */
// @implements DOCS-11
export const commandExitCodes = defineEmbed({
  async render(ctx) {
    const { exitCodes } = commandOf(ctx.params['id'], 'command_exit_codes', ctx.filePath);
    return { content: ctx.markdown.table(['Exit code', 'Meaning'], exitCodes.map(({ code, description }) => [String(code), description])) };
  },
});

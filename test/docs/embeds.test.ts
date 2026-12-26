/**
 * The embeds that write the API and the commands into the README (embeds/api-table.ts, embeds/command-table.ts), and the rule between two
 * chapters (embeds/layout.ts).
 *
 * Test design:
 *  - Question: does `type_fields` write each field of an interface with its type and its comment, and `module_exports` each exported value with
 *    the first sentence of its comment, from the source alone? Source: the design that the description of the API is generated from the types
 *    and the comments. Method: a made-up module rendered through the definitions with embedoc's own Markdown helper. Criterion: the exact table;
 *    a type that the file does not declare fails the build, naming the document.
 *  - Question: does `command_table` write the usage and the description of the commands from their specifications? Method: a command with an
 *    argument, one with a subcommand, and an unknown ID, on the Instances of this repository. Criterion: the exact rows, and an error.
 *  - Question: does `thematic_break` write the rule and nothing else? Source: the design item DOCS-13. Method: rendered without a parameter.
 *    Criterion: the exact content.
 */
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { createMarkdownHelper, type EmbedDefinition } from 'embedoc';
import { moduleExports, typeFields } from '../../embeds/api-table.ts';
import { commandExitCodes, commandTable } from '../../embeds/command-table.ts';
import { thematicBreak } from '../../embeds/layout.ts';

const folder = mkdtempSync(join(tmpdir(), 'speckeeper-embeds-'));
afterAll(() => rmSync(folder, { recursive: true, force: true }));

const render = (embed: EmbedDefinition, params: Record<string, string>) =>
  embed.render({ params, frontmatter: {}, datasources: {}, markdown: createMarkdownHelper(), filePath: 'README.md' });

const file = join(folder, 'orders.ts');
writeFileSync(
  file,
  `/** The settings */
export interface Settings {
  /** The mode of the total:
   *  net or gross */
  mode: 'net' | 'gross';
  /** The rate */
  rate?: number;
}

/** The total of an order. The rest is not in the table. */
export function total(prices: number[]): number {
  return prices.length;
}
export const LIMIT = 10;
`,
);

// @verifies DOCS-6-01
describe('the API of a module from its types and comments', () => {
  it('writes the fields of an interface', async () => {
    expect(await render(typeFields, { file, type: 'Settings' })).toEqual({
      content: [
        '| Field | Type | Description |',
        '| --- | --- | --- |',
        "| `mode` (required) | `'net' \\| 'gross'` | The mode of the total: net or gross |",
        '| `rate` | `number` | The rate |',
      ].join('\n'),
    });
  });

  it('writes the exported values, not the types', async () => {
    expect(await render(moduleExports, { file })).toEqual({
      content: ['| Export | Description |', '| --- | --- |', '| `total` | The total of an order. |', '| `LIMIT` |  |'].join('\n'),
    });
  });

  it('fails for a type that the file does not declare', async () => {
    await expect(render(typeFields, { file, type: 'Options' })).rejects.toThrow(`type_fields in README.md: ${file} declares no interface Options`);
  });
});

// @verifies DOCS-11-01
describe('the commands from their specifications', () => {
  it('writes the usage and the description of each command', async () => {
    const { content } = await render(commandTable, { ids: 'CMD-IMPACT,CMD-REVIEW-INGEST' });

    expect(content).toBe(
      [
        '| Command | Description |',
        '| --- | --- |',
        '| `speckeeper impact <id>` | Analyze the change impact scope of a specified ID, place in the code or test |',
        '| `speckeeper review ingest <dir>` | Record externally produced review results whose packet hash is current |',
      ].join('\n'),
    );
  });

  it('writes the exit codes of a command', async () => {
    expect((await render(commandExitCodes, { id: 'CMD-LINT' })).content).toContain('| 1 | Errors found, or warnings with --strict |');
  });

  it('fails for an unknown command', async () => {
    await expect(render(commandTable, { ids: 'CMD-NONE' })).rejects.toThrow('command_table in README.md: no command has the ID CMD-NONE');
  });
});

// @verifies DOCS-13-01
describe('the rule between two chapters', () => {
  it('writes one horizontal rule and no other text', async () => {
    expect(await render(thematicBreak, {})).toEqual({ content: '---' });
  });
});

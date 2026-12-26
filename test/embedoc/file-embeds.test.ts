/**
 * The embed of this repository that writes a generated file into a document (embeds/ssot-output.ts).
 *
 * Test design:
 *  - Question: does `ssot_output` write the content of the generated file as it is? Source: the design item DOCS-9. Method: made-up files,
 *    rendered through the definition with embedoc's own Markdown helper. Criterion: the exact content.
 *  - Question: does it fail the build of embedoc (an error of the render) when no file is named, and when the file is not there?
 *    Criterion: an error that names the document, and the file when one is named.
 */
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createMarkdownHelper } from 'embedoc';
import { describe, expect, it } from 'vitest';
import { embeds } from '../../embeds/index.ts';

const folder = mkdtempSync(join(tmpdir(), 'speckeeper-file-embeds-'));

function file(name: string, content: string): string {
  const path = join(folder, name);
  writeFileSync(path, content);
  return path;
}

const render = (params: Record<string, string>) =>
  embeds.ssot_output.render({ params, frontmatter: {}, datasources: {}, markdown: createMarkdownHelper(), filePath: 'docs/guide.md' });

// @verifies DOCS-9
describe('ssot_output writes a generated file into the document', () => {
  it('writes the content as it is', async () => {
    const path = file('chapter.md', '## Orders\n\n| ID | Name |\n| --- | --- |\n| FR-001 | `total` |\n\n');

    expect(await render({ file: path })).toEqual({ content: '## Orders\n\n| ID | Name |\n| --- | --- |\n| FR-001 | `total` |\n' });
  });

  it('fails the build without a file, and for a file that is not there', async () => {
    await expect(render({})).rejects.toThrow('ssot_output in docs/guide.md: the `file` parameter is required');
    await expect(render({ file: 'ssot/generated/none.md' })).rejects.toThrow(/ssot_output in docs\/guide\.md: .*ssot\/generated\/none\.md/);
  });
});

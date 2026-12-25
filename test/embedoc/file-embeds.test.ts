/**
 * The embeds of this repository that write a file into a document (embeds/ssot-output.ts, embeds/file-ref.ts).
 *
 * Test design:
 *  - Question: does `ssot_output` write the content of the generated file as it is, and `code_snippet` the lines `start` to `end` in a code
 *    block of the language of the file, with the title and the source when they are asked for? Source: the design items DOCS-9 and DOCS-10.
 *    Method: made-up files, rendered through the definitions with embedoc's own Markdown helper. Criterion: the exact content.
 *  - Question: does each fail the build of embedoc (an error of the render) when the file is not there, and `ssot_output` when no file is
 *    named? Criterion: an error that names the document, and the file when one is named.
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

const render = (embed: 'ssot_output' | 'code_snippet', params: Record<string, string>) =>
  embeds[embed].render({ params, frontmatter: {}, datasources: {}, markdown: createMarkdownHelper(), filePath: 'docs/guide.md' });

// @verifies DOCS-9
describe('ssot_output writes a generated file into the document', () => {
  it('writes the content as it is', async () => {
    const path = file('chapter.md', '## Orders\n\n| ID | Name |\n| --- | --- |\n| FR-001 | `total` |\n\n');

    expect(await render('ssot_output', { file: path })).toEqual({ content: '## Orders\n\n| ID | Name |\n| --- | --- |\n| FR-001 | `total` |\n' });
  });

  it('fails the build without a file, and for a file that is not there', async () => {
    await expect(render('ssot_output', {})).rejects.toThrow('ssot_output in docs/guide.md: the `file` parameter is required');
    await expect(render('ssot_output', { file: 'ssot/generated/none.md' })).rejects.toThrow(/ssot_output in docs\/guide\.md: .*ssot\/generated\/none\.md/);
  });
});

// @verifies DOCS-10
describe('code_snippet writes the lines of a file into the document', () => {
  const source = file('total.ts', 'const a = 1;\nconst b = 2;\nconst c = 3;\nconst d = 4;\n');

  it('writes the lines start to end in a code block of the language of the file', async () => {
    expect(await render('code_snippet', { file: source, start: '2', end: '3', no_source: 'true' })).toEqual({ content: '```typescript\nconst b = 2;\nconst c = 3;\n```' });
    expect(await render('code_snippet', { file: file('run.py', 'run()\n'), end: '1', no_source: 'true' })).toEqual({ content: '```python\nrun()\n```' });
  });

  it('writes the title, and the file with the range of its lines', async () => {
    const { content } = await render('code_snippet', { file: source, start: '2', end: '3', title: 'The terms' });

    expect(content).toMatch(/^\*\*The terms\*\*\n/);
    expect(content).toContain(`\`${source}\` (lines 2-3)`);
  });

  it('fails the build for a file that is not there', async () => {
    await expect(render('code_snippet', { file: 'src/none.ts' })).rejects.toThrow('code_snippet in docs/guide.md: referenced file does not exist: src/none.ts');
  });
});
